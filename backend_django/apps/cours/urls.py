from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    AcademicPeriodViewSet,
    CourseViewSet,
    ExamScheduleViewSet,
    ProfessorViewSet,
    ProgramViewSet,
    RoomTimetableEntryViewSet,
)

router = DefaultRouter()
router.register('programs', ProgramViewSet, basename='program')
router.register('professors', ProfessorViewSet, basename='professor')
router.register('periods', AcademicPeriodViewSet, basename='period')
router.register('courses', CourseViewSet, basename='course')
router.register('exams', ExamScheduleViewSet, basename='exam')
router.register('timetables', RoomTimetableEntryViewSet, basename='timetable')

urlpatterns = [path('', include(router.urls))]
