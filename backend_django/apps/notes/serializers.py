from rest_framework import serializers
from .models import GradeAuditEntry, GradeRecord, ThesisDefense


class GradeAuditEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = GradeAuditEntry
        fields = '__all__'


class GradeRecordSerializer(serializers.ModelSerializer):
    historique_modifications = GradeAuditEntrySerializer(many=True, read_only=True)

    class Meta:
        model = GradeRecord
        fields = '__all__'
        read_only_fields = ['moyenne_cours', 'date_saisie']
        extra_kwargs = {'id': {'required': False}}


class ThesisDefenseSerializer(serializers.ModelSerializer):
    class Meta:
        model = ThesisDefense
        fields = '__all__'
        extra_kwargs = {'id': {'required': False}}
