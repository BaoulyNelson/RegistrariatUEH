from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    AdmissionApplicationViewSet,
    AdmissionAuditLogViewSet,
    AdmissionCandidateProfileViewSet,
    AdmissionDraftViewSet,
    AdmissionRoomViewSet,
)

router = DefaultRouter()
router.register('profiles', AdmissionCandidateProfileViewSet, basename='admission-profile')
router.register('applications', AdmissionApplicationViewSet, basename='admission-application')
router.register('drafts', AdmissionDraftViewSet, basename='admission-draft')
router.register('rooms', AdmissionRoomViewSet, basename='admission-room')
router.register('audit-logs', AdmissionAuditLogViewSet, basename='admission-audit-log')

urlpatterns = [path('', include(router.urls))]
