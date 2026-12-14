"""Vues API pour dossiers étudiants, inscriptions (Notes 1, 2, 3, 5), mouvements et admissions."""
import re
import uuid
from django.db import transaction
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from core.permissions import REGISTRARIAT_ROLES, IsRegistrarOrReadOnly, scope_queryset_by_entity
from core.rules_engine import can_student_register_pedagogically, evaluate_student_academic_standing
from apps.actes_paiements.models import PaymentRecord
from apps.cours.models import AcademicPeriod, Course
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


CLOSED_STUDENT_STATUSES = ('DOSSIER_FERME', 'ABANDON', 'DIPLOME')


def _digits_only(value: str) -> str:
    return ''.join(ch for ch in (value or '') if ch.isdigit())


def _normalize_campaign_year(raw: str) -> str:
    text = (raw or '').strip()
    if not text:
        return ''
    m = re.search(r'(20\d{2})\s*[-/]\s*(20\d{2})', text)
    if m:
        return f'{m.group(1)}-{m.group(2)}'
    m_yr = re.search(r'\b(20\d{2})\b', text)
    if m_yr:
        y = int(m_yr.group(1))
        return f'{y}-{y + 1}'
    return text.upper()


def _resolve_student_campaign_fields(
    campagne_admission: str = '',
    promotion: str = '',
    code_etudiant: str = '',
    date_entree=None,
) -> str:
    if campagne_admission:
        return _normalize_campaign_year(campagne_admission)
    m_span = re.search(r'(20\d{2})\s*[-/]\s*(20\d{2})', promotion or '')
    if m_span:
        return f'{m_span.group(1)}-{m_span.group(2)}'
    m_code = re.search(r'-(20\d{2})-', code_etudiant or '')
    if m_code:
        y = int(m_code.group(1))
        return f'{y}-{y + 1}'
    m_promo = re.search(r'\b(20\d{2})\b', promotion or '')
    if m_promo:
        y = int(m_promo.group(1))
        return f'{y}-{y + 1}'
    if date_entree:
        y = date_entree.year
        return f'{y}-{y + 1}'
    return ''


def _find_conflicting_active_students(
    nif: str = '',
    cin: str = '',
    email: str = '',
    target_entity_id: str = '',
    target_campaign: str = '',
    exclude_id: str = '',
    new_status_is_closed: bool = False,
):
    nif_digits = _digits_only(nif)
    cin_digits = _digits_only(cin)
    email_norm = (email or '').strip().lower()
    target_entity_norm = (target_entity_id or '').strip().upper()
    target_campaign_norm = _normalize_campaign_year(target_campaign)

    qs = Student.objects.select_related('entity').all()
    if exclude_id:
        qs = qs.exclude(id=exclude_id)
    conflicts = []
    for stu in qs:
        is_match = (
            (nif_digits and _digits_only(stu.nif) == nif_digits)
            or (cin_digits and _digits_only(stu.cin) == cin_digits)
            or (email_norm and (stu.email or '').strip().lower() == email_norm)
        )
        if not is_match:
            continue
        stu_entity = (stu.entity_id or '').strip().upper()
        stu_campaign = _resolve_student_campaign_fields(
            getattr(stu, 'campagne_admission', ''),
            stu.promotion,
            stu.code_etudiant,
            stu.date_entree,
        )
        is_active = stu.statut not in CLOSED_STUDENT_STATUSES
        is_same_entity = bool(target_entity_norm and stu_entity == target_entity_norm)
        is_same_campaign = bool(target_campaign_norm and stu_campaign == target_campaign_norm)

        if is_same_entity and is_same_campaign:
            conflicts.append(stu)
        elif not new_status_is_closed and is_active:
            if is_same_entity:
                conflicts.append(stu)
            elif is_same_campaign:
                continue
            else:
                conflicts.append(stu)
    return conflicts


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

    def _next_student_code(self, entity, campaign_year: str = '') -> str:
        year = (
            campaign_year[:4]
            if campaign_year and len(campaign_year) >= 4 and campaign_year[:4].isdigit()
            else str(timezone.now().year)
        )
        seq_num = Student.objects.filter(entity=entity).count() + 1
        code = f'UEH-{year}-{entity.id}-{seq_num:05d}'
        while Student.objects.filter(code_etudiant=code).exists():
            seq_num += 1
            code = f'UEH-{year}-{entity.id}-{seq_num:05d}'
        return code

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        statut_val = serializer.validated_data.get('statut', 'DOSSIER_OUVERT')
        target_entity = serializer.validated_data.get('entity')
        target_campaign = _resolve_student_campaign_fields(
            serializer.validated_data.get('campagne_admission', ''),
            serializer.validated_data.get('promotion', ''),
            serializer.validated_data.get('code_etudiant', ''),
            serializer.validated_data.get('date_entree'),
        )
        conflicts = _find_conflicting_active_students(
            nif=serializer.validated_data.get('nif', ''),
            cin=serializer.validated_data.get('cin', ''),
            email=serializer.validated_data.get('email', ''),
            target_entity_id=target_entity.id if target_entity else '',
            target_campaign=target_campaign,
            new_status_is_closed=(statut_val in CLOSED_STUDENT_STATUSES),
        )
        if conflicts:
            summary = ', '.join(f'{c.entity_id} ({c.code_etudiant} · {c.statut})' for c in conflicts)
            return Response(
                {
                    'detail': f'Immatriculation bloquée : dossier incompatible ou doublon détecté sur la même entité/campagne ({summary}).'
                },
                status=status.HTTP_409_CONFLICT,
            )
        with transaction.atomic():
            stu_id = serializer.validated_data.get('id') or f'STU-{uuid.uuid4().hex[:8].upper()}'
            code = serializer.validated_data.get('code_etudiant') or self._next_student_code(target_entity, target_campaign)
            student = serializer.save(
                id=stu_id,
                code_etudiant=code,
                campagne_admission=serializer.validated_data.get('campagne_admission') or target_campaign,
            )
            if student.frais_acquittes and student.verification_dossier_effectuee:
                period_obj = (
                    AcademicPeriod.objects.filter(entity=target_entity, statut='EN_COURS').first()
                    or AcademicPeriod.objects.filter(entity=target_entity).first()
                )
                if period_obj and not PaymentRecord.objects.filter(student=student, period=period_obj).exists():
                    PaymentRecord.objects.create(
                        id=f'PAY-{uuid.uuid4().hex[:8].upper()}',
                        student=student,
                        entity=target_entity,
                        period=period_obj,
                        montant_htg=target_entity.frais_scolarite_annuel_htg,
                        mode_paiement='CAISSE_UEH',
                        reference_bordereau=f'BORD-{target_entity.sigle}-{timezone.now().strftime("%Y%m%d%H%M%S")}-{uuid.uuid4().hex[:3].upper()}',
                        date_paiement=timezone.now().date(),
                        statut='ACQUITTE',
                        valide_par=request.user.nom_complet,
                        date_validation=timezone.now().date(),
                    )
            AuditLog.objects.create(
                utilisateur=request.user.nom_complet,
                role=request.user.role,
                entity_id=student.entity_id,
                module='students',
                action='Création / immatriculation dossier étudiant',
                cible=f'{student.code_etudiant} — {student.prenom} {student.nom}',
                niveau='SENSIBLE',
            )
        return Response(StudentSerializer(student).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def update_status(self, request, pk=None):
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Non autorisé.'}, status=status.HTTP_403_FORBIDDEN)
        student = self.get_object()
        new_status = request.data.get('statut')
        motif = request.data.get('motif', 'Décision administrative')
        if new_status not in CLOSED_STUDENT_STATUSES:
            target_campaign = _resolve_student_campaign_fields(
                getattr(student, 'campagne_admission', ''),
                student.promotion,
                student.code_etudiant,
                student.date_entree,
            )
            conflicts = _find_conflicting_active_students(
                nif=student.nif,
                cin=student.cin,
                email=student.email,
                target_entity_id=student.entity_id,
                target_campaign=target_campaign,
                exclude_id=student.id,
            )
            if conflicts:
                summary = ', '.join(f'{c.entity_id} ({c.code_etudiant} · {c.statut})' for c in conflicts)
                return Response(
                    {
                        'detail': f'Réactivation impossible : un parcours universitaire incompatible est actif pour cette identité ({summary}).'
                    },
                    status=status.HTTP_409_CONFLICT,
                )
        old_status = student.statut
        student.statut = new_status
        student.conditions_passage_remplies = new_status in ('EN_COURS', 'DOSSIER_OUVERT', 'DIPLOME')
        student.save(update_fields=['statut', 'conditions_passage_remplies'])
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

    @action(detail=False, methods=['post'])
    def promote_bulk(self, request):
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Action réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        student_ids = request.data.get('student_ids', [])
        target_level = (request.data.get('target_level') or '').strip()
        if not student_ids or not target_level:
            return Response({'detail': 'student_ids et target_level requis.'}, status=status.HTTP_400_BAD_REQUEST)
        qs = self.get_queryset().filter(id__in=student_ids)
        updated = qs.update(
            niveau_actuel=target_level,
            conditions_passage_remplies=True,
            statut='EN_COURS',
        )
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=request.user.entity_id,
            module='deliberations',
            action=f'Promotion collective vers {target_level}',
            cible=f'{updated} étudiant(s)',
            niveau='CRITIQUE',
        )
        return Response({'promoted_count': updated, 'target_level': target_level})

    @action(detail=False, methods=['post'])
    def bulk_import(self, request):
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Action réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        rows = request.data.get('rows', [])
        if not isinstance(rows, list):
            return Response({'detail': 'Liste rows requise.'}, status=status.HTTP_400_BAD_REQUEST)
        added = 0
        skipped = 0
        created_students = []
        for r in rows:
            entity_id = r.get('entity') or request.user.entity_id
            if request.user.role in ('DOYEN', 'SECRETARIAT') and entity_id != request.user.entity_id:
                skipped += 1
                continue
            ser = StudentSerializer(data={**r, 'entity': entity_id})
            if not ser.is_valid():
                skipped += 1
                continue
            d = ser.validated_data
            target_campaign = _resolve_student_campaign_fields(
                d.get('campagne_admission', ''),
                d.get('promotion', ''),
                d.get('code_etudiant', ''),
                d.get('date_entree'),
            )
            conflicts = _find_conflicting_active_students(
                nif=d.get('nif', ''),
                cin=d.get('cin', ''),
                email=d.get('email', ''),
                target_entity_id=entity_id,
                target_campaign=target_campaign,
                new_status_is_closed=(d.get('statut', 'DOSSIER_OUVERT') in CLOSED_STUDENT_STATUSES),
            )
            if conflicts:
                skipped += 1
                continue
            stu_id = d.get('id') or f'STU-{uuid.uuid4().hex[:8].upper()}'
            code = d.get('code_etudiant') or self._next_student_code(d['entity'], target_campaign)
            stu = ser.save(id=stu_id, code_etudiant=code, campagne_admission=d.get('campagne_admission') or target_campaign)
            created_students.append(StudentSerializer(stu).data)
            added += 1
        if added:
            AuditLog.objects.create(
                utilisateur=request.user.nom_complet,
                role=request.user.role,
                entity_id=request.user.entity_id,
                module='admin_import',
                action=f'Importation en masse de {added} étudiant(s)',
                cible=f'{added} ajouté(s), {skipped} ignoré(s)',
                niveau='SENSIBLE',
            )
        return Response({'added': added, 'skipped': skipped, 'created': created_students})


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

    def perform_create(self, serializer):
        mv_id = serializer.validated_data.get('id') or f'MOV-{uuid.uuid4().hex[:8].upper()}'
        mv = serializer.save(id=mv_id)
        AuditLog.objects.create(
            utilisateur=self.request.user.nom_complet,
            role=self.request.user.role,
            entity_id=mv.entity_id,
            module='movements',
            action=f'Demande mouvement académique ({mv.type})',
            cible=mv.student.code_etudiant,
            niveau='INFO',
        )

    @action(detail=True, methods=['post'])
    def decide(self, request, pk=None):
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Réservé au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        mv = self.get_object()
        decision = request.data.get('statut')
        if decision not in ('APPROUVE', 'REFUSE'):
            return Response({'detail': 'Statut invalide.'}, status=status.HTTP_400_BAD_REQUEST)
        with transaction.atomic():
            mv.statut = decision
            mv.traite_par = request.user.nom_complet
            mv.save(update_fields=['statut', 'traite_par'])

            if decision == 'APPROUVE':
                stu = mv.student
                if mv.type == 'CONGE':
                    stu.statut = 'CONGE'
                    stu.save(update_fields=['statut'])
                elif mv.type == 'ABANDON':
                    stu.statut = 'ABANDON'
                    stu.conditions_passage_remplies = False
                    stu.save(update_fields=['statut', 'conditions_passage_remplies'])
                elif mv.type == 'REPRISE_DOSSIER':
                    stu.statut = 'DOSSIER_OUVERT'
                    stu.conditions_passage_remplies = True
                    stu.save(update_fields=['statut', 'conditions_passage_remplies'])
                elif mv.type == 'TRANSFERT' and mv.entite_cible:
                    stu.entity_id = mv.entite_cible
                    stu.save(update_fields=['entity'])

            AuditLog.objects.create(
                utilisateur=request.user.nom_complet,
                role=request.user.role,
                entity_id=mv.entity_id,
                module='movements',
                action=f'Décision mouvement ({mv.type} -> {decision})',
                cible=mv.student.code_etudiant,
                niveau='SENSIBLE',
            )
        return Response(AcademicMovementSerializer(mv).data)


class AdmissionImportRecordViewSet(viewsets.ModelViewSet):
    queryset = AdmissionImportRecord.objects.all()
    serializer_class = AdmissionImportRecordSerializer
    permission_classes = [IsAuthenticated, IsRegistrarOrReadOnly]

    def get_queryset(self):
        return scope_queryset_by_entity(super().get_queryset(), self.request.user)

    def perform_create(self, serializer):
        imp_id = serializer.validated_data.get('id') or f'ADM-IMP-{uuid.uuid4().hex[:6].upper()}'
        serializer.save(id=imp_id)

    @action(detail=True, methods=['post'])
    def immatriculate(self, request, pk=None):
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Action réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        adm = self.get_object()
        if adm.statut_import == 'IMMATRICULE':
            return Response({'detail': 'Ce dossier d’admission est déjà immatriculé.'}, status=status.HTTP_400_BAD_REQUEST)
        platform = PlatformConfig.objects.first()
        campaign = platform.annee_academique_active if platform else '2025-2026'
        conflicts = _find_conflicting_active_students(
            nif=adm.nif,
            cin=adm.cin,
            email=f'{adm.prenom}.{adm.nom}@ueh.edu.ht',
            target_entity_id=adm.entity_id,
            target_campaign=campaign,
        )
        if conflicts:
            summary = ', '.join(f'{c.entity_id} ({c.code_etudiant} · {c.statut})' for c in conflicts)
            return Response(
                {'detail': f'Immatriculation bloquée : parcours incompatible actif ({summary}).'},
                status=status.HTTP_409_CONFLICT,
            )

        with transaction.atomic():
            year = campaign[:4] if campaign[:4].isdigit() else str(timezone.now().year)
            seq_num = Student.objects.filter(entity=adm.entity).count() + 1
            code = f'UEH-{year}-{adm.entity_id}-{seq_num:05d}'
            while Student.objects.filter(code_etudiant=code).exists():
                seq_num += 1
                code = f'UEH-{year}-{adm.entity_id}-{seq_num:05d}'
            student = Student.objects.create(
                id=f'STU-{uuid.uuid4().hex[:8].upper()}',
                code_etudiant=code,
                nif=adm.nif,
                cin=adm.cin,
                nom=adm.nom,
                prenom=adm.prenom,
                sexe=adm.sexe,
                date_naissance=adm.date_naissance,
                lieu_naissance=adm.lieu_naissance,
                email=f'{adm.prenom}.{adm.nom}@ueh.edu.ht'.lower().replace(' ', ''),
                telephone='+509 3700-0000',
                adresse='Port-au-Prince, Haïti',
                entity=adm.entity,
                program=adm.program,
                niveau_actuel=adm.program.niveau,
                promotion=f'Promo {year}',
                campagne_admission=campaign,
                statut='DOSSIER_OUVERT',
                frais_acquittes=adm.frais_admission_payes,
                conditions_passage_remplies=True,
                verification_dossier_effectuee=False,
                date_entree=timezone.now().date(),
            )
            adm.statut_import = 'IMMATRICULE'
            adm.save(update_fields=['statut_import'])
            AuditLog.objects.create(
                utilisateur=request.user.nom_complet,
                role=request.user.role,
                entity_id=adm.entity_id,
                module='admin_import',
                action='Immatriculation passerelle admission -> GP7 Web',
                cible=f'{adm.reference_admission} -> {code}',
                niveau='SENSIBLE',
            )
        return Response({
            'student': StudentSerializer(student).data,
            'admission': AdmissionImportRecordSerializer(adm).data,
        })
