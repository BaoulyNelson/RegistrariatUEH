"""Modèles comptes utilisateurs et permissions RBAC GP7 Web."""
import uuid
from django.contrib.auth.models import AbstractUser, UserManager
from django.db import models


def _default_user_id():
    return f'USR-{uuid.uuid4().hex[:8].upper()}'


class UserAccountManager(UserManager):
    """Gestionnaire garantissant qu'un superuser Django reçoit le rôle ADMIN et l'entité DREG."""

    def create_user(self, username, email=None, password=None, **extra_fields):
        extra_fields.setdefault('id', _default_user_id())
        extra_fields.setdefault('nom_complet', username or (email.split('@')[0] if email else 'Utilisateur GP7'))
        return super().create_user(username, email=email, password=password, **extra_fields)

    def create_superuser(self, username, email=None, password=None, **extra_fields):
        extra_fields.setdefault('id', f'USR-ADMIN-{uuid.uuid4().hex[:4].upper()}')
        extra_fields.setdefault('nom_complet', username or 'Superutilisateur GP7')
        extra_fields['role'] = 'ADMIN'
        extra_fields['entity_id'] = 'DREG'
        extra_fields['role_editorial'] = 'EDITEUR'
        extra_fields['actif'] = True
        extra_fields['email_verifie'] = True
        extra_fields.setdefault('double_facteur_active', True)
        return super().create_superuser(username, email=email, password=password, **extra_fields)


class UserAccount(AbstractUser):
    ROLE_CHOICES = (
        ('ADMIN', 'Administrateur'),
        ('REGISTRAIRE_CENTRAL', 'Registraire central (DReg)'),
        ('DOYEN', 'Doyen / Directeur'),
        ('SECRETARIAT', 'Secrétariat académique'),
        ('PROFESSEUR', 'Professeur'),
        ('CANDIDAT', 'Candidat à l’admission'),
        ('ETUDIANT', 'Étudiant'),
        ('AUDITEUR', 'Auditeur interne'),
    )
    EDITORIAL_CHOICES = (
        ('LECTEUR', 'Lecteur'),
        ('AUTEUR', 'Auteur'),
        ('EDITEUR', 'Éditeur'),
    )

    id = models.CharField(max_length=36, primary_key=True, default=_default_user_id)
    email = models.EmailField(unique=True)
    nom_complet = models.CharField(max_length=180)
    role = models.CharField(max_length=24, choices=ROLE_CHOICES, default='ETUDIANT')
    entity_id = models.CharField(max_length=16, default='FAMV')
    admitted_entities = models.JSONField(default=list, blank=True)
    linked_student_id = models.CharField(max_length=40, blank=True, null=True)
    linked_professor_id = models.CharField(max_length=40, blank=True, null=True)
    actif = models.BooleanField(default=True)
    email_verifie = models.BooleanField(default=True)
    double_facteur_active = models.BooleanField(default=False)
    dernier_acces = models.DateTimeField(blank=True, null=True)
    photo_data_url = models.TextField(blank=True, null=True)
    telephone = models.CharField(max_length=40, blank=True, default='')
    titre_poste = models.CharField(max_length=160, blank=True, default='')
    departement = models.CharField(max_length=160, blank=True, default='')
    bio = models.TextField(blank=True, default='')
    pin_code = models.CharField(max_length=16, blank=True, default='2025')
    doit_changer_mot_de_passe = models.BooleanField(default=False)
    role_editorial = models.CharField(max_length=16, choices=EDITORIAL_CHOICES, default='LECTEUR')

    objects = UserAccountManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username', 'nom_complet']

    class Meta:
        ordering = ['role', 'nom_complet']
        verbose_name = 'Compte utilisateur'
        verbose_name_plural = 'Comptes utilisateurs'

    def save(self, *args, **kwargs):
        if not self.id:
            self.id = _default_user_id()
        if self.is_superuser:
            self.role = 'ADMIN'
            self.entity_id = 'DREG'
            self.role_editorial = 'EDITEUR'
            self.actif = True
            self.email_verifie = True
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.nom_complet} ({self.role})'


from django.utils import timezone


def _default_invitation_id():
    return f'INV-{uuid.uuid4().hex[:10].upper()}'


def _default_verification_id():
    return f'VER-{uuid.uuid4().hex[:10].upper()}'


class RolePermissionMatrix(models.Model):
    role = models.CharField(max_length=24, unique=True)
    modules = models.JSONField(default=list)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = 'Permission RBAC par rôle'
        verbose_name_plural = 'Permissions RBAC par rôle'

    def __str__(self):
        return f'{self.role} ({len(self.modules)} modules)'


class UserInvitation(models.Model):
    STATUS_CHOICES = (
        ('EN_ATTENTE', 'En attente'),
        ('ACCEPTEE', 'Acceptée'),
        ('REVOQUEE', 'Révoquée'),
        ('EXPIREE', 'Expirée'),
    )

    id = models.CharField(max_length=40, primary_key=True, default=_default_invitation_id)
    user = models.ForeignKey(
        UserAccount,
        on_delete=models.CASCADE,
        related_name='invitations',
    )
    email = models.EmailField(db_index=True)
    nom_complet = models.CharField(max_length=180, blank=True, default='')
    role = models.CharField(max_length=24, choices=UserAccount.ROLE_CHOICES, default='SECRETARIAT')
    entity_id = models.CharField(max_length=16, default='FAMV')
    titre_poste = models.CharField(max_length=160, blank=True, default='')
    role_editorial = models.CharField(
        max_length=16,
        choices=UserAccount.EDITORIAL_CHOICES,
        default='LECTEUR',
    )
    token_hash = models.CharField(max_length=64, unique=True, db_index=True)
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='EN_ATTENTE')
    invited_by = models.ForeignKey(
        UserAccount,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='sent_invitations',
    )
    invited_by_name = models.CharField(max_length=180, blank=True, default='')
    expires_at = models.DateTimeField()
    accepted_at = models.DateTimeField(null=True, blank=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    email_sent = models.BooleanField(default=False)
    email_error = models.CharField(max_length=255, blank=True, default='')
    email_sent_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'gp7_user_invitations'
        ordering = ['-created_at']
        verbose_name = 'Invitation utilisateur'
        verbose_name_plural = 'Invitations utilisateurs'

    @property
    def effective_status(self) -> str:
        if self.status == 'EN_ATTENTE' and self.expires_at <= timezone.now():
            return 'EXPIREE'
        return self.status

    def __str__(self):
        return f'{self.email} ({self.role} · {self.effective_status})'


class EmailVerificationToken(models.Model):
    id = models.CharField(max_length=40, primary_key=True, default=_default_verification_id)
    user = models.ForeignKey(
        UserAccount,
        on_delete=models.CASCADE,
        related_name='email_verification_tokens',
    )
    email = models.EmailField(db_index=True)
    token_hash = models.CharField(max_length=64, unique=True, db_index=True)
    expires_at = models.DateTimeField()
    verified_at = models.DateTimeField(null=True, blank=True)
    revoked = models.BooleanField(default=False)
    email_sent = models.BooleanField(default=False)
    email_error = models.CharField(max_length=255, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'gp7_email_verification_tokens'
        ordering = ['-created_at']
        verbose_name = 'Jeton de vérification e-mail'
        verbose_name_plural = 'Jetons de vérification e-mail'

    @property
    def is_expired(self) -> bool:
        return self.expires_at <= timezone.now()

    def __str__(self):
        state = 'VERIFIE' if self.verified_at else ('REVOQUE' if self.revoked else 'EN_ATTENTE')
        return f'{self.email} ({state})'
