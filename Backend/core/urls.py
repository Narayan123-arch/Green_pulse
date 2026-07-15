from django.contrib import admin
from django.urls import path, include

from rest_framework_simplejwt.views import (
    TokenRefreshView,
)
from users.views import EmailOrUsernameTokenObtainPairView

urlpatterns = [
    path('admin/', admin.site.urls),

    # your app urls
    path('api/', include('users.urls')),

    # JWT
    path('api/login/', EmailOrUsernameTokenObtainPairView.as_view()),
    path('api/refresh/', TokenRefreshView.as_view()),
    path("api/reports/", include("reports.urls")),
]