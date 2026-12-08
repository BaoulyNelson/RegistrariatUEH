from rest_framework import serializers
from .models import AcademicPeriod, Course, ExamSchedule, Professor, Program, RoomTimetableEntry


class ProgramSerializer(serializers.ModelSerializer):
    class Meta:
        model = Program
        fields = '__all__'


class ProfessorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Professor
        fields = '__all__'


class AcademicPeriodSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicPeriod
        fields = '__all__'


class CourseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Course
        fields = '__all__'


class ExamScheduleSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExamSchedule
        fields = '__all__'


class RoomTimetableEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = RoomTimetableEntry
        fields = '__all__'
