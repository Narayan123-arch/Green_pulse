from django.contrib.auth.models import AbstractUser
from django.db import models

class CustomUser(AbstractUser):
    ROLE_CHOICES = [
        ("citizen", "Citizen"),
        ("admin", "Municipality Admin"),
       
    ]

    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="citizen")