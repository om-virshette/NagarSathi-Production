from django.db import models
from django.conf import settings


class Department(models.Model):
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class WorkerProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="worker_profile",
    )

    department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
        related_name="workers",
    )

    employee_id = models.CharField(
        max_length=50,
        unique=True,
    )

    is_available = models.BooleanField(default=True)

    def __str__(self):
        return (
            self.user.get_full_name()
            or self.user.username
        )


class DepartmentStaffProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="staff_profile",
    )

    department = models.ForeignKey(
        Department,
        on_delete=models.PROTECT,
        related_name="staff_members",
    )

    employee_id = models.CharField(
        max_length=50,
        unique=True,
    )

    def __str__(self):
        return (
            f"{self.user.get_full_name() or self.user.username}"
            f" - {self.department.name}"
        )