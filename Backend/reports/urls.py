from django.urls import path
from .views import (
    submit_report,
    my_reports,
    all_reports,
    get_heatmap,
    update_status,
    delete_report
)

urlpatterns = [
    path('submit/', submit_report, name='submit_report'),
    path('my-reports/', my_reports, name='my_reports'),
    path('all/', all_reports, name='all_reports'),
    path('heatmap/', get_heatmap, name='get_heatmap'),
    path('update-status/<int:report_id>/', update_status, name='update_status'),
    path('delete/<int:report_id>/', delete_report, name='delete_report'),
]