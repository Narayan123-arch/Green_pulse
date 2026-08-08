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


from django.core.validators import validate_email
from django.core.exceptions import ValidationError as DjangoValidationError


class EmailOrUsernameTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Custom SimpleJWT serializer to accept either username or email as the credential,
    with email format validation.
    """
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields[self.username_field] = serializers.CharField(required=False, write_only=True)
        self.fields['email'] = serializers.CharField(required=False, write_only=True)

    def validate(self, attrs):
        username_or_email = attrs.get(self.username_field) or attrs.get('email')

        if not username_or_email:
            raise serializers.ValidationError(
                "Either username or email is required."
            )

        # Validate email format if input contains '@' or email field is provided
        if '@' in username_or_email or attrs.get('email'):
            try:
                validate_email(username_or_email)
            except DjangoValidationError:
                raise serializers.ValidationError({
                    "detail": "Please enter a valid email address."
                })

        if attrs.get('email') and not attrs.get(self.username_field):
            attrs[self.username_field] = attrs['email']
            attrs.pop('email', None)

        return super().validate(attrs)