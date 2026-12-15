import logging

from django.conf import settings
from django.db import connections
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from complaints.ai_detection import get_ai_status

logger = logging.getLogger(__name__)


class HealthCheckView(APIView):
    """Lightweight liveness endpoint for Render health checks (no DB or AI loading)."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        return Response(
            {
                "status": "ok",
                "service": "nagarsathi-backend",
                "storage": "cloudinary"
                if getattr(settings, "USE_CLOUDINARY", False)
                else "local",
            },
            status=status.HTTP_200_OK,
        )


class ReadinessCheckView(APIView):
    """Readiness endpoint verifying PostgreSQL connectivity and AI config without importing torch/YOLO."""

    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request):
        db_ok = True
        try:
            with connections["default"].cursor() as cursor:
                cursor.execute("SELECT 1")
                cursor.fetchone()
        except Exception as exc:
            logger.error("Readiness check DB error: %s", exc)
            db_ok = False

        payload = {
            "status": "ok" if db_ok else "degraded",
            "database": "ok" if db_ok else "error",
            "storage": "cloudinary"
            if getattr(settings, "USE_CLOUDINARY", False)
            else "local",
            "ai_model": get_ai_status(),
        }
        return Response(
            payload,
            status=status.HTTP_200_OK if db_ok else status.HTTP_503_SERVICE_UNAVAILABLE,
        )
