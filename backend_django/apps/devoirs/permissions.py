"""Permissions RBAC pour les devoirs et remises (Note 8)."""
from rest_framework.permissions import BasePermission, SAFE_METHODS
from core.permissions import ACADEMIC_STAFF_ROLES


class AssignmentAccessPermission(BasePermission):
    """Lecture élargie (selon entité); création/édition par l'enseignant du cours ou le registrariat."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        if request.method in SAFE_METHODS:
            return True
        if getattr(view, 'action', None) == 'class_comment':
            return user.role != 'AUDITEUR'
        return user.role in ACADEMIC_STAFF_ROLES

    def has_object_permission(self, request, view, obj):
        role = request.user.role
        if role == 'AUDITEUR':
            return request.method in SAFE_METHODS
        if role in ('ADMIN', 'REGISTRAIRE_CENTRAL'):
            return True
        if obj.entity_id != request.user.entity_id:
            return False
        if request.method in SAFE_METHODS or getattr(view, 'action', None) == 'class_comment':
            return True
        if role == 'PROFESSEUR':
            return obj.professeur_id == request.user.linked_professor_id
        return role in ('DOYEN', 'SECRETARIAT')


class SubmissionAccessPermission(BasePermission):
    """L'étudiant gère ses propres remises; le professeur/registrariat corrige et rend les copies."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        if request.method in SAFE_METHODS:
            return True
        return user.role != 'AUDITEUR'

    def has_object_permission(self, request, view, obj):
        role = request.user.role
        if role == 'AUDITEUR':
            return request.method in SAFE_METHODS
        if role in ('ADMIN', 'REGISTRAIRE_CENTRAL'):
            return True
        if role == 'ETUDIANT':
            return obj.student_id == request.user.linked_student_id
        if obj.entity_id != request.user.entity_id:
            return False
        if role == 'PROFESSEUR':
            return obj.assignment.professeur_id == request.user.linked_professor_id
        return role in ('DOYEN', 'SECRETARIAT')
