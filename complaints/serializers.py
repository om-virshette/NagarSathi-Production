from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from .ai_detection import analyze_complaint_image
from .models import Complaint, AssignmentHistory, ResolutionRecord
from .utils import extract_gps_from_image, validate_uploaded_image


class ComplaintSerializer(serializers.ModelSerializer):

    # Citizen information
    citizen_username = serializers.CharField(
        source="citizen.username",
        read_only=True,
    )

    # Department information
    department_name = serializers.CharField(
        source="department.name",
        read_only=True,
    )

    # Assigned worker's name
    assigned_worker_name = serializers.SerializerMethodField()

    # Staff member who reviewed the complaint
    reviewed_by_username = serializers.CharField(
        source="reviewed_by.username",
        read_only=True,
        allow_null=True,
    )

    reviewed_by_name = serializers.SerializerMethodField()

    # Worker resolution photo
    resolution_image = serializers.SerializerMethodField()

    # Worker resolution notes
    resolution_notes = serializers.SerializerMethodField()

    # Worker who resolved the complaint
    resolution_worker_name = serializers.SerializerMethodField()

    class Meta:
        model = Complaint

        fields = [
            "id",
            "citizen",
            "citizen_username",
            "title",
            "description",
            "category",
            "ai_category",
            "image",
            "resolution_image",
            "resolution_notes",
            "resolution_worker_name",
            "latitude",
            "longitude",
            "area",
            "department",
            "department_name",
            "assigned_worker",
            "assigned_worker_name",
            "reviewed_by",
            "reviewed_by_username",
            "reviewed_by_name",
            "reviewed_at",
            "review_remarks",
            "status",
            "created_at",
            "updated_at",
            "resolved_at",
        ]

        read_only_fields = [
            "id",
            "citizen",
            "citizen_username",
            "ai_category",
            "department",
            "department_name",
            "assigned_worker",
            "assigned_worker_name",
            "reviewed_by",
            "reviewed_by_username",
            "reviewed_by_name",
            "reviewed_at",
            "review_remarks",
            "status",
            "created_at",
            "updated_at",
            "resolved_at",
            "resolution_image",
            "resolution_notes",
            "resolution_worker_name",
        ]

    def get_assigned_worker_name(self, obj):
        if obj.assigned_worker and obj.assigned_worker.user:
            user = obj.assigned_worker.user
            return user.get_full_name() or user.username

        return None

    def get_reviewed_by_name(self, obj):
        if obj.reviewed_by:
            return (
                obj.reviewed_by.get_full_name()
                or obj.reviewed_by.username
            )

        return None

    def get_resolution_record(self, obj):
        """
        Return the latest resolution record for this complaint.

        This assumes ResolutionRecord has a ForeignKey named
        'complaint' and a submitted_at timestamp.
        """
        return (
            ResolutionRecord.objects
            .filter(complaint=obj)
            .order_by("-submitted_at")
            .first()
        )

    def get_resolution_image(self, obj):
        resolution = self.get_resolution_record(obj)

        if resolution and resolution.evidence_image:
            request = self.context.get("request")

            if request:
                return request.build_absolute_uri(
                    resolution.evidence_image.url
                )

            return resolution.evidence_image.url

        return None

    def get_resolution_notes(self, obj):
        resolution = self.get_resolution_record(obj)

        if resolution:
            return resolution.notes

        return None

    def get_resolution_worker_name(self, obj):
        resolution = self.get_resolution_record(obj)

        if resolution and resolution.worker and resolution.worker.user:
            user = resolution.worker.user
            return user.get_full_name() or user.username

        return None

    def validate_image(self, value):
        try:
            return validate_uploaded_image(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.messages)

    def create(self, validated_data):
        request = self.context.get("request")

        if request and request.user.is_authenticated:
            validated_data["citizen"] = request.user

        image = validated_data.get("image")
        if image is not None:
            if validated_data.get("latitude") is None or validated_data.get("longitude") is None:
                exif_lat, exif_lon = extract_gps_from_image(image)
                if validated_data.get("latitude") is None and exif_lat is not None:
                    validated_data["latitude"] = exif_lat
                if validated_data.get("longitude") is None and exif_lon is not None:
                    validated_data["longitude"] = exif_lon

            ai_result = analyze_complaint_image(image)
            if ai_result.get("available") and ai_result.get("category"):
                validated_data["ai_category"] = ai_result["category"]

        return super().create(validated_data)


class ComplaintAssignSerializer(serializers.ModelSerializer):

    class Meta:
        model = Complaint
        fields = ["department", "assigned_worker"]

    def validate(self, attrs):
        department = attrs.get(
            "department",
            self.instance.department if self.instance else None,
        )

        worker = attrs.get(
            "assigned_worker",
            self.instance.assigned_worker if self.instance else None,
        )

        if worker and not department:
            raise serializers.ValidationError({
                "department": (
                    "Select a department before assigning a worker."
                )
            })

        if worker and worker.department_id != department.id:
            raise serializers.ValidationError({
                "assigned_worker": (
                    "The worker must belong to the selected department."
                )
            })

        if worker and not worker.is_available:
            raise serializers.ValidationError({
                "assigned_worker": "This worker is not available."
            })

        return attrs


class AssignmentHistorySerializer(serializers.ModelSerializer):

    worker_name = serializers.SerializerMethodField()

    department_name = serializers.CharField(
        source="department.name",
        read_only=True,
    )

    assigned_by_username = serializers.CharField(
        source="assigned_by.username",
        read_only=True,
    )

    assigned_by_name = serializers.SerializerMethodField()

    class Meta:
        model = AssignmentHistory

        fields = [
            "id",
            "complaint",
            "worker",
            "worker_name",
            "department",
            "department_name",
            "assigned_by",
            "assigned_by_username",
            "assigned_by_name",
            "remarks",
            "assigned_at",
        ]

        read_only_fields = fields

    def get_worker_name(self, obj):
        if obj.worker and obj.worker.user:
            user = obj.worker.user
            return user.get_full_name() or user.username

        return None

    def get_assigned_by_name(self, obj):
        user = obj.assigned_by

        if user:
            return user.get_full_name() or user.username

        return None


class ResolutionRecordSerializer(serializers.ModelSerializer):

    worker_name = serializers.SerializerMethodField()

    class Meta:
        model = ResolutionRecord

        fields = [
            "id",
            "complaint",
            "worker",
            "worker_name",
            "notes",
            "evidence_image",
            "submitted_at",
        ]

        read_only_fields = [
            "id",
            "complaint",
            "worker",
            "worker_name",
            "submitted_at",
        ]

    def get_worker_name(self, obj):
        if obj.worker and obj.worker.user:
            user = obj.worker.user
            return user.get_full_name() or user.username

        return None