"""Sérialiseurs DRF pour le module Concours & Admissions UEH."""
import re
from rest_framework import serializers
from core.validators import validate_haiti_cin, validate_haiti_nif, validate_haiti_phone
from .models import (
    AdmissionApplication,
    AdmissionAuditLog,
    AdmissionCandidateProfile,
    AdmissionDocument,
    AdmissionDraft,
    AdmissionExamResult,
    AdmissionExamScore,
    AdmissionHigherTrack,
    AdmissionPriorSchool,
    AdmissionRoom,
)


class AdmissionPriorSchoolSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdmissionPriorSchool
        fields = '__all__'


class AdmissionHigherTrackSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdmissionHigherTrack
        fields = '__all__'


class AdmissionDocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdmissionDocument
        fields = '__all__'
        read_only_fields = ('id', 'date_ajout', 'statut_verification')


class AdmissionCandidateProfileSerializer(serializers.ModelSerializer):
    prior_schools = AdmissionPriorSchoolSerializer(many=True, read_only=True)
    higher_tracks = AdmissionHigherTrackSerializer(many=True, read_only=True)
    documents = AdmissionDocumentSerializer(many=True, read_only=True)
    completeness = serializers.SerializerMethodField()

    class Meta:
        model = AdmissionCandidateProfile
        fields = '__all__'
        read_only_fields = ('id', 'dossier_base', 'created_at', 'updated_at')

    def validate_nif(self, value):
        cleaned = (value or '').strip()
        if cleaned:
            validate_haiti_nif(cleaned)
            digits = re.sub(r'\D', '', cleaned)
            return f'{digits[:3]}-{digits[3:6]}-{digits[6:9]}-{digits[9:10]}'
        return ''

    def validate_cin(self, value):
        cleaned = (value or '').strip()
        if cleaned:
            validate_haiti_cin(cleaned)
        return cleaned

    def validate_ninu(self, value):
        cleaned = (value or '').strip()
        if cleaned:
            validate_haiti_cin(cleaned)
        return cleaned

    def validate_telephone(self, value):
        cleaned = (value or '').strip()
        if cleaned:
            digits = re.sub(r'\D', '', cleaned)
            if cleaned.startswith('+509'):
                local = digits[3:11]
                if len(local) == 8:
                    cleaned = f'+509 {local[:4]}-{local[4:]}'
            elif len(digits) == 8:
                cleaned = f'+509 {digits[:4]}-{digits[4:]}'
            validate_haiti_phone(cleaned)
        return cleaned

    def validate(self, attrs):
        nif = (attrs.get('nif', getattr(self.instance, 'nif', '')) or '').strip()
        ninu = (attrs.get('ninu', getattr(self.instance, 'ninu', '')) or '').strip()
        cin = (attrs.get('cin', getattr(self.instance, 'cin', '')) or '').strip()
        if nif and (ninu or cin):
            raise serializers.ValidationError(
                'Renseignez soit le NIF, soit le CIN / NINU, pas les deux.'
            )
        if not (nif or ninu or cin):
            raise serializers.ValidationError(
                'Au moins un identifiant national/fiscal officiel (NIF ou CIN / NINU) est requis.'
            )
        return attrs

    def get_completeness(self, obj):
        return obj.evaluate_completeness()


class AdmissionRoomSerializer(serializers.ModelSerializer):
    occupied_count = serializers.SerializerMethodField()

    class Meta:
        model = AdmissionRoom
        fields = '__all__'
        read_only_fields = ('id',)

    def get_occupied_count(self, obj):
        return obj.applications.exclude(statut='REJETE').count()


class AdmissionExamScoreSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdmissionExamScore
        fields = '__all__'


class AdmissionExamResultSerializer(serializers.ModelSerializer):
    scores = AdmissionExamScoreSerializer(many=True, read_only=True)

    class Meta:
        model = AdmissionExamResult
        fields = '__all__'
        read_only_fields = (
            'id',
            'application',
            'moyenne_generale',
            'seuil_admission',
            'rang',
            'total_classes',
            'quota_applique',
            'barre_admission',
            'retenu_par_ex_aequo',
            'motif_non_admission',
            'statut_classement',
            'admis',
            'date_publication',
            'saisi_par',
        )


class AdmissionApplicationSerializer(serializers.ModelSerializer):
    candidate_nom = serializers.CharField(source='candidate_profile.nom', read_only=True)
    candidate_prenom = serializers.CharField(source='candidate_profile.prenom', read_only=True)
    candidate_email = serializers.EmailField(source='candidate_profile.email', read_only=True)
    entity_sigle = serializers.CharField(source='entity.sigle', read_only=True)
    room_nom = serializers.CharField(source='room.nom', read_only=True, default='')
    result = serializers.SerializerMethodField()

    class Meta:
        model = AdmissionApplication
        fields = '__all__'
        # Les champs de décision, salle et pont GP7 sont strictement gérés via les actions dédiées
        read_only_fields = (
            'id',
            'numero_dossier',
            'statut',
            'motif_rejet',
            'traite_par',
            'room',
            'date_soumission',
            'date_traitement',
            'linked_admission_import_id',
            'linked_student_id',
        )

    def get_result(self, obj):
        try:
            res = obj.result
        except AdmissionExamResult.DoesNotExist:
            res = None
        if not res:
            return None
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if user and getattr(user, 'role', None) == 'ETUDIANT' and not res.publie:
            return None
        return AdmissionExamResultSerializer(res).data


class AdmissionDraftSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdmissionDraft
        fields = '__all__'
        read_only_fields = ('id', 'updated_at')


class AdmissionAuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdmissionAuditLog
        fields = '__all__'
        read_only_fields = ('id', 'horodatage')
