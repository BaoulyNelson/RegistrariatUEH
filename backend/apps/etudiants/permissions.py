from rest_framework.permissions import BasePermission, SAFE_METHODS
from core.permissions import REGISTRARIAT_ROLES


class StudentAccessPermission(BasePermission):
    """Note 8 : un étudiant ne consulte que son dossier; seul le registrariat modifie."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        if request.method in SAFE_METHODS:
            return True
        return getattr(user, 'role', None) in REGISTRARIAT_ROLES

    def has_object_permission(self, request, view, obj):
        role = getattr(request.user, 'role', None)
        if role == 'ETUDIANT':
            return request.method in SAFE_METHODS and obj.id == request.user.linked_student_id
        if role in ('ADMIN', 'REGISTRAIRE_CENTRAL', 'AUDITEUR'):
            return request.method in SAFE_METHODS if role == 'AUDITEUR' else True
        return obj.entity_id == request.user.entity_id
