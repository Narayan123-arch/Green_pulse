import os
import io
import threading
import requests
import imagehash
from PIL import Image
import cloudinary.uploader
from math import radians, sin, cos, sqrt, atan2
from django.utils import timezone
from django.conf import settings
from django.db import connection

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework import status

from .models import WasteReport
from .serializers import WasteReportSerializer


def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate Haversine distance between two GPS points in meters."""
    R = 6371000  # Earth's radius in meters
    lat1, lon1, lat2, lon2 = map(radians, [lat1, lon1, lat2, lon2])
    
    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = sin(dlat / 2) ** 2 + cos(lat1) * cos(lat2) * sin(dlon / 2) ** 2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))
    return R * c


def _process_ai_in_background(report_id, photo_bytes, photo_name, content_type):
    """
    Background worker thread: Calls AI service for detection & uploads annotated image to Cloudinary.
    Updates WasteReport model asynchronously so user submission endpoint stays fast.
    """
    try:
        ai_url = getattr(settings, 'AI_SERVER_URL', os.getenv('AI_SERVER_URL', 'http://localhost:8001/detect'))
        ai_response = requests.post(
            ai_url,
            files={"file": (photo_name, photo_bytes, content_type)},
            timeout=15
        )

        if ai_response.status_code == 200:
            ai_data = ai_response.json()
            waste_type = ai_data.get("waste_type") or "UNKNOWN"
            category = ai_data.get("category") or "irrecyclable"
            confidence = float(ai_data.get("confidence") or 0.0)
            needs_review = True

            bounded_photo_url = None
            annotated_base64 = ai_data.get("annotated_image_base64")
            if annotated_base64:
                try:
                    bounded_upload = cloudinary.uploader.upload(annotated_base64)
                    bounded_photo_url = bounded_upload.get("secure_url")
                except Exception as cloud_err:
                    print("Cloudinary bounded image upload failed, fallback to base64:", cloud_err)
                    bounded_photo_url = annotated_base64

            report = WasteReport.objects.get(id=report_id)
            report.waste_type = waste_type
            report.category = category
            report.confidence = confidence
            report.needs_review = needs_review
            if bounded_photo_url:
                report.bounded_photo_url = bounded_photo_url
            report.save()
            print(f"✅ Background AI classification complete for Report #{report_id}: {waste_type} ({category})")
        else:
            print(f"⚠️ Background AI service returned status {ai_response.status_code} for Report #{report_id}")
    except Exception as err:
        print(f"❌ Background AI processing failed for Report #{report_id}:", err)
    finally:
        connection.close()


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_report(request):
    """
    POST /api/reports/submit/
    Submit a new report: Upload photo, save to DB, spawn background AI task, return instant acknowledgment.
    """
    photo = request.FILES.get("photo")
    latitude = request.data.get("latitude")
    longitude = request.data.get("longitude")
    description = request.data.get("description", "")

    # Input validation
    if not photo:
        return Response({"error": "Photo is required"}, status=status.HTTP_400_BAD_REQUEST)

    if latitude is None or longitude is None:
        return Response({"error": "Location is required"}, status=status.HTTP_400_BAD_REQUEST)

    try:
        latitude = float(latitude)
        longitude = float(longitude)
    except (ValueError, TypeError):
        return Response({"error": "Invalid latitude or longitude"}, status=status.HTTP_400_BAD_REQUEST)

    try:
        # Read photo bytes for background AI processing before file stream closes
        photo.seek(0)
        photo_bytes = photo.read()
        photo.seek(0)

        photo_name = getattr(photo, 'name', 'photo.jpg')
        content_type = getattr(photo, 'content_type', 'image/jpeg')

        # 1. Upload original photo to Cloudinary
        upload_result = cloudinary.uploader.upload(photo)
        photo_url = upload_result.get("secure_url")

        # --------------------------------------------------------------------------
        # 🟢 PERCEPTUAL IMAGE HASHING (DUPLICATE / FAKE RE-UPLOAD PHOTO DETECTION)
        # --------------------------------------------------------------------------
        # Using `imagehash` library to compute a perceptual hash (pHash) of the uploaded image.
        # This checks if an identical or slightly modified photo was already submitted by comparing
        # the Hamming distance between hashes. Identical/similar photos merge into existing reports.
        # --------------------------------------------------------------------------
        image_hash_str = ""
        calculated_phash = None
        try:
            pil_image = Image.open(io.BytesIO(photo_bytes)).convert("RGB")
            calculated_phash = imagehash.phash(pil_image)
            image_hash_str = str(calculated_phash)
        except Exception as img_err:
            print("⚠️ Perceptual image hashing calculation failed:", img_err)

        # Compare calculated pHash against all active reports (excluding resolved ones)
        if calculated_phash is not None:
            active_reports = WasteReport.objects.exclude(status="resolved").exclude(image_hash="").exclude(image_hash__isnull=True)
            for existing_report in active_reports:
                try:
                    existing_hash = imagehash.hex_to_hash(existing_report.image_hash)
                    # Hamming distance <= 6 indicates visually identical or near-duplicate photo
                    distance = calculated_phash - existing_hash
                    if distance <= 6:
                        existing_report.confirmations += 1
                        existing_report.save()
                        serializer = WasteReportSerializer(existing_report)
                        print(f"🛑 Perceptual Hashing duplicate detected (Hamming distance {distance}) against Report #{existing_report.id}")
                        return Response({
                            "success": True,
                            "is_duplicate": True,
                            "duplicate_type": "image_hash_match",
                            "hamming_distance": distance,
                            "message": f"Identical photo already submitted! Duplicate report detected (Hash Distance: {distance}). Report urgency updated.",
                            "report": serializer.data,
                            "report_id": existing_report.id,
                            "photo_url": existing_report.photo_url,
                            "waste_type": existing_report.waste_type,
                            "category": existing_report.category
                        }, status=status.HTTP_200_OK)
                except Exception as hash_err:
                    print(f"⚠️ Error comparing hash for Report #{existing_report.id}:", hash_err)

        # 2. Spatial deduplication check (if enabled)
        ENABLE_DEDUPLICATION = False

        if ENABLE_DEDUPLICATION:
            lat_delta = 0.0003
            lon_delta = 0.0003

            candidate_reports = WasteReport.objects.filter(
                latitude__range=(latitude - lat_delta, latitude + lat_delta),
                longitude__range=(longitude - lon_delta, longitude + lon_delta),
                status__in=["reported", "acknowledged", "in_progress"]
            )

            for report in candidate_reports:
                if calculate_distance(latitude, longitude, report.latitude, report.longitude) < 20:
                    report.confirmations += 1
                    report.save()
                    serializer = WasteReportSerializer(report)
                    return Response({
                        "success": True,
                        "is_duplicate": True,
                        "duplicate_type": "spatial_proximity",
                        "message": "Report already exists nearby. Confirmation added.",
                        "report": serializer.data,
                        "report_id": report.id,
                        "photo_url": report.photo_url,
                        "waste_type": report.waste_type,
                        "category": report.category
                    }, status=status.HTTP_200_OK)

        # 3. Create new report immediately with initial defaults and calculated image_hash
        report = WasteReport.objects.create(
            citizen=request.user,
            photo_url=photo_url,
            bounded_photo_url=photo_url,
            image_hash=image_hash_str,  # Saved for future perceptual image hash comparisons
            latitude=latitude,
            longitude=longitude,
            waste_type="UNKNOWN",
            category="irrecyclable",
            confidence=0.0,
            needs_review=True,
            description=description,
            status="reported"
        )

        # 4. Dispatch background thread for AI model inference & bounding box generation
        ai_thread = threading.Thread(
            target=_process_ai_in_background,
            args=(report.id, photo_bytes, photo_name, content_type),
            daemon=True
        )
        ai_thread.start()

        # 5. Return fast acknowledgement response immediately
        serializer = WasteReportSerializer(report)
        return Response({
            "success": True,
            "is_duplicate": False,
            "message": "Report submitted successfully",
            "report": serializer.data,
            "report_id": report.id,
            "photo_url": report.photo_url,
            "waste_type": report.waste_type,
            "category": report.category
        }, status=status.HTTP_201_CREATED)

    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)



@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_reports(request):
    """
    GET /api/reports/my-reports/
    Returns all reports created by the currently logged-in citizen.
    """
    reports = WasteReport.objects.filter(citizen=request.user).order_by("-created_at")
    serializer = WasteReportSerializer(reports, many=True)
    return Response({
        "success": True,
        "count": len(serializer.data),
        "reports": serializer.data
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def all_reports(request):
    """
    GET /api/reports/all/
    Returns all reports in the system (for Admin panel).
    """
    reports = WasteReport.objects.all().order_by("-created_at")
    serializer = WasteReportSerializer(reports, many=True)
    return Response({
        "success": True,
        "count": len(serializer.data),
        "reports": serializer.data
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
def get_heatmap(request):
    """
    GET /api/reports/heatmap/
    Returns spatial points for rendering heatmaps on Leaflet/Google Maps.
    """
    reports = WasteReport.objects.exclude(status="resolved")
    
    heatmap_data = [
        {
            "lat": report.latitude,
            "lng": report.longitude,
            "waste_type": report.waste_type,
            "category": report.category,
            "intensity": report.confirmations
        }
        for report in reports
    ]

    return Response({
        "success": True,
        "count": len(heatmap_data),
        "data": heatmap_data
    }, status=status.HTTP_200_OK)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_status(request, report_id):
    """
    PATCH /api/reports/update-status/<report_id>/
    Updates report status ('reported', 'acknowledged', 'in_progress', 'resolved') or waste_type.
    """
    try:
        report = WasteReport.objects.get(id=report_id)
    except WasteReport.DoesNotExist:
        return Response({"error": "Waste report not found"}, status=status.HTTP_404_NOT_FOUND)

    new_status = request.data.get("status")
    valid_statuses = ["reported", "acknowledged", "in_progress", "resolved"]

    if new_status:
        if new_status not in valid_statuses:
            return Response({"error": f"Invalid status. Must be one of {valid_statuses}"}, status=status.HTTP_400_BAD_REQUEST)
        report.status = new_status
        report.needs_review = False
        if new_status == "resolved":
            report.resolved_at = timezone.now()

    new_waste_type = request.data.get("waste_type")
    if new_waste_type:
        report.waste_type = new_waste_type.upper()
        cat_map = {
            "BIODEGRADABLE": "disposable",
            "CARDBOARD":     "recyclable",
            "GLASS":         "recyclable",
            "METAL":         "recyclable",
            "PAPER":         "recyclable",
            "PLASTIC":       "recyclable",
        }
        report.category = cat_map.get(report.waste_type, "irrecyclable")
        report.needs_review = False

    report.save()

    serializer = WasteReportSerializer(report)
    return Response({
        "success": True,
        "message": f"Report #{report.id} updated successfully",
        "report": serializer.data
    }, status=status.HTTP_200_OK)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_report(request, report_id):
    """
    DELETE /api/reports/delete/<report_id>/
    Deletes a waste report by ID.
    """
    try:
        report = WasteReport.objects.get(id=report_id)
    except WasteReport.DoesNotExist:
        return Response({"error": "Waste report not found"}, status=status.HTTP_404_NOT_FOUND)

    report.delete()
    return Response({
        "success": True,
        "message": f"Report #{report_id} deleted successfully"
    }, status=status.HTTP_200_OK)