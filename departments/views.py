
from rest_framework import generics, permissions
from .models import Department, WorkerProfile, DepartmentStaffProfile
from .serializers import (
    DepartmentSerializer,
    WorkerSerializer,
    WorkerCreateSerializer,
    StaffCreateSerializer,
    StaffSerializer,
)
from .permissions import IsAdministrator, CanManageWorkers


class DepartmentListCreateView(generics.ListCreateAPIView):
    serializer_class = DepartmentSerializer

    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated and user.role == "ADMIN":
            return Department.objects.all()
        return Department.objects.filter(is_active=True)

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdministrator()]
        return [permissions.IsAuthenticated()]


class DepartmentDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [IsAdministrator]


class WorkerListCreateView(generics.ListCreateAPIView):
    queryset = WorkerProfile.objects.select_related(
        "user", "department"
    ).all()

    def get_serializer_class(self):
        if self.request.method == "POST":
            return WorkerCreateSerializer
        return WorkerSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdministrator() | CanManageWorkers()]
        return [permissions.IsAuthenticated()]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        worker = serializer.save()

        response_serializer = WorkerSerializer(
            worker,
            context=self.get_serializer_context()
        )

        from rest_framework.response import Response
        from rest_framework import status

        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED
        )

class WorkerDetailView(generics.RetrieveUpdateAPIView):
    queryset = WorkerProfile.objects.select_related(
        "user", "department"
    ).all()
    serializer_class = WorkerSerializer
    permission_classes = [IsAdministrator]
from rest_framework import generics, permissions, status
from rest_framework.response import Response

from .models import Department, WorkerProfile
from .serializers import (
    DepartmentSerializer,
    WorkerSerializer,
    WorkerCreateSerializer,
)
from .permissions import IsAdministrator


class DepartmentListCreateView(generics.ListCreateAPIView):
    serializer_class = DepartmentSerializer

    def get_queryset(self):
        user = self.request.user

        if user.is_authenticated and user.role == "ADMIN":
            return Department.objects.all()

        return Department.objects.filter(is_active=True)

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdministrator()]

        return [permissions.IsAuthenticated()]


class DepartmentDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [IsAdministrator]


class WorkerListCreateView(generics.ListCreateAPIView):
    queryset = WorkerProfile.objects.select_related(
        "user", "department"
    ).all()

    def get_serializer_class(self):
        if self.request.method == "POST":
            return WorkerCreateSerializer

        return WorkerSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAdministrator()]

        return [permissions.IsAuthenticated()]

    def create(self, request, *args, **kwargs):
        input_serializer = self.get_serializer(data=request.data)
        input_serializer.is_valid(raise_exception=True)

        worker = input_serializer.save()

        output_serializer = WorkerSerializer(
            worker,
            context=self.get_serializer_context()
        )

        return Response(
            output_serializer.data,
            status=status.HTTP_201_CREATED
        )


class WorkerDetailView(generics.RetrieveUpdateAPIView):
    queryset = WorkerProfile.objects.select_related(
        "user", "department"
    ).all()

    serializer_class = WorkerSerializer
    permission_classes = [IsAdministrator]



class StaffListCreateView(generics.ListCreateAPIView):
    queryset = DepartmentStaffProfile.objects.select_related(
        "user", "department"
    ).all()

    def get_serializer_class(self):
        if self.request.method == "POST":
            return StaffCreateSerializer
        return StaffSerializer

    def get_permissions(self):
        return [IsAdministrator()]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        staff_profile = serializer.save()

        # Use the output serializer, not StaffCreateSerializer
        response_serializer = StaffSerializer(
            staff_profile,
            context=self.get_serializer_context()
        )

        from rest_framework.response import Response
        from rest_framework import status

        return Response(
            response_serializer.data,
            status=status.HTTP_201_CREATED
        )


class StaffDetailView(generics.RetrieveAPIView):
    queryset = DepartmentStaffProfile.objects.select_related(
        "user", "department"
    ).all()
    serializer_class = StaffSerializer
    permission_classes = [IsAdministrator]