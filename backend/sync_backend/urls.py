"""
URL configuration for sync_backend project.

API Endpoints:
- /auth/ - Authentication (login, register, profile)
- /influencers/ - Influencer profiles and Instagram connection
- /businesses/ - Business profiles and influencer matching
- /admin/ - Django admin panel
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    # Admin
    path('admin/', admin.site.urls),

    # API endpoints
    path('auth/', include('accounts.urls')),
    path('influencers/', include('influencers.urls')),
    path('businesses/', include('businesses.urls')),
    path('site-admin/', include('site_admin.urls')),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
