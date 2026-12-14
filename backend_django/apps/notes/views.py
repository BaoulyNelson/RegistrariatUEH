"""Vues API pour notes, publication (Note 6), délibérations, palmarès et mémoires."""
import uuid
from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import REGISTRARIAT_ROLES, IsRegistrarOrReadOnly, scope_queryset_by_entity
from core.rules_engine import evaluate_student_academic_standing
from apps.cours.models import AcademicPeriod, Course
from apps.entites.models import PlatformConfig
from apps.etudiants.models import Student
from apps.portail.models import AuditLog
from .models import GradeAuditEntry, GradeRecord, ThesisDefense
from .permissions import GradeAccessPermission
from .serializers import GradeRecordSerializer, ThesisDefenseSerializer


class GradeRecordViewSet(viewsets.ModelViewSet):
    queryset = GradeRecord.objects.select_related('student', 'course', 'entity', 'period').all()
    serializer_class = GradeRecordSerializer
    permission_classes = [GradeAccessPermission]
    filterset_fields = ['entity_id', 'period_id', 'course_id', 'student_id', 'statut_publication']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role == 'ETUDIANT':
            return qs.filter(student_id=user.linked_student_id, statut_publication='PUBLIE')
        if user.role == 'PROFESSEUR':
            return qs.filter(course__professeur_id=user.linked_professor_id)
        return scope_queryset_by_entity(qs, user)

    def _check_course_and_lock(self, request, course: Course, existing: GradeRecord | None, target_statut: str):
        role = request.user.role
        if role == 'PROFESSEUR':
            if course.professeur_id != request.user.linked_professor_id:
                return Response(
                    {'detail': 'Note 6 : un professeur ne peut saisir que pour ses propres cours.'},
                    status=status.HTTP_403_FORBIDDEN,
                )
            if existing and existing.statut_publication == 'PUBLIE':
                return Response(
                    {'detail': 'Note 6 : note publiée verrouillée en modification pour un professeur.'},
                    status=status.HTTP_403_FORBIDDEN,
                )
            if target_statut == 'PUBLIE':
                platform = PlatformConfig.objects.first()
                if not platform or platform.verrouillage_publication_notes_par_doyen:
                    return Response(
                        {'detail': 'Publication officielle réservée au Doyen, Registraire central ou Administrateur.'},
                        status=status.HTTP_403_FORBIDDEN,
                    )
        return None

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data
        student = d['student']
        course = d['course']
        period = d['period']
        motif = (request.data.get('motif') or '').strip()

        existing = GradeRecord.objects.filter(student=student, course=course, period=period).first()
        denied = self._check_course_and_lock(request, course, existing, d.get('statut_publication', 'BROUILLON'))
        if denied is not None:
            return denied

        platform = PlatformConfig.objects.first()
        if existing and (not platform or platform.exiger_motif_modification_note) and not motif:
            return Response(
                {'detail': 'Un motif de rectification est obligatoire pour modifier une note existante (Note 4).'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            if existing:
                old_avg = existing.moyenne_cours
                for field in ('note_intra', 'note_final', 'note_reprise', 'tentatives', 'statut_publication'):
                    if field in d:
                        setattr(existing, field, d[field])
                existing.saisi_par = request.user.nom_complet
                existing.note_reportee = False
                existing.save()
                grade = existing
                audit_motif = motif or 'Rectification pédagogique'
                action_label = 'Modification de note (tracé Note 4)'
            else:
                old_avg = None
                grade_id = d.get('id') or f'GRD-{uuid.uuid4().hex[:8].upper()}'
                grade = serializer.save(id=grade_id, saisi_par=request.user.nom_complet)
                audit_motif = motif or 'Saisie initiale de notes'
                action_label = 'Saisie initiale de note (tracé Note 4)'

            GradeAuditEntry.objects.create(
                id=f'GAUD-{uuid.uuid4().hex[:8].upper()}',
                grade=grade,
                auteur=request.user.nom_complet,
                role=request.user.role,
                ancienne_note=old_avg,
                nouvelle_note=grade.moyenne_cours,
                motif=audit_motif,
            )
            AuditLog.objects.create(
                utilisateur=request.user.nom_complet,
                role=request.user.role,
                entity_id=grade.entity_id,
                module='grades',
                action=action_label,
                cible=f'{grade.student.code_etudiant} · {grade.course.code}',
                avant=str(old_avg) if old_avg is not None else '',
                apres=str(grade.moyenne_cours),
                niveau='SENSIBLE',
            )
        return Response(
            GradeRecordSerializer(grade).data,
            status=status.HTTP_200_OK if existing else status.HTTP_201_CREATED,
        )

    def perform_update(self, serializer):
        instance = self.get_object()
        old_avg = instance.moyenne_cours
        platform = PlatformConfig.objects.first()
        motif = (self.request.data.get('motif') or '').strip()
        if (not platform or platform.exiger_motif_modification_note) and not motif:
            raise ValidationError('Un motif de rectification est obligatoire pour modifier une note (Note 4).')

        updated = serializer.save(saisi_par=self.request.user.nom_complet, note_reportee=False)
        GradeAuditEntry.objects.create(
            id=f'GAUD-{uuid.uuid4().hex[:8].upper()}',
            grade=updated,
            auteur=self.request.user.nom_complet,
            role=self.request.user.role,
            ancienne_note=old_avg,
            nouvelle_note=updated.moyenne_cours,
            motif=motif or 'Rectification pédagogique',
        )
        AuditLog.objects.create(
            utilisateur=self.request.user.nom_complet,
            role=self.request.user.role,
            entity_id=updated.entity_id,
            module='grades',
            action='Modification de note (tracé Note 4)',
            cible=f'{updated.student.code_etudiant} · {updated.course.code}',
            avant=str(old_avg),
            apres=str(updated.moyenne_cours),
            niveau='SENSIBLE',
        )

    @action(detail=False, methods=['post'])
    def bulk_import(self, request):
        if request.user.role not in (*REGISTRARIAT_ROLES, 'PROFESSEUR'):
            return Response({'detail': 'Rôle non autorisé.'}, status=status.HTTP_403_FORBIDDEN)
        rows = request.data.get('rows', [])
        if not isinstance(rows, list):
            return Response({'detail': 'Liste rows requise.'}, status=status.HTTP_400_BAD_REQUEST)
        added = 0
        skipped = 0
        upserted = []
        for r in rows:
            ser = GradeRecordSerializer(data=r)
            if not ser.is_valid():
                skipped += 1
                continue
            d = ser.validated_data
            course = d['course']
            student = d['student']
            period = d['period']
            existing = GradeRecord.objects.filter(student=student, course=course, period=period).first()
            denied = self._check_course_and_lock(request, course, existing, d.get('statut_publication', 'BROUILLON'))
            if denied is not None:
                skipped += 1
                continue
            if existing:
                old_avg = existing.moyenne_cours
                existing.note_intra = d['note_intra']
                existing.note_final = d['note_final']
                if 'note_reprise' in d:
                    existing.note_reprise = d['note_reprise']
                existing.saisi_par = request.user.nom_complet
                existing.note_reportee = False
                existing.save()
                grade = existing
                motif = str(r.get('motif') or 'Import CSV / mise à jour')
            else:
                old_avg = None
                grade = ser.save(id=d.get('id') or f'GRD-{uuid.uuid4().hex[:8].upper()}', saisi_par=request.user.nom_complet)
                motif = 'Importation en lot de notes'
            GradeAuditEntry.objects.create(
                id=f'GAUD-{uuid.uuid4().hex[:8].upper()}',
                grade=grade,
                auteur=request.user.nom_complet,
                role=request.user.role,
                ancienne_note=old_avg,
                nouvelle_note=grade.moyenne_cours,
                motif=motif,
            )
            upserted.append(GradeRecordSerializer(grade).data)
            added += 1
        return Response({'added': added, 'skipped': skipped, 'records': upserted})

    @action(detail=False, methods=['post'])
    def publish_period(self, request):
        period_id = request.data.get('period_id')
        target_statut = request.data.get('statut', 'PUBLIE')
        platform = PlatformConfig.objects.first()
        if target_statut == 'PUBLIE' and (not platform or platform.verrouillage_publication_notes_par_doyen):
            if request.user.role not in ('ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN'):
                return Response(
                    {'detail': 'Publication officielle réservée au Doyen, Registraire central ou Administrateur.'},
                    status=status.HTTP_403_FORBIDDEN,
                )
        qs = self.get_queryset().filter(period_id=period_id)
        count = qs.update(statut_publication=target_statut)
        if period_id:
            AcademicPeriod.objects.filter(pk=period_id).update(notes_publiees=(target_statut == 'PUBLIE'))
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=request.user.entity_id,
            module='grades',
            action=f'Publication des notes ({target_statut})',
            cible=str(period_id),
            apres=f'{count} note(s)',
            niveau='CRITIQUE',
        )
        return Response({'updated': count, 'statut_publication': target_statut})


class DeliberationsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        students = scope_queryset_by_entity(Student.objects.select_related('entity', 'program'), request.user)
        if request.user.role == 'ETUDIANT':
            students = students.filter(id=request.user.linked_student_id)
        rows = []
        for stu in students:
            grades = GradeRecord.objects.select_related('course').filter(student=stu)
            if request.user.role == 'ETUDIANT':
                grades = grades.filter(statut_publication='PUBLIE')
            evaluation = evaluate_student_academic_standing(stu, stu.entity, stu.program, list(grades))
            rows.append({
                'studentId': stu.id,
                'codeEtudiant': stu.code_etudiant,
                'nomComplet': f'{stu.prenom} {stu.nom}',
                'entityId': stu.entity_id,
                'niveauActuel': stu.niveau_actuel,
                'evaluation': evaluation,
            })
        return Response(rows)


class ThesisDefenseViewSet(viewsets.ModelViewSet):
    queryset = ThesisDefense.objects.select_related('student', 'entity', 'program', 'encadreur').all()
    serializer_class = ThesisDefenseSerializer
    permission_classes = [IsAuthenticated, IsRegistrarOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role == 'ETUDIANT':
            return qs.filter(student_id=user.linked_student_id)
        return scope_queryset_by_entity(qs, user)

    def perform_create(self, serializer):
        thesis_id = serializer.validated_data.get('id') or f'THS-{uuid.uuid4().hex[:8].upper()}'
        thesis = serializer.save(id=thesis_id)
        AuditLog.objects.create(
            utilisateur=self.request.user.nom_complet,
            role=self.request.user.role,
            entity_id=thesis.entity_id,
            module='theses',
            action='Enregistrement soutenance de mémoire',
            cible=f'{thesis.numero_pv} · {thesis.student.code_etudiant}',
            niveau='SENSIBLE',
        )
