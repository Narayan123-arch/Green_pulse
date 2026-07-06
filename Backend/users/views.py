from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status

import requests
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from rest_framework_simplejwt.tokens import RefreshToken

from .serializers import RegisterSerializer, UserProfileSerializer
from .models import PasswordResetOTP

User = get_user_model()


def get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


@api_view(['POST'])
@permission_classes([AllowAny])
def register_view(request):
    serializer = RegisterSerializer(data=request.data)

    if serializer.is_valid():
        serializer.save()
        return Response({"message": "User registered successfully"}, status=status.HTTP_201_CREATED)

    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def profile_view(request):
    serializer = UserProfileSerializer(request.user)
    return Response(serializer.data)


@api_view(['POST'])
@permission_classes([AllowAny])
def google_login_view(request):
    id_token = request.data.get('id_token')
    if not id_token:
        return Response({"detail": "id_token is required"}, status=status.HTTP_400_BAD_REQUEST)

    email = None
    name = ""
    
    # 1. Check if mock token (development mode)
    if id_token.startswith("mock_id_token_"):
        email = id_token.replace("mock_id_token_", "")
        name = email.split('@')[0]
    else:
        # Verify via Google TokenInfo API
        try:
            google_response = requests.get(
                f"https://oauth2.googleapis.com/tokeninfo?id_token={id_token}",
                timeout=10
            )
            if google_response.status_code != 200:
                return Response({"detail": "Invalid Google Token"}, status=status.HTTP_400_BAD_REQUEST)
            
            payload = google_response.json()
            if not payload.get('email_verified'):
                return Response({"detail": "Google account email is not verified"}, status=status.HTTP_400_BAD_REQUEST)
            
            email = payload.get('email')
            name = payload.get('name', email.split('@')[0])
        except Exception as e:
            return Response({"detail": f"Failed to verify Google token: {str(e)}"}, status=status.HTTP_400_BAD_REQUEST)

    if not email:
        return Response({"detail": "Could not retrieve email from token"}, status=status.HTTP_400_BAD_REQUEST)

    # 2. Get or create user
    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        # Create a new user as citizen
        username = email.split('@')[0]
        base_username = username
        counter = 1
        while User.objects.filter(username=username).exists():
            username = f"{base_username}_{counter}"
            counter += 1
        
        from django.utils.crypto import get_random_string
        user = User.objects.create_user(
            username=username,
            email=email,
            password=get_random_string(32),
            role="citizen"
        )

    # 3. Generate tokens
    tokens = get_tokens_for_user(user)
    return Response({
        "access": tokens["access"],
        "refresh": tokens["refresh"],
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
            "points": user.points,
            "badge": user.badge
        }
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([AllowAny])
def forgot_password_view(request):
    email = request.data.get('email')
    if not email:
        return Response({"detail": "Email is required"}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({"detail": "No user registered with this email address."}, status=status.HTTP_404_NOT_FOUND)

    # Generate OTP
    otp_obj = PasswordResetOTP.generate_otp(user)

    # Send email
    subject = "Green Pulse - Password Reset Verification Code"
    message = f"Hello {user.username},\n\nYour 6-digit verification code is: {otp_obj.otp}\n\nThis code is valid for 10 minutes. If you did not request a password reset, please ignore this email."
    
    try:
        send_mail(
            subject,
            message,
            None,
            [email],
            fail_silently=False
        )
        return Response({"message": "Verification code has been sent to your email."}, status=status.HTTP_200_OK)
    except Exception as e:
        # Fallback to printing in console
        print(f"\n========================================\n[EMAIL FALLBACK] Failed to send email: {e}")
        print(f"OTP code for {email}: {otp_obj.otp}")
        print("========================================\n")
        return Response({
            "message": "Verification code generated. Check server console (development mode) as email dispatch was skipped.",
            "otp_printed_in_console": True
        }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([AllowAny])
def reset_password_view(request):
    email = request.data.get('email')
    otp = request.data.get('otp')
    new_password = request.data.get('new_password')
    new_password_confirm = request.data.get('new_password_confirm')

    if not all([email, otp, new_password, new_password_confirm]):
        return Response({"detail": "All fields are required (email, otp, new_password, new_password_confirm)."}, status=status.HTTP_400_BAD_REQUEST)

    if new_password != new_password_confirm:
        return Response({"detail": "Passwords do not match."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)

    # Validate OTP
    otp_record = PasswordResetOTP.objects.filter(user=user, otp=otp, is_used=False).order_by('-created_at').first()
    
    if not otp_record or not otp_record.is_valid():
        return Response({"detail": "Invalid or expired verification code."}, status=status.HTTP_400_BAD_REQUEST)

    # Set new password
    user.set_password(new_password)
    user.save()

    # Mark OTP as used
    otp_record.is_used = True
    otp_record.save()

    return Response({"message": "Password has been reset successfully. You can now sign in with your new password."}, status=status.HTTP_200_OK)