# pyrefly: ignore [missing-import]
from rest_framework import serializers
# pyrefly: ignore [missing-import]
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

User = get_user_model()

class RegisterSerializer(serializers.ModelSerializer):

    password = serializers.CharField(
        write_only=True,
        min_length=6
    )
    password2 = serializers.CharField(
        write_only=True,
        min_length=6
    )

    class Meta:
        model  = User
        fields = [
            "username",
            "email",
            "password",
            "password2",
            "role"  # role is always citizen, but we still need to accept it
        ]
        extra_kwargs = {
            "email": {"required": True}
        }

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError(
                "Email already registered"
            )
        return value

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError(
                "Username already taken"
            )
        return value

    def validate(self, data):
        if data["password"] != data["password2"]:
            raise serializers.ValidationError({
                "password": "Passwords do not match"
            })
        return data

    def create(self, validated_data):
        validated_data.pop("password2")

      
        user = User.objects.create_user(
            username = validated_data["username"],
            email    = validated_data["email"],
            password = validated_data["password"],
            role     = "citizen"   # hardcoded always
        )
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model  = User
        fields = [
            "id", "username",
            "email", "role",
            "points", "badge"
        ]
        read_only_fields = [
            "id", "role",      # citizen cannot change own role
            "points", "badge"  # only system changes these
        ]

# class ForgotPasswordSerializer(serializers.Serializer):
#     email=serializers.EmailField


class EmailOrUsernameTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Custom SimpleJWT serializer to accept either username or email as the credential.
    """
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields[self.username_field] = serializers.CharField(required=False, write_only=True)
        self.fields['email'] = serializers.CharField(required=False, write_only=True)

    def validate(self, attrs):
        username = attrs.get(self.username_field)
        email = attrs.get('email')

        if email and not username:
            attrs[self.username_field] = email
            attrs.pop('email', None)
        elif not username and not email:
            raise serializers.ValidationError(
                "Either username or email is required."
            )

        return super().validate(attrs)