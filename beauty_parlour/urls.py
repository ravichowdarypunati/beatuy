from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

admin.site.site_header = "Glow Beauty Studio - Owner Dashboard"
admin.site.site_title = "Glow Beauty Studio"
admin.site.index_title = "Manage services and appointments"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("", include("bookings.urls")),
]

# Serve uploaded service images while developing
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
