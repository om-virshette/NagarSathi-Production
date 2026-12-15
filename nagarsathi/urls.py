from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from .views import HealthCheckView, ReadinessCheckView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("health/", HealthCheckView.as_view(), name="health-check-root"),
    path("api/health/", HealthCheckView.as_view(), name="health-check"),
    path("api/health/db/", ReadinessCheckView.as_view(), name="health-check-db"),
    path("api/ready/", ReadinessCheckView.as_view(), name="readiness-check"),
    path("api/accounts/", include("accounts.urls")),
    path("api/", include("departments.urls")),
    path("api/", include("complaints.urls")),
]

if settings.DEBUG and not getattr(settings, "USE_CLOUDINARY", False):
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
