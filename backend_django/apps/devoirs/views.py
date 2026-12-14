"""Vues API pour devoirs, pièces jointes multipart, remise/annulation, correction et commentaires."""
import uuid
from datetime import datetime
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from core.permissions import scope_queryset_by_entity
from apps.etudiants.models import Enrollment, Student
from apps.portail.models import AuditLog
from .models import (
    Assignment,
    AssignmentComment,
    AssignmentFileAttachment,
    AssignmentSubmission,
)
from .permissions import AssignmentAccessPermission, SubmissionAccessPermission
from .serializers import (
    AssignmentCommentSerializer,
    AssignmentFileAttachmentSerializer,
    AssignmentSerializer,
    AssignmentSubmissionSerializer,
)


def _compute_is_late(assignment: Assignment, now_dt) -> bool:
    try:
        hour_str = assignment.heure_limite or '23:59'
        deadline_naive = datetime.strptime(f'{assignment.date_limite} {hour_str}', '%Y-%m-%d %H:%M')
        deadline_aware = timezone.make_aware(deadline_naive, timezone.get_current_timezone())
        return now_dt > deadline_aware
    except ValueError:
        return now_dt.date() > assignment.date_limite


class AssignmentViewSet(viewsets.ModelViewSet):
    queryset = Assignment.objects.select_related('entity', 'program', 'course', 'period', 'professeur').prefetch_related(
        'attachments', 'rubric', 'comments'
    ).all()
    serializer_class = AssignmentSerializer
    permission_classes = [AssignmentAccessPermission]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filterset_fields = ['entity_id', 'program_id', 'course_id', 'period_id', 'statut', 'type_travail']
    search_fields = ['titre', 'theme', 'description', 'course__code', 'course__titre']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role == 'PROFESSEUR':
            return qs.filter(professeur_id=user.linked_professor_id)
        if user.role == 'ETUDIANT':
            enrolled_course_ids = set()
            for enr in Enrollment.objects.filter(student_id=user.linked_student_id):
                enrolled_course_ids.update(enr.cours_obligatoires_ids + enr.cours_optionnels_ids)
            if enrolled_course_ids:
                return qs.filter(entity_id=user.entity_id, course_id__in=enrolled_course_ids)
            return qs.filter(entity_id=user.entity_id)
        return scope_queryset_by_entity(qs, user)

    def perform_create(self, serializer):
        assignment_id = f'DEV-{uuid.uuid4().hex[:8].upper()}'
        instance = serializer.save(id=assignment_id)
        uploaded_files = self.request.FILES.getlist('files')
        for f in uploaded_files:
            AssignmentFileAttachment.objects.create(
                id=f'ATT-{uuid.uuid4().hex[:8].upper()}',
                assignment=instance,
                nom=f.name,
                taille_octets=f.size,
                type_mime=f.content_type or 'application/octet-stream',
                fichier=f,
            )
        json_attachments = self.request.data.get('attachments', [])
        if isinstance(json_attachments, list):
            for att in json_attachments:
                if isinstance(att, dict) and (att.get('nom') or att.get('lien_externe') or att.get('data_url')):
                    AssignmentFileAttachment.objects.create(
                        id=att.get('id') or f'ATT-{uuid.uuid4().hex[:8].upper()}',
                        assignment=instance,
                        nom=att.get('nom', 'Ressource jointe'),
                        taille_octets=int(att.get('taille_octets', 0) or 0),
                        type_mime=att.get('type_mime', 'application/octet-stream'),
                        lien_externe=att.get('lien_externe', ''),
                        data_url=att.get('data_url', ''),
                    )
        AuditLog.objects.create(
            utilisateur=self.request.user.nom_complet,
            role=self.request.user.role,
            entity_id=instance.entity_id,
            module='assignments',
            action='Création devoir / ressource',
            cible=f'{instance.course.code} · {instance.titre}',
            niveau='INFO',
        )

    def perform_update(self, serializer):
        instance = serializer.save()
        json_attachments = self.request.data.get('attachments', None)
        if isinstance(json_attachments, list):
            instance.attachments.all().delete()
            for att in json_attachments:
                if isinstance(att, dict) and (att.get('nom') or att.get('lien_externe') or att.get('data_url')):
                    AssignmentFileAttachment.objects.create(
                        id=att.get('id') or f'ATT-{uuid.uuid4().hex[:8].upper()}',
                        assignment=instance,
                        nom=att.get('nom', 'Ressource jointe'),
                        taille_octets=int(att.get('taille_octets', 0) or 0),
                        type_mime=att.get('type_mime', 'application/octet-stream'),
                        lien_externe=att.get('lien_externe', ''),
                        data_url=att.get('data_url', ''),
                    )
        for f in self.request.FILES.getlist('files'):
            AssignmentFileAttachment.objects.create(
                id=f'ATT-{uuid.uuid4().hex[:8].upper()}',
                assignment=instance,
                nom=f.name,
                taille_octets=f.size,
                type_mime=f.content_type or 'application/octet-stream',
                fichier=f,
            )

    @action(detail=True, methods=['post'])
    def toggle_status(self, request, pk=None):
        assignment = self.get_object()
        assignment.statut = 'CLOTURE' if assignment.statut == 'OUVERT' else 'OUVERT'
        assignment.save(update_fields=['statut'])
        return Response(AssignmentSerializer(assignment, context={'request': request}).data)

    @action(detail=True, methods=['post'], parser_classes=[MultiPartParser, FormParser, JSONParser])
    def add_attachment(self, request, pk=None):
        assignment = self.get_object()
        created = []
        for f in request.FILES.getlist('files'):
            att = AssignmentFileAttachment.objects.create(
                id=f'ATT-{uuid.uuid4().hex[:8].upper()}',
                assignment=assignment,
                nom=f.name,
                taille_octets=f.size,
                type_mime=f.content_type or 'application/octet-stream',
                fichier=f,
            )
            created.append(att)
        if not created and (request.data.get('lien_externe') or request.data.get('data_url')):
            att = AssignmentFileAttachment.objects.create(
                id=f'ATT-{uuid.uuid4().hex[:8].upper()}',
                assignment=assignment,
                nom=request.data.get('nom', 'Ressource jointe'),
                taille_octets=int(request.data.get('taille_octets', 0)),
                type_mime=request.data.get('type_mime', 'text/uri-list'),
                lien_externe=request.data.get('lien_externe', ''),
                data_url=request.data.get('data_url', ''),
            )
            created.append(att)
        return Response(
            AssignmentFileAttachmentSerializer(created, many=True, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=['post'])
    def class_comment(self, request, pk=None):
        assignment = self.get_object()
        contenu = (request.data.get('contenu') or '').strip()
        if not contenu:
            return Response({'detail': 'Le commentaire ne peut pas être vide.'}, status=status.HTTP_400_BAD_REQUEST)
        comment = AssignmentComment.objects.create(
            id=f'COM-{uuid.uuid4().hex[:8].upper()}',
            assignment=assignment,
            scope='CLASSE',
            auteur_id=request.user.id,
            auteur_nom=request.user.nom_complet,
            auteur_role=request.user.role,
            contenu=contenu,
        )
        return Response(AssignmentCommentSerializer(comment).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def add_private_comment(self, request, pk=None):
        assignment = self.get_object()
        contenu = (request.data.get('contenu') or '').strip()
        if not contenu:
            return Response({'detail': 'Commentaire vide.'}, status=status.HTTP_400_BAD_REQUEST)
        student_id = request.user.linked_student_id if request.user.role == 'ETUDIANT' else request.data.get('student_id')
        student = Student.objects.filter(pk=student_id).first()
        if not student:
            return Response({'detail': 'Étudiant introuvable.'}, status=status.HTTP_404_NOT_FOUND)
        submission, _ = AssignmentSubmission.objects.get_or_create(
            assignment=assignment,
            student=student,
            defaults={'id': f'SUB-{uuid.uuid4().hex[:8].upper()}', 'entity': assignment.entity, 'statut': 'ATTRIBUE'},
        )
        comment = AssignmentComment.objects.create(
            id=f'COM-{uuid.uuid4().hex[:8].upper()}',
            assignment=assignment,
            submission=submission,
            student=student,
            scope='PRIVE',
            auteur_id=request.user.id,
            auteur_nom=request.user.nom_complet,
            auteur_role=request.user.role,
            contenu=contenu,
        )
        return Response(AssignmentCommentSerializer(comment).data, status=status.HTTP_201_CREATED)


class AssignmentSubmissionViewSet(viewsets.ModelViewSet):
    queryset = AssignmentSubmission.objects.select_related('assignment', 'student', 'entity').prefetch_related(
        'files', 'private_comments'
    ).all()
    serializer_class = AssignmentSubmissionSerializer
    permission_classes = [SubmissionAccessPermission]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filterset_fields = ['assignment_id', 'student_id', 'entity_id', 'statut']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role == 'ETUDIANT':
            return qs.filter(student_id=user.linked_student_id)
        if user.role == 'PROFESSEUR':
            return qs.filter(assignment__professeur_id=user.linked_professor_id)
        return scope_queryset_by_entity(qs, user)

    @action(detail=False, methods=['post'], parser_classes=[MultiPartParser, FormParser, JSONParser])
    def submit(self, request):
        """Remise de travail par l'étudiant avec support upload multipart multiple."""
        assignment_id = request.data.get('assignment')
        assignment = Assignment.objects.get(pk=assignment_id)
        student_id = request.user.linked_student_id if request.user.role == 'ETUDIANT' else request.data.get('student')
        student = Student.objects.get(pk=student_id)

        if assignment.statut == 'CLOTURE':
            return Response({'detail': 'Ce devoir est clôturé.'}, status=status.HTTP_400_BAD_REQUEST)

        now_dt = timezone.now()
        en_retard = _compute_is_late(assignment, now_dt)
        if en_retard and not assignment.autoriser_remise_tardive:
            return Response(
                {'detail': 'La date limite est dépassée et la remise tardive est désactivée.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        submission, _ = AssignmentSubmission.objects.get_or_create(
            assignment=assignment,
            student=student,
            defaults={'id': f'SUB-{uuid.uuid4().hex[:8].upper()}', 'entity': assignment.entity},
        )
        submission.contenu_reponse = request.data.get('contenu_reponse', submission.contenu_reponse)
        submission.date_remise = now_dt
        submission.en_retard = en_retard
        submission.statut = 'SOUMIS'

        uploaded_files = request.FILES.getlist('files')
        if uploaded_files:
            submission.fichier_nom = uploaded_files[0].name
            for f in uploaded_files:
                AssignmentFileAttachment.objects.create(
                    id=f'ATT-{uuid.uuid4().hex[:8].upper()}',
                    submission=submission,
                    nom=f.name,
                    taille_octets=f.size,
                    type_mime=f.content_type or 'application/octet-stream',
                    fichier=f,
                )
        else:
            json_files = request.data.get('files', [])
            if isinstance(json_files, list) and json_files:
                first_name = json_files[0].get('nom') if isinstance(json_files[0], dict) else ''
                if first_name:
                    submission.fichier_nom = first_name
                for item in json_files:
                    if isinstance(item, dict) and (item.get('nom') or item.get('lien_externe') or item.get('data_url')):
                        AssignmentFileAttachment.objects.create(
                            id=item.get('id') or f'ATT-{uuid.uuid4().hex[:8].upper()}',
                            submission=submission,
                            nom=item.get('nom', 'Fichier remis'),
                            taille_octets=int(item.get('taille_octets', 0) or 0),
                            type_mime=item.get('type_mime', 'application/octet-stream'),
                            lien_externe=item.get('lien_externe', ''),
                            data_url=item.get('data_url', ''),
                        )
        submission.save()
        return Response(
            AssignmentSubmissionSerializer(submission, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=['post'])
    def unsubmit(self, request, pk=None):
        """Permet à l'étudiant d'annuler sa remise tant que la copie n'est pas rendue."""
        submission = self.get_object()
        if submission.statut in ('CORRIGE', 'RENDU_ETUDIANT'):
            return Response(
                {'detail': 'Impossible d’annuler la remise après correction.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        submission.statut = 'ATTRIBUE'
        submission.save(update_fields=['statut'])
        return Response(AssignmentSubmissionSerializer(submission, context={'request': request}).data)

    @action(detail=True, methods=['post'])
    def grade(self, request, pk=None):
        """Correction individuelle + barème par critères + retour à l'étudiant."""
        if request.user.role == 'ETUDIANT':
            return Response({'detail': 'Action réservée au professeur.'}, status=status.HTTP_403_FORBIDDEN)
        submission = self.get_object()
        note = request.data.get('note')
        rubric_scores = request.data.get('rubric_scores', {})
        if rubric_scores and note is None:
            note = sum(float(v) for v in rubric_scores.values())
        if note is not None and (float(note) < 0 or float(note) > submission.assignment.bareme_max):
            return Response(
                {'detail': f'La note doit être comprise entre 0 et {submission.assignment.bareme_max}.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        now_dt = timezone.now()
        submission.note = float(note) if note is not None else submission.note
        if rubric_scores:
            submission.rubric_scores = rubric_scores
        submission.commentaire_prof = request.data.get('commentaire_prof', submission.commentaire_prof)
        submission.corrige_par = request.user.nom_complet
        submission.date_correction = now_dt
        return_to_student = bool(request.data.get('rendre_etudiant', False))
        submission.statut = 'RENDU_ETUDIANT' if return_to_student else 'CORRIGE'
        if return_to_student:
            submission.rendu_le = now_dt
        submission.save()
        return Response(AssignmentSubmissionSerializer(submission, context={'request': request}).data)

    @action(detail=False, methods=['post'])
    def return_grades_bulk(self, request):
        """Rendre toutes les copies corrigées d'un devoir aux étudiants (Classroom Return)."""
        if request.user.role == 'ETUDIANT':
            return Response({'detail': 'Action réservée aux enseignants.'}, status=status.HTTP_403_FORBIDDEN)
        assignment_id = request.data.get('assignment_id')
        submission_ids = request.data.get('submission_ids')
        now_dt = timezone.now()
        qs = self.get_queryset().filter(assignment_id=assignment_id, statut='CORRIGE')
        if isinstance(submission_ids, list) and submission_ids:
            qs = qs.filter(id__in=submission_ids)
        updated = qs.update(statut='RENDU_ETUDIANT', rendu_le=now_dt)
        return Response({'returned_count': updated})

    @action(detail=True, methods=['post'])
    def private_comment(self, request, pk=None):
        submission = self.get_object()
        contenu = (request.data.get('contenu') or '').strip()
        if not contenu:
            return Response({'detail': 'Commentaire vide.'}, status=status.HTTP_400_BAD_REQUEST)
        comment = AssignmentComment.objects.create(
            id=f'COM-{uuid.uuid4().hex[:8].upper()}',
            assignment=submission.assignment,
            submission=submission,
            student=submission.student,
            scope='PRIVE',
            auteur_id=request.user.id,
            auteur_nom=request.user.nom_complet,
            auteur_role=request.user.role,
            contenu=contenu,
        )
        return Response(AssignmentCommentSerializer(comment).data, status=status.HTTP_201_CREATED)
