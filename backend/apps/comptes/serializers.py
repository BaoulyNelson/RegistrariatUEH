"""Sérialiseurs pour comptes, authentification, invitations, Google OAuth et matrice RBAC."""
import re
from rest_framework import serializers
from .models import RolePermissionMatrix, UserAccount, UserInvitation


class UserAccountSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = UserAccount
        fields = [
            'id',
            'username',
            'email',
            'password',
            'first_name',
            'last_name',
            'nom_complet',
            'role',
            'entity_id',
            'admitted_entities',
            'linked_student_id',
            'linked_professor_id',
            'actif',
            'email_verifie',
            'double_facteur_active',
            'dernier_acces',
            'photo_data_url',
            'telephone',
            'titre_poste',
            'departement',
            'bio',
            'doit_changer_mot_de_passe',
            'role_editorial',
        ]
        read_only_fields = ['id', 'email_verifie', 'dernier_acces', 'admitted_entities']


class SelfUserAccountSerializer(UserAccountSerializer):
    """Inclut le code PIN personnel uniquement sur les points d'accès authentifiés de l'utilisateur connecté."""

    class Meta(UserAccountSerializer.Meta):
        fields = [*UserAccountSerializer.Meta.fields, 'pin_code']


class SelfProfileUpdateSerializer(serializers.ModelSerializer):
    """Champs modifiables par l'utilisateur connecté lui-même (aucune élévation de rôle/entité)."""

    class Meta:
        model = UserAccount
        fields = [
            'nom_complet',
            'first_name',
            'last_name',
            'telephone',
            'titre_poste',
            'departement',
            'bio',
            'photo_data_url',
            'pin_code',
            'double_facteur_active',
        ]

    def validate_pin_code(self, value):
        cleaned = (value or '').strip()
        if not re.fullmatch(r'\d{4,8}', cleaned):
            raise serializers.ValidationError(
                'Le code PIN de session doit contenir exclusivement entre 4 et 8 chiffres.'
            )
        return cleaned


class LoginSerializer(serializers.Serializer):
    identifier = serializers.CharField()
    password = serializers.CharField(write_only=True)


class FirstLoginPasswordSerializer(serializers.Serializer):
    user_id = serializers.CharField()
    new_password = serializers.CharField(min_length=8, write_only=True)


class TwoFactorSerializer(serializers.Serializer):
    user_id = serializers.CharField()
    code = serializers.RegexField(
        r'^\d{4,8}$',
        error_messages={'invalid': 'Le code PIN / 2FA doit contenir entre 4 et 8 chiffres.'},
    )


class GoogleAuthSerializer(serializers.Serializer):
    id_token = serializers.CharField(required=False, allow_blank=True)
    google_email = serializers.EmailField(required=False)
    google_name = serializers.CharField(required=False, allow_blank=True)
    fallback_role = serializers.ChoiceField(
        choices=[c[0] for c in UserAccount.ROLE_CHOICES],
        default='ETUDIANT',
        required=False,
    )
    fallback_entity = serializers.CharField(default='FAMV', required=False)


class RolePermissionMatrixSerializer(serializers.ModelSerializer):
    class Meta:
        model = RolePermissionMatrix
        fields = ['role', 'modules', 'updated_at']


class UserInvitationSerializer(serializers.ModelSerializer):
    status = serializers.SerializerMethodField()
    user_id = serializers.CharField(source='user.id', read_only=True)

    class Meta:
        model = UserInvitation
        fields = [
            'id',
            'user_id',
            'email',
            'nom_complet',
            'role',
            'entity_id',
            'titre_poste',
            'role_editorial',
            'status',
            'invited_by_name',
            'expires_at',
            'accepted_at',
            'revoked_at',
            'email_sent',
            'email_error',
            'email_sent_at',
            'created_at',
        ]
        read_only_fields = fields

    def get_status(self, obj: UserInvitation) -> str:
        return obj.effective_status


class InviteUserItemSerializer(serializers.Serializer):
    email = serializers.EmailField()
    role = serializers.ChoiceField(choices=[c[0] for c in UserAccount.ROLE_CHOICES])
    entity_id = serializers.CharField(required=False, allow_blank=True, default='')
    nom_complet = serializers.CharField(required=False, allow_blank=True, max_length=180, default='')
    titre_poste = serializers.CharField(required=False, allow_blank=True, max_length=160, default='')
    role_editorial = serializers.ChoiceField(
        choices=[c[0] for c in UserAccount.EDITORIAL_CHOICES],
        required=False,
        allow_blank=True,
        default='',
    )
    expires_in_days = serializers.IntegerField(min_value=1, max_value=90, required=False, default=14)


class BulkInviteSerializer(serializers.Serializer):
    invitations = InviteUserItemSerializer(many=True, min_length=1, max_length=200)


class AcceptInvitationSerializer(serializers.Serializer):
    token = serializers.CharField(min_length=16, max_length=256)
    new_password = serializers.CharField(min_length=8, max_length=128, write_only=True)
    nom_complet = serializers.CharField(required=False, allow_blank=True, max_length=180)


class CandidateRegisterSerializer(serializers.Serializer):
    prenom = serializers.CharField(min_length=2, max_length=80)
    nom = serializers.CharField(min_length=2, max_length=80)
    email = serializers.EmailField()
    password = serializers.CharField(min_length=8, max_length=128, write_only=True)
    accept_terms = serializers.BooleanField()

    def validate_accept_terms(self, value: bool) -> bool:
        if not value:
            raise serializers.ValidationError(
                'Vous devez accepter les termes et conditions pour créer votre compte.'
            )
        return value


class VerifyEmailSerializer(serializers.Serializer):
    token = serializers.CharField(min_length=16, max_length=256)


class ResendVerificationSerializer(serializers.Serializer):
    email = serializers.EmailField()
