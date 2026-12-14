"""Sérialiseurs DRF pour actes officiels et paiements."""
from rest_framework import serializers
from .models import AcademicAct, PaymentRecord


class AcademicActSerializer(serializers.ModelSerializer):
    student_nom = serializers.SerializerMethodField()
    student_code = serializers.CharField(source='student.code_etudiant', read_only=True)
    entity_sigle = serializers.CharField(source='entity.sigle', read_only=True)
    program_nom = serializers.CharField(source='program.nom', read_only=True)

    class Meta:
        model = AcademicAct
        fields = '__all__'
        read_only_fields = ['id', 'numero_serie', 'code_verification_qr', 'date_emission', 'emis_par']

    def get_student_nom(self, obj):
        return f'{obj.student.prenom} {obj.student.nom}'


class PaymentRecordSerializer(serializers.ModelSerializer):
    student_nom = serializers.SerializerMethodField()
    student_code = serializers.CharField(source='student.code_etudiant', read_only=True)

    class Meta:
        model = PaymentRecord
        fields = '__all__'
        read_only_fields = ['id', 'valide_par', 'date_validation']

    def get_student_nom(self, obj):
        return f'{obj.student.prenom} {obj.student.nom}'
