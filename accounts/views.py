
from django.contrib.auth import get_user_model
from rest_framework import generics, permissions
from rest_framework.exceptions import ValidationError
from rest_framework_simplejwt.views import TokenObtainPairView

from departments.models import DepartmentStaffProfile
from .serializers import (
    RegisterSerializer,
    UserSerializer,
    AdminStaffSerializer,
    AdminStaffUpdateSerializer,
)

User = get_user_model()


class IsAdminUser(permissions.BasePermission):
    """Allow access only to authenticated administrators."""

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == "ADMIN"
        )


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class LoginView(TokenObtainPairView):
    permission_classes = [permissions.AllowAny]


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        return self.request.user


class AdminStaffListCreateView(generics.ListCreateAPIView):
    """Administrators can list and create department staff."""

    permission_classes = [IsAdminUser]
    serializer_class = AdminStaffSerializer

    def get_queryset(self):
        return User.objects.filter(
            role="STAFF"
        ).select_related(
            "staff_profile__department"
        ).order_by("id")

    def perform_create(self, serializer):
        employee_id = serializer.validated_data.get("employee_id")

        if DepartmentStaffProfile.objects.filter(
            employee_id=employee_id
        ).exists():
            raise ValidationError({
                "employee_id": "This employee ID already exists."
            })

        serializer.save()



class AdminStaffDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAdminUser]
    serializer_class = AdminStaffUpdateSerializer
    http_method_names = ["get", "patch", "delete", "head", "options"]

    def get_queryset(self):
        return User.objects.filter(role="STAFF")


    def get_queryset(self):
        return User.objects.filter(role="STAFF")
