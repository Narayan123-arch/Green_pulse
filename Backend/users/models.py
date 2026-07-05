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