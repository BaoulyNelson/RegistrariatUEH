from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import EntityConfigViewSet, PlatformConfigResetView, PlatformConfigView, PublicOverviewAPIView

router = DefaultRouter()
router.register('', EntityConfigViewSet, basename='entity-config')

urlpatterns = [
    path('public/overview/', PublicOverviewAPIView.as_view(), name='public-overview'),
    path('platform/', PlatformConfigView.as_view(), name='platform-config'),
    path('platform/reset/', PlatformConfigResetView.as_view(), name='platform-config-reset'),
    path('', include(router.urls)),
]
