# reports/urls.py
from django.urls import path
from .views import (
    submit_report,
    my_reports,
)

urlpatterns = [
    path("submit/",           submit_report,   name="submit-report"),
    path("my-reports/",       my_reports,      name="my-reports"),

]