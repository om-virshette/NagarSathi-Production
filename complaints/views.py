from django.core.exceptions import ObjectDoesNotExist, ValidationError as DjangoValidationError
from .utils import validate_uploaded_image
from django.db import transaction
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework import generics, permissions, status
from rest_framework.exceptions import NotFound, PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
from .models import Complaint, ResolutionRecord
from .serializers import ResolutionRecordSerializer
from .models import Complaint, AssignmentHistory
from .serializers import (
    ComplaintSerializer,
    ComplaintAssignSerializer,
    AssignmentHistorySerializer,
    ResolutionRecordSerializer,
)
from departments.models import WorkerProfile

# ==========================================================
# COMMON QUERYSET: FILTER COMPLAINTS BASED ON USER ROLE
# ==========================================================

def get_complaint_queryset(user):
    """
    ADMIN   -> Can view all complaints.
    CITIZEN -> Can view only their own complaints.
    WORKER  -> Can view only complaints assigned to them.
    STAFF   -> Can view complaints belonging to their department.
    """

    queryset = Complaint.objects.select_related(
        "citizen",
        "department",
        "assigned_worker__user",
        "assigned_worker__department",
    )

    if (
        not user
        or not user.is_authenticated
        or not user.is_active
    ):
        return queryset.none()

    # Administrator: all complaints
    if user.role == "ADMIN":
        return queryset

    # Citizen: their own complaints
    if user.role == "CITIZEN":
        return queryset.filter(citizen=user)

    # Worker: complaints assigned to their worker profile
    if user.role == "WORKER":
        return queryset.filter(
            assigned_worker__user=user
        )

    # Staff: complaints belonging to their department
    if user.role == "STAFF":
        try:
            staff_profile = user.staff_profile
        except ObjectDoesNotExist:
            return queryset.none()

        return queryset.filter(
            department_id=staff_profile.department_id
        )

    # Unknown role: no access
    return queryset.none()


# ==========================================================
# CHECK WHETHER USER CAN MANAGE A COMPLAINT ASSIGNMENT
# ==========================================================

def can_manage_assignment(
    user,
    complaint,
    target_department_id=None,
):
    """
    ADMIN -> Can assign complaints across departments.
    STAFF -> Can manage assignments only within their department.
    """

    if user.role == "ADMIN":
        return True

    if user.role != "STAFF":
        return False

    try:
        staff_profile = user.staff_profile
    except ObjectDoesNotExist:
        return False

    department_id = (
        target_department_id
        if target_department_id is not None
        else complaint.department_id
    )

    return (
        complaint.department_id == staff_profile.department_id
        and department_id == staff_profile.department_id
    )


# ==========================================================
# LIST AND CREATE COMPLAINTS
# ==========================================================

class ComplaintListCreateView(generics.ListCreateAPIView):
    serializer_class = ComplaintSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return get_complaint_queryset(
            self.request.user
        )

    def create(self, request, *args, **kwargs):
        if request.user.role != "CITIZEN":
            raise PermissionDenied(
                "Only citizens can submit complaints."
            )

        return super().create(request, *args, **kwargs)


# ==========================================================
# COMPLAINT DETAILS
# ==========================================================

class ComplaintDetailView(generics.RetrieveAPIView):
    serializer_class = ComplaintSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return get_complaint_queryset(
            self.request.user
        )


# ==========================================================
# ASSIGN DEPARTMENT AND WORKER TO A COMPLAINT
# ==========================================================

class ComplaintAssignView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        user = request.user

        if user.role not in ("ADMIN", "STAFF"):
            raise PermissionDenied(
                "Only administrators or authorized department staff "
                "can assign complaints."
            )

        with transaction.atomic():
            try:
                complaint = (
                    Complaint.objects
                    .select_for_update()
                    .get(pk=pk)
                )
            except Complaint.DoesNotExist:
                raise NotFound("Complaint not found.")

            # Staff may only manage complaints in their department.
            if user.role == "STAFF":
                try:
                    staff_profile = user.staff_profile
                except ObjectDoesNotExist:
                    raise PermissionDenied(
                        "Your staff department profile was not found."
                    )

                if (
                    complaint.department_id
                    != staff_profile.department_id
                ):
                    raise PermissionDenied(
                        "You can manage complaints only in your department."
                    )

            serializer = ComplaintAssignSerializer(
                complaint,
                data=request.data,
                partial=True,
            )

            serializer.is_valid(raise_exception=True)

            target_department = (
                serializer.validated_data.get(
                    "department",
                    complaint.department,
                )
            )

            target_department_id = (
                target_department.id
                if target_department
                else None
            )

            if not can_manage_assignment(
                user,
                complaint,
                target_department_id,
            ):
                raise PermissionDenied(
                    "You cannot assign complaints outside your department."
                )

            old_department_id = complaint.department_id
            old_worker_id = complaint.assigned_worker_id

            updated_complaint = serializer.save()

            assignment_changed = (
                old_department_id
                != updated_complaint.department_id
                or old_worker_id
                != updated_complaint.assigned_worker_id
            )

            # A complaint with an assigned worker becomes in progress.
            if updated_complaint.assigned_worker:
                updated_complaint.status = (
                    Complaint.Status.IN_PROGRESS
                )
                updated_complaint.resolved_at = None

                updated_complaint.save(
                    update_fields=[
                        "status",
                        "resolved_at",
                        "updated_at",
                    ]
                )

                # Record assignment history when assignment changes.
                if assignment_changed:
                    AssignmentHistory.objects.create(
                        complaint=updated_complaint,
                        worker=updated_complaint.assigned_worker,
                        department=updated_complaint.department,
                        assigned_by=user,
                        remarks=request.data.get(
                            "remarks",
                            "",
                        ),
                    )

        output = ComplaintSerializer(
            updated_complaint,
            context={"request": request},
        )

        return Response(
            output.data,
            status=status.HTTP_200_OK,
        )


# ==========================================================
# COMPLAINT ASSIGNMENT HISTORY
# ==========================================================

class ComplaintHistoryView(generics.ListAPIView):
    serializer_class = AssignmentHistorySerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        complaint = (
            get_complaint_queryset(
                self.request.user
            )
            .filter(
                pk=self.kwargs["pk"]
            )
            .first()
        )

        if complaint is None:
            raise NotFound(
                "Complaint not found or you do not have permission "
                "to view it."
            )

        return (
            AssignmentHistory.objects
            .filter(complaint=complaint)
            .select_related(
                "worker__user",
                "department",
                "assigned_by",
            )
            .order_by("-assigned_at")
        )


# ==========================================================
# WORKER SUBMITS A COMPLAINT RESOLUTION
# ==========================================================

class ComplaintResolveView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, pk):
        user = request.user

        # Only workers can submit a resolution.
        if getattr(user, "role", None) != "WORKER":
            return Response(
                {"detail": "Only assigned workers can resolve complaints."},
                status=status.HTTP_403_FORBIDDEN,
            )

        # Find the worker profile associated with the logged-in user.
        try:
            worker = WorkerProfile.objects.get(user=user)
        except WorkerProfile.DoesNotExist:
            return Response(
        {"detail": "Worker profile not found for this account."},
        status=status.HTTP_404_NOT_FOUND,
    )

        # Find the complaint.
        try:
            complaint = Complaint.objects.get(pk=pk)
        except Complaint.DoesNotExist:
            return Response(
                {"detail": "Complaint not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Only the assigned worker can submit the resolution.
        if complaint.assigned_worker_id != worker.id:
            return Response(
                {
                    "detail": (
                        "You can resolve only complaints assigned to you."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        if complaint.status in ["RESOLVED", "REJECTED"]:
            return Response(
                {"detail": "This complaint cannot be resolved in its current status."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        notes = request.data.get("notes", "").strip()
        evidence_image = request.FILES.get("evidence_image")

        if not notes:
            return Response(
                {"notes": ["Please enter resolution notes."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not evidence_image:
            return Response(
                {
                    "evidence_image": [
                        "Please upload a photo of the completed work."
                    ]
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_uploaded_image(evidence_image)
        except DjangoValidationError as exc:
            return Response(
                {"evidence_image": exc.messages},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            # Save the resolution record and its uploaded photo.
            resolution = ResolutionRecord.objects.create(
                complaint=complaint,
                worker=worker,
                notes=notes,
                evidence_image=evidence_image,
            )

            # Update complaint status.
            complaint.status = "RESOLVED"
            complaint.resolved_at = timezone.now()
            complaint.save(
                update_fields=["status", "resolved_at", "updated_at"]
            )

        serializer = ResolutionRecordSerializer(
            resolution,
            context={"request": request},
        )

        return Response(
            {
                "message": "Complaint resolved successfully.",
                "resolution": serializer.data,
                "complaint_id": complaint.id,
                "status": complaint.status,
            },
            status=status.HTTP_201_CREATED,
        )