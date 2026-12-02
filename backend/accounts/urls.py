from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .views import LogoutView

urlpatterns = [
    path('api/v1/login/', TokenObtainPairView.as_view(), name='login'),
    path('api/v1/refresh/', TokenRefreshView.as_view(), name='refresh'),
    path('api/v1/logout/', LogoutView.as_view(), name='logout'),
]