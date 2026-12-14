from django.urls import path

from .ai_views import ComplaintAnalyzeView
from .views import (
    ComplaintAssignView,
    ComplaintDetailView,
    ComplaintHistoryView,
    ComplaintListCreateView,
    ComplaintResolveView,
)

urlpatterns = [
    path(
        "complaints/",
        ComplaintListCreateView.as_view(),
        name="complaint-list-create",
    ),
    path(
        "complaints/analyze/",
        ComplaintAnalyzeView.as_view(),
        name="complaint-analyze",
    ),
    path(
        "complaints/<int:pk>/",
        ComplaintDetailView.as_view(),
        name="complaint-detail",
    ),
    path(
        "complaints/<int:pk>/assign/",
        ComplaintAssignView.as_view(),
        name="complaint-assign",
    ),
    path(
        "complaints/<int:pk>/history/",
        ComplaintHistoryView.as_view(),
        name="complaint-history",
    ),
    path(
        "complaints/<int:pk>/resolve/",
        ComplaintResolveView.as_view(),
        name="complaint-resolve",
    ),
]
