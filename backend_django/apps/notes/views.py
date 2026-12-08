"""Vues API pour notes, publication (Note 6), délibérations, palmarès et mémoires."""
import uuid
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsRegistrarOrReadOnly, scope_queryset_by_entity
from core.rules_engine import evaluate_student_academic_standing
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

    def perform_update(self, serializer):
        instance = self.get_object()
        old_avg = instance.moyenne_cours
        platform = PlatformConfig.objects.first()
        motif = self.request.data.get('motif', '').strip()
        if (not platform or platform.exiger_motif_modification_note) and not motif:
            motif = 'Rectification pédagogique'

        updated = serializer.save(saisi_par=self.request.user.nom_complet)
        GradeAuditEntry.objects.create(
            id=f'GAUD-{uuid.uuid4().hex[:8].upper()}',
            grade=updated,
            auteur=self.request.user.nom_complet,
            role=self.request.user.role,
            ancienne_note=old_avg,
            nouvelle_note=updated.moyenne_cours,
            motif=motif,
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
