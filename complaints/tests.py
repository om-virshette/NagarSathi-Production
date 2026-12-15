from io import BytesIO, StringIO

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import override_settings
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from complaints.models import Complaint
from departments.models import Department, WorkerProfile

User = get_user_model()


def _test_image(name="test.jpg"):
    buf = BytesIO()
    Image.new("RGB", (64, 64), color=(180, 90, 40)).save(buf, format="JPEG")
    buf.seek(0)
    return SimpleUploadedFile(name, buf.read(), content_type="image/jpeg")


class NagarSathiDeploymentTests(APITestCase):
    def setUp(self):
        self.dept = Department.objects.create(name="Roads")
        self.citizen = User.objects.create_user(
            username="citizen_t",
            email="c@example.com",
            password="Password123!",
            role=User.Role.CITIZEN,
        )
        self.admin = User.objects.create_user(
            username="admin_t",
            email="a@example.com",
            password="Password123!",
            role=User.Role.ADMIN,
            is_staff=True,
            is_superuser=True,
        )
        self.worker_user = User.objects.create_user(
            username="worker_t",
            email="w@example.com",
            password="Password123!",
            role=User.Role.WORKER,
        )
        self.worker = WorkerProfile.objects.create(
            user=self.worker_user,
            department=self.dept,
            employee_id="EMP-T-1",
        )

    @override_settings(
        SECURE_SSL_REDIRECT=True,
        SECURE_REDIRECT_EXEMPT=[r"^api/health/?$", r"^health/?$", r"^api/ready/?$", r"^api/health/db/?$"],
    )
    def test_health_and_readiness_endpoints(self):
        import sys

        with self.assertNumQueries(0):
            res = self.client.get(reverse("health-check"))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["status"], "ok")
        self.assertNotIn("database", res.data)

        ready_res = self.client.get(reverse("readiness-check"))
        self.assertEqual(ready_res.status_code, status.HTTP_200_OK)
        self.assertEqual(ready_res.data["database"], "ok")
        self.assertIn("ai_model", ready_res.data)
        self.assertNotIn("torch", sys.modules)
        self.assertNotIn("ultralytics", sys.modules)

    def test_complaint_workflow_and_ai_fallback(self):
        self.client.force_authenticate(user=self.citizen)
        analyze_res = self.client.post(
            reverse("complaint-analyze"),
            {"image": _test_image()},
            format="multipart",
        )
        self.assertEqual(analyze_res.status_code, status.HTTP_200_OK)
        self.assertFalse(analyze_res.data["available"])

        create_res = self.client.post(
            reverse("complaint-list-create"),
            {
                "title": "Pothole on Main St",
                "description": "Deep road damage",
                "category": Complaint.Category.ROAD,
                "area": "Main St",
                "image": _test_image(),
            },
            format="multipart",
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        cid = create_res.data["id"]

        self.client.force_authenticate(user=self.admin)
        assign_res = self.client.patch(
            reverse("complaint-assign", args=[cid]),
            {"department": self.dept.id, "assigned_worker": self.worker.id},
            format="json",
        )
        self.assertEqual(assign_res.status_code, status.HTTP_200_OK)
        self.assertEqual(assign_res.data["status"], Complaint.Status.IN_PROGRESS)

        self.client.force_authenticate(user=self.worker_user)
        resolve_res = self.client.post(
            reverse("complaint-resolve", args=[cid]),
            {"notes": "Patched asphalt", "evidence_image": _test_image("fixed.jpg")},
            format="multipart",
        )
        self.assertEqual(resolve_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resolve_res.data["status"], Complaint.Status.RESOLVED)

    def test_invalid_image_rejected(self):
        self.client.force_authenticate(user=self.citizen)
        bad_file = SimpleUploadedFile("bad.txt", b"not-image", content_type="image/jpeg")
        res = self.client.post(
            reverse("complaint-analyze"),
            {"image": bad_file},
            format="multipart",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_seed_demo_is_idempotent(self):
        out = StringIO()
        call_command("seed_demo", stdout=out)
        self.assertEqual(Complaint.objects.count(), 3)
        call_command("seed_demo", stdout=out)
        self.assertEqual(Complaint.objects.count(), 3)
