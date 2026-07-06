from django.urls import path
from .views import register_view, profile_view, forgot_password_view, reset_password_view, google_login_view

urlpatterns = [
    path('register/', register_view),
    path('profile/', profile_view),
    path('forgot-password/', forgot_password_view),
    path('reset-password/', reset_password_view),
    path('google/', google_login_view),
]