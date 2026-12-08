from rest_framework import serializers
from .models import AcademicMovement, AdmissionImportRecord, Enrollment, Student


class StudentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Student
        fields = '__all__'


class EnrollmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Enrollment
        fields = '__all__'
        read_only_fields = ['id', 'date_inscription', 'numero_fiche', 'statut']


class AcademicMovementSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicMovement
        fields = '__all__'


class AdmissionImportRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdmissionImportRecord
        fields = '__all__'
