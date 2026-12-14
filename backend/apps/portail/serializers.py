"""Sérialiseurs DRF pour bibliothèque, articles, audit, annonces et notifications."""
from rest_framework import serializers
from .models import (
    AcademicArticle,
    Announcement,
    AppNotification,
    ArticleComment,
    AuditLog,
    BookLoan,
    ContactMessage,
    LibraryResource,
)


class LibraryResourceSerializer(serializers.ModelSerializer):
    entity_sigle = serializers.CharField(source='entity.sigle', read_only=True)

    class Meta:
        model = LibraryResource
        fields = '__all__'
        read_only_fields = ['id']


class BookLoanSerializer(serializers.ModelSerializer):
    resource_titre = serializers.CharField(source='resource.titre', read_only=True)
    student_nom = serializers.SerializerMethodField()
    student_code = serializers.CharField(source='student.code_etudiant', read_only=True)

    class Meta:
        model = BookLoan
        fields = '__all__'
        read_only_fields = ['id', 'date_emprunt']

    def get_student_nom(self, obj):
        return f'{obj.student.prenom} {obj.student.nom}'


class ArticleCommentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ArticleComment
        fields = '__all__'
        read_only_fields = ['id', 'date_creation', 'auteur_id', 'auteur_nom', 'auteur_role']


class AcademicArticleSerializer(serializers.ModelSerializer):
    comments = ArticleCommentSerializer(many=True, read_only=True)
    entity_sigle = serializers.CharField(source='entity.sigle', read_only=True)

    class Meta:
        model = AcademicArticle
        fields = '__all__'
        read_only_fields = ['id', 'date_publication', 'vues', 'auteur_id', 'auteur_nom']


class AuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditLog
        fields = '__all__'
        read_only_fields = [f.name for f in AuditLog._meta.fields]


class AnnouncementSerializer(serializers.ModelSerializer):
    class Meta:
        model = Announcement
        fields = '__all__'
        read_only_fields = ['id', 'date_publication', 'auteur']


class AppNotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AppNotification
        fields = '__all__'
        read_only_fields = ['id', 'date']


class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = '__all__'
        read_only_fields = ['id', 'email_envoye', 'created_at']


class PublicContactCreateSerializer(serializers.Serializer):
    nom = serializers.CharField(min_length=2, max_length=160)
    email = serializers.EmailField(max_length=254)
    destinataire = serializers.CharField(required=False, default='DREG', max_length=40)
    sujet = serializers.CharField(min_length=3, max_length=255)
    message = serializers.CharField(min_length=10, max_length=4000)

    def validate_destinataire(self, value):
        clean = (value or 'DREG').strip().upper()
        if not clean:
            return 'DREG'
        return clean[:40]

