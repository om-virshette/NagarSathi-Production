from django.urls import path
from .views import (
    DepartmentListCreateView,
    DepartmentDetailView,
    WorkerListCreateView,
    WorkerDetailView,StaffListCreateView, StaffDetailView,
)

urlpatterns = [
    path("departments/", DepartmentListCreateView.as_view(), name="department-list"),
    path("departments/<int:pk>/", DepartmentDetailView.as_view(), name="department-detail"),
    path("workers/", WorkerListCreateView.as_view(), name="worker-list"),
    path("workers/<int:pk>/", WorkerDetailView.as_view(), name="worker-detail"),
    path("staff/", StaffListCreateView.as_view(), name="staff-list"),
    path("staff/<int:pk>/", StaffDetailView.as_view(), name="staff-detail"),
]

