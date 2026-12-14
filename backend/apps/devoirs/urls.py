from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import AssignmentSubmissionViewSet, AssignmentViewSet

router = DefaultRouter()
router.register('travaux', AssignmentViewSet, basename='assignments')
router.register('remises', AssignmentSubmissionViewSet, basename='assignment-submissions')

urlpatterns = [
    path('', include(router.urls)),
]
