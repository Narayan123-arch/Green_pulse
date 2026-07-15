from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status

import requests
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.core.mail import EmailMultiAlternatives
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from .serializers import RegisterSerializer, UserProfileSerializer, EmailOrUsernameTokenObtainPairSerializer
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
        return Response({"error": "id_token is required"}, status=status.HTTP_400_BAD_REQUEST)

    resp = requests.get(f"https://oauth2.googleapis.com/tokeninfo?id_token={id_token}")
    if resp.status_code != 200:
        return Response({"error": "Invalid Google token"}, status=status.HTTP_400_BAD_REQUEST)

    data = resp.json()
    if not data.get('email_verified'):
        return Response({"error": "Email is not verified with Google"}, status=status.HTTP_400_BAD_REQUEST)

    email = data.get('email')
    name = data.get('name', '')

    user, created = User.objects.get_or_create(
        email=email,
        defaults={'username': email.split('@')[0], 'role': 'citizen'}
    )

    tokens = get_tokens_for_user(user)
    return Response({
        "message": "Login successful",
        "tokens": tokens,
        "user": {"email": user.email, "username": user.username, "role": user.role},
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([AllowAny])
def forgot_password_view(request):
    """Step 1 – Request an OTP to be sent to the registered email."""
    email = request.data.get('email', '').strip()

    if not email:
        return Response(
            {"error": "Email is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Always return 200 even if email not found (security: don't reveal account existence)
    try:
        user = User.objects.get(email__iexact=email)
    except User.DoesNotExist:
        return Response(
            {"message": "If this email is registered, an OTP has been sent."},
            status=status.HTTP_200_OK
        )

    # Generate a fresh 6-digit OTP (invalidates any previous ones)
    otp_record = PasswordResetOTP.generate_otp(user)

    # --- Build a styled HTML email ---
    subject = "🔐 Your SafaCity Password Reset OTP"
    plain_text = (
        f"Hi {user.username},\n\n"
        f"Your OTP for password reset is: {otp_record.otp}\n\n"
        f"This code expires in 10 minutes.\n\n"
        f"If you did not request this, please ignore this email.\n\n"
        f"— The SafaCIty Team"
    )
    html_content = f"""
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin:0;padding:0;background-color:#0f1a0f;font-family:'Segoe UI',Arial,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0f1a0f;padding:40px 0;">
        <tr>
          <td align="center">
            <table width="560" cellpadding="0" cellspacing="0"
                   style="background:linear-gradient(145deg,#1a2e1a,#0d2010);border-radius:16px;
                          border:1px solid #2d5a27;overflow:hidden;">

              <!-- Header -->
              <tr>
                <td style="background:linear-gradient(135deg,#22c55e,#16a34a);
                           padding:32px 40px;text-align:center;">
                  <h1 style="margin:0;color:#ffffff;font-size:28px;font-weight:800;
                             letter-spacing:-0.5px;">🌿 Green Pulse</h1>
                  <p style="margin:8px 0 0;color:rgba(255,255,255,0.85);font-size:14px;">
                    Smart Waste Management System
                  </p>
                </td>
              </tr>

              <!-- Body -->
              <tr>
                <td style="padding:40px;">
                  <h2 style="margin:0 0 12px;color:#86efac;font-size:20px;font-weight:700;">
                    Password Reset Request
                  </h2>
                  <p style="margin:0 0 24px;color:#a7c4a0;font-size:15px;line-height:1.6;">
                    Hi <strong style="color:#d1fae5;">{user.username}</strong>,<br>
                    We received a request to reset your Green Pulse account password.
                    Use the OTP below to complete the process.
                  </p>

                  <!-- OTP Box -->
                  <div style="background:rgba(34,197,94,0.08);border:2px solid #22c55e;
                              border-radius:12px;padding:28px;text-align:center;margin:24px 0;">
                    <p style="margin:0 0 8px;color:#86efac;font-size:13px;
                               text-transform:uppercase;letter-spacing:2px;font-weight:600;">
                      Your One-Time Password
                    </p>
                    <div style="font-size:48px;font-weight:900;letter-spacing:12px;
                                color:#22c55e;font-family:'Courier New',monospace;
                                text-shadow:0 0 20px rgba(34,197,94,0.5);">
                      {otp_record.otp}
                    </div>
                    <p style="margin:12px 0 0;color:#6b9e6b;font-size:13px;">
                      ⏱️ Expires in <strong style="color:#fbbf24;">10 minutes</strong>
                    </p>
                  </div>

                  <p style="margin:0 0 16px;color:#a7c4a0;font-size:14px;line-height:1.6;">
                    Enter this code on the password reset page along with your new password.
                  </p>

                  <!-- Warning box -->
                  <div style="background:rgba(251,191,36,0.08);border-left:4px solid #fbbf24;
                              border-radius:4px;padding:14px 18px;margin-top:24px;">
                    <p style="margin:0;color:#fde68a;font-size:13px;line-height:1.5;">
                      ⚠️ If you did not request a password reset, please ignore this email.
                      Your account remains secure.
                    </p>
                  </div>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="background:rgba(0,0,0,0.3);padding:20px 40px;text-align:center;
                           border-top:1px solid #2d5a27;">
                  <p style="margin:0;color:#4a7a4a;font-size:12px;">
                    © 2025 Green Pulse · Smart Waste Management
                  </p>
                  <p style="margin:6px 0 0;color:#3a6a3a;font-size:11px;">
                    This is an automated message — please do not reply.
                  </p>
                </td>
              </tr>

            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
    """

    try:
        msg = EmailMultiAlternatives(
            subject=subject,
            body=plain_text,
            to=[email],
        )
        msg.attach_alternative(html_content, "text/html")
        msg.send(fail_silently=False)
    except Exception as e:
        return Response(
            {"error": f"Failed to send email: {str(e)}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    return Response(
        {"message": "If this email is registered, an OTP has been sent."},
        status=status.HTTP_200_OK
    )


@api_view(['POST'])
@permission_classes([AllowAny])
def reset_password_view(request):
    """Step 2 – Verify OTP and set a new password."""
    email = request.data.get('email', '').strip()
    otp = request.data.get('otp', '').strip()
    new_password = request.data.get('new_password', '')
    new_password_confirm = request.data.get('new_password_confirm', '')

    if not all([email, otp, new_password, new_password_confirm]):
        return Response(
            {"error": "All fields are required (email, otp, new_password, new_password_confirm)."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if new_password != new_password_confirm:
        return Response(
            {"error": "Passwords do not match."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if len(new_password) < 6:
        return Response(
            {"error": "Password must be at least 6 characters."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        user = User.objects.get(email__iexact=email)
    except User.DoesNotExist:
        return Response(
            {"error": "User not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    # Validate OTP
    otp_record = (
        PasswordResetOTP.objects
        .filter(user=user, otp=otp, is_used=False)
        .order_by('-created_at')
        .first()
    )

    if not otp_record or not otp_record.is_valid():
        return Response(
            {"error": "Invalid or expired OTP. Please request a new one."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Set new password and mark OTP as used
    user.set_password(new_password)
    user.save()

    otp_record.is_used = True
    otp_record.save()

    return Response(
        {"message": "Password has been reset successfully. You can now sign in with your new password."},
        status=status.HTTP_200_OK
    )


class EmailOrUsernameTokenObtainPairView(TokenObtainPairView):
    """
    Custom TokenObtainPairView subclass that uses our custom serializer
    allowing authentication via email or username.
    """
    serializer_class = EmailOrUsernameTokenObtainPairSerializer