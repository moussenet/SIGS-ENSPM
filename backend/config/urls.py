from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/auth/', include('accounts.urls')),
    path('api/v1/', include('accounts.users_urls')),
    path('api/v1/', include('academics.urls')),
    path('api/v1/', include('candidates.urls')),
    path('api/v1/', include('teachers.urls')),
    path('api/v1/', include('campaigns.urls')),
    path('api/v1/', include('dossiers.urls')),
]