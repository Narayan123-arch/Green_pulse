import cloudinary.uploader
from math import radians, sin, cos, sqrt, atan2
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from .models import WasteReport


def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two GPS points in metres"""
    R = 6371000
    lat1 = radians(lat1)
    lat2 = radians(lat2)
    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)

    a = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
    c = 2 * atan2(sqrt(a), sqrt(1-a))
    return R * c


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_report(request):
    """
    Citizen submits waste report
    Upload image → Cloudinary → Save to DB
    """

    photo = request.FILES.get("photo")
    latitude = request.data.get("latitude")
    longitude = request.data.get("longitude")
    description = request.data.get("description", "")

    # ✅ Validation
    if not photo:
        return Response({"error": "Photo is required"}, status=400)

    if not latitude or not longitude:
        return Response({"error": "Location is required"}, status=400)

    try:
        latitude = float(latitude)
        longitude = float(longitude)
    except ValueError:
        return Response({"error": "Invalid latitude/longitude"}, status=400)

    try:
        # ☁️ Upload to Cloudinary
        upload_result = cloudinary.uploader.upload(photo)
        photo_url = upload_result.get("secure_url")

        # 🔍 Duplicate detection (within 20 meters)
        nearby_reports = WasteReport.objects.all()
        for report in nearby_reports:
            distance = calculate_distance(
                latitude, longitude,
                report.latitude, report.longitude
            )
            if distance < 20:
                report.confirmations += 1
                report.save()

                return Response({
                    "message": "Report already exists nearby. Confirmation added.",
                    "report_id": report.id
                }, status=200)

        # 💾 Save new report
        report = WasteReport.objects.create(
            citizen=request.user,
            photo_url=photo_url,
            latitude=latitude,
            longitude=longitude,
            description=description,
            status="reported"
        )

        return Response({
            "message": "Report submitted successfully",
            "report_id": report.id,
            "photo_url": report.photo_url
        }, status=201)

    except Exception as e:
        return Response({
            "error": str(e)
        }, status=500)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_reports(request):
    reports = WasteReport.objects.filter(citizen=request.user).order_by("-created_at")
    serializer = WasteReportSerializer(reports, many=True)
    return Response(serializer.data)