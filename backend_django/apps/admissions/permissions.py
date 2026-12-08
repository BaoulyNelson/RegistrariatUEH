"""Permissions RBAC pour le module Concours & Admissions UEH."""
from rest_framework.permissions import BasePermission, SAFE_METHODS
from core.permissions import REGISTRARIAT_ROLES, _effective_role


class AdmissionAccessPermission(BasePermission):
    """Contrôle d'accès contextualisé (entité + candidat/étudiant + auditeur lecture seule)."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        role = _effective_role(user)
        if role == 'PROFESSEUR':
            return False
        if role == 'AUDITEUR':
            return request.method in SAFE_METHODS
        if role in REGISTRARIAT_ROLES:
            return True
        if role in ('CANDIDAT', 'ETUDIANT'):
            # Un candidat/étudiant peut consulter et gérer son propre profil/brouillons/candidatures
            action_name = getattr(view, 'action', '')
            if action_name in (
                'validate_or_reject',
                'assign_room',
                'save_result',
                'immatriculate',
                'toggle_entity_open',
                'export_csv',
            ):
                return False
            return True
        return False

    def has_object_permission(self, request, view, obj):
        user = request.user
        role = _effective_role(user)
        if role in ('ADMIN', 'REGISTRAIRE_CENTRAL'):
            return True
        if role == 'AUDITEUR':
            return request.method in SAFE_METHODS
        if role in ('CANDIDAT', 'ETUDIANT'):
            user_id = getattr(user, 'id', '')
            user_email = (getattr(user, 'email', '') or '').lower()
            if hasattr(obj, 'email') and hasattr(obj, 'user_id'):
                return obj.user_id == user_id or (obj.email or '').lower() == user_email
            if hasattr(obj, 'candidate_profile'):
                prof = obj.candidate_profile
                return prof.user_id == user_id or (prof.email or '').lower() == user_email
            return False
        if role in ('DOYEN', 'SECRETARIAT'):
            if hasattr(obj, 'entity_id'):
                return obj.entity_id == getattr(user, 'entity_id', '')
            return True
        return False
