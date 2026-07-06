from django.contrib.auth.models import AbstractUser
from django.db import models

class CustomUser(AbstractUser):

    ROLE_CHOICES = [
        ("citizen", "Citizen"),
        ("admin",   "Municipality Admin"),
    ]

    role   = models.CharField(
             max_length=20,
             choices=ROLE_CHOICES,
             default="citizen"    # always citizen by default
             )
    points = models.IntegerField(default=0)
    badge  = models.CharField(max_length=20, default="none")

    def update_badge(self):
        if self.points >= 2000:
            self.badge = "city_hero"
        elif self.points >= 1000:
            self.badge = "gold"
        elif self.points >= 500:
            self.badge = "silver"
        elif self.points >= 100:
            self.badge = "bronze"
        else:
            self.badge = "none"
        self.save()

    def __str__(self):
        return f"{self.username} ({self.role})"


import random
from django.utils import timezone
from datetime import timedelta

class PasswordResetOTP(models.Model):
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name="otps")
    otp = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)
    is_used = models.BooleanField(default=False)

    def is_valid(self):
        return not self.is_used and (timezone.now() - self.created_at) < timedelta(minutes=10)

    @classmethod
    def generate_otp(cls, user):
        cls.objects.filter(user=user, is_used=False).update(is_used=True)
        code = f"{random.randint(100000, 999999)}"
        return cls.objects.create(user=user, otp=code)

    def __str__(self):
        return f"OTP for {self.user.email}: {self.otp}"