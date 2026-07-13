# reports/views.py
import requests
import cloudinary
import cloudinary.uploader
from math import radians, sin, cos, sqrt, atan2
from django.utils import timezone
from django.conf import settings
from django.core.mail import send_mail
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status
from .models import WasteReport
from .serializers import WasteReportSerializer


def calculate_distance(lat1, lon1, lat2, lon2):
    """Calculate distance between two GPS points in metres"""
    R    = 6371000
    lat1 = radians(lat1)
    lat2 = radians(lat2)
    dlat = radians(lat2 - lat1)
    dlon = radians(lon2 - lon1)
    a    = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlon/2)**2
    c    = 2 * atan2(sqrt(a), sqrt(1-a))
    return R * c


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_report(request):
    """
    Citizen submits waste report
    Calls AI service for classification
    """
    photo       = request.FILES.get("photo")
    latitude    = request.data.get("latitude")
    longitude   = request.data.get("longitude")
    description = request.data.get("description", "")

    # Validate inputs
    if not photo:
        return Response({
            "error": "Photo is required"
        }, status=status.HTTP_400_BAD_REQUEST)

    if not latitude or not longitude:
        return Response({
            "error": "GPS location is required"
        }, status=status.HTTP_400_BAD_REQUEST)

    latitude  = float(latitude)
    longitude = float(longitude)

    # Check duplicate within 50 metres
    open_reports = WasteReport.objects.filter(
        status__in=["reported", "acknowledged", "in_progress"]
    )

    for existing in open_reports:
        distance = calculate_distance(
            latitude, longitude,
            existing.latitude, existing.longitude
        )
        if distance <= 50:
            if existing.citizen == request.user:
                return Response({
                    "error":     "You already reported waste here",
                    "report_id": existing.id
                }, status=status.HTTP_400_BAD_REQUEST)

            # Different user = merge as confirmation
            existing.confirmations += 1
            existing.save()
            request.user.points += 2
            request.user.save()

            return Response({
                "success":       True,
                "message":       "Waste already reported. Your confirmation added!",
                "report_id":     existing.id,
                "confirmations": existing.confirmations,
                "points_earned": 2
            }, status=status.HTTP_200_OK)

    # Upload to Cloudinary
    try:
        cloudinary.config(
            cloud_name = settings.CLOUDINARY_CLOUD_NAME,
            api_key    = settings.CLOUDINARY_API_KEY,
            api_secret = settings.CLOUDINARY_API_SECRET,
        )
        upload_result = cloudinary.uploader.upload(
            photo,
            folder="waste_reports"
        )
        photo_url = upload_result["secure_url"]
    except Exception as e:
        return Response({
            "error": f"Photo upload failed: {str(e)}"
        }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    # Call AI service
    waste_type   = "UNKNOWN"
    category     = "irrecyclable"
    confidence   = 0
    needs_review = True

    try:
        photo.seek(0)
        ai_response = requests.post(
            settings.AI_SERVER_URL,
            files   = {"file": (photo.name, photo, photo.content_type)},
            timeout = 30
        )
        if ai_response.status_code == 200:
            ai_data      = ai_response.json()
            waste_type   = ai_data.get("waste_type",   "UNKNOWN")
            category     = ai_data.get("category",     "irrecyclable")
            confidence   = ai_data.get("confidence",   0)
            needs_review = ai_data.get("needs_review", True)

    except requests.exceptions.ConnectionError:
        needs_review = True
    except requests.exceptions.Timeout:
        needs_review = True

    # Save report
    report = WasteReport.objects.create(
        citizen      = request.user,
        photo_url    = photo_url,
        latitude     = latitude,
        longitude    = longitude,
        waste_type   = waste_type,
        category     = category,
        confidence   = confidence,
        needs_review = needs_review,
        description  = description,
        status       = "reported"
    )

    # Award 10 points
    request.user.points += 10
    request.user.update_badge()

    # Send confirmation email
    try:
        send_mail(
            subject        = "Waste Report Submitted Successfully",
            message        = f"Dear {request.user.username},\n\nYour waste report has been submitted successfully.\n\nWaste Type: {waste_type}\nLocation: {latitude}, {longitude}\nReport ID: #{report.id}\n\nThank you for keeping Nepal clean!\n\nSmart Waste Team",
            from_email     = settings.DEFAULT_FROM_EMAIL,
            recipient_list = [request.user.email],
            fail_silently  = True
        )
    except:
        pass

    return Response({
        "success":       True,
        "message":       "Report submitted successfully",
        "report_id":     report.id,
        "photo_url":     photo_url,
        "waste_type":    waste_type,
        "category":      category,
        "confidence":    confidence,
        "needs_review":  needs_review,
        "status":        "reported",
        "points_earned": 10
    }, status=status.HTTP_201_CREATED)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def my_reports(request):
    """Citizen views their own reports"""
    reports    = WasteReport.objects.filter(
                 citizen=request.user
                 ).order_by("-created_at")
    serializer = WasteReportSerializer(reports, many=True)
    return Response({
        "success": True,
        "count":   reports.count(),
        "reports": serializer.data
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def all_reports(request):
    """
    Admin views all reports
    Sorted by most confirmations first
    """
    # Check if admin
    if request.user.role != "admin":
        return Response({
            "error": "Admin access required"
        }, status=status.HTTP_403_FORBIDDEN)

    reports    = WasteReport.objects.all().order_by(
                 "-confirmations", "-created_at"
                 )
    serializer = WasteReportSerializer(reports, many=True)
    return Response({
        "success": True,
        "count":   reports.count(),
        "reports": serializer.data
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def heatmap_data(request):
    """
    Returns GPS coordinates for heatmap
    Municipality dashboard uses this
    """
    reports = WasteReport.objects.filter(
        status__in=["reported", "acknowledged", "in_progress"]
    ).values(
        "latitude",
        "longitude",
        "waste_type",
        "category",
        "confirmations"
    )

    heatmap_points = []
    for report in reports:
        heatmap_points.append({
            "lat":          report["latitude"],
            "lng":          report["longitude"],
            "waste_type":   report["waste_type"],
            "category":     report["category"],
            "intensity":    report["confirmations"]
        })

    return Response({
        "success": True,
        "count":   len(heatmap_points),
        "data":    heatmap_points
    })


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_status(request, report_id):
    """
    Admin updates report status
    Sends email to citizen when resolved
    """
    if request.user.role != "admin":
        return Response({
            "error": "Admin access required"
        }, status=status.HTTP_403_FORBIDDEN)

    try:
        report = WasteReport.objects.get(id=report_id)
    except WasteReport.DoesNotExist:
        return Response({
            "error": "Report not found"
        }, status=status.HTTP_404_NOT_FOUND)

    new_status = request.data.get("status")
    valid      = ["acknowledged", "in_progress", "resolved"]

    if new_status not in valid:
        return Response({
            "error": f"Valid statuses: {valid}"
        }, status=status.HTTP_400_BAD_REQUEST)

    old_status     = report.status
    report.status  = new_status

    if new_status == "resolved":
        report.resolved_at = timezone.now()

        # Award 5 bonus points to citizen
        report.citizen.points += 5
        report.citizen.update_badge()

        # Send resolution email to citizen
        try:
            send_mail(
                subject        = "Your Waste Report Has Been Resolved!",
                message        = f"Dear {report.citizen.username},\n\nGreat news! Your waste report #{report.id} has been resolved.\n\nWaste Type: {report.waste_type}\nResolved on: {timezone.now().strftime('%Y-%m-%d %H:%M')}\n\nYou earned 5 bonus points!\nTotal points: {report.citizen.points}\n\nThank you for keeping Nepal clean!\n\nSmart Waste Team",
                from_email     = settings.DEFAULT_FROM_EMAIL,
                recipient_list = [report.citizen.email],
                fail_silently  = True
            )
        except:
            pass

    report.save()

    return Response({
        "success":    True,
        "report_id":  report.id,
        "old_status": old_status,
        "new_status": new_status,
        "message":    f"Status updated to {new_status}"
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def flagged_reports(request):
    """Admin views reports needing manual review"""
    if request.user.role != "admin":
        return Response({
            "error": "Admin access required"
        }, status=status.HTTP_403_FORBIDDEN)

    reports    = WasteReport.objects.filter(
                 needs_review=True
                 ).order_by("-created_at")
    serializer = WasteReportSerializer(reports, many=True)

    return Response({
        "success": True,
        "count":   reports.count(),
        "reports": serializer.data
    })