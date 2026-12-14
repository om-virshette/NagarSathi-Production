from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .ai_detection import analyze_complaint_image
from .utils import extract_gps_from_image, validate_uploaded_image


class ComplaintAnalyzeView(APIView):
    """Analyze an uploaded complaint image with YOLO11 CPU inference when available."""

    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        image = request.FILES.get("image")
        if image is None:
            return Response(
                {"detail": "An image file is required for analysis."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_uploaded_image(image)
        except DjangoValidationError as exc:
            return Response(
                {"detail": exc.messages[0]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        exif_lat, exif_lon = extract_gps_from_image(image)
        result = analyze_complaint_image(image)
        result["latitude"] = str(exif_lat) if exif_lat is not None else None
        result["longitude"] = str(exif_lon) if exif_lon is not None else None
        return Response(result, status=status.HTTP_200_OK)
