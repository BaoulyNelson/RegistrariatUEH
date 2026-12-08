"""Permissions RBAC et isolation des données GP7 Web (UEH / DReg)."""
from rest_framework.permissions import BasePermission, SAFE_METHODS


CENTRAL_ROLES = ('ADMIN', 'REGISTRAIRE_CENTRAL')
REGISTRARIAT_ROLES = ('ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN', 'SECRETARIAT')
ACADEMIC_STAFF_ROLES = ('ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN', 'SECRETARIAT', 'PROFESSEUR')


def _effective_role(user):
    if getattr(user, 'is_superuser', False):
        return 'ADMIN'
    return getattr(user, 'role', None)


class IsAuthenticatedAndActive(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated and getattr(user, 'actif', True))


class IsCentralGovernance(BasePermission):
    """Réservé à l'Administrateur et au Registraire central (DReg)."""

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and getattr(user, 'actif', True)
            and _effective_role(user) in CENTRAL_ROLES
        )


class IsAdminOnly(BasePermission):
    """Réservé au Superuser (ADMIN)."""

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and getattr(user, 'actif', True)
            and _effective_role(user) == 'ADMIN'
        )


class IsRegistrarOrReadOnly(BasePermission):
    """Lecture autorisée (selon scope/auditeur), écriture réservée au registrariat."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        if request.method in SAFE_METHODS:
            return True
        return _effective_role(user) in REGISTRARIAT_ROLES


class IsAcademicStaffOrReadOnly(BasePermission):
    """Écriture autorisée aux enseignants (ex. notes/devoirs) et au registrariat."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        if request.method in SAFE_METHODS:
            return True
        return _effective_role(user) in ACADEMIC_STAFF_ROLES


class ReadOnlyForAuditor(BasePermission):
    """Bloque toute mutation pour le rôle AUDITEUR."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated):
            return False
        if _effective_role(user) == 'AUDITEUR' and request.method not in SAFE_METHODS:
            return False
        return True


def scope_queryset_by_entity(queryset, user, entity_field='entity_id'):
    """Applique l'isolation par entité (Note 8) pour Doyen, Secrétariat, Professeur, Étudiant."""
    role = _effective_role(user)
    entity_code = getattr(user, 'entity_id', 'DREG')
    if role in ('ADMIN', 'REGISTRAIRE_CENTRAL', 'AUDITEUR') or entity_code == 'DREG':
        return queryset
    if not entity_code or entity_code == 'AUCUNE':
        return queryset.none()
    return queryset.filter(**{entity_field: entity_code})
