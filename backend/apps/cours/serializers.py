from rest_framework import serializers
from .models import AcademicPeriod, Course, ExamSchedule, Professor, Program, RoomTimetableEntry


class ProgramSerializer(serializers.ModelSerializer):
    class Meta:
        model = Program
        fields = '__all__'
        extra_kwargs = {'id': {'required': False}}


class ProfessorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Professor
        fields = '__all__'
        extra_kwargs = {'id': {'required': False}}


class AcademicPeriodSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicPeriod
        fields = '__all__'
        extra_kwargs = {'id': {'required': False}}


class CourseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Course
        fields = '__all__'
        extra_kwargs = {'id': {'required': False}}


class ExamScheduleSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExamSchedule
        fields = '__all__'
        extra_kwargs = {'id': {'required': False}}


class RoomTimetableEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = RoomTimetableEntry
        fields = '__all__'
        extra_kwargs = {'id': {'required': False}}
