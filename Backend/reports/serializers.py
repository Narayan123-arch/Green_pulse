from rest_framework import serializers
from .models import WasteReport

class WasteReportSerializer(serializers.ModelSerializer):

    citizen_name = serializers.CharField(
        source="citizen.username",
        read_only=True
    )

    class Meta:
        model = WasteReport
        fields = [
            "id",
            "citizen_name",
            "photo_url",
            "latitude",
            "longitude",
            "description",
            "status",
            "confirmations",
            "created_at",
        ]