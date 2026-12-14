"""Sérialiseurs DRF pour le module Devoirs (Classroom)."""
from rest_framework import serializers
from .models import (
    Assignment,
    AssignmentComment,
    AssignmentFileAttachment,
    AssignmentRubricCriterion,
    AssignmentSubmission,
)


class AssignmentFileAttachmentSerializer(serializers.ModelSerializer):
    fichier_url = serializers.SerializerMethodField()

    class Meta:
        model = AssignmentFileAttachment
        fields = [
            'id',
            'nom',
            'taille_octets',
            'type_mime',
            'fichier',
            'fichier_url',
            'data_url',
            'lien_externe',
            'ajoute_le',
        ]
        read_only_fields = ['id', 'ajoute_le', 'fichier_url']

    def get_fichier_url(self, obj):
        if obj.fichier:
            request = self.context.get('request')
            url = obj.fichier.url
            return request.build_absolute_uri(url) if request else url
        return obj.lien_externe or ''


class AssignmentRubricCriterionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssignmentRubricCriterion
        fields = ['id', 'titre', 'description', 'points_max', 'ordre']
        extra_kwargs = {'id': {'required': False}}


class AssignmentCommentSerializer(serializers.ModelSerializer):
    class Meta:
        model = AssignmentComment
        fields = '__all__'
        read_only_fields = ['id', 'horodatage', 'auteur_id', 'auteur_nom', 'auteur_role']


class AssignmentSerializer(serializers.ModelSerializer):
    attachments = AssignmentFileAttachmentSerializer(many=True, read_only=True)
    rubric = AssignmentRubricCriterionSerializer(many=True, required=False)
    class_comments = serializers.SerializerMethodField()
    course_code = serializers.CharField(source='course.code', read_only=True)
    course_titre = serializers.CharField(source='course.titre', read_only=True)
    professeur_nom = serializers.SerializerMethodField()

    class Meta:
        model = Assignment
        fields = '__all__'
        read_only_fields = ['id', 'date_publication']

    def get_class_comments(self, obj):
        qs = obj.comments.filter(scope='CLASSE')
        return AssignmentCommentSerializer(qs, many=True).data

    def get_professeur_nom(self, obj):
        return f'{obj.professeur.grade} {obj.professeur.prenom} {obj.professeur.nom}'.strip()

    def create(self, validated_data):
        rubric_data = validated_data.pop('rubric', [])
        assignment = super().create(validated_data)
        for idx, item in enumerate(rubric_data):
            AssignmentRubricCriterion.objects.create(
                id=item.get('id') or f'RUB-{assignment.id}-{idx + 1}',
                assignment=assignment,
                titre=item['titre'],
                description=item.get('description', ''),
                points_max=item['points_max'],
                ordre=item.get('ordre', idx),
            )
        return assignment

    def update(self, instance, validated_data):
        rubric_data = validated_data.pop('rubric', None)
        assignment = super().update(instance, validated_data)
        if rubric_data is not None:
            assignment.rubric.all().delete()
            for idx, item in enumerate(rubric_data):
                AssignmentRubricCriterion.objects.create(
                    id=item.get('id') or f'RUB-{assignment.id}-{idx + 1}',
                    assignment=assignment,
                    titre=item['titre'],
                    description=item.get('description', ''),
                    points_max=item['points_max'],
                    ordre=item.get('ordre', idx),
                )
        return assignment


class AssignmentSubmissionSerializer(serializers.ModelSerializer):
    files = AssignmentFileAttachmentSerializer(many=True, read_only=True)
    private_comments = AssignmentCommentSerializer(many=True, read_only=True)
    student_nom = serializers.SerializerMethodField()
    student_code = serializers.CharField(source='student.code_etudiant', read_only=True)

    class Meta:
        model = AssignmentSubmission
        fields = '__all__'
        read_only_fields = ['id', 'date_remise', 'en_retard', 'corrige_par', 'date_correction', 'rendu_le']

    def get_student_nom(self, obj):
        return f'{obj.student.prenom} {obj.student.nom}'
