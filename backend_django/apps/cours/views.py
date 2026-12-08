from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from core.permissions import IsRegistrarOrReadOnly, scope_queryset_by_entity
from .models import AcademicPeriod, Course, ExamSchedule, Professor, Program, RoomTimetableEntry
from .serializers import (
    AcademicPeriodSerializer,
    CourseSerializer,
    ExamScheduleSerializer,
    ProfessorSerializer,
    ProgramSerializer,
    RoomTimetableEntrySerializer,
)


class _ScopedRegistrarViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsRegistrarOrReadOnly]

    def get_queryset(self):
        return scope_queryset_by_entity(super().get_queryset(), self.request.user)


class ProgramViewSet(_ScopedRegistrarViewSet):
    queryset = Program.objects.all()
    serializer_class = ProgramSerializer


class ProfessorViewSet(_ScopedRegistrarViewSet):
    queryset = Professor.objects.all()
    serializer_class = ProfessorSerializer


class AcademicPeriodViewSet(_ScopedRegistrarViewSet):
    queryset = AcademicPeriod.objects.all()
    serializer_class = AcademicPeriodSerializer


class CourseViewSet(_ScopedRegistrarViewSet):
    queryset = Course.objects.all()
    serializer_class = CourseSerializer


class ExamScheduleViewSet(_ScopedRegistrarViewSet):
    queryset = ExamSchedule.objects.all()
    serializer_class = ExamScheduleSerializer


class RoomTimetableEntryViewSet(_ScopedRegistrarViewSet):
    queryset = RoomTimetableEntry.objects.all()
    serializer_class = RoomTimetableEntrySerializer
