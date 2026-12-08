from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    AcademicMovementViewSet,
    AdmissionImportRecordViewSet,
    EnrollmentViewSet,
    StudentViewSet,
)

router = DefaultRouter()
router.register('students', StudentViewSet, basename='student')
router.register('enrollments', EnrollmentViewSet, basename='enrollment')
router.register('movements', AcademicMovementViewSet, basename='movement')
router.register('admissions', AdmissionImportRecordViewSet, basename='admission')

urlpatterns = [path('', include(router.urls))]
