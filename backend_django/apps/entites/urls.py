from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import EntityConfigViewSet, PlatformConfigView

router = DefaultRouter()
router.register('', EntityConfigViewSet, basename='entity-config')

urlpatterns = [
    path('platform/', PlatformConfigView.as_view(), name='platform-config'),
    path('', include(router.urls)),
]
