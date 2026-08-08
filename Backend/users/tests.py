from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from unittest.mock import patch, MagicMock
from .models import PasswordResetOTP

User = get_user_model()

class AuthenticationAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user_email = "test.citizen@gmail.com"
        self.username = "test_citizen"
        self.user = User.objects.create_user(
            username=self.username,
            email=self.user_email,
            password="oldpassword123",
            role="citizen"
        )

    @patch('users.views.requests.get')
    def test_google_login_mock_new_user(self, mock_get):
        new_email = "new.google.user@gmail.com"
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "email_verified": True,
            "email": new_email,
            "name": "New Google User"
        }
        mock_get.return_value = mock_resp

        # Step 1: Initial Google Sign-In request (without OTP) -> should require verification
        response = self.client.post("/api/google/", {"id_token": f"mock_id_token_{new_email}"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data.get("requires_verification"))
        self.assertEqual(response.data.get("email"), new_email)

        # Retrieve generated OTP from DB
        user = User.objects.get(email=new_email)
        otp_record = PasswordResetOTP.objects.filter(user=user, is_used=False).first()
        self.assertIsNotNone(otp_record)

        # Step 2: Confirm OTP
        confirm_response = self.client.post("/api/google/", {
            "email": new_email,
            "otp": otp_record.otp
        })
        self.assertEqual(confirm_response.status_code, status.HTTP_200_OK)
        self.assertIn("tokens", confirm_response.data)
        self.assertIn("access", confirm_response.data["tokens"])
        self.assertEqual(confirm_response.data["user"]["email"], new_email)

    @patch('users.views.requests.get')
    def test_google_login_mock_existing_user(self, mock_get):
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "email_verified": True,
            "email": self.user_email,
            "name": "Test Citizen"
        }
        mock_get.return_value = mock_resp

        # Step 1: Initiate
        response = self.client.post("/api/google/", {"id_token": f"mock_id_token_{self.user_email}"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data.get("requires_verification"))

        # Step 2: Confirm with valid OTP
        otp_record = PasswordResetOTP.objects.filter(user=self.user, is_used=False).first()
        confirm_response = self.client.post("/api/google/", {
            "email": self.user_email,
            "otp": otp_record.otp
        })
        self.assertEqual(confirm_response.status_code, status.HTTP_200_OK)
        self.assertEqual(confirm_response.data["user"]["username"], self.username)

    def test_forgot_password_success(self):
        response = self.client.post("/api/forgot-password/", {"email": self.user_email})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # Check OTP created in database
        otps = PasswordResetOTP.objects.filter(user=self.user)
        self.assertEqual(otps.count(), 1)
        self.assertFalse(otps.first().is_used)

    def test_forgot_password_invalid_email(self):
        response = self.client.post("/api/forgot-password/", {"email": "nonexistent@gmail.com"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_reset_password_success(self):
        # 1. Trigger forgot password to generate OTP
        self.client.post("/api/forgot-password/", {"email": self.user_email})
        otp_record = PasswordResetOTP.objects.get(user=self.user)
        
        # 2. Reset password
        response = self.client.post("/api/reset-password/", {
            "email": self.user_email,
            "otp": otp_record.otp,
            "new_password": "newpassword123",
            "new_password_confirm": "newpassword123"
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # 3. Verify OTP is marked used
        otp_record.refresh_from_db()
        self.assertTrue(otp_record.is_used)
        
        # 4. Verify password was updated by logging in
        login_response = self.client.post("/api/login/", {
            "username": self.username,
            "password": "newpassword123"
        })
        self.assertEqual(login_response.status_code, status.HTTP_200_OK)

    def test_reset_password_mismatched_passwords(self):
        self.client.post("/api/forgot-password/", {"email": self.user_email})
        otp_record = PasswordResetOTP.objects.get(user=self.user)
        
        response = self.client.post("/api/reset-password/", {
            "email": self.user_email,
            "otp": otp_record.otp,
            "new_password": "newpassword123",
            "new_password_confirm": "mismatched123"
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_reset_password_invalid_otp(self):
        self.client.post("/api/forgot-password/", {"email": self.user_email})
        
        response = self.client.post("/api/reset-password/", {
            "email": self.user_email,
            "otp": "000000", # wrong OTP
            "new_password": "newpassword123",
            "new_password_confirm": "newpassword123"
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_with_valid_email(self):
        response = self.client.post("/api/login/", {
            "username": self.user_email,
            "password": "oldpassword123"
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)

    def test_login_with_invalid_email_format(self):
        response = self.client.post("/api/login/", {
            "username": "invalid-email@",
            "password": "oldpassword123"
        })
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("Please enter a valid email address", str(response.data))
