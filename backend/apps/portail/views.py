"""Vues API pour bibliothèque, prêts, articles éditoriaux, audit, annonces et notifications."""
import uuid
from datetime import timedelta
from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import F, Q
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import REGISTRARIAT_ROLES, scope_queryset_by_entity
from apps.entites.models import EntityConfig, PlatformConfig
from apps.etudiants.models import Student
from .models import (
    AcademicArticle,
    Announcement,
    AppNotification,
    ArticleComment,
    AuditLog,
    BookLoan,
    ContactMessage,
    LibraryResource,
)
from .permissions import AuditLogReadOnlyPermission, EditorialArticlePermission, LibraryPermission
from .serializers import (
    AcademicArticleSerializer,
    AnnouncementSerializer,
    AppNotificationSerializer,
    ArticleCommentSerializer,
    AuditLogSerializer,
    BookLoanSerializer,
    ContactMessageSerializer,
    LibraryResourceSerializer,
    PublicContactCreateSerializer,
)


class LibraryResourceViewSet(viewsets.ModelViewSet):
    queryset = LibraryResource.objects.select_related('entity', 'course').all()
    serializer_class = LibraryResourceSerializer
    permission_classes = [LibraryPermission]
    filterset_fields = ['entity_id', 'type', 'course_id']
    search_fields = ['titre', 'auteur', 'isbn_ou_code', 'departement']

    def get_queryset(self):
        return scope_queryset_by_entity(super().get_queryset(), self.request.user)

    def perform_create(self, serializer):
        serializer.save(id=f'LIB-{uuid.uuid4().hex[:8].upper()}')


class BookLoanViewSet(viewsets.ModelViewSet):
    queryset = BookLoan.objects.select_related('resource', 'student', 'entity').all()
    serializer_class = BookLoanSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['entity_id', 'student_id', 'resource_id', 'statut']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role == 'ETUDIANT':
            return qs.filter(student_id=user.linked_student_id)
        return scope_queryset_by_entity(qs, user)

    @action(detail=False, methods=['post'])
    def borrow(self, request):
        if request.user.role in ('AUDITEUR', 'CANDIDAT'):
            return Response({'detail': 'Action non autorisée pour ce profil.'}, status=status.HTTP_403_FORBIDDEN)
        resource_id = request.data.get('resource')
        student_id = request.user.linked_student_id if request.user.role == 'ETUDIANT' else request.data.get('student')

        with transaction.atomic():
            resource = LibraryResource.objects.select_for_update().get(pk=resource_id)
            if resource.exemplaires_disponibles < 1:
                return Response({'detail': 'Aucun exemplaire disponible.'}, status=status.HTTP_400_BAD_REQUEST)
            student = Student.objects.get(pk=student_id)
            due_date = request.data.get('date_retour_prevue') or (timezone.now().date() + timedelta(days=14))
            loan = BookLoan.objects.create(
                id=f'LOAN-{uuid.uuid4().hex[:8].upper()}',
                resource=resource,
                student=student,
                entity=resource.entity,
                date_retour_prevue=due_date,
                statut='EMPRUNTE',
            )
            resource.exemplaires_disponibles = F('exemplaires_disponibles') - 1
            resource.save(update_fields=['exemplaires_disponibles'])
            resource.refresh_from_db()

        return Response(BookLoanSerializer(loan).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def return_loan(self, request, pk=None):
        if request.user.role not in (*REGISTRARIAT_ROLES, 'PROFESSEUR'):
            return Response({'detail': 'Retour géré par le registrariat / bibliothèque.'}, status=status.HTTP_403_FORBIDDEN)
        with transaction.atomic():
            loan = BookLoan.objects.select_for_update().select_related('resource').get(pk=pk)
            if loan.statut == 'RENDU':
                return Response({'detail': 'Prêt déjà clôturé.'}, status=status.HTTP_400_BAD_REQUEST)
            loan.statut = 'RENDU'
            loan.date_retour_effectif = timezone.now().date()
            loan.save(update_fields=['statut', 'date_retour_effectif'])

            loan.resource.exemplaires_disponibles = F('exemplaires_disponibles') + 1
            loan.resource.save(update_fields=['exemplaires_disponibles'])
            loan.resource.refresh_from_db()
        return Response(BookLoanSerializer(loan).data)


class AcademicArticleViewSet(viewsets.ModelViewSet):
    queryset = AcademicArticle.objects.select_related('entity').prefetch_related('comments').all()
    serializer_class = AcademicArticleSerializer
    permission_classes = [EditorialArticlePermission]
    filterset_fields = ['entity_id', 'categorie', 'statut']
    search_fields = ['titre', 'resume', 'contenu', 'auteur_nom']

    def get_queryset(self):
        user = self.request.user
        qs = scope_queryset_by_entity(super().get_queryset(), user)
        if user.role in ('CANDIDAT', 'ETUDIANT', 'AUDITEUR') or getattr(user, 'role_editorial', 'LECTEUR') == 'LECTEUR':
            return qs.filter(Q(statut='PUBLIE') | Q(auteur_id=user.id))
        return qs

    def perform_create(self, serializer):
        can_publish_directly = (
            self.request.user.role in ('ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN')
            or getattr(self.request.user, 'role_editorial', 'LECTEUR') == 'EDITEUR'
        )
        requested_status = serializer.validated_data.get('statut', 'BROUILLON')
        final_status = requested_status if (requested_status == 'BROUILLON' or can_publish_directly) else 'BROUILLON'
        serializer.save(
            id=f'ART-{uuid.uuid4().hex[:8].upper()}',
            auteur_id=self.request.user.id,
            auteur_nom=self.request.user.nom_complet,
            statut=final_status,
        )

    @action(detail=True, methods=['post'])
    def publish(self, request, pk=None):
        article = self.get_object()
        article.statut = 'PUBLIE'
        article.save(update_fields=['statut'])
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=article.entity_id,
            module='articles',
            action='Publication article académique',
            cible=article.titre,
            niveau='INFO',
        )
        return Response(AcademicArticleSerializer(article).data)

    @action(detail=True, methods=['post'])
    def toggle_status(self, request, pk=None):
        article = self.get_object()
        can_publish = (
            request.user.role in ('ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN')
            or getattr(request.user, 'role_editorial', 'LECTEUR') == 'EDITEUR'
        )
        if not can_publish:
            return Response({'detail': 'Publication réservée aux éditeurs, doyens ou registraire central.'}, status=status.HTTP_403_FORBIDDEN)
        article.statut = 'BROUILLON' if article.statut == 'PUBLIE' else 'PUBLIE'
        article.save(update_fields=['statut'])
        AuditLog.objects.create(
            utilisateur=request.user.nom_complet,
            role=request.user.role,
            entity_id=article.entity_id,
            module='articles',
            action=f'Changement statut article ({article.statut})',
            cible=article.titre,
            niveau='INFO',
        )
        return Response(AcademicArticleSerializer(article).data)

    @action(detail=True, methods=['post'])
    def increment_view(self, request, pk=None):
        article = self.get_object()
        AcademicArticle.objects.filter(pk=article.pk).update(vues=F('vues') + 1)
        article.refresh_from_db()
        return Response({'vues': article.vues})


class ArticleCommentViewSet(viewsets.ModelViewSet):
    queryset = ArticleComment.objects.select_related('article').all()
    serializer_class = ArticleCommentSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['article_id']

    def create(self, request, *args, **kwargs):
        if request.user.role == 'AUDITEUR':
            return Response({'detail': 'Auditeur en lecture seule.'}, status=status.HTTP_403_FORBIDDEN)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        comment = serializer.save(
            id=f'ACOM-{uuid.uuid4().hex[:8].upper()}',
            auteur_id=request.user.id,
            auteur_nom=request.user.nom_complet,
            auteur_role=request.user.role,
        )
        return Response(ArticleCommentSerializer(comment).data, status=status.HTTP_201_CREATED)


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.all()
    serializer_class = AuditLogSerializer
    permission_classes = [AuditLogReadOnlyPermission]
    filterset_fields = ['entity_id', 'module', 'niveau', 'role']
    search_fields = ['utilisateur', 'action', 'cible']

    def get_queryset(self):
        return scope_queryset_by_entity(super().get_queryset(), self.request.user)


class AnnouncementViewSet(viewsets.ModelViewSet):
    queryset = Announcement.objects.all()
    serializer_class = AnnouncementSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['entity_id', 'destinataires', 'priorite']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role in ('ADMIN', 'REGISTRAIRE_CENTRAL', 'AUDITEUR') or user.entity_id == 'DREG':
            return qs
        return qs.filter(Q(entity_id='DREG') | Q(entity_id=user.entity_id))

    def create(self, request, *args, **kwargs):
        if request.user.role not in REGISTRARIAT_ROLES and request.user.role != 'PROFESSEUR':
            return Response({'detail': 'Publication d’annonce non autorisée.'}, status=status.HTTP_403_FORBIDDEN)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ann = serializer.save(id=f'ANN-{uuid.uuid4().hex[:8].upper()}', auteur=request.user.nom_complet)
        return Response(AnnouncementSerializer(ann).data, status=status.HTTP_201_CREATED)


class AppNotificationViewSet(viewsets.ModelViewSet):
    queryset = AppNotification.objects.all()
    serializer_class = AppNotificationSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['entity_id', 'lue', 'type']

    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        if user.role not in ('ADMIN', 'REGISTRAIRE_CENTRAL', 'AUDITEUR') and user.entity_id != 'DREG':
            qs = qs.filter(Q(entity_id='DREG') | Q(entity_id=user.entity_id))
        return qs.filter(Q(user_id='') | Q(user_id=user.id))

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        notif = self.get_object()
        notif.lue = True
        notif.save(update_fields=['lue'])
        return Response(AppNotificationSerializer(notif).data)

    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        updated = self.get_queryset().filter(lue=False).update(lue=True)
        return Response({'marked_read': updated})


class PublicContactAPIView(APIView):
    """Réception publique sécurisée des messages adressés à la DReg, aux entités ou au support GP7 Web."""
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PublicContactCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data

        dest = d['destinataire']
        entity_obj = EntityConfig.objects.filter(id__iexact=dest).first() if dest not in ('DREG', 'SUPPORT_GP7') else None
        if dest not in ('DREG', 'SUPPORT_GP7') and not entity_obj:
            dest = 'DREG'

        platform, _ = PlatformConfig.objects.get_or_create(pk=1)
        target_email = (
            entity_obj.email
            if entity_obj and entity_obj.email
            else (platform.email_support_dreg or 'support.dreg@ueh.edu.ht')
        )
        notif_entity_id = entity_obj.id if entity_obj else 'DREG'
        dest_label = (
            'Support technique GP7 Web'
            if dest == 'SUPPORT_GP7'
            else (f'Entité {entity_obj.sigle}' if entity_obj else 'Direction du Bureau du Registraire (DReg)')
        )

        msg = ContactMessage.objects.create(
            id=f'MSG-{uuid.uuid4().hex[:8].upper()}',
            nom=d['nom'].strip(),
            email=d['email'].strip().lower(),
            destinataire=dest,
            sujet=d['sujet'].strip(),
            message=d['message'].strip(),
        )

        email_body = (
            f"Nouveau message reçu depuis le portail GP7 Web\n"
            f"Référence : {msg.id}\n"
            f"Destinataire : {dest_label}\n"
            f"Expéditeur : {msg.nom} <{msg.email}>\n"
            f"Objet : {msg.sujet}\n\n"
            f"{msg.message}\n"
        )
        email_sent = False
        try:
            sent_count = send_mail(
                subject=f"[GP7 Web · {dest_label}] {msg.sujet}",
                message=email_body,
                from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'GP7 Web UEH <no-reply@ueh.edu.ht>'),
                recipient_list=[target_email],
                fail_silently=True,
            )
            email_sent = bool(sent_count)
        except Exception:
            email_sent = False

        if email_sent:
            msg.email_envoye = True
            msg.save(update_fields=['email_envoye'])

        AppNotification.objects.create(
            id=f'NOTIF-{uuid.uuid4().hex[:8].upper()}',
            user_id='',
            titre=f'Contact {dest_label} : {msg.sujet[:120]}',
            message=f'De {msg.nom} ({msg.email}) — Réf. {msg.id}',
            entity_id=notif_entity_id,
            module_cible='communication',
            type='INFO',
        )
        AuditLog.objects.create(
            utilisateur=msg.nom,
            role='PUBLIC',
            entity_id=notif_entity_id,
            module='communication',
            action=f'Message public adressé à {dest_label}',
            cible=f'{msg.id} · {msg.email}',
            niveau='INFO',
        )

        return Response(
            {
                'id': msg.id,
                'reference': msg.id,
                'destinataire': msg.destinataire,
                'destinataireLabel': dest_label,
                'sujet': msg.sujet,
                'emailEnvoye': email_sent,
                'detail': 'Votre message a été enregistré et transmis avec succès.',
            },
            status=status.HTTP_201_CREATED,
        )


class ContactMessageViewSet(viewsets.ModelViewSet):
    queryset = ContactMessage.objects.all()
    serializer_class = ContactMessageSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ['destinataire', 'statut']
    search_fields = ['nom', 'email', 'sujet', 'message']

    def get_queryset(self):
        user = self.request.user
        if user.role not in REGISTRARIAT_ROLES:
            return ContactMessage.objects.none()
        qs = super().get_queryset()
        if user.role in ('ADMIN', 'REGISTRAIRE_CENTRAL', 'AUDITEUR') or user.entity_id == 'DREG':
            return qs
        return qs.filter(destinataire=user.entity_id)

