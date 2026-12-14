"""Vues API pour actes académiques (QR verify, révocation) et paiements (contrôle Note 5)."""
import uuid
from django.db import transaction
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import REGISTRARIAT_ROLES, scope_queryset_by_entity
from core.rules_engine import evaluate_student_academic_standing
from apps.cours.models import AcademicPeriod
from apps.entites.models import PlatformConfig
from apps.etudiants.models import Student
from apps.notes.models import GradeRecord
from apps.portail.models import AuditLog
from .models import AcademicAct, PaymentRecord
from .permissions import ActAccessPermission, PaymentAccessPermission
from .serializers import AcademicActSerializer, PaymentRecordSerializer


def _check_note5_payment_eligibility(student: Student):
    platform = PlatformConfig.objects.first()
    if (not platform or platform.validation_dossier_note3_obligatoire) and not student.verification_dossier_effectuee:
        return False, 'Paiement bloqué (Note 3/5) : le dossier physique n’a pas encore été vérifié.'
    if (not platform or platform.controle_paiement_note5_obligatoire) and not student.conditions_passage_remplies:
        return False, 'Paiement bloqué (Note 5) : les conditions de passage académiques ne sont pas remplies.'
    return True, ''


class AcademicActViewSet(viewsets.ModelViewSet):
    queryset = AcademicAct.objects.select_related('student', 'entity', 'program', 'period').all()
    serializer_class = AcademicActSerializer
    permission_classes = [ActAccessPermission]
    filterset_fields = ['entity_id', 'type', 'statut', 'student_id', 'period_id']
    search_fields = ['numero_serie', 'code_verification_qr', 'student__code_etudiant', 'student__nom', 'student__prenom']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role == 'ETUDIANT':
            return qs.filter(student_id=user.linked_student_id)
        return scope_queryset_by_entity(qs, user)

    def perform_create(self, serializer):
        platform = PlatformConfig.objects.first()
        prefix = platform.prefixe_actes_officiels if platform else 'UEH-DREG'
        student = serializer.validated_data['student']
        entity = serializer.validated_data['entity']
        grades = list(GradeRecord.objects.select_related('course').filter(student=student, statut_publication='PUBLIE'))
        standing = evaluate_student_academic_standing(student, entity, student.program, grades)

        act_id = f'ACT-{uuid.uuid4().hex[:8].upper()}'
        numero_serie = f'{prefix}-{entity.sigle}-{timezone.now().year}-{uuid.uuid4().hex[:6].upper()}'
        qr_code = f'QR-{uuid.uuid4().hex[:12].upper()}'

        act = serializer.save(
            id=act_id,
            numero_serie=numero_serie,
            code_verification_qr=qr_code,
            emis_par=self.request.user.nom_complet,
            mention=serializer.validated_data.get('mention') or standing['mention'],
            moyenne_generale=serializer.validated_data.get('moyenne_generale') or standing['moyenne_generale'],
        )
        AuditLog.objects.create(
            utilisateur=self.request.user.nom_complet,
            role=self.request.user.role,
            entity_id=act.entity_id,
            module='acts_generator',
            action=f'Émission acte officiel ({act.type})',
            cible=f'{act.numero_serie} · {student.code_etudiant}',
            niveau='SENSIBLE',
        )

    @action(detail=True, methods=['post'])
    def revoke(self, request, pk=None):
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Révocation réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        act = self.get_object()
        motif = request.data.get('motif', 'Irrégularité administrative')
        act.statut = 'REVOQUE'
        act.save(update_fields=['statut'])
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=act.entity_id,
            module='acts_registry',
            action='Révocation acte officiel',
            cible=act.numero_serie,
            avant='VALIDE',
            apres=f'REVOQUE ({motif})',
            niveau='CRITIQUE',
        )
        return Response(AcademicActSerializer(act).data)


class PublicVerifyActAPIView(APIView):
    """Vérification publique par QR / numéro de série (sans authentification)."""
    permission_classes = [AllowAny]

    def get(self, request):
        code = (request.query_params.get('code') or '').strip()
        if not code:
            return Response({'detail': 'Paramètre code requis.'}, status=status.HTTP_400_BAD_REQUEST)
        act = AcademicAct.objects.select_related('student', 'entity', 'program', 'period').filter(
            code_verification_qr__iexact=code
        ).first() or AcademicAct.objects.select_related('student', 'entity', 'program', 'period').filter(
            numero_serie__iexact=code
        ).first()
        if not act:
            return Response({'valid': False, 'detail': 'Aucun acte officiel trouvé pour ce code.'}, status=status.HTTP_404_NOT_FOUND)
        return Response({
            'valid': act.statut == 'VALIDE',
            'statut': act.statut,
            'numeroSerie': act.numero_serie,
            'codeVerificationQR': act.code_verification_qr,
            'type': act.type,
            'etudiant': f'{act.student.prenom} {act.student.nom}',
            'codeEtudiant': act.student.code_etudiant,
            'entite': act.entity.sigle,
            'entityId': act.entity_id,
            'programme': act.program.nom,
            'periodNom': act.period.nom if act.period else '',
            'dateEmission': act.date_emission,
            'signataire': act.signataire,
            'mention': act.mention,
            'moyenneGenerale': act.moyenne_generale,
        })


class PaymentRecordViewSet(viewsets.ModelViewSet):
    queryset = PaymentRecord.objects.select_related('student', 'entity', 'period').all()
    serializer_class = PaymentRecordSerializer
    permission_classes = [PaymentAccessPermission]
    filterset_fields = ['entity_id', 'period_id', 'student_id', 'mode_paiement', 'statut']
    search_fields = ['reference_bordereau', 'student__code_etudiant', 'student__nom', 'student__prenom']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role == 'ETUDIANT':
            return qs.filter(student_id=user.linked_student_id)
        return scope_queryset_by_entity(qs, user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        student = serializer.validated_data['student']
        target_statut = serializer.validated_data.get('statut', 'EN_ATTENTE')
        if target_statut in ('ACQUITTE', 'EXONERE'):
            ok, msg = _check_note5_payment_eligibility(student)
            if not ok:
                return Response({'detail': msg}, status=status.HTTP_400_BAD_REQUEST)

        extra = {'id': f'PAY-{uuid.uuid4().hex[:8].upper()}'}
        if target_statut in ('ACQUITTE', 'EXONERE'):
            extra['valide_par'] = request.user.nom_complet
            extra['date_validation'] = timezone.now().date()
        payment = serializer.save(**extra)
        if payment.statut in ('ACQUITTE', 'EXONERE'):
            student.frais_acquittes = True
            student.save(update_fields=['frais_acquittes'])
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=payment.entity_id,
            module='payments',
            action='Enregistrement bordereau paiement',
            cible=f'{payment.reference_bordereau} · {student.code_etudiant}',
            apres=f'{payment.montant_htg} HTG ({payment.statut})',
            niveau='SENSIBLE',
        )
        return Response(PaymentRecordSerializer(payment).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def validate_payment(self, request, pk=None):
        """Validation comptable d'un bordereau (respect strict Note 5)."""
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Validation réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        payment = self.get_object()
        student = payment.student
        ok, msg = _check_note5_payment_eligibility(student)
        if not ok:
            return Response({'detail': msg}, status=status.HTTP_400_BAD_REQUEST)

        target_statut = request.data.get('statut', 'ACQUITTE')
        if target_statut not in ('ACQUITTE', 'EXONERE'):
            return Response({'detail': 'Statut de validation invalide.'}, status=status.HTTP_400_BAD_REQUEST)

        payment.statut = target_statut
        payment.valide_par = request.user.nom_complet
        payment.date_validation = timezone.now().date()
        payment.save(update_fields=['statut', 'valide_par', 'date_validation'])

        student.frais_acquittes = True
        student.save(update_fields=['frais_acquittes'])

        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=payment.entity_id,
            module='payments',
            action='Validation paiement (Note 5)',
            cible=f'{payment.reference_bordereau} · {student.code_etudiant}',
            apres=target_statut,
            niveau='SENSIBLE',
        )
        return Response(PaymentRecordSerializer(payment).data)

    @action(detail=False, methods=['post'])
    def validate_for_student(self, request):
        if request.user.role not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Validation réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        student_id = request.data.get('student_id') or request.data.get('student')
        student = Student.objects.select_related('entity').filter(pk=student_id).first()
        if not student:
            return Response({'detail': 'Étudiant introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if request.user.role in ('DOYEN', 'SECRETARIAT') and student.entity_id != request.user.entity_id:
            return Response({'detail': 'Isolation par entité : action non autorisée.'}, status=status.HTTP_403_FORBIDDEN)

        ok, msg = _check_note5_payment_eligibility(student)
        if not ok:
            return Response({'detail': msg}, status=status.HTTP_400_BAD_REQUEST)

        period = (
            AcademicPeriod.objects.filter(entity=student.entity, statut='EN_COURS').first()
            or AcademicPeriod.objects.filter(entity=student.entity).first()
        )
        if not period:
            return Response({'detail': 'Aucune période académique trouvée pour cette entité.'}, status=status.HTTP_400_BAD_REQUEST)

        raw_amount = request.data.get('montant_htg')
        custom_amount = None
        if raw_amount is not None and raw_amount != '':
            try:
                custom_amount = float(raw_amount)
            except (TypeError, ValueError):
                return Response({'detail': 'Montant invalide.'}, status=status.HTTP_400_BAD_REQUEST)
            if custom_amount < 0:
                return Response({'detail': 'Le montant doit être positif.'}, status=status.HTTP_400_BAD_REQUEST)

        resolved_amount = custom_amount if custom_amount is not None else student.entity.frais_scolarite_annuel_htg

        with transaction.atomic():
            pending = PaymentRecord.objects.filter(student=student, statut='EN_ATTENTE').first()
            if pending:
                pending.statut = 'ACQUITTE'
                pending.montant_htg = resolved_amount
                pending.valide_par = request.user.nom_complet
                pending.date_validation = timezone.now().date()
                pending.save(update_fields=['statut', 'montant_htg', 'valide_par', 'date_validation'])
                payment = pending
            else:
                payment = PaymentRecord.objects.create(
                    id=f'PAY-{uuid.uuid4().hex[:8].upper()}',
                    student=student,
                    entity=student.entity,
                    period=period,
                    montant_htg=resolved_amount,
                    mode_paiement=request.data.get('mode_paiement', 'BANQUE_BNC'),
                    reference_bordereau=request.data.get('reference_bordereau')
                    or f'BNC-{student.entity.sigle}-{timezone.now().strftime("%Y%m%d%H%M%S")}',
                    date_paiement=timezone.now().date(),
                    statut='ACQUITTE',
                    valide_par=request.user.nom_complet,
                    date_validation=timezone.now().date(),
                )
            student.frais_acquittes = True
            student.save(update_fields=['frais_acquittes'])
            AuditLog.objects.create(
                utilisateur=request.user.nom_complet,
                role=request.user.role,
                entity_id=student.entity_id,
                module='payments',
                action='Validation frais de scolarité (Note 5)',
                cible=f'{student.code_etudiant} · {payment.reference_bordereau}',
                avant='Non acquitté',
                apres=f'Acquitté ({resolved_amount} HTG)',
                niveau='SENSIBLE',
            )
        return Response(PaymentRecordSerializer(payment).data)

    @action(detail=False, methods=['post'])
    def digital_pay(self, request):
        student_id = (
            request.user.linked_student_id
            if request.user.role == 'ETUDIANT'
            else (request.data.get('student_id') or request.data.get('student'))
        )
        student = Student.objects.select_related('entity').filter(pk=student_id).first()
        if not student:
            return Response({'detail': 'Dossier étudiant introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if request.user.role in ('DOYEN', 'SECRETARIAT') and student.entity_id != request.user.entity_id:
            return Response({'detail': 'Isolation par entité : action non autorisée.'}, status=status.HTTP_403_FORBIDDEN)

        ok, msg = _check_note5_payment_eligibility(student)
        if not ok:
            return Response({'detail': msg}, status=status.HTTP_400_BAD_REQUEST)

        channel = request.data.get('mode_paiement', 'MONCASH')
        if channel not in ('MONCASH', 'NATCASH'):
            return Response({'detail': 'Canal mobile invalide (MONCASH ou NATCASH).'}, status=status.HTTP_400_BAD_REQUEST)
        raw_phone = request.data.get('phone') or request.data.get('numero_telephone') or ''
        phone = ''.join(ch for ch in str(raw_phone) if ch.isdigit())
        if len(phone) < 8:
            return Response({'detail': 'Numéro MonCash / NatCash invalide (8 chiffres minimum).'}, status=status.HTTP_400_BAD_REQUEST)

        raw_amount = request.data.get('montant_htg')
        custom_amount = None
        if raw_amount is not None and raw_amount != '':
            try:
                custom_amount = float(raw_amount)
            except (TypeError, ValueError):
                return Response({'detail': 'Montant invalide.'}, status=status.HTTP_400_BAD_REQUEST)
            if custom_amount < 0:
                return Response({'detail': 'Le montant doit être positif.'}, status=status.HTTP_400_BAD_REQUEST)
        resolved_amount = custom_amount if custom_amount is not None else student.entity.frais_scolarite_annuel_htg

        period = (
            AcademicPeriod.objects.filter(entity=student.entity, statut='EN_COURS').first()
            or AcademicPeriod.objects.filter(entity=student.entity).first()
        )
        if not period:
            return Response({'detail': 'Aucune période académique trouvée pour cette entité.'}, status=status.HTTP_400_BAD_REQUEST)

        ref = f'{ "MC" if channel == "MONCASH" else "NC" }-{timezone.now().year}-{uuid.uuid4().hex[:6].upper()}'
        with transaction.atomic():
            payment = PaymentRecord.objects.create(
                id=f'PAY-{uuid.uuid4().hex[:8].upper()}',
                student=student,
                entity=student.entity,
                period=period,
                montant_htg=resolved_amount,
                mode_paiement=channel,
                reference_bordereau=ref,
                date_paiement=timezone.now().date(),
                statut='ACQUITTE',
                valide_par=f'Passerelle {channel} ({phone[-4:]})',
                date_validation=timezone.now().date(),
            )
            student.frais_acquittes = True
            student.save(update_fields=['frais_acquittes'])
            AuditLog.objects.create(
                utilisateur=request.user.nom_complet,
                role=request.user.role,
                entity_id=student.entity_id,
                module='payments',
                action=f'Paiement électronique {channel}',
                cible=f'{student.code_etudiant} · Réf {ref}',
                avant='Non acquitté',
                apres=f'Acquitté ({payment.montant_htg} HTG)',
                niveau='SENSIBLE',
            )
        return Response(PaymentRecordSerializer(payment).data, status=status.HTTP_201_CREATED)
