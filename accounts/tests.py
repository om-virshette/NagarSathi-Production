from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class AccountsAuthFlowTests(APITestCase):
    def test_register_hashes_password_validates_phone_and_logs_in(self):
        register_url = reverse("register")
        login_url = reverse("login")
        me_url = reverse("me")

        payload = {
            "username": "interview_citizen",
            "first_name": "Aarav",
            "last_name": "Patil",
            "email": "Aarav.Patil@Example.com",
            "phone": "+91 98765-43210",
            "password": "StrongPassword123!",
        }
        res = self.client.post(register_url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)

        user = User.objects.get(username="interview_citizen")
        self.assertEqual(user.role, User.Role.CITIZEN)
        self.assertEqual(user.email, "aarav.patil@example.com")
        self.assertTrue(user.check_password("StrongPassword123!"))

        # Duplicate normalized phone should be rejected by RegisterSerializer.validate_phone
        dup_res = self.client.post(
            register_url,
            {
                "username": "another_user",
                "email": "other@example.com",
                "phone": "919876543210",
                "password": "StrongPassword123!",
            },
            format="json",
        )
        self.assertEqual(dup_res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("phone", dup_res.data)

        # Login must succeed with the registered credentials
        login_res = self.client.post(
            login_url,
            {"username": "interview_citizen", "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        self.assertIn("access", login_res.data)
        self.assertIn("refresh", login_res.data)

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}")
        me_res = self.client.get(me_url)
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data["role"], "CITIZEN")
