
from django.db import models
from django.conf import settings
from departments.models import Department, WorkerProfile


class Complaint(models.Model):

    class Category(models.TextChoices):
        ROAD = "ROAD", "Road Damage"
        GARBAGE = "GARBAGE", "Garbage"
        STREETLIGHT = "STREETLIGHT", "Street Light"
        WATER = "WATER", "Water Supply"
        DRAINAGE = "DRAINAGE", "Drainage"
        OTHER = "OTHER", "Other"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        IN_PROGRESS = "IN_PROGRESS", "In Progress"
        RESOLVED = "RESOLVED", "Resolved"
        REJECTED = "REJECTED", "Rejected"

    # Citizen who submitted the complaint
    citizen = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="complaints",
    )

    # Complaint information
    title = models.CharField(max_length=200)
    description = models.TextField()

    category = models.CharField(
        max_length=20,
        choices=Category.choices,
        default=Category.OTHER,
    )

    ai_category = models.CharField(max_length=50, blank=True)

    image = models.ImageField(
        upload_to="complaints/",
        blank=True,
        null=True,
    )

    # Complaint location
    latitude = models.DecimalField(
        max_digits=10,
        decimal_places=7,
        null=True,
        blank=True,
    )

    longitude = models.DecimalField(
        max_digits=10,
        decimal_places=7,
        null=True,
        blank=True,
    )

    area = models.CharField(max_length=150, blank=True)

    # Department responsible for the complaint
    department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="complaints",
    )

    # Worker currently assigned to the complaint
    assigned_worker = models.ForeignKey(
        WorkerProfile,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="assigned_complaints",
    )

    # Staff member who reviewed the complaint
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_civic_complaints",
    )

    # Date and time when staff reviewed the complaint
    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    # Staff review remarks
    review_remarks = models.TextField(
        blank=True,
        default="",
    )

    # Current complaint status
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    resolved_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    def __str__(self):
        return f"Complaint #{self.pk}: {self.title}"


class AssignmentHistory(models.Model):
    # Complaint associated with this assignment
    complaint = models.ForeignKey(
        Complaint,
        on_delete=models.CASCADE,
        related_name="assignment_history",
    )

    # Worker assigned
    worker = models.ForeignKey(
        WorkerProfile,
        on_delete=models.PROTECT,
    )

    # Department responsible for this assignment
    department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
    )

    # Staff/admin who made the assignment
    assigned_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="made_assignments",
    )

    remarks = models.TextField(blank=True)

    assigned_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Assignment for complaint #{self.complaint_id}"


class ResolutionRecord(models.Model):
    # Complaint being resolved
    complaint = models.ForeignKey(
        Complaint,
        on_delete=models.CASCADE,
        related_name="resolutions",
    )

    # Worker who submitted the resolution
    worker = models.ForeignKey(
        WorkerProfile,
        on_delete=models.PROTECT,
    )

    # Work performed and resolution details
    notes = models.TextField()

    evidence_image = models.ImageField(
        upload_to="resolutions/",
        blank=True,
        null=True,
    )

    submitted_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Resolution for complaint #{self.complaint_id}"
