# reports/urls.py
from django.urls import path
from .views import (
    submit_report,
    my_reports,
    all_reports,
    heatmap_data,
    update_status,
    flagged_reports,
)

urlpatterns = [
    path("submit/",           submit_report,   name="submit-report"),
    path("my-reports/",       my_reports,      name="my-reports"),
    path("all/",              all_reports,     name="all-reports"),
    path("heatmap/",          heatmap_data,    name="heatmap-data"),
    path("flagged/",          flagged_reports, name="flagged-reports"),
    path("update-status/<int:report_id>/", update_status, name="update-status"),
]