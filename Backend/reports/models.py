# reports/models.py
from django.db import models
from django.conf import settings

class WasteReport(models.Model):

    STATUS_CHOICES = [
        ("reported",     "Reported"),
        ("acknowledged", "Acknowledged"),
        ("in_progress",  "In Progress"),
        ("resolved",     "Resolved"),
    ]

    WASTE_TYPES = [
        ("BIODEGRADABLE", "Biodegradable"),
        ("CARDBOARD",     "Cardboard"),
        ("GLASS",         "Glass"),
        ("METAL",         "Metal"),
        ("PAPER",         "Paper"),
        ("PLASTIC",       "Plastic"),
        ("UNKNOWN",       "Unknown"),
    ]

    CATEGORY_CHOICES = [
        ("recyclable",   "Recyclable"),
        ("disposable",   "Disposable"),
        ("irrecyclable", "Irrecyclable"),
    ]

    # Who reported
    citizen = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete    = models.CASCADE,
        related_name = "reports"
    )

    # Photo stored in Cloudinary
    photo_url = models.URLField(max_length=500)

    # GPS Location
    latitude  = models.FloatField()
    longitude = models.FloatField()

    # AI Classification result
    waste_type   = models.CharField(
                   max_length=20,
                   choices=WASTE_TYPES,
                   default="UNKNOWN"
                   )
    category     = models.CharField(
                   max_length=20,
                   choices=CATEGORY_CHOICES,
                   default="irrecyclable"
                   )
    confidence   = models.FloatField(default=0)
    needs_review = models.BooleanField(default=False)

    # Report info
    description   = models.TextField(blank=True)
    status        = models.CharField(
                    max_length=20,
                    choices=STATUS_CHOICES,
                    default="reported"
                    )
    confirmations = models.IntegerField(default=1)

    # Timestamps
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Report #{self.id} — {self.waste_type} — {self.status}"

    class Meta:
        ordering = ["-confirmations", "-created_at"]