"""Routage principal des API GP7 Web."""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/auth/', include('apps.comptes.urls')),
    path('api/entites/', include('apps.entites.urls')),
    path('api/admissions/', include('apps.admissions.urls')),
    path('api/etudiants/', include('apps.etudiants.urls')),
    path('api/cours/', include('apps.cours.urls')),
    path('api/notes/', include('apps.notes.urls')),
    path('api/devoirs/', include('apps.devoirs.urls')),
    path('api/actes/', include('apps.actes_paiements.urls')),
    path('api/portail/', include('apps.portail.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
