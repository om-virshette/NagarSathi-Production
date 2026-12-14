from django.contrib import admin
from django.utils.html import format_html

from .models import Complaint, ResolutionRecord


class ResolutionRecordInline(admin.TabularInline):
    model = ResolutionRecord
    extra = 0
    fields = (
        "worker",
        "notes",
        "evidence_image",
        "resolution_image_link",
        "submitted_at",
    )
    readonly_fields = (
        "resolution_image_link",
        "submitted_at",
    )

    def resolution_image_link(self, obj):
        if obj and obj.evidence_image:
            return format_html(
                '<a href="{}" target="_blank">View Resolution Image</a>',
                obj.evidence_image.url,
            )
        return "No resolution image uploaded"

    resolution_image_link.short_description = "Resolution Image Link"


@admin.register(Complaint)
class ComplaintAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "title",
        "category",
        "status",
        "resolution_image_link",
    )

    list_filter = ("status", "category")
    search_fields = ("title", "description")
    inlines = [ResolutionRecordInline]

    def resolution_image_link(self, obj):
        resolution = (
            ResolutionRecord.objects
            .filter(complaint=obj)
            .order_by("-submitted_at")
            .first()
        )

        if resolution and resolution.evidence_image:
            return format_html(
                '<a href="{}" target="_blank">View Resolution Image</a>',
                resolution.evidence_image.url,
            )

        return "No resolution image"

    resolution_image_link.short_description = "Worker Resolution Image"


@admin.register(ResolutionRecord)
class ResolutionRecordAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "complaint",
        "worker",
        "resolution_image_link",
        "submitted_at",
    )

    search_fields = (
        "complaint__title",
        "worker__username",
        "notes",
    )

    readonly_fields = ("resolution_image_link",)

    def resolution_image_link(self, obj):
        if obj and obj.evidence_image:
            return format_html(
                '<a href="{}" target="_blank">Open Resolution Image</a>',
                obj.evidence_image.url,
            )

        return "No resolution image uploaded"

    resolution_image_link.short_description = "Resolution Image Link"