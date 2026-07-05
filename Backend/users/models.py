from django.contrib.auth.models import AbstractUser
from django.db import models

class CustomUser(AbstractUser):
    ROLE_CHOICES = [
        ("citizen", "Citizen"),
        ("admin", "Municipality Admin"),
        ("worker", "Worker"),
       
    ]

    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="citizen")
    phone=models.CharField(max_length=10, blank=True, null=True)
    points=models.IntegerField(default=0)
    badge=models.CharField(max_length=50, default="None")
    def __str__(self):
        return f"{self.username} ({self.role})"