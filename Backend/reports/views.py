import os
import requests
import cloudinary.uploader
from math import radians, sin, cos, sqrt, atan2
from django.utils import timezone
from django.conf import settings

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


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_report(request):
    """
    POST /api/reports/submit/
    Submit a new report: Run AI classification, upload to Cloudinary and save to DB.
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
        # 1. Call AI Service for Waste Classification & Bounded Picture
        ai_url = getattr(settings, 'AI_SERVER_URL', os.getenv('AI_SERVER_URL', 'http://localhost:8001/detect'))
        waste_type = "UNKNOWN"
        category = "irrecyclable"
        confidence = 0.0
        needs_review = True
        bounded_photo_url = None

        try:
            photo.seek(0)
            photo_bytes = photo.read()
            photo.seek(0)

            ai_response = requests.post(
                ai_url,
                files={"file": (photo.name, photo_bytes, photo.content_type)},
                timeout=10
            )

            if ai_response.status_code == 200:
                ai_data = ai_response.json()
                waste_type = ai_data.get("waste_type") or "UNKNOWN"
                category = ai_data.get("category") or "irrecyclable"
                confidence = float(ai_data.get("confidence") or 0.0)
                needs_review = True

                annotated_base64 = ai_data.get("annotated_image_base64")
                if annotated_base64:
                    try:
                        bounded_upload = cloudinary.uploader.upload(annotated_base64)
                        bounded_photo_url = bounded_upload.get("secure_url")
                    except Exception as cloud_err:
                        print("Cloudinary bounded image upload failed, falling back to base64 string:", cloud_err)
                        bounded_photo_url = annotated_base64
        except Exception as ai_err:
            print("AI Service call failed (proceeding with fallback):", ai_err)

        # 2. Upload original photo to Cloudinary
        photo.seek(0)
        upload_result = cloudinary.uploader.upload(photo)
        photo_url = upload_result.get("secure_url")

        if not bounded_photo_url:
            bounded_photo_url = photo_url

        # 3. Spatial deduplication check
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
                        "message": "Report already exists nearby. Confirmation added.",
                        "report": serializer.data
                    }, status=status.HTTP_200_OK)

        # 4. Create new report and link to authenticated citizen
        report = WasteReport.objects.create(
            citizen=request.user,
            photo_url=photo_url,
            bounded_photo_url=bounded_photo_url,
            latitude=latitude,
            longitude=longitude,
            waste_type=waste_type,
            category=category,
            confidence=confidence,
            needs_review=needs_review,
            description=description,
            status="reported"
        )

        serializer = WasteReportSerializer(report)
        return Response({
            "success": True,
            "is_duplicate": False,
            "message": "Report submitted successfully",
            "report": serializer.data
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
    Updates report status ('reported', 'acknowledged', 'in_progress', 'resolved').
    """
    try:
        report = WasteReport.objects.get(id=report_id)
    except WasteReport.DoesNotExist:
        return Response({"error": "Waste report not found"}, status=status.HTTP_404_NOT_FOUND)

    new_status = request.data.get("status")
    valid_statuses = ["reported", "acknowledged", "in_progress", "resolved"]

    if not new_status or new_status not in valid_statuses:
        return Response({"error": f"Invalid status. Must be one of {valid_statuses}"}, status=status.HTTP_400_BAD_REQUEST)

    report.status = new_status
    report.needs_review = False
    if new_status == "resolved":
        report.resolved_at = timezone.now()
    report.save()

    serializer = WasteReportSerializer(report)
    return Response({
        "success": True,
        "message": f"Report #{report.id} updated to '{new_status}'",
        "report": serializer.data
    }, status=status.HTTP_200_OK)