from django.db import models
from django.contrib.auth.models import AbstractUser


class User(AbstractUser):

    class Role(models.TextChoices):
        CITIZEN = "CITIZEN", "Citizen"
        WORKER = "WORKER", "Worker"
        STAFF = "STAFF", "Department Staff"
        ADMIN = "ADMIN", "Administrator"

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.CITIZEN,
    )

    phone = models.CharField(
        max_length=15,
        blank=True,
    )

    address = models.TextField(
        blank=True,
        default="",
    )

    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.username} ({self.role})"