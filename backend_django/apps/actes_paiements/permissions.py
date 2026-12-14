"""Permissions RBAC pour actes officiels et paiements."""
from rest_framework.permissions import BasePermission, SAFE_METHODS
from core.permissions import REGISTRARIAT_ROLES


class ActAccessPermission(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        if request.method in SAFE_METHODS:
            return user.role != 'PROFESSEUR'
        return user.role in REGISTRARIAT_ROLES

    def has_object_permission(self, request, view, obj):
        role = request.user.role
        if role in ('ADMIN', 'REGISTRAIRE_CENTRAL'):
            return True
        if role == 'AUDITEUR':
            return request.method in SAFE_METHODS
        if role == 'ETUDIANT':
            return request.method in SAFE_METHODS and obj.student_id == request.user.linked_student_id
        return obj.entity_id == request.user.entity_id


class PaymentAccessPermission(BasePermission):
    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        if request.method in SAFE_METHODS:
            return user.role != 'PROFESSEUR'
        if getattr(view, 'action', None) == 'digital_pay' and user.role == 'ETUDIANT':
            return bool(user.linked_student_id)
        return user.role in REGISTRARIAT_ROLES

    def has_object_permission(self, request, view, obj):
        role = request.user.role
        if role in ('ADMIN', 'REGISTRAIRE_CENTRAL'):
            return True
        if role == 'AUDITEUR':
            return request.method in SAFE_METHODS
        if role == 'ETUDIANT':
            return request.method in SAFE_METHODS and obj.student_id == request.user.linked_student_id
        return obj.entity_id == request.user.entity_id
