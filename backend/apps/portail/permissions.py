"""Permissions RBAC pour bibliothèque, articles éditoriaux (LECTEUR/AUTEUR/EDITEUR) et audit."""
from rest_framework.permissions import BasePermission, SAFE_METHODS
from core.permissions import REGISTRARIAT_ROLES


class EditorialArticlePermission(BasePermission):
    """Contrôle les droits éditoriaux: LECTEUR (lecture), AUTEUR (brouillons), EDITEUR/ADMIN (publication)."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        if request.method in SAFE_METHODS or getattr(view, 'action', None) == 'increment_view':
            return True
        if user.role == 'AUDITEUR':
            return False
        if user.role in ('ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN'):
            return True
        editorial = getattr(user, 'role_editorial', 'LECTEUR')
        if getattr(view, 'action', None) == 'publish':
            return editorial == 'EDITEUR'
        return editorial in ('AUTEUR', 'EDITEUR')

    def has_object_permission(self, request, view, obj):
        user = request.user
        if request.method in SAFE_METHODS or getattr(view, 'action', None) == 'increment_view':
            return True
        if user.role in ('ADMIN', 'REGISTRAIRE_CENTRAL'):
            return True
        if obj.entity_id != user.entity_id:
            return False
        if getattr(user, 'role_editorial', 'LECTEUR') == 'EDITEUR' or user.role == 'DOYEN':
            return True
        return obj.auteur_id == user.id


class LibraryPermission(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        if request.method in SAFE_METHODS:
            return True
        return user.role in REGISTRARIAT_ROLES or user.role == 'PROFESSEUR'


class AuditLogReadOnlyPermission(BasePermission):
    """Journal d'audit strictement en lecture seule via l'API."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        if request.method not in SAFE_METHODS:
            return False
        return user.role in ('ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN', 'AUDITEUR')
