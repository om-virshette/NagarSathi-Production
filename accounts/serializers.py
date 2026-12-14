
from django.contrib.auth import get_user_model
from django.db import transaction

from rest_framework import serializers

from departments.models import (
    Department,
    DepartmentStaffProfile,
)

User = get_user_model()


# =========================================================
# CITIZEN REGISTRATION
# =========================================================

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        min_length=8,
        style={"input_type": "password"},
    )

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "email",
            "phone",
            "password",
        ]
        read_only_fields = ["id"]

    def validate_username(self, value):
        if User.objects.filter(username__iexact=value.strip()).exists():
            raise serializers.ValidationError(
                "This username already exists. Please choose another username."
            )
        return value.strip()

    def validate_email(self, value):
        email = value.strip().lower()

        if email and User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                "This email address already exists. Please use another email."
            )

        return email

    def validate_phone(self, value):
        phone = value.strip()

        if not phone:
            return phone

        if User.objects.filter(phone=phone).exists():
            raise serializers.ValidationError(
                "This phone number is already registered. Please use another phone number."
            )

        # Also compare numbers after removing common formatting characters.
        normalized_phone = "".join(
            character for character in phone if character.isdigit()
        )

        for existing_phone in User.objects.exclude(
            phone__isnull=True
        ).exclude(phone="").values_list("phone", flat=True):
            existing_normalized = "".join(
                character
                for character in existing_phone
                if character.isdigit()
            )

            if normalized_phone == existing_normalized:
                raise serializers.ValidationError(
                    "This phone number is already registered. Please use another phone number."
                )

        return phone

    def create(self, validated_data):
        # Public registration must always create a CITIZEN with hashed password.
        validated_data["role"] = User.Role.CITIZEN

        return User.objects.create_user(**validated_data)

# =========================================================
# CURRENT USER PROFILE
# =========================================================

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "email",
            "phone",
            "address",
            "role",
        ]
        read_only_fields = [
            "id",
            "username",
            "role",
        ]


# =========================================================
# ADMIN: STAFF LIST AND STAFF CREATION
# =========================================================

class AdminStaffSerializer(serializers.ModelSerializer):
    department = serializers.PrimaryKeyRelatedField(
        queryset=Department.objects.filter(is_active=True),
        write_only=True,
        required=True,
    )

    department_name = serializers.SerializerMethodField()

    employee_id = serializers.CharField(
        write_only=True,
        required=True,
        max_length=50,
    )

    password = serializers.CharField(
        write_only=True,
        min_length=8,
        required=True,
        style={"input_type": "password"},
    )

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "email",
            "phone",
            "role",
            "is_active",
            "password",
            "department",
            "department_name",
            "employee_id",
        ]
        read_only_fields = [
            "id",
            "role",
            "is_active",
        ]

    def get_department_name(self, obj):
        profile = getattr(obj, "staff_profile", None)

        if profile and profile.department:
            return profile.department.name

        return None

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError(
                "This username is already in use."
            )

        return value

    def validate_employee_id(self, value):
        if DepartmentStaffProfile.objects.filter(
            employee_id=value
        ).exists():
            raise serializers.ValidationError(
                "This employee ID is already in use."
            )

        return value

    @transaction.atomic
    def create(self, validated_data):
        department = validated_data.pop("department")
        employee_id = validated_data.pop("employee_id")
        password = validated_data.pop("password")

        # Never trust a role submitted by the frontend.
        validated_data.pop("role", None)
        validated_data.pop("is_active", None)

        user = User.objects.create_user(
            password=password,
            role=User.Role.STAFF,
            is_active=True,
            **validated_data,
        )

        DepartmentStaffProfile.objects.create(
            user=user,
            department=department,
            employee_id=employee_id,
        )

        return user


# =========================================================
# ADMIN: UPDATE STAFF DETAILS OR ACCOUNT STATUS
# =========================================================

class AdminStaffUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "first_name",
            "last_name",
            "email",
            "phone",
            "is_active",
        ]

    def validate_is_active(self, value):
        # Prevent accidentally disabling the currently logged-in
        # administrator through a staff update request.
        request = self.context.get("request")

        if (
            request
            and request.user.is_authenticated
            and self.instance
            and self.instance.pk == request.user.pk
        ):
            raise serializers.ValidationError(
                "You cannot change your own account status here."
            )

        return value
