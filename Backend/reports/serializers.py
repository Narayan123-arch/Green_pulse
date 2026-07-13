# reports/serializers.py
from rest_framework import serializers
from .models import WasteReport

class WasteReportSerializer(serializers.ModelSerializer):
    citizen_name = serializers.CharField(
        source   = "citizen.username",
        read_only= True
    )
    citizen_email = serializers.CharField(
        source   = "citizen.email",
        read_only= True
    )

    class Meta:
        model  = WasteReport
        fields = [
            "id",
            "citizen_name",
            "citizen_email",
            "photo_url",
            "latitude",
            "longitude",
            "waste_type",
            "category",
            "confidence",
            "needs_review",
            "description",
            "status",
            "confirmations",
            "created_at",
            "updated_at",
            "resolved_at"
        ]
        read_only_fields = [
            "id",
            "citizen_name",
            "citizen_email",
            "waste_type",
            "category",
            "confidence",
            "needs_review",
            "confirmations",
            "created_at",
            "updated_at",
            "resolved_at"
        ]