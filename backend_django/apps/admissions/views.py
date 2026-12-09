"""Vues API DRF pour le module Concours & Admissions UEH (GP7 Web)."""
import csv
import re
import uuid
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from core.permissions import REGISTRARIAT_ROLES, _effective_role, scope_queryset_by_entity
from core.validators import validate_haiti_cin, validate_haiti_nif
from apps.comptes.models import UserAccount
from apps.cours.models import Program
from apps.entites.models import EntityConfig
from apps.etudiants.models import AdmissionImportRecord, Student
from apps.portail.models import AuditLog
from .emails import send_admission_confirmation_email
from .models import (
    AdmissionApplication,
    AdmissionAuditLog,
    AdmissionCandidateCampaignBlock,
    AdmissionCandidateProfile,
    AdmissionDossierSequence,
    AdmissionDraft,
    AdmissionExamResult,
    AdmissionExamScore,
    AdmissionRoom,
)
from .permissions import AdmissionAccessPermission
from .serializers import (
    AdmissionApplicationSerializer,
    AdmissionAuditLogSerializer,
    AdmissionCandidateProfileSerializer,
    AdmissionDocumentSerializer,
    AdmissionDraftSerializer,
    AdmissionExamResultSerializer,
    AdmissionHigherTrackSerializer,
    AdmissionPriorSchoolSerializer,
    AdmissionRoomSerializer,
)

MAX_CANDIDATURES_PER_YEAR = 3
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


def _resolve_student_campaign(stu: Student) -> str:
    if getattr(stu, 'campagne_admission', ''):
        return _normalize_campaign_year(stu.campagne_admission)
    promo = stu.promotion or ''
    m_span = re.search(r'(20\d{2})\s*[-/]\s*(20\d{2})', promo)
    if m_span:
        return f'{m_span.group(1)}-{m_span.group(2)}'
    m_code = re.search(r'-(20\d{2})-', stu.code_etudiant or '')
    if m_code:
        y = int(m_code.group(1))
        return f'{y}-{y + 1}'
    m_promo = re.search(r'\b(20\d{2})\b', promo)
    if m_promo:
        y = int(m_promo.group(1))
        return f'{y}-{y + 1}'
    if stu.date_entree:
        y = stu.date_entree.year
        return f'{y}-{y + 1}'
    return ''


def _find_blocking_student_tracks(
    profile: AdmissionCandidateProfile,
    target_entity_id: str = '',
    target_campaign: str = '',
    exclude_student_id: str = '',
):
    nif_digits = _digits_only(profile.nif)
    cin_digits = {d for d in (_digits_only(profile.cin), _digits_only(profile.ninu)) if d}
    email_norm = (profile.email or '').strip().lower()
    target_entity_norm = (target_entity_id or '').strip().upper()
    target_campaign_norm = _normalize_campaign_year(target_campaign)

    active_qs = Student.objects.select_related('entity', 'program').exclude(
        statut__in=CLOSED_STUDENT_STATUSES
    )
    if exclude_student_id:
        active_qs = active_qs.exclude(id=exclude_student_id)

    blocking = []
    same_campaign_other_entities = []
    for stu in active_qs:
        stu_nif = _digits_only(stu.nif)
        stu_cin = _digits_only(stu.cin)
        stu_email = (stu.email or '').strip().lower()
        is_match = (
            (nif_digits and stu_nif == nif_digits)
            or (cin_digits and stu_cin in cin_digits)
            or (email_norm and stu_email == email_norm)
        )
        if not is_match:
            continue
        stu_entity = (stu.entity_id or '').strip().upper()
        stu_campaign = _resolve_student_campaign(stu)
        if target_entity_norm and stu_entity == target_entity_norm:
            blocking.append(stu)
        elif target_campaign_norm and stu_campaign == target_campaign_norm:
            same_campaign_other_entities.append(stu)
        else:
            blocking.append(stu)
    return blocking, same_campaign_other_entities


def _format_active_tracks(tracks) -> str:
    return ', '.join(f'{t.entity_id} ({t.code_etudiant} · {t.statut})' for t in tracks)


def _csv_safe(value):
    text = '' if value is None else str(value)
    if text and text[0] in ('=', '+', '-', '@', '\t', '\r'):
        return f"'{text}"
    return text


def _has_valid_nif_and_cin(profile: AdmissionCandidateProfile) -> bool:
    if not (profile.nif and profile.cin):
        return False
    try:
        validate_haiti_nif(profile.nif)
        validate_haiti_cin(profile.cin)
        return True
    except DjangoValidationError:
        return False


class AdmissionCandidateProfileViewSet(viewsets.ModelViewSet):
    queryset = AdmissionCandidateProfile.objects.prefetch_related(
        'prior_schools', 'higher_tracks', 'documents'
    ).all()
    serializer_class = AdmissionCandidateProfileSerializer
    permission_classes = [AdmissionAccessPermission]
    search_fields = ['nom', 'prenom', 'email', 'nif', 'ninu', 'cin']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if _effective_role(user) in ('CANDIDAT', 'ETUDIANT'):
            return (qs.filter(email__iexact=user.email) | qs.filter(user_id=user.id)).distinct()
        return qs

    def perform_create(self, serializer):
        user = self.request.user
        if _effective_role(user) in ('CANDIDAT', 'ETUDIANT'):
            serializer.save(user_id=user.id, email=user.email)
        else:
            serializer.save()

    @action(detail=True, methods=['post'])
    def add_prior_school(self, request, pk=None):
        profile = self.get_object()
        ser = AdmissionPriorSchoolSerializer(data={**request.data, 'profile': profile.id})
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def add_higher_track(self, request, pk=None):
        profile = self.get_object()
        ser = AdmissionHigherTrackSerializer(data={**request.data, 'profile': profile.id})
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def add_document(self, request, pk=None):
        profile = self.get_object()
        ser = AdmissionDocumentSerializer(data={**request.data, 'profile': profile.id})
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data, status=status.HTTP_201_CREATED)


class AdmissionRoomViewSet(viewsets.ModelViewSet):
    queryset = AdmissionRoom.objects.select_related('entity').all()
    serializer_class = AdmissionRoomSerializer
    permission_classes = [AdmissionAccessPermission]
    filterset_fields = ['entity_id', 'horaire']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if _effective_role(user) in ('CANDIDAT', 'ETUDIANT'):
            return qs
        return scope_queryset_by_entity(qs, user)


class AdmissionDraftViewSet(viewsets.ModelViewSet):
    queryset = AdmissionDraft.objects.select_related('candidate_profile', 'entity').all()
    serializer_class = AdmissionDraftSerializer
    permission_classes = [AdmissionAccessPermission]

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if _effective_role(user) in ('CANDIDAT', 'ETUDIANT'):
            return qs.filter(candidate_profile__email__iexact=user.email)
        return scope_queryset_by_entity(qs, user)


class AdmissionApplicationViewSet(viewsets.ModelViewSet):
    queryset = AdmissionApplication.objects.select_related(
        'candidate_profile', 'entity', 'room', 'program', 'result'
    ).all()
    serializer_class = AdmissionApplicationSerializer
    permission_classes = [AdmissionAccessPermission]
    filterset_fields = ['entity_id', 'statut', 'horaire_souhaite', 'annee_academique']
    search_fields = ['numero_dossier', 'candidate_profile__nom', 'candidate_profile__prenom', 'option_concours', 'seq']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if _effective_role(user) in ('CANDIDAT', 'ETUDIANT'):
            return qs.filter(candidate_profile__email__iexact=user.email)
        return scope_queryset_by_entity(qs, user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        profile = serializer.validated_data['candidate_profile']
        entity = serializer.validated_data['entity']
        annee = serializer.validated_data.get('annee_academique', '2025-2026')

        if _effective_role(request.user) in ('CANDIDAT', 'ETUDIANT'):
            is_owner = (
                profile.user_id == request.user.id
                or profile.email.lower() == (request.user.email or '').lower()
            )
            if not is_owner:
                return Response(
                    {'detail': 'Vous ne pouvez déposer une candidature que pour votre propre profil.'},
                    status=status.HTTP_403_FORBIDDEN,
                )

        if not entity.inscription_admission_ouverte:
            return Response(
                {'detail': f'Les inscriptions au concours sont fermées pour {entity.sigle}.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        completeness = profile.evaluate_completeness()
        if not completeness['complete']:
            return Response(
                {'detail': 'Dossier candidat incomplet.', 'missing': completeness['missing']},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            with transaction.atomic():
                # Verrou ligne sur le candidat et le compteur atomique pour éviter toute race condition
                locked_profile = AdmissionCandidateProfile.objects.select_for_update().get(pk=profile.pk)

                if AdmissionApplication.objects.filter(
                    candidate_profile=locked_profile,
                    entity=entity,
                    annee_academique=annee,
                ).exists():
                    return Response(
                        {'detail': f'Inscription refusée : ce candidat possède déjà une inscription dans l’entité {entity.sigle} pour {annee}.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                existing_count = AdmissionApplication.objects.filter(
                    candidate_profile=locked_profile,
                    annee_academique=annee,
                ).exclude(statut='REJETE').count()
                if existing_count >= MAX_CANDIDATURES_PER_YEAR:
                    return Response(
                        {'detail': f'Plafond atteint : maximum {MAX_CANDIDATURES_PER_YEAR} candidatures par candidat pour {annee}.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                seq_obj, _ = AdmissionDossierSequence.objects.select_for_update().get_or_create(
                    id=1,
                    defaults={'next_base': 315},
                )
                campaign_block = AdmissionCandidateCampaignBlock.objects.filter(
                    candidate_profile=locked_profile,
                    annee_academique=annee,
                ).first()

                if campaign_block is None:
                    if locked_profile.dossier_base is not None and not AdmissionCandidateCampaignBlock.objects.filter(
                        dossier_base=locked_profile.dossier_base
                    ).exists() and not AdmissionApplication.objects.filter(
                        candidate_profile=locked_profile
                    ).exclude(annee_academique=annee).exists():
                        base = locked_profile.dossier_base
                    else:
                        base = max(315, seq_obj.next_base)
                        while (
                            AdmissionCandidateCampaignBlock.objects.filter(dossier_base=base).exists()
                            or AdmissionCandidateProfile.objects.filter(dossier_base=base).exists()
                            or AdmissionApplication.objects.filter(
                                numero_dossier__in=[str(base * 100 + s) for s in (1, 2, 3)]
                            ).exists()
                        ):
                            base += 1
                    campaign_block = AdmissionCandidateCampaignBlock.objects.create(
                        candidate_profile=locked_profile,
                        annee_academique=annee,
                        dossier_base=base,
                    )
                    if locked_profile.dossier_base is None:
                        locked_profile.dossier_base = base
                        locked_profile.save(update_fields=['dossier_base'])
                    if base >= seq_obj.next_base:
                        seq_obj.next_base = base + 1
                        seq_obj.save(update_fields=['next_base'])
                else:
                    base = campaign_block.dossier_base

                reserved_numbers = [str(base * 100 + s) for s in (1, 2, 3)]
                used_numbers = set(
                    AdmissionApplication.objects.filter(
                        candidate_profile=locked_profile,
                        annee_academique=annee,
                        numero_dossier__in=reserved_numbers,
                    ).values_list('numero_dossier', flat=True)
                )
                numero = next((num for num in reserved_numbers if num not in used_numbers), None)
                if not numero:
                    return Response(
                        {'detail': f'Plage de 3 numéros de dossier déjà entièrement utilisée pour ce candidat ({annee}).'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                app_obj = serializer.save(
                    candidate_profile=locked_profile,
                    numero_dossier=numero,
                    statut='EN_ATTENTE',
                )
                AdmissionDraft.objects.filter(candidate_profile=locked_profile, entity=entity).delete()

                AdmissionAuditLog.objects.create(
                    application=app_obj,
                    entity_id=entity.id,
                    acteur=request.user.nom_complet,
                    role=request.user.role,
                    action='Dépôt dossier de candidature',
                    details=f'{numero} — {app_obj.option_concours}',
                )
        except IntegrityError:
            return Response(
                {'detail': f'Conflit ou inscription déjà existante dans l’entité {entity.sigle}.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        confirmation_sent, _ = send_admission_confirmation_email(app_obj)
        resp_data = AdmissionApplicationSerializer(app_obj, context={'request': request}).data
        resp_data['confirmation_email_sent'] = confirmation_sent
        return Response(resp_data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def validate_or_reject(self, request, pk=None):
        if _effective_role(request.user) not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Action réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        app_obj = self.get_object()
        decision = request.data.get('decision')
        motif = (request.data.get('motif_rejet') or '').strip()

        if decision not in ('VALIDE', 'REJETE'):
            return Response({'detail': 'Décision invalide (VALIDE ou REJETE).'}, status=status.HTTP_400_BAD_REQUEST)
        if decision == 'REJETE' and not motif:
            return Response({'detail': 'Un motif de rejet est obligatoire.'}, status=status.HTTP_400_BAD_REQUEST)

        if decision == 'VALIDE':
            blocking_tracks, _ = _find_blocking_student_tracks(
                app_obj.candidate_profile,
                target_entity_id=app_obj.entity_id,
                target_campaign=app_obj.annee_academique,
                exclude_student_id=app_obj.linked_student_id,
            )
            if blocking_tracks:
                active_summary = _format_active_tracks(blocking_tracks)
                AdmissionAuditLog.objects.create(
                    application=app_obj,
                    entity_id=app_obj.entity_id,
                    acteur=request.user.nom_complet,
                    role=request.user.role,
                    action='Validation bloquée — Parcours universitaire actif',
                    details=f'Parcours actif incompatible ({app_obj.annee_academique}) : {active_summary}',
                )
                AuditLog.objects.create(
                    utilisateur=request.user.nom_complet,
                    role=request.user.role,
                    entity_id=app_obj.entity_id,
                    module='admissions',
                    action='Validation admission bloquée (parcours actif)',
                    cible=f'{app_obj.numero_dossier} ({active_summary})',
                    niveau='SENSIBLE',
                )
                return Response(
                    {
                        'detail': (
                            f'Examen et validation bloqués : ce candidat possède déjà un parcours universitaire actif incompatible '
                            f'({active_summary}). Clôturez d’abord le parcours précédent (Dossier fermé, Abandon ou Diplômé).'
                        )
                    },
                    status=status.HTTP_409_CONFLICT,
                )

        with transaction.atomic():
            app_obj.statut = decision
            app_obj.motif_rejet = motif if decision == 'REJETE' else ''
            app_obj.traite_par = request.user.nom_complet
            app_obj.date_traitement = timezone.now()

            # Ne crée l'enregistrement passerelle AdmissionImportRecord que si NIF et CIN réels et valides existent
            if decision == 'VALIDE' and not app_obj.linked_admission_import_id:
                profile = app_obj.candidate_profile
                program = app_obj.program or Program.objects.filter(entity=app_obj.entity).first()
                if program and _has_valid_nif_and_cin(profile):
                    imp = AdmissionImportRecord.objects.create(
                        id=f'ADM-IMP-{uuid.uuid4().hex[:6].upper()}',
                        reference_admission=app_obj.numero_dossier,
                        nom=profile.nom,
                        prenom=profile.prenom,
                        sexe=profile.sexe,
                        date_naissance=profile.date_naissance,
                        lieu_naissance=profile.lieu_naissance,
                        nif=profile.nif,
                        cin=profile.cin,
                        entity=app_obj.entity,
                        program=program,
                        frais_admission_payes=True,
                        statut_import='PRET_IMMATRICULATION',
                    )
                    app_obj.linked_admission_import_id = imp.id

            app_obj.save()
            AdmissionAuditLog.objects.create(
                application=app_obj,
                entity_id=app_obj.entity_id,
                acteur=request.user.nom_complet,
                role=request.user.role,
                action=f'Dossier {decision}',
                details=motif or 'Dossier conforme validé.',
            )
            AuditLog.objects.create(
                utilisateur=request.user.nom_complet,
                role=request.user.role,
                entity_id=app_obj.entity_id,
                module='admissions',
                action=f'Candidature {decision}',
                cible=app_obj.numero_dossier,
                niveau='SENSIBLE',
            )
        return Response(AdmissionApplicationSerializer(app_obj, context={'request': request}).data)

    @action(detail=True, methods=['post'])
    def assign_room(self, request, pk=None):
        if _effective_role(request.user) not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Action réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        app_obj = self.get_object()
        room_id = request.data.get('room_id')
        room = AdmissionRoom.objects.filter(id=room_id, entity=app_obj.entity).first()
        if not room:
            return Response({'detail': 'Salle introuvable dans cette entité.'}, status=status.HTTP_404_NOT_FOUND)
        if room.horaire != app_obj.horaire_souhaite:
            return Response(
                {'detail': f'Incompatibilité horaire : salle {room.horaire} pour candidat {app_obj.horaire_souhaite}.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        occupied = room.applications.exclude(statut='REJETE').exclude(id=app_obj.id).count()
        if occupied >= room.capacite:
            return Response({'detail': 'Capacité maximale de la salle atteinte.'}, status=status.HTTP_400_BAD_REQUEST)

        app_obj.room = room
        app_obj.save(update_fields=['room'])
        AdmissionAuditLog.objects.create(
            application=app_obj,
            entity_id=app_obj.entity_id,
            acteur=request.user.nom_complet,
            role=request.user.role,
            action='Affectation salle concours',
            details=f'{room.nom} ({room.horaire})',
        )
        return Response(AdmissionApplicationSerializer(app_obj, context={'request': request}).data)

    @action(detail=True, methods=['post'])
    def save_result(self, request, pk=None):
        if _effective_role(request.user) not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Action réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        app_obj = self.get_object()
        scores_payload = request.data.get('scores', [])
        if not isinstance(scores_payload, list) or len(scores_payload) == 0:
            return Response({'detail': 'Au moins une épreuve est requise.'}, status=status.HTTP_400_BAD_REQUEST)
        publie = bool(request.data.get('publie', False))
        seuil = float(request.data.get('seuil_admission', 65.0))

        with transaction.atomic():
            result_obj, _ = AdmissionExamResult.objects.get_or_create(
                application=app_obj,
                defaults={'seuil_admission': seuil, 'saisi_par': request.user.nom_complet},
            )
            result_obj.seuil_admission = seuil
            result_obj.saisi_par = request.user.nom_complet
            result_obj.scores.all().delete()
            for item in scores_payload:
                score_val = float(item['note_sur_100'])
                coef_val = int(item.get('coefficient', 1))
                if score_val < 0 or score_val > 100 or coef_val < 1:
                    return Response(
                        {'detail': 'Note (0..100) ou coefficient (>=1) invalide.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                AdmissionExamScore.objects.create(
                    result=result_obj,
                    matiere_code=item['matiere_code'],
                    matiere_libelle=item['matiere_libelle'],
                    coefficient=coef_val,
                    note_sur_100=score_val,
                )
            result_obj.recompute_average()
            result_obj.publie = publie
            if publie and not result_obj.date_publication:
                result_obj.date_publication = timezone.now()
            result_obj.save(update_fields=['publie', 'date_publication', 'saisi_par', 'seuil_admission'])

            # Promotion automatique CANDIDAT -> ETUDIANT uniquement si résultat publié ET admis
            if publie and result_obj.admis:
                profile = app_obj.candidate_profile
                cand_user = UserAccount.objects.filter(
                    Q(id=profile.user_id) | Q(email__iexact=profile.email)
                ).first()
                if cand_user and cand_user.role in ('CANDIDAT', 'ETUDIANT'):
                    admitted = list(cand_user.admitted_entities or [])
                    if app_obj.entity_id not in admitted:
                        admitted.append(app_obj.entity_id)
                    was_candidate = cand_user.role == 'CANDIDAT'
                    cand_user.admitted_entities = admitted
                    if was_candidate:
                        cand_user.role = 'ETUDIANT'
                        cand_user.titre_poste = 'Étudiant admis'
                        cand_user.departement = app_obj.option_concours or app_obj.entity_id
                    if not cand_user.telephone and profile.telephone:
                        cand_user.telephone = profile.telephone
                    if not cand_user.entity_id or cand_user.entity_id == 'AUCUNE':
                        cand_user.entity_id = app_obj.entity_id
                    cand_user.save(
                        update_fields=[
                            'role',
                            'entity_id',
                            'admitted_entities',
                            'telephone',
                            'titre_poste',
                            'departement',
                        ]
                    )
                    if was_candidate:
                        AuditLog.objects.create(
                            utilisateur=request.user.nom_complet,
                            role=request.user.role,
                            entity_id=app_obj.entity_id,
                            module='admissions',
                            action='Promotion automatique Candidat -> Étudiant après réussite concours',
                            cible=f'{cand_user.nom_complet} ({app_obj.numero_dossier})',
                            niveau='SENSIBLE',
                        )

            AdmissionAuditLog.objects.create(
                application=app_obj,
                entity_id=app_obj.entity_id,
                acteur=request.user.nom_complet,
                role=request.user.role,
                action='Enregistrement résultat concours',
                details=f'Moyenne {result_obj.moyenne_generale}/100 ({ "ADMIS" if result_obj.admis else "AJOURNE" })',
            )
        return Response(AdmissionExamResultSerializer(result_obj).data)

    @action(detail=True, methods=['post'])
    def immatriculate(self, request, pk=None):
        if _effective_role(request.user) not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Action réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        app_obj = self.get_object()
        if app_obj.statut not in ('VALIDE', 'IMMATRICULE'):
            return Response({'detail': 'Le dossier doit être validé avant immatriculation.'}, status=status.HTTP_400_BAD_REQUEST)
        if app_obj.linked_student_id:
            return Response({'detail': 'Candidat déjà immatriculé.', 'student_id': app_obj.linked_student_id})

        profile = app_obj.candidate_profile
        if not _has_valid_nif_and_cin(profile):
            return Response(
                {
                    'detail': 'Immatriculation impossible : un NIF (10 chiffres) et un CIN (10 chiffres) officiels valides doivent être renseignés sur le profil candidat (aucun identifiant fictif généré).'
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        program = app_obj.program or Program.objects.filter(entity=app_obj.entity).first()
        if not program:
            return Response({'detail': 'Aucun programme académique configuré pour cette entité.'}, status=status.HTTP_400_BAD_REQUEST)

        blocking_tracks, _ = _find_blocking_student_tracks(
            profile,
            target_entity_id=app_obj.entity_id,
            target_campaign=app_obj.annee_academique,
            exclude_student_id=app_obj.linked_student_id,
        )
        if blocking_tracks:
            active_summary = _format_active_tracks(blocking_tracks)
            AdmissionAuditLog.objects.create(
                application=app_obj,
                entity_id=app_obj.entity_id,
                acteur=request.user.nom_complet,
                role=request.user.role,
                action='Immatriculation bloquée — Parcours actif UEH',
                details=f'Parcours actif incompatible ({app_obj.annee_academique}) : {active_summary}',
            )
            AuditLog.objects.create(
                utilisateur=request.user.nom_complet,
                role=request.user.role,
                entity_id=app_obj.entity_id,
                module='admissions',
                action='Immatriculation bloquée — Parcours actif UEH',
                cible=f'{app_obj.numero_dossier} ({active_summary})',
                niveau='CRITIQUE',
            )
            return Response(
                {
                    'detail': (
                        f'Immatriculation bloquée : ce candidat possède déjà un parcours universitaire actif incompatible '
                        f'({active_summary}). Tant que les dossiers d’une campagne antérieure ne sont pas clôturés '
                        f'(Dossier fermé, Abandon ou Diplômé), une nouvelle immatriculation à {app_obj.entity_id} ({app_obj.annee_academique}) est interdite.'
                    )
                },
                status=status.HTTP_409_CONFLICT,
            )

        with transaction.atomic():
            campaign_norm = _normalize_campaign_year(app_obj.annee_academique)
            year = (
                campaign_norm[:4]
                if campaign_norm and len(campaign_norm) >= 4 and campaign_norm[:4].isdigit()
                else str(timezone.now().year)
            )
            seq_num = Student.objects.filter(entity=app_obj.entity).count() + 1
            code = f'UEH-{year}-{app_obj.entity_id}-{seq_num:05d}'
            while Student.objects.filter(code_etudiant=code).exists():
                seq_num += 1
                code = f'UEH-{year}-{app_obj.entity_id}-{seq_num:05d}'

            student = Student.objects.create(
                id=f'STU-{uuid.uuid4().hex[:8].upper()}',
                code_etudiant=code,
                nif=profile.nif,
                cin=profile.cin,
                nom=profile.nom,
                prenom=profile.prenom,
                sexe=profile.sexe,
                date_naissance=profile.date_naissance,
                lieu_naissance=profile.lieu_naissance,
                email=profile.email,
                telephone=profile.telephone,
                adresse=profile.adresse,
                entity=app_obj.entity,
                program=program,
                niveau_actuel='1ère année / Propédeutique',
                promotion=f'Promo {year}',
                campagne_admission=campaign_norm or app_obj.annee_academique,
                statut='DOSSIER_OUVERT',
                frais_acquittes=True,
                verification_dossier_effectuee=True,
                date_entree=timezone.now().date(),
            )
            app_obj.statut = 'IMMATRICULE'
            app_obj.linked_student_id = student.id

            cand_user = UserAccount.objects.filter(
                Q(id=profile.user_id) | Q(email__iexact=profile.email)
            ).first()
            if cand_user and cand_user.role in ('CANDIDAT', 'ETUDIANT'):
                admitted = list(cand_user.admitted_entities or [])
                if app_obj.entity_id not in admitted:
                    admitted.append(app_obj.entity_id)
                cand_user.role = 'ETUDIANT'
                cand_user.admitted_entities = admitted
                cand_user.linked_student_id = student.id
                if not cand_user.entity_id or cand_user.entity_id == 'AUCUNE':
                    cand_user.entity_id = app_obj.entity_id
                cand_user.save(
                    update_fields=['role', 'entity_id', 'admitted_entities', 'linked_student_id']
                )

            if app_obj.linked_admission_import_id:
                AdmissionImportRecord.objects.filter(id=app_obj.linked_admission_import_id).update(
                    statut_import='IMMATRICULE'
                )
            else:
                imp = AdmissionImportRecord.objects.create(
                    id=f'ADM-IMP-{uuid.uuid4().hex[:6].upper()}',
                    reference_admission=app_obj.numero_dossier,
                    nom=profile.nom,
                    prenom=profile.prenom,
                    sexe=profile.sexe,
                    date_naissance=profile.date_naissance,
                    lieu_naissance=profile.lieu_naissance,
                    nif=profile.nif,
                    cin=profile.cin,
                    entity=app_obj.entity,
                    program=program,
                    frais_admission_payes=True,
                    statut_import='IMMATRICULE',
                )
                app_obj.linked_admission_import_id = imp.id

            app_obj.save(update_fields=['statut', 'linked_student_id', 'linked_admission_import_id'])

            AdmissionAuditLog.objects.create(
                application=app_obj,
                entity_id=app_obj.entity_id,
                acteur=request.user.nom_complet,
                role=request.user.role,
                action='Immatriculation GP7 Web',
                details=f'Matricule généré : {code}',
            )
        return Response({'student_id': student.id, 'code_etudiant': code})

    def destroy(self, request, *args, **kwargs):
        if _effective_role(request.user) not in REGISTRARIAT_ROLES:
            return Response(
                {'detail': 'Suppression réservée au registrariat ou à la direction.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        app_obj = self.get_object()
        if app_obj.linked_student_id or app_obj.statut == 'IMMATRICULE':
            return Response(
                {'detail': 'Impossible de supprimer un dossier déjà immatriculé dans GP7 Web.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        with transaction.atomic():
            numero = app_obj.numero_dossier
            ent_id = app_obj.entity_id
            option_label = app_obj.option_concours
            AdmissionAuditLog.objects.create(
                application=None,
                entity_id=ent_id,
                acteur=request.user.nom_complet,
                role=request.user.role,
                action='Suppression dossier candidature',
                details=f'Suppression du dossier #{numero} ({option_label}).',
            )
            AuditLog.objects.create(
                utilisateur=request.user.nom_complet,
                role=request.user.role,
                entity_id=ent_id,
                module='admissions',
                action='Suppression dossier candidature',
                cible=numero,
                niveau='CRITIQUE',
            )
            app_obj.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=['post'])
    def toggle_entity_open(self, request, pk=None):
        if _effective_role(request.user) not in REGISTRARIAT_ROLES:
            return Response({'detail': 'Action réservée au registrariat.'}, status=status.HTTP_403_FORBIDDEN)
        entity_id = request.data.get('entity_id')
        if _effective_role(request.user) in ('DOYEN', 'SECRETARIAT') and entity_id != request.user.entity_id:
            return Response({'detail': 'Isolation par entité : action non autorisée.'}, status=status.HTTP_403_FORBIDDEN)
        entity = EntityConfig.objects.filter(id=entity_id).first()
        if not entity:
            return Response({'detail': 'Entité introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        if 'inscription_admission_ouverte' in request.data:
            entity.inscription_admission_ouverte = bool(request.data['inscription_admission_ouverte'])
        if 'horaires_admission' in request.data:
            horaires = [h for h in request.data['horaires_admission'] if h in ('AM', 'PM')]
            if horaires:
                entity.horaires_admission = horaires
        if 'options_admission' in request.data and isinstance(request.data['options_admission'], list):
            seen = set()
            cleaned_options = []
            for opt in request.data['options_admission']:
                label = str(opt).strip()
                if label and label.lower() not in seen:
                    seen.add(label.lower())
                    cleaned_options.append(label)
            entity.options_admission = cleaned_options
        entity.save()
        AdmissionAuditLog.objects.create(
            application=None,
            entity_id=entity.id,
            acteur=request.user.nom_complet,
            role=request.user.role,
            action='Paramètres concours entité',
            details=f"{entity.sigle} — Ouvert: {entity.inscription_admission_ouverte}, Horaires: {','.join(entity.horaires_admission or [])}, Options: {len(entity.options_admission or [])}",
        )
        return Response({
            'entity_id': entity.id,
            'inscription_admission_ouverte': entity.inscription_admission_ouverte,
            'horaires_admission': entity.horaires_admission,
            'options_admission': entity.options_admission,
        })

    @action(detail=False, methods=['get'])
    def export_csv(self, request, pk=None):
        if _effective_role(request.user) not in REGISTRARIAT_ROLES and _effective_role(request.user) != 'AUDITEUR':
            return Response({'detail': 'Action réservée à l’administration.'}, status=status.HTTP_403_FORBIDDEN)
        qs = self.filter_queryset(self.get_queryset())
        response = HttpResponse(content_type='text/csv; charset=utf-8-sig')
        response['Content-Disposition'] = 'attachment; filename="candidatures_ueh.csv"'
        writer = csv.writer(response, delimiter=';')
        writer.writerow(['NumeroDossier', 'Entite', 'Nom', 'Prenom', 'Option', 'Horaire', 'Salle', 'Statut', 'Banque', 'Seq', 'Till'])
        for item in qs:
            writer.writerow([
                _csv_safe(item.numero_dossier),
                _csv_safe(item.entity_id),
                _csv_safe(item.candidate_profile.nom),
                _csv_safe(item.candidate_profile.prenom),
                _csv_safe(item.option_concours),
                _csv_safe(item.horaire_souhaite),
                _csv_safe(item.room.nom if item.room else ''),
                _csv_safe(item.statut),
                _csv_safe(item.banque),
                _csv_safe(item.seq),
                _csv_safe(item.till),
            ])
        return response


class AdmissionAuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AdmissionAuditLog.objects.all()
    serializer_class = AdmissionAuditLogSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        role = _effective_role(self.request.user)
        if role not in REGISTRARIAT_ROLES and role != 'AUDITEUR':
            return AdmissionAuditLog.objects.none()
        return scope_queryset_by_entity(super().get_queryset(), self.request.user)
