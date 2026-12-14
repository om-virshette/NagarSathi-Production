
from django.urls import path
from rest_framework_simplejwt.views import (
    TokenObtainPairView,
    TokenRefreshView,
)

from .views import (
    RegisterView,
    MeView,
    AdminStaffListCreateView,
    AdminStaffDetailView,
)

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", TokenObtainPairView.as_view(), name="login"),
    path("refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("me/", MeView.as_view(), name="me"),

    # Admin staff management
    path(
        "staff/",
        AdminStaffListCreateView.as_view(),
        name="admin-staff-list-create",
    ),
    path(
        "staff/<int:pk>/",
        AdminStaffDetailView.as_view(),
        name="admin-staff-detail",
    ),
]
