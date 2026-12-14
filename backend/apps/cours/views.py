import uuid
from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.portail.models import AuditLog
from core.permissions import REGISTRARIAT_ROLES, IsRegistrarOrReadOnly, scope_queryset_by_entity
from .models import AcademicPeriod, Course, ExamSchedule, Professor, Program, RoomTimetableEntry
from .serializers import (
    AcademicPeriodSerializer,
    CourseSerializer,
    ExamScheduleSerializer,
    ProfessorSerializer,
    ProgramSerializer,
    RoomTimetableEntrySerializer,
)


class _ScopedRegistrarViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsRegistrarOrReadOnly]
    id_prefix = 'REC'

    def get_queryset(self):
        return scope_queryset_by_entity(super().get_queryset(), self.request.user)

    def perform_create(self, serializer):
        obj_id = serializer.validated_data.get('id') or f'{self.id_prefix}-{uuid.uuid4().hex[:8].upper()}'
        serializer.save(id=obj_id)


class ProgramViewSet(_ScopedRegistrarViewSet):
    queryset = Program.objects.all()
    serializer_class = ProgramSerializer
    id_prefix = 'PRG'


class ProfessorViewSet(_ScopedRegistrarViewSet):
    queryset = Professor.objects.all()
    serializer_class = ProfessorSerializer
    id_prefix = 'PRF'


class AcademicPeriodViewSet(_ScopedRegistrarViewSet):
    queryset = AcademicPeriod.objects.all()
    serializer_class = AcademicPeriodSerializer
    id_prefix = 'PER'


class CourseViewSet(_ScopedRegistrarViewSet):
    queryset = Course.objects.all()
    serializer_class = CourseSerializer
    id_prefix = 'CRS'

    @action(detail=True, methods=['post'])
    def assign_professor(self, request, pk=None):
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Action réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        course = self.get_object()
        professor_id = request.data.get('professeur') or request.data.get('professor_id')
        professor = Professor.objects.filter(pk=professor_id, entity=course.entity).first()
        if not professor:
            return Response({'detail': 'Professeur introuvable dans cette entité.'}, status=status.HTTP_404_NOT_FOUND)
        course.professeur = professor
        course.save(update_fields=['professeur'])
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=course.entity_id,
            module='professors',
            action='Affectation cours -> professeur',
            cible=f'{course.code} -> {professor.prenom} {professor.nom}',
            niveau='INFO',
        )
        return Response(CourseSerializer(course).data)

    @action(detail=False, methods=['post'])
    def bulk_import(self, request):
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Action réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        rows = request.data.get('rows', [])
        if not isinstance(rows, list):
            return Response({'detail': 'Liste rows requise.'}, status=status.HTTP_400_BAD_REQUEST)
        added = 0
        skipped = 0
        created_items = []
        for r in rows:
            entity_id = r.get('entity') or request.user.entity_id
            if request.user.role in ('DOYEN', 'SECRETARIAT') and entity_id != request.user.entity_id:
                skipped += 1
                continue
            code = str(r.get('code') or '').strip().upper()
            if not code or Course.objects.filter(entity_id=entity_id, code__iexact=code).exists():
                skipped += 1
                continue
            payload = {**r, 'entity': entity_id, 'code': code}
            ser = CourseSerializer(data=payload)
            if not ser.is_valid():
                skipped += 1
                continue
            obj = ser.save(id=ser.validated_data.get('id') or f'CRS-{uuid.uuid4().hex[:8].upper()}')
            created_items.append(CourseSerializer(obj).data)
            added += 1
        if added:
            AuditLog.objects.create(
                utilisateur=request.user.nom_complet,
                role=request.user.role,
                entity_id=request.user.entity_id,
                module='courses',
                action=f'Importation en masse de {added} cours',
                cible=f'{added} ajouté(s), {skipped} ignoré(s)',
                niveau='SENSIBLE',
            )
        return Response({'added': added, 'skipped': skipped, 'created': created_items})


class ExamScheduleViewSet(_ScopedRegistrarViewSet):
    queryset = ExamSchedule.objects.all()
    serializer_class = ExamScheduleSerializer
    id_prefix = 'EXM'


class RoomTimetableEntryViewSet(_ScopedRegistrarViewSet):
    queryset = RoomTimetableEntry.objects.all()
    serializer_class = RoomTimetableEntrySerializer
    id_prefix = 'TT'

    @action(detail=False, methods=['post'])
    def bulk_import(self, request):
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Action réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        rows = request.data.get('rows', [])
        if not isinstance(rows, list):
            return Response({'detail': 'Liste rows requise.'}, status=status.HTTP_400_BAD_REQUEST)
        added = 0
        skipped = 0
        created_items = []
        with transaction.atomic():
            for r in rows:
                entity_id = r.get('entity') or request.user.entity_id
                if request.user.role in ('DOYEN', 'SECRETARIAT') and entity_id != request.user.entity_id:
                    skipped += 1
                    continue
                ser = RoomTimetableEntrySerializer(data={**r, 'entity': entity_id})
                if not ser.is_valid():
                    skipped += 1
                    continue
                d = ser.validated_data
                dup = RoomTimetableEntry.objects.filter(
                    entity_id=entity_id,
                    jour=d['jour'],
                    heure_debut=d['heure_debut'],
                    salle__iexact=d['salle'],
                ).exists()
                if dup:
                    skipped += 1
                    continue
                obj = ser.save(id=d.get('id') or f'TT-{uuid.uuid4().hex[:8].upper()}')
                created_items.append(RoomTimetableEntrySerializer(obj).data)
                added += 1
        if added:
            AuditLog.objects.create(
                utilisateur=request.user.nom_complet,
                role=request.user.role,
                entity_id=request.user.entity_id,
                module='timetables',
                action=f'Importation en masse de {added} créneau(x)',
                cible=f'{added} ajouté(s), {skipped} ignoré(s)',
                niveau='INFO',
            )
        return Response({'added': added, 'skipped': skipped, 'created': created_items})
