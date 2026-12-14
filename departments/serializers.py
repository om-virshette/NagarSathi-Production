
from rest_framework import serializers
from .models import Department, WorkerProfile,DepartmentStaffProfile
from django.contrib.auth import get_user_model
from django.db import transaction

User = get_user_model()


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = ["id", "name", "description", "is_active", "created_at"]
        read_only_fields = ["id", "created_at"]


class WorkerSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    full_name = serializers.SerializerMethodField()
    department_name = serializers.CharField(
        source="department.name", read_only=True
    )

    class Meta:
        model = WorkerProfile
        fields = [
            "id",
            "username",
            "full_name",
            "department",
            "department_name",
            "employee_id",
            "is_available",
        ]

    def get_full_name(self, obj):
        return obj.user.get_full_name() or obj.user.username



class WorkerCreateSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(
        max_length=150, required=False, default=""
    )
    last_name = serializers.CharField(
        max_length=150, required=False, default=""
    )
    email = serializers.EmailField(required=False, allow_blank=True)
    phone = serializers.CharField(
        max_length=15, required=False, allow_blank=True
    )
    department = serializers.PrimaryKeyRelatedField(
        queryset=Department.objects.filter(is_active=True)
    )
    employee_id = serializers.CharField(max_length=50)

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError(
                "Username already exists."
            )
        return value

    def validate_employee_id(self, value):
        if WorkerProfile.objects.filter(employee_id=value).exists():
            raise serializers.ValidationError(
                "Employee ID already exists."
            )
        return value

    def validate_department(self, department):
        request = self.context.get("request")

        if request is None or not request.user.is_authenticated:
            raise serializers.ValidationError(
                "Authentication is required."
            )

        user = request.user

        # Admin can create workers in any active department.
        if user.role == "ADMIN":
            return department

        # Staff can create workers only in their own department.
        if user.role == "STAFF":
            try:
                staff_profile = user.staff_profile
            except DepartmentStaffProfile.DoesNotExist:
                raise serializers.ValidationError(
                    "Your staff department profile was not found."
                )

            if staff_profile.department_id != department.id:
                raise serializers.ValidationError(
                    "You can create workers only in your assigned department."
                )

            return department

        raise serializers.ValidationError(
            "You are not allowed to create workers."
        )

    @transaction.atomic
    def create(self, validated_data):
        department = validated_data.pop("department")
        password = validated_data.pop("password")
        employee_id = validated_data.pop("employee_id")

        user_fields = {
            "username": validated_data.pop("username"),
            "first_name": validated_data.pop("first_name", ""),
            "last_name": validated_data.pop("last_name", ""),
            "email": validated_data.pop("email", ""),
            "phone": validated_data.pop("phone", ""),
        }

        user = User.objects.create_user(
            **user_fields,
            password=password,
            role=User.Role.WORKER,
        )

        return WorkerProfile.objects.create(
            user=user,
            department=department,
            employee_id=employee_id,
        )
class StaffCreateSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(
        write_only=True,
        min_length=8,
    )
    first_name = serializers.CharField(
        max_length=150,
        required=False,
        default="",
    )
    last_name = serializers.CharField(
        max_length=150,
        required=False,
        default="",
    )
    email = serializers.EmailField(
        required=False,
        allow_blank=True,
        default="",
    )
    phone = serializers.CharField(
        max_length=15,
        required=False,
        allow_blank=True,
        default="",
    )
    department = serializers.PrimaryKeyRelatedField(
        queryset=Department.objects.filter(is_active=True)
    )
    employee_id = serializers.CharField(max_length=50)

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError(
                "This username already exists."
            )
        return value

    def validate_employee_id(self, value):
        if DepartmentStaffProfile.objects.filter(
            employee_id=value
        ).exists():
            raise serializers.ValidationError(
                "This staff employee ID already exists."
            )
        if WorkerProfile.objects.filter(employee_id=value).exists():
            raise serializers.ValidationError(
                "This employee ID is already used by a worker."
            )
        return value

    @transaction.atomic
    def create(self, validated_data):
        department = validated_data.pop("department")
        password = validated_data.pop("password")
        employee_id = validated_data.pop("employee_id")

        user = User.objects.create_user(
            **validated_data,
            password=password,
            role=User.Role.STAFF,
        )

        return DepartmentStaffProfile.objects.create(
            user=user,
            department=department,
            employee_id=employee_id,
        )


class StaffSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        source="user.username",
        read_only=True,
    )
    full_name = serializers.SerializerMethodField()
    department_name = serializers.CharField(
        source="department.name",
        read_only=True,
    )

    class Meta:
        model = DepartmentStaffProfile
        fields = [
            "id",
            "username",
            "full_name",
            "department",
            "department_name",
            "employee_id",
        ]

    def get_full_name(self, obj):
        return obj.user.get_full_name() or obj.user.username