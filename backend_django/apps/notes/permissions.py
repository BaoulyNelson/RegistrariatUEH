from rest_framework.permissions import BasePermission, SAFE_METHODS
from core.permissions import ACADEMIC_STAFF_ROLES


class GradeAccessPermission(BasePermission):
    """Note 8 : étudiant lecture seule sur ses notes publiées; prof limité à ses cours."""

    def has_permission(self, request, view):
        user = request.user
        if not (user and user.is_authenticated and getattr(user, 'actif', True)):
            return False
        if request.method in SAFE_METHODS:
            return True
        return getattr(user, 'role', None) in ACADEMIC_STAFF_ROLES

    def has_object_permission(self, request, view, obj):
        role = request.user.role
        if role == 'ETUDIANT':
            return (
                request.method in SAFE_METHODS
                and obj.student_id == request.user.linked_student_id
                and obj.statut_publication == 'PUBLIE'
            )
        if role == 'PROFESSEUR':
            if obj.course.professeur_id != request.user.linked_professor_id:
                return False
            return True
        if role == 'AUDITEUR':
            return request.method in SAFE_METHODS
        if role in ('ADMIN', 'REGISTRAIRE_CENTRAL'):
            return True
        return obj.entity_id == request.user.entity_id
