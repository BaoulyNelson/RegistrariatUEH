"""Vues d'authentification (JWT, 1re connexion, 2FA, Google OAuth), invitations et gestion RBAC."""
from datetime import timedelta
import hashlib
import re
import secrets
import uuid

from django.conf import settings
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from urllib.parse import urlparse
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from apps.entites.models import EntityConfig, PlatformConfig
from apps.etudiants.models import Student
from apps.portail.models import AuditLog
from .emails import (
    build_activation_link,
    build_verification_link,
    send_invitation_email,
    send_verification_email,
)
from .models import EmailVerificationToken, RolePermissionMatrix, UserAccount, UserInvitation
from .permissions import (
    CENTRAL_ROLES,
    CanInviteUsers,
    CanManageUsers,
    RolePermissionAccess,
    UserDirectoryAccessPermission,
    validate_invite_authority,
)
from .serializers import (
    AcceptInvitationSerializer,
    BulkInviteSerializer,
    CandidateRegisterSerializer,
    FirstLoginPasswordSerializer,
    GoogleAuthSerializer,
    InviteUserItemSerializer,
    LoginSerializer,
    ResendVerificationSerializer,
    RolePermissionMatrixSerializer,
    SelfProfileUpdateSerializer,
    SelfUserAccountSerializer,
    TwoFactorSerializer,
    UserAccountSerializer,
    UserInvitationSerializer,
    VerifyEmailSerializer,
)

SENSITIVE_ROLES = ('ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN', 'AUDITEUR')


def _hash_invitation_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.strip().encode('utf-8')).hexdigest()


def _default_editorial_role(role: str) -> str:
    if role in ('ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN'):
        return 'EDITEUR'
    if role == 'PROFESSEUR':
        return 'AUTEUR'
    return 'LECTEUR'


def _validate_strong_password(password: str, user: UserAccount | None = None) -> None:
    if (
        len(password) < 8
        or not re.search(r'[A-Z]', password)
        or not re.search(r'[a-z]', password)
        or not re.search(r'\d', password)
        or not re.search(r'[^A-Za-z0-9\s]', password)
    ):
        raise ValidationError(
            'Le mot de passe doit contenir au moins 8 caractères, une lettre majuscule, une lettre minuscule, un chiffre et un caractère spécial.'
        )
    try:
        validate_password(password, user=user)
    except DjangoValidationError as exc:
        raise ValidationError(' '.join(exc.messages))


def _create_single_invitation(actor: UserAccount, item: dict) -> tuple[UserInvitation, str]:
    email = item['email'].strip().lower()
    role = item['role']
    target_entity = validate_invite_authority(actor, role, item.get('entity_id', ''))
    nom_complet = (item.get('nom_complet') or '').strip()
    titre_poste = (item.get('titre_poste') or '').strip()
    role_editorial = (item.get('role_editorial') or '').strip() or _default_editorial_role(role)
    expiry_days = item.get('expires_in_days') or getattr(settings, 'INVITATION_EXPIRY_DAYS', 14)

    existing_user = UserAccount.objects.filter(email__iexact=email).first()
    if existing_user:
        has_pending_invite = UserInvitation.objects.filter(
            user=existing_user,
            status='EN_ATTENTE',
        ).exists()
        if existing_user.has_usable_password() and not existing_user.doit_changer_mot_de_passe and not has_pending_invite:
            raise ValidationError(
                f'Un compte utilisateur actif existe déjà pour {email}.'
            )
        existing_user.role = role
        existing_user.entity_id = target_entity
        if nom_complet:
            existing_user.nom_complet = nom_complet
        if titre_poste:
            existing_user.titre_poste = titre_poste
        existing_user.role_editorial = role_editorial
        existing_user.actif = True
        existing_user.doit_changer_mot_de_passe = True
        existing_user.set_unusable_password()
        existing_user.save()
        user = existing_user
    else:
        derived_name = nom_complet or email.split('@')[0].replace('.', ' ').replace('_', ' ').title()
        user = UserAccount(
            username=email,
            email=email,
            nom_complet=derived_name,
            role=role,
            entity_id=target_entity,
            titre_poste=titre_poste,
            role_editorial=role_editorial,
            actif=True,
            double_facteur_active=role in SENSITIVE_ROLES,
            doit_changer_mot_de_passe=True,
        )
        user.set_unusable_password()
        user.save()

    now = timezone.now()
    UserInvitation.objects.filter(
        email__iexact=email,
        status='EN_ATTENTE',
    ).update(status='REVOQUEE', revoked_at=now)

    raw_token = secrets.token_urlsafe(32)
    invitation = UserInvitation.objects.create(
        user=user,
        email=email,
        nom_complet=user.nom_complet,
        role=role,
        entity_id=target_entity,
        titre_poste=titre_poste,
        role_editorial=role_editorial,
        token_hash=_hash_invitation_token(raw_token),
        status='EN_ATTENTE',
        invited_by=actor,
        invited_by_name=actor.nom_complet,
        expires_at=now + timedelta(days=int(expiry_days)),
    )

    email_sent, email_error = send_invitation_email(invitation, raw_token)
    invitation.email_sent = email_sent
    invitation.email_error = email_error
    if email_sent:
        invitation.email_sent_at = timezone.now()
    invitation.save(update_fields=['email_sent', 'email_error', 'email_sent_at'])

    AuditLog.objects.create(
        utilisateur=actor.nom_complet,
        role=actor.role,
        entity_id=target_entity,
        module='users',
        action=f'Invitation utilisateur envoyée ({role})',
        cible=email,
        niveau='SENSIBLE',
    )
    return invitation, build_activation_link(raw_token)


REFRESH_COOKIE_NAME = 'gp7_refresh'
REFRESH_COOKIE_PATH = '/api/auth/'


def _is_https_request(request) -> bool:
    proto = (request.META.get('HTTP_X_FORWARDED_PROTO') or '').split(',')[0].strip().lower()
    return bool(request.is_secure() or proto == 'https')


def _is_trusted_cookie_origin(request) -> bool:
    origin = (request.META.get('HTTP_ORIGIN') or '').strip()
    if not origin:
        referer = (request.META.get('HTTP_REFERER') or '').strip()
        if referer:
            parsed_ref = urlparse(referer)
            if parsed_ref.scheme and parsed_ref.netloc:
                origin = f'{parsed_ref.scheme}://{parsed_ref.netloc}'
    if origin:
        parsed = urlparse(origin)
        origin_host = (parsed.netloc or '').lower()
        req_host = (request.get_host() or '').lower()
        fwd_host = (request.META.get('HTTP_X_FORWARDED_HOST') or '').split(',')[0].strip().lower()
        allowed_origins = {o.rstrip('/').lower() for o in getattr(settings, 'CORS_ALLOWED_ORIGINS', [])}
        if (
            origin.rstrip('/').lower() in allowed_origins
            or (origin_host and origin_host == req_host)
            or (origin_host and fwd_host and origin_host == fwd_host)
        ):
            return True
        return False
    # Sans en-tête Origin (ex. tests ou proxy même origine), exiger l'en-tête applicatif GP7-Web
    return request.headers.get('X-Requested-With') == 'GP7-Web'


def _attach_refresh_cookie(request, response: Response, refresh_token: str, remember: bool = True) -> None:
    is_secure = _is_https_request(request)
    samesite = 'None' if is_secure else 'Lax'
    lifetime = settings.SIMPLE_JWT.get('REFRESH_TOKEN_LIFETIME', timedelta(days=7))
    max_age = int(lifetime.total_seconds()) if remember else None
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=max_age,
        httponly=True,
        secure=is_secure,
        samesite=samesite,
        path=REFRESH_COOKIE_PATH,
    )


def _clear_refresh_cookie(request, response: Response) -> None:
    is_secure = _is_https_request(request)
    response.delete_cookie(
        key=REFRESH_COOKIE_NAME,
        path=REFRESH_COOKIE_PATH,
        samesite='None' if is_secure else 'Lax',
    )


def _issue_jwt_payload(user: UserAccount) -> dict:
    user.dernier_acces = timezone.now()
    user.save(update_fields=['dernier_acces'])
    refresh = RefreshToken.for_user(user)
    return {
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': SelfUserAccountSerializer(user).data,
    }


def _issue_jwt_response(
    request,
    user: UserAccount,
    extra: dict | None = None,
    remember: bool = True,
    status_code: int = status.HTTP_200_OK,
) -> Response:
    payload = _issue_jwt_payload(user)
    if extra:
        payload.update(extra)
    response = Response(payload, status=status_code)
    _attach_refresh_cookie(request, response, payload['refresh'], remember=remember)
    return response


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ident = serializer.validated_data['identifier'].strip()
        password = serializer.validated_data['password']

        user = UserAccount.objects.filter(
            Q(email__iexact=ident) | Q(username__iexact=ident) | Q(id__iexact=ident)
        ).first()
        if not user:
            student = Student.objects.filter(
                Q(code_etudiant__iexact=ident)
                | Q(nif__iexact=ident)
                | Q(cin__iexact=ident)
                | Q(email__iexact=ident)
            ).first()
            if student:
                user = UserAccount.objects.filter(linked_student_id=student.id).first()

        if not user or not user.check_password(password):
            return Response(
                {'detail': 'Identifiant ou mot de passe incorrect.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        if not user.email_verifie:
            return Response(
                {
                    'detail': "Votre adresse e-mail n'a pas encore été vérifiée. Cliquez sur le lien reçu par courriel avant de vous connecter.",
                    'needs_email_verification': True,
                    'email': user.email,
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        if not user.actif:
            return Response(
                {'detail': 'Ce compte est actuellement désactivé.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        if user.is_superuser and (user.role != 'ADMIN' or user.entity_id != 'DREG'):
            user.role = 'ADMIN'
            user.entity_id = 'DREG'
            user.save(update_fields=['role', 'entity_id'])

        platform = PlatformConfig.objects.first()
        if user.doit_changer_mot_de_passe and (not platform or platform.exiger_changement_mdp_premiere_connexion):
            return Response(
                {'requiresPasswordChange': True, 'user': UserAccountSerializer(user).data},
                status=status.HTTP_200_OK,
            )

        require_2fa = (user.double_facteur_active or user.role in SENSITIVE_ROLES) and (
            not platform or platform.exiger_2fa_pour_personnel
        )
        if require_2fa:
            return Response(
                {'requires2FA': True, 'user': UserAccountSerializer(user).data},
                status=status.HTTP_200_OK,
            )

        AuditLog.objects.create(
            utilisateur=user.nom_complet,
            role=user.role,
            entity_id=user.entity_id,
            module='profile',
            action='Ouverture de session GP7 Web',
            cible=user.email,
            niveau='INFO',
        )
        remember = bool(request.data.get('remember', True))
        return _issue_jwt_response(request, user, remember=remember)


class FirstLoginPasswordView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = FirstLoginPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = UserAccount.objects.filter(id=serializer.validated_data['user_id'], actif=True).first()
        if not user:
            return Response({'detail': 'Compte introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if not user.doit_changer_mot_de_passe:
            return Response(
                {'detail': 'Ce compte a déjà défini son mot de passe. Connectez-vous normalement.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        _validate_strong_password(serializer.validated_data['new_password'], user=user)
        user.set_password(serializer.validated_data['new_password'])
        user.doit_changer_mot_de_passe = False
        user.save(update_fields=['password', 'doit_changer_mot_de_passe'])

        AuditLog.objects.create(
            utilisateur=user.nom_complet,
            role=user.role,
            entity_id=user.entity_id,
            module='profile',
            action='Changement obligatoire de mot de passe (1re connexion)',
            cible=user.email,
            niveau='SENSIBLE',
        )

        platform = PlatformConfig.objects.first()
        if (user.double_facteur_active or user.role in SENSITIVE_ROLES) and (
            not platform or platform.exiger_2fa_pour_personnel
        ):
            return Response({'requires2FA': True, 'user': UserAccountSerializer(user).data})

        remember = bool(request.data.get('remember', True))
        return _issue_jwt_response(request, user, remember=remember)


class VerifyTwoFactorView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = TwoFactorSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = UserAccount.objects.filter(id=serializer.validated_data['user_id'], actif=True).first()
        if not user:
            return Response({'detail': 'Session expirée.'}, status=status.HTTP_404_NOT_FOUND)
        expected_pin = (user.pin_code or '2025').strip()
        submitted_code = serializer.validated_data['code'].strip()
        if not secrets.compare_digest(submitted_code, expected_pin):
            AuditLog.objects.create(
                utilisateur=user.nom_complet,
                role=user.role,
                entity_id=user.entity_id,
                module='profile',
                action='Échec validation 2FA / PIN de session',
                cible=user.email,
                niveau='ALERTE',
            )
            return Response(
                {'detail': 'Code PIN / 2FA incorrect. Saisissez le code configuré dans votre profil (Sécurité & Session).'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        remember = bool(request.data.get('remember', True))
        return _issue_jwt_response(request, user, remember=remember)


class GoogleAuthView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = GoogleAuthSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        email = None
        name = data.get('google_name', '')

        if data.get('id_token') and settings.GOOGLE_OAUTH_CLIENT_ID:
            from google.oauth2 import id_token as google_id_token
            from google.auth.transport import requests as google_requests

            info = google_id_token.verify_oauth2_token(
                data['id_token'],
                google_requests.Request(),
                settings.GOOGLE_OAUTH_CLIENT_ID,
            )
            email = (info.get('email') or '').strip().lower()
            name = info.get('name', name)
        else:
            return Response(
                {'detail': 'Authentification Google OAuth non configurée. Connectez-vous avec votre identifiant et mot de passe.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not email:
            return Response({'detail': 'Adresse e-mail Google manquante.'}, status=status.HTTP_400_BAD_REQUEST)

        user = UserAccount.objects.filter(email__iexact=email).first()
        if not user:
            user = UserAccount.objects.create_user(
                id=f'USR-G-{uuid.uuid4().hex[:8].upper()}',
                username=email,
                email=email,
                nom_complet=name or email.split('@')[0],
                role='CANDIDAT',
                entity_id='AUCUNE',
                password=uuid.uuid4().hex,
                actif=True,
                email_verifie=True,
            )

        if not user.actif:
            return Response({'detail': 'Compte désactivé.'}, status=status.HTTP_403_FORBIDDEN)

        AuditLog.objects.create(
            utilisateur=user.nom_complet,
            role=user.role,
            entity_id=user.entity_id,
            module='profile',
            action='Authentification Google OAuth',
            cible=email,
            niveau='INFO',
        )

        platform = PlatformConfig.objects.first()
        if (user.double_facteur_active or user.role in SENSITIVE_ROLES) and (
            not platform or platform.exiger_2fa_pour_personnel
        ):
            return Response({'requires2FA': True, 'user': UserAccountSerializer(user).data})

        remember = bool(request.data.get('remember', True))
        return _issue_jwt_response(request, user, remember=remember)


class MeProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(SelfUserAccountSerializer(request.user).data)

    def patch(self, request):
        serializer = SelfProfileUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(SelfUserAccountSerializer(request.user).data)

    def delete(self, request):
        user = request.user
        if user.is_superuser:
            return Response(
                {'detail': 'Le compte superutilisateur principal ne peut pas être supprimé via ce profil.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        user_email = user.email
        user_name = user.nom_complet
        user_role = user.role
        user_entity = user.entity_id
        user.actif = False
        user.save(update_fields=['actif'])
        AuditLog.objects.create(
            utilisateur=user_name,
            role=user_role,
            entity_id=user_entity,
            module='profile',
            action='Clôture volontaire du compte utilisateur',
            cible=user_email,
            niveau='CRITIQUE',
        )
        return Response(status=status.HTTP_204_NO_CONTENT)


class VerifyInvitationView(APIView):
    """Vérifie publiquement la validité d'un lien d'invitation avant la création du mot de passe."""
    permission_classes = [AllowAny]

    def get(self, request):
        raw_token = (request.query_params.get('token') or '').strip()
        if len(raw_token) < 16:
            return Response(
                {'valid': False, 'detail': 'Lien d’invitation manquant ou malformé.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        invitation = UserInvitation.objects.select_related('user').filter(
            token_hash=_hash_invitation_token(raw_token)
        ).first()
        if not invitation:
            return Response(
                {'valid': False, 'detail': 'Ce lien d’invitation est introuvable ou invalide.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        eff = invitation.effective_status
        if eff == 'ACCEPTEE':
            return Response(
                {'valid': False, 'status': eff, 'detail': 'Ce lien d’invitation a déjà été utilisé pour activer le compte.'},
                status=status.HTTP_410_GONE,
            )
        if eff == 'REVOQUEE':
            return Response(
                {'valid': False, 'status': eff, 'detail': 'Cette invitation a été révoquée par l’administration.'},
                status=status.HTTP_410_GONE,
            )
        if eff == 'EXPIREE':
            return Response(
                {'valid': False, 'status': eff, 'detail': 'Ce lien d’invitation a expiré. Demandez un nouvel envoi.'},
                status=status.HTTP_410_GONE,
            )

        return Response({
            'valid': True,
            'invitation': {
                'id': invitation.id,
                'email': invitation.email,
                'nom_complet': invitation.nom_complet or invitation.user.nom_complet,
                'role': invitation.role,
                'entity_id': invitation.entity_id,
                'titre_poste': invitation.titre_poste,
                'expires_at': invitation.expires_at,
            },
        })


class AcceptInvitationView(APIView):
    """Valide le jeton à usage unique, enregistre le mot de passe choisi par l'utilisateur et ouvre sa session."""
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = AcceptInvitationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        raw_token = serializer.validated_data['token'].strip()
        new_password = serializer.validated_data['new_password']
        nom_override = (serializer.validated_data.get('nom_complet') or '').strip()

        token_hash = _hash_invitation_token(raw_token)
        with transaction.atomic():
            invitation = (
                UserInvitation.objects.select_for_update()
                .select_related('user')
                .filter(token_hash=token_hash)
                .first()
            )
            if not invitation:
                return Response(
                    {'detail': 'Lien d’invitation invalide ou inexistant.'},
                    status=status.HTTP_404_NOT_FOUND,
                )

            eff = invitation.effective_status
            if eff != 'EN_ATTENTE':
                return Response(
                    {'detail': f'Cette invitation n’est plus utilisable (statut : {eff}).'},
                    status=status.HTTP_410_GONE,
                )

            user = invitation.user
            _validate_strong_password(new_password, user=user)

            if nom_override:
                user.nom_complet = nom_override
                invitation.nom_complet = nom_override
            user.set_password(new_password)
            user.doit_changer_mot_de_passe = False
            user.actif = True
            user.save(update_fields=['nom_complet', 'password', 'doit_changer_mot_de_passe', 'actif'])

            invitation.status = 'ACCEPTEE'
            invitation.accepted_at = timezone.now()
            invitation.save(update_fields=['nom_complet', 'status', 'accepted_at', 'updated_at'])

        AuditLog.objects.create(
            utilisateur=user.nom_complet,
            role=user.role,
            entity_id=user.entity_id,
            module='users',
            action='Activation de compte par lien d’invitation',
            cible=user.email,
            niveau='SENSIBLE',
        )

        platform = PlatformConfig.objects.first()
        require_2fa = (user.double_facteur_active or user.role in SENSITIVE_ROLES) and (
            not platform or platform.exiger_2fa_pour_personnel
        )
        if require_2fa:
            return Response(
                {'requires2FA': True, 'user': UserAccountSerializer(user).data},
                status=status.HTTP_200_OK,
            )

        return _issue_jwt_response(request, user, remember=True)


class UserInvitationViewSet(viewsets.ViewSet):
    permission_classes = [CanInviteUsers]

    def _scoped_queryset(self, actor: UserAccount):
        qs = UserInvitation.objects.select_related('user', 'invited_by').all()
        if actor.role in CENTRAL_ROLES or actor.entity_id == 'DREG':
            return qs
        return qs.filter(entity_id=actor.entity_id)

    def list(self, request):
        qs = self._scoped_queryset(request.user)
        return Response(UserInvitationSerializer(qs, many=True).data)

    def create(self, request):
        serializer = InviteUserItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        invitation, activation_link = _create_single_invitation(request.user, serializer.validated_data)
        return Response(
            {
                'invitation': UserInvitationSerializer(invitation).data,
                'activation_link': activation_link,
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=False, methods=['post'], url_path='bulk')
    def bulk(self, request):
        serializer = BulkInviteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        items = serializer.validated_data['invitations']

        created = []
        errors = []
        for idx, item in enumerate(items):
            try:
                invitation, activation_link = _create_single_invitation(request.user, item)
                created.append({
                    'invitation': UserInvitationSerializer(invitation).data,
                    'activation_link': activation_link,
                })
            except (PermissionDenied, ValidationError) as exc:
                detail = getattr(exc, 'detail', str(exc))
                if isinstance(detail, list):
                    detail = ' '.join(str(x) for x in detail)
                errors.append({
                    'index': idx,
                    'email': item.get('email', ''),
                    'detail': str(detail),
                })

        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=request.user.entity_id,
            module='users',
            action='Envoi groupé d’invitations utilisateurs',
            cible=f'{len(created)} envoyée(s), {len(errors)} erreur(s)',
            niveau='SENSIBLE',
        )
        return Response(
            {
                'sent_count': len(created),
                'error_count': len(errors),
                'created': created,
                'errors': errors,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_400_BAD_REQUEST,
        )

    @action(detail=True, methods=['post'], url_path='resend')
    def resend(self, request, pk=None):
        invitation = self._scoped_queryset(request.user).filter(id=pk).first()
        if not invitation:
            return Response({'detail': 'Invitation introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if invitation.status == 'ACCEPTEE':
            return Response(
                {'detail': 'Ce compte a déjà été activé par son utilisateur.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        validate_invite_authority(request.user, invitation.role, invitation.entity_id)
        now = timezone.now()
        raw_token = secrets.token_urlsafe(32)
        expiry_days = getattr(settings, 'INVITATION_EXPIRY_DAYS', 14)

        invitation.token_hash = _hash_invitation_token(raw_token)
        invitation.status = 'EN_ATTENTE'
        invitation.revoked_at = None
        invitation.expires_at = now + timedelta(days=int(expiry_days))
        email_sent, email_error = send_invitation_email(invitation, raw_token)
        invitation.email_sent = email_sent
        invitation.email_error = email_error
        if email_sent:
            invitation.email_sent_at = timezone.now()
        invitation.save()

        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=invitation.entity_id,
            module='users',
            action='Renvoi du lien d’invitation utilisateur',
            cible=invitation.email,
            niveau='INFO',
        )
        return Response({
            'invitation': UserInvitationSerializer(invitation).data,
            'activation_link': build_activation_link(raw_token),
        })

    @action(detail=True, methods=['post'], url_path='revoke')
    def revoke(self, request, pk=None):
        invitation = self._scoped_queryset(request.user).filter(id=pk).first()
        if not invitation:
            return Response({'detail': 'Invitation introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if invitation.status == 'ACCEPTEE':
            return Response(
                {'detail': 'Impossible de révoquer une invitation déjà acceptée.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        invitation.status = 'REVOQUEE'
        invitation.revoked_at = timezone.now()
        invitation.save(update_fields=['status', 'revoked_at', 'updated_at'])

        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=invitation.entity_id,
            module='users',
            action='Révocation d’invitation utilisateur',
            cible=invitation.email,
            niveau='SENSIBLE',
        )
        return Response(UserInvitationSerializer(invitation).data)


class UserAccountViewSet(viewsets.ModelViewSet):
    queryset = UserAccount.objects.all()
    serializer_class = UserAccountSerializer
    permission_classes = [UserDirectoryAccessPermission]
    filterset_fields = ['role', 'entity_id', 'actif', 'role_editorial']
    search_fields = ['nom_complet', 'email', 'username']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role in ('ADMIN', 'REGISTRAIRE_CENTRAL', 'AUDITEUR') or user.entity_id == 'DREG':
            return qs
        return qs.filter(entity_id=user.entity_id)

    def create(self, request, *args, **kwargs):
        data = request.data.copy()
        email = (data.get('email') or '').strip().lower()
        if email and not data.get('username'):
            data['username'] = email
        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)
        raw_password = serializer.validated_data.pop('password', None)
        user = UserAccount(**serializer.validated_data)
        user.email = (user.email or '').strip().lower()
        user.username = user.username or user.email
        if raw_password:
            _validate_strong_password(raw_password, user=user)
            user.set_password(raw_password)
        else:
            user.set_password(secrets.token_urlsafe(16))
            user.doit_changer_mot_de_passe = True
        user.save()
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=user.entity_id,
            module='users',
            action=f'Création compte utilisateur ({user.role})',
            cible=user.email,
            niveau='SENSIBLE',
        )
        return Response(UserAccountSerializer(user).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def toggle_active(self, request, pk=None):
        user = self.get_object()
        if user.is_superuser and user.id == request.user.id:
            return Response({'detail': 'Impossible de désactiver son propre compte superadministrateur.'}, status=status.HTTP_400_BAD_REQUEST)
        user.actif = not user.actif
        user.save(update_fields=['actif'])
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=user.entity_id,
            module='users',
            action='Activation compte' if user.actif else 'Désactivation compte',
            cible=user.email,
            niveau='SENSIBLE',
        )
        return Response(UserAccountSerializer(user).data)

    @action(detail=True, methods=['post'])
    def toggle_force_password_change(self, request, pk=None):
        user = self.get_object()
        user.doit_changer_mot_de_passe = not user.doit_changer_mot_de_passe
        user.save(update_fields=['doit_changer_mot_de_passe'])
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=user.entity_id,
            module='users',
            action='Toggle changement MDP 1re connexion',
            cible=user.email,
            apres=str(user.doit_changer_mot_de_passe),
            niveau='SENSIBLE',
        )
        return Response(UserAccountSerializer(user).data)

    @action(detail=True, methods=['post'])
    def update_editorial_role(self, request, pk=None):
        user = self.get_object()
        editorial = request.data.get('role_editorial')
        if editorial not in ('LECTEUR', 'AUTEUR', 'EDITEUR'):
            return Response({'detail': 'Rôle éditorial invalide.'}, status=status.HTTP_400_BAD_REQUEST)
        old_val = user.role_editorial
        user.role_editorial = editorial
        user.save(update_fields=['role_editorial'])
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=user.entity_id,
            module='users',
            action='Mise à jour droit éditorial Articles',
            cible=user.email,
            avant=old_val,
            apres=editorial,
            niveau='SENSIBLE',
        )
        return Response(UserAccountSerializer(user).data)


class RolePermissionMatrixViewSet(viewsets.ModelViewSet):
    queryset = RolePermissionMatrix.objects.all()
    serializer_class = RolePermissionMatrixSerializer
    permission_classes = [RolePermissionAccess]
    lookup_field = 'role'

    def update(self, request, *args, **kwargs):
        role_code = kwargs.get('role')
        obj, created = RolePermissionMatrix.objects.get_or_create(
            role=role_code,
            defaults={'modules': request.data.get('modules', [])},
        )
        if not created:
            serializer = self.get_serializer(obj, data={'role': role_code, 'modules': request.data.get('modules', [])}, partial=bool(kwargs.get('partial')))
            serializer.is_valid(raise_exception=True)
            serializer.save()
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id='DREG',
            module='permissions',
            action='Mise à jour matrice RBAC',
            cible=role_code,
            apres=', '.join(obj.modules or []),
            niveau='CRITIQUE',
        )
        return Response(RolePermissionMatrixSerializer(obj).data)


def _issue_email_verification_token(user: UserAccount) -> tuple[EmailVerificationToken, str, bool]:
    """Révoque les anciens jetons non utilisés et génère un lien unique de confirmation d'e-mail."""
    now = timezone.now()
    EmailVerificationToken.objects.filter(
        user=user,
        verified_at__isnull=True,
        revoked=False,
    ).update(revoked=True)

    raw_token = secrets.token_urlsafe(32)
    expiry_hours = int(getattr(settings, 'EMAIL_VERIFICATION_EXPIRY_HOURS', 48))
    expires_at = now + timedelta(hours=expiry_hours)
    token_obj = EmailVerificationToken.objects.create(
        user=user,
        email=user.email,
        token_hash=_hash_invitation_token(raw_token),
        expires_at=expires_at,
    )
    email_sent, email_error = send_verification_email(user, raw_token, expires_at)
    token_obj.email_sent = email_sent
    token_obj.email_error = email_error
    token_obj.save(update_fields=['email_sent', 'email_error'])
    return token_obj, build_verification_link(raw_token), email_sent


class RegisterCandidateView(APIView):
    """Inscription publique sécurisée pour candidats à l'admission UEH (rôle forcé CANDIDAT, sans entité rattachée, e-mail à vérifier)."""
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = CandidateRegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        email = data['email'].strip().lower()
        prenom = data['prenom'].strip()
        nom = data['nom'].strip()
        nom_complet = f'{prenom} {nom}'.strip()
        target_entity = 'AUCUNE'

        password = data['password']
        _validate_strong_password(password)

        existing = UserAccount.objects.filter(email__iexact=email).first()
        if existing:
            if existing.email_verifie:
                return Response(
                    {
                        'detail': 'Un compte actif est déjà enregistré avec cette adresse e-mail. Veuillez vous connecter.',
                    },
                    status=status.HTTP_409_CONFLICT,
                )
            if existing.role not in ('CANDIDAT', 'ETUDIANT'):
                return Response(
                    {
                        'detail': 'Cette adresse e-mail est réservée à un compte institutionnel.',
                    },
                    status=status.HTTP_409_CONFLICT,
                )

        with transaction.atomic():
            if existing:
                user = existing
                user.first_name = prenom
                user.last_name = nom
                user.nom_complet = nom_complet
                user.telephone = ''
                user.entity_id = target_entity
                user.admitted_entities = []
                user.role = 'CANDIDAT'
                user.actif = False
                user.email_verifie = False
                user.doit_changer_mot_de_passe = False
                user.set_password(password)
                user.save()
            else:
                user = UserAccount(
                    username=email,
                    email=email,
                    first_name=prenom,
                    last_name=nom,
                    nom_complet=nom_complet,
                    telephone='',
                    entity_id=target_entity,
                    admitted_entities=[],
                    role='CANDIDAT',
                    role_editorial='LECTEUR',
                    actif=False,
                    email_verifie=False,
                    double_facteur_active=False,
                    doit_changer_mot_de_passe=False,
                )
                user.set_password(password)
                user.save()

            token_obj, verification_link, email_sent = _issue_email_verification_token(user)

        AuditLog.objects.create(
            utilisateur=user.nom_complet,
            role='CANDIDAT',
            entity_id=target_entity,
            module='users',
            action='Création compte candidat (attente confirmation e-mail)',
            cible=user.email,
            niveau='INFO',
        )

        payload = {
            'detail': 'Compte créé. Un lien de confirmation vient d’être envoyé à votre adresse e-mail.',
            'email': user.email,
            'email_sent': email_sent,
            'expires_at': token_obj.expires_at,
        }
        if settings.DEBUG:
            payload['verification_link'] = verification_link
        return Response(payload, status=status.HTTP_201_CREATED)


class VerifyEmailView(APIView):
    """Confirme l'adresse e-mail via le lien unique envoyé par courriel, active le compte et ouvre la session."""
    permission_classes = [AllowAny]

    def _handle(self, raw_token: str):
        clean = (raw_token or '').strip()
        if len(clean) < 16:
            return Response(
                {'detail': 'Lien de confirmation e-mail manquant ou malformé.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        token_hash = _hash_invitation_token(clean)
        with transaction.atomic():
            token_obj = (
                EmailVerificationToken.objects.select_for_update()
                .select_related('user')
                .filter(token_hash=token_hash)
                .first()
            )
            if not token_obj:
                return Response(
                    {'detail': 'Lien de confirmation introuvable ou invalide.'},
                    status=status.HTTP_404_NOT_FOUND,
                )
            if token_obj.verified_at:
                return Response(
                    {'detail': 'Cette adresse e-mail est déjà vérifiée. Vous pouvez vous connecter.'},
                    status=status.HTTP_410_GONE,
                )
            if token_obj.revoked:
                return Response(
                    {'detail': 'Ce lien a été remplacé par un envoi plus récent.'},
                    status=status.HTTP_410_GONE,
                )
            if token_obj.is_expired:
                return Response(
                    {'detail': 'Ce lien de confirmation a expiré. Demandez un nouvel envoi.'},
                    status=status.HTTP_410_GONE,
                )

            user = token_obj.user
            token_obj.verified_at = timezone.now()
            token_obj.save(update_fields=['verified_at'])

            user.email_verifie = True
            user.actif = True
            user.save(update_fields=['email_verifie', 'actif'])

        AuditLog.objects.create(
            utilisateur=user.nom_complet,
            role=user.role,
            entity_id=user.entity_id,
            module='users',
            action='Confirmation adresse e-mail candidat',
            cible=user.email,
            niveau='INFO',
        )

        return _issue_jwt_response(request, user, extra={'verified': True}, remember=True)

    def get(self, request):
        return self._handle(request.query_params.get('token', ''))

    def post(self, request):
        serializer = VerifyEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return self._handle(serializer.validated_data['token'])


class ResendVerificationView(APIView):
    """Renvoie un nouveau lien de confirmation e-mail pour un compte candidat en attente."""
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ResendVerificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].strip().lower()

        user = UserAccount.objects.filter(
            email__iexact=email,
            email_verifie=False,
            role__in=['CANDIDAT', 'ETUDIANT'],
        ).first()

        debug_link = None
        if user:
            with transaction.atomic():
                _, verification_link, _ = _issue_email_verification_token(user)
            debug_link = verification_link
            AuditLog.objects.create(
                utilisateur=user.nom_complet,
                role=user.role,
                entity_id=user.entity_id,
                module='users',
                action='Renvoi du lien de confirmation e-mail candidat',
                cible=user.email,
                niveau='INFO',
            )

        payload = {
            'detail': 'Si un compte candidat en attente de confirmation correspond à cette adresse, un nouveau lien vient d’être envoyé.',
        }
        if settings.DEBUG and debug_link:
            payload['verification_link'] = debug_link
        return Response(payload, status=status.HTTP_200_OK)


class CookieTokenRefreshView(APIView):
    """Restaure ou rafraîchit la session utilisateur depuis le cookie HttpOnly sécurisé (sans stockage navigateur)."""
    permission_classes = [AllowAny]

    def post(self, request):
        body_refresh = (request.data.get('refresh') or '').strip() if isinstance(request.data, dict) else ''
        cookie_refresh = (request.COOKIES.get(REFRESH_COOKIE_NAME) or '').strip()

        if not body_refresh:
            if not _is_trusted_cookie_origin(request) or request.headers.get('X-Requested-With') != 'GP7-Web':
                return Response({'detail': 'Origine non autorisée pour le renouvellement de session.'}, status=status.HTTP_403_FORBIDDEN)

        raw_refresh = body_refresh or cookie_refresh
        if not raw_refresh:
            return Response({'detail': 'Aucune session active.'}, status=status.HTTP_401_UNAUTHORIZED)

        try:
            token = RefreshToken(raw_refresh)
            user_id = token.get('user_id')
            user = UserAccount.objects.filter(id=user_id, actif=True, email_verifie=True).first()
            if not user:
                response = Response({'detail': 'Compte inactif ou introuvable.'}, status=status.HTTP_401_UNAUTHORIZED)
                _clear_refresh_cookie(request, response)
                return response
            access_token = str(token.access_token)
            return Response({
                'access': access_token,
                'user': SelfUserAccountSerializer(user).data,
            })
        except TokenError:
            response = Response({'detail': 'Session expirée. Veuillez vous reconnecter.'}, status=status.HTTP_401_UNAUTHORIZED)
            _clear_refresh_cookie(request, response)
            return response


class LogoutView(APIView):
    """Ferme la session et supprime le cookie HttpOnly de rafraîchissement."""
    permission_classes = [AllowAny]

    def post(self, request):
        if not _is_trusted_cookie_origin(request):
            return Response({'detail': 'Origine non autorisée.'}, status=status.HTTP_403_FORBIDDEN)
        response = Response(status=status.HTTP_204_NO_CONTENT)
        _clear_refresh_cookie(request, response)
        return response
