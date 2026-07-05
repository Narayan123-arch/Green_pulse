from rest_framework import serializers
from django.contrib.auth import get_user_model  

User = get_user_model()
class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        min_length=6,
    )
    password2 = serializers.CharField(
        write_only=True,
        min_length=6,
    )

    class Meta:
        model = User
        fields = ["username", "email", "password", "password2", "phone"]

    def validate(self, data):
        if data["password"] != data["password2"]:
            raise serializers.ValidationError({
                "password": "Passwords do not match"
            })
        return data

    def create(self, validated_data):
        validated_data.pop("password2")
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data["email"],
            password=validated_data["password"],
            phone=validated_data["phone"],
            role="citizen"
        )
        return user

class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model=User
        fields=["id","username","email","phone","role","points","badge"]
        read_only_fields=["id","points","badge"]