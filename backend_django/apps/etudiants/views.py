"""Vues API pour dossiers étudiants, inscriptions (Notes 1, 2, 3, 5), mouvements et admissions."""
import uuid
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from core.permissions import REGISTRARIAT_ROLES, IsRegistrarOrReadOnly, scope_queryset_by_entity
from core.rules_engine import can_student_register_pedagogically, evaluate_student_academic_standing
from apps.cours.models import Course
from apps.entites.models import PlatformConfig
from apps.notes.models import GradeRecord
from apps.portail.models import AuditLog
from .models import AcademicMovement, AdmissionImportRecord, Enrollment, Student
from .permissions import StudentAccessPermission
from .serializers import (
    AcademicMovementSerializer,
    AdmissionImportRecordSerializer,
    EnrollmentSerializer,
    StudentSerializer,
)


class StudentViewSet(viewsets.ModelViewSet):
    queryset = Student.objects.select_related('entity', 'program').all()
    serializer_class = StudentSerializer
    permission_classes = [StudentAccessPermission]
    filterset_fields = ['entity_id', 'program_id', 'statut', 'frais_acquittes', 'verification_dossier_effectuee']
    search_fields = ['code_etudiant', 'nif', 'cin', 'nom', 'prenom', 'email']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role == 'ETUDIANT':
            return qs.filter(id=user.linked_student_id)
        if user.role == 'PROFESSEUR':
            prof_course_ids = Course.objects.filter(professeur_id=user.linked_professor_id).values_list('id', flat=True)
            enrolled_student_ids = set()
            for enr in Enrollment.objects.filter(entity_id=user.entity_id):
                if set(enr.cours_obligatoires_ids + enr.cours_optionnels_ids) & set(prof_course_ids):
                    enrolled_student_ids.add(enr.student_id)
            return qs.filter(id__in=enrolled_student_ids)
        return scope_queryset_by_entity(qs, user)

    @action(detail=True, methods=['post'])
    def verify_dossier(self, request, pk=None):
        """Confirmation vérification physique (Note 3)."""
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Action réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        student = self.get_object()
        student.verification_dossier_effectuee = True
        student.save(update_fields=['verification_dossier_effectuee'])
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=student.entity_id,
            module='verification',
            action='Vérification dossier physique (Note 3)',
            cible=student.code_etudiant,
            niveau='SENSIBLE',
        )
        return Response(StudentSerializer(student).data)

    @action(detail=True, methods=['get'])
    def standing(self, request, pk=None):
        """Évaluation en direct par le moteur de règles académiques UEH."""
        student = self.get_object()
        grades = GradeRecord.objects.select_related('course').filter(student=student)
        if request.user.role == 'ETUDIANT':
            grades = grades.filter(statut_publication='PUBLIE')
        result = evaluate_student_academic_standing(student, student.entity, student.program, list(grades))
        eligibility = can_student_register_pedagogically(student)
        return Response({'standing': result, 'eligibility': eligibility})

    @action(detail=True, methods=['post'])
    def update_status(self, request, pk=None):
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Non autorisé.'}, status=status.HTTP_403_FORBIDDEN)
        student = self.get_object()
        new_status = request.data.get('statut')
        motif = request.data.get('motif', 'Décision administrative')
        old_status = student.statut
        student.statut = new_status
        student.save(update_fields=['statut'])
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=student.entity_id,
            module='statuses',
            action='Changement de statut étudiant',
            cible=student.code_etudiant,
            avant=old_status,
            apres=f'{new_status} ({motif})',
            niveau='CRITIQUE' if new_status in ('DOSSIER_FERME', 'ABANDON') else 'SENSIBLE',
        )
        return Response(StudentSerializer(student).data)


class EnrollmentViewSet(viewsets.ModelViewSet):
    queryset = Enrollment.objects.select_related('student', 'entity', 'program', 'period').all()
    serializer_class = EnrollmentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role == 'ETUDIANT':
            return qs.filter(student_id=user.linked_student_id)
        return scope_queryset_by_entity(qs, user)

    def create(self, request, *args, **kwargs):
        user = request.user
        if user.role in ('AUDITEUR', 'PROFESSEUR'):
            return Response({'detail': 'Rôle non autorisé à inscrire.'}, status=status.HTTP_403_FORBIDDEN)

        student = Student.objects.select_related('entity').get(pk=request.data.get('student'))
        if user.role == 'ETUDIANT' and student.id != user.linked_student_id:
            return Response({'detail': 'Isolation Note 8 : accès refusé.'}, status=status.HTTP_403_FORBIDDEN)
        if user.role not in ('ADMIN', 'REGISTRAIRE_CENTRAL', 'ETUDIANT') and student.entity_id != user.entity_id:
            return Response({'detail': 'Isolation par entité : accès refusé.'}, status=status.HTTP_403_FORBIDDEN)

        platform = PlatformConfig.objects.first()
        if (not platform or platform.validation_dossier_note3_obligatoire) and not student.verification_dossier_effectuee:
            return Response({'detail': 'Inscription bloquée (Note 3) : dossier non vérifié.'}, status=status.HTTP_400_BAD_REQUEST)
        if ((not platform or platform.controle_paiement_note5_obligatoire) and not student.frais_acquittes) or not student.conditions_passage_remplies:
            return Response({'detail': 'Inscription bloquée (Note 1/5) : paiement ou passage manquant.'}, status=status.HTTP_400_BAD_REQUEST)

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        opt_ids = serializer.validated_data.get('cours_optionnels_ids', [])
        opt_credits = sum(Course.objects.filter(id__in=opt_ids).values_list('credits', flat=True))
        if opt_credits > student.entity.credits_optionnels_max_par_periode:
            return Response(
                {'detail': f'Plafond dépassé : max {student.entity.credits_optionnels_max_par_periode} crédits optionnels.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        period = serializer.validated_data['period']
        existing = Enrollment.objects.filter(student=student, period=period).first()
        if existing and not period.modification_choix_ouverte:
            return Response(
                {'detail': 'Modification refusée (Note 2) : période de modification close.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if existing:
            for k, v in serializer.validated_data.items():
                setattr(existing, k, v)
            existing.statut = 'MODIFIEE'
            existing.save()
            enr = existing
        else:
            enr = serializer.save(
                id=f'ENR-{uuid.uuid4().hex[:8].upper()}',
                numero_fiche=f'FICHE-{student.entity_id}-{timezone.now().strftime("%H%M%S")}',
                statut='VALIDEE',
            )
            student.statut = 'EN_COURS'
            student.save(update_fields=['statut'])

        return Response(EnrollmentSerializer(enr).data, status=status.HTTP_201_CREATED)


class AcademicMovementViewSet(viewsets.ModelViewSet):
    queryset = AcademicMovement.objects.select_related('student', 'entity').all()
    serializer_class = AcademicMovementSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role == 'ETUDIANT':
            return qs.filter(student_id=user.linked_student_id)
        return scope_queryset_by_entity(qs, user)

    @action(detail=True, methods=['post'])
    def decide(self, request, pk=None):
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Réservé au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        mv = self.get_object()
        decision = request.data.get('statut')
        if decision not in ('APPROUVE', 'REFUSE'):
            return Response({'detail': 'Statut invalide.'}, status=status.HTTP_400_BAD_REQUEST)
        mv.statut = decision
        mv.traite_par = request.user.nom_complet
        mv.save(update_fields=['statut', 'traite_par'])
        return Response(AcademicMovementSerializer(mv).data)


class AdmissionImportRecordViewSet(viewsets.ModelViewSet):
    queryset = AdmissionImportRecord.objects.all()
    serializer_class = AdmissionImportRecordSerializer
    permission_classes = [IsAuthenticated, IsRegistrarOrReadOnly]

    def get_queryset(self):
        return scope_queryset_by_entity(super().get_queryset(), self.request.user)
