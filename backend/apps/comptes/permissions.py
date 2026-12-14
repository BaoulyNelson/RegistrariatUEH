from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import BasePermission


CENTRAL_ROLES = {'ADMIN', 'REGISTRAIRE_CENTRAL', 'AUDITEUR'}
INVITER_ROLES = {'ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN', 'SECRETARIAT'}


class CanManageUsers(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and getattr(user, 'actif', True)
            and getattr(user, 'role', None) == 'ADMIN'
        )


class RolePermissionAccess(BasePermission):
    """Lecture autorisée à tout utilisateur connecté (matrice RBAC UI), modification réservée à ADMIN."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        if request.method in ('GET', 'HEAD', 'OPTIONS'):
            return True
        return getattr(user, 'role', None) == 'ADMIN'


class UserDirectoryAccessPermission(BasePermission):
    """ADMIN a le contrôle complet; les rôles de gouvernance peuvent consulter leurs périmètres."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        if getattr(user, 'role', None) == 'ADMIN':
            return True
        if request.method in ('GET', 'HEAD', 'OPTIONS'):
            return getattr(user, 'role', None) in {'REGISTRAIRE_CENTRAL', 'DOYEN', 'SECRETARIAT', 'AUDITEUR'}
        return False


class CanInviteUsers(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and getattr(user, 'actif', True)
            and getattr(user, 'role', None) in INVITER_ROLES
        )


def validate_invite_authority(actor, target_role: str, target_entity_id: str) -> str:
    """Vérifie côté serveur que l'inviteur est autorisé à attribuer ce rôle et ce périmètre."""
    actor_role = getattr(actor, 'role', '')
    actor_entity = (getattr(actor, 'entity_id', '') or 'DREG').strip().upper()
    norm_entity = (target_entity_id or actor_entity or 'FAMV').strip().upper()

    if target_role in CENTRAL_ROLES:
        norm_entity = 'DREG'
    elif norm_entity == 'DREG' and target_role not in CENTRAL_ROLES:
        raise ValidationError(
            'Un rôle facultaire (Doyen, Secrétariat, Professeur, Étudiant) doit être rattaché à une entité spécifique.'
        )

    if actor_role == 'ADMIN':
        return norm_entity

    if actor_role == 'REGISTRAIRE_CENTRAL':
        if target_role == 'ADMIN':
            raise PermissionDenied(
                'Seul un administrateur système peut inviter un compte Administrateur.'
            )
        return norm_entity

    if actor_role == 'DOYEN':
        if target_role not in {'SECRETARIAT', 'PROFESSEUR', 'ETUDIANT'}:
            raise PermissionDenied(
                'Un Doyen ne peut inviter que des secrétaires académiques, professeurs ou étudiants.'
            )
        if actor_entity != 'DREG' and norm_entity != actor_entity:
            raise PermissionDenied(
                f'Isolation par entité : vous ne pouvez inviter que pour l’entité {actor_entity}.'
            )
        return actor_entity if actor_entity != 'DREG' else norm_entity

    if actor_role == 'SECRETARIAT':
        if target_role not in {'PROFESSEUR', 'ETUDIANT'}:
            raise PermissionDenied(
                'Le Secrétariat ne peut inviter que des professeurs ou des étudiants.'
            )
        if actor_entity != 'DREG' and norm_entity != actor_entity:
            raise PermissionDenied(
                f'Isolation par entité : vous ne pouvez inviter que pour l’entité {actor_entity}.'
            )
        return actor_entity if actor_entity != 'DREG' else norm_entity

    raise PermissionDenied('Votre profil ne permet pas d’inviter des utilisateurs.')
