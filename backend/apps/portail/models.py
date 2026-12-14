"""Modèles Django pour Bibliothèque, Articles éditoriaux, Audit, Annonces et Notifications."""
import uuid
from django.core.validators import MinValueValidator
from django.db import models

from apps.cours.models import Course
from apps.entites.models import EntityConfig
from apps.etudiants.models import Student


def _generate_audit_id():
    return f'AUD-{uuid.uuid4().hex[:10].upper()}'


class LibraryResource(models.Model):
    RESOURCE_TYPES = [
        ('LIVRE', 'Livre / Ouvrage'),
        ('SUPPORT_COURS', 'Support de cours'),
        ('MEMOIRE', 'Mémoire / Thèse'),
        ('ARTICLE_REF', 'Article de référence'),
    ]

    id = models.CharField(max_length=40, primary_key=True)
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='library_resources')
    course = models.ForeignKey(Course, on_delete=models.SET_NULL, null=True, blank=True, related_name='library_resources')
    type = models.CharField(max_length=25, choices=RESOURCE_TYPES, default='LIVRE')
    titre = models.CharField(max_length=255)
    auteur = models.CharField(max_length=180)
    isbn_ou_code = models.CharField(max_length=80)
    annee = models.PositiveIntegerField()
    departement = models.CharField(max_length=140, blank=True, default='')
    resume = models.TextField(blank=True, default='')
    exemplaires_total = models.PositiveIntegerField(default=1, validators=[MinValueValidator(0)])
    exemplaires_disponibles = models.PositiveIntegerField(default=1, validators=[MinValueValidator(0)])
    emplacement = models.CharField(max_length=120, blank=True, default='')
    lien_numerique = models.URLField(blank=True, default='')

    class Meta:
        db_table = 'gp7_library_resources'
        ordering = ['titre']

    def __str__(self):
        return f'{self.titre} ({self.isbn_ou_code})'


class BookLoan(models.Model):
    STATUS_CHOICES = [
        ('EMPRUNTE', 'Emprunté'),
        ('RENDU', 'Rendu'),
        ('EN_RETARD', 'En retard'),
    ]

    id = models.CharField(max_length=40, primary_key=True)
    resource = models.ForeignKey(LibraryResource, on_delete=models.CASCADE, related_name='loans')
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='book_loans')
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='book_loans')
    date_emprunt = models.DateField(auto_now_add=True)
    date_retour_prevue = models.DateField()
    date_retour_effectif = models.DateField(null=True, blank=True)
    statut = models.CharField(max_length=20, choices=STATUS_CHOICES, default='EMPRUNTE')

    class Meta:
        db_table = 'gp7_book_loans'
        ordering = ['-date_emprunt', 'id']


class AcademicArticle(models.Model):
    CATEGORY_CHOICES = [
        ('RECHERCHE', 'Recherche'),
        ('COLLOQUE', 'Colloque'),
        ('NOTE_PEDAGOGIQUE', 'Note pédagogique'),
        ('TRIBUNE', 'Tribune académique'),
    ]
    STATUS_CHOICES = [
        ('BROUILLON', 'Brouillon'),
        ('PUBLIE', 'Publié'),
    ]

    id = models.CharField(max_length=40, primary_key=True)
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='articles')
    titre = models.CharField(max_length=255)
    categorie = models.CharField(max_length=30, choices=CATEGORY_CHOICES, default='RECHERCHE')
    resume = models.TextField(blank=True, default='')
    contenu = models.TextField()
    auteur_id = models.CharField(max_length=60)
    auteur_nom = models.CharField(max_length=160)
    date_publication = models.DateField(auto_now_add=True)
    statut = models.CharField(max_length=20, choices=STATUS_CHOICES, default='BROUILLON')
    vues = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'gp7_articles'
        ordering = ['-date_publication', 'id']

    def __str__(self):
        return self.titre


class ArticleComment(models.Model):
    id = models.CharField(max_length=40, primary_key=True)
    article = models.ForeignKey(AcademicArticle, on_delete=models.CASCADE, related_name='comments')
    auteur_id = models.CharField(max_length=60)
    auteur_nom = models.CharField(max_length=160)
    auteur_role = models.CharField(max_length=30)
    contenu = models.TextField()
    date_creation = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'gp7_article_comments'
        ordering = ['date_creation']


class AuditLog(models.Model):
    LEVEL_CHOICES = [
        ('INFO', 'Information'),
        ('SENSIBLE', 'Action sensible'),
        ('CRITIQUE', 'Action critique'),
    ]

    id = models.CharField(max_length=40, primary_key=True, default=_generate_audit_id)
    horodatage = models.DateTimeField(auto_now_add=True)
    utilisateur = models.CharField(max_length=160)
    role = models.CharField(max_length=35)
    entity_id = models.CharField(max_length=25, default='DREG')
    module = models.CharField(max_length=60)
    action = models.CharField(max_length=255)
    cible = models.CharField(max_length=255)
    avant = models.TextField(blank=True, null=True, default='')
    apres = models.TextField(blank=True, null=True, default='')
    niveau = models.CharField(max_length=15, choices=LEVEL_CHOICES, default='INFO')

    class Meta:
        db_table = 'gp7_audit_logs'
        ordering = ['-horodatage']

    def __str__(self):
        return f'[{self.niveau}] {self.action} — {self.cible}'


class Announcement(models.Model):
    TARGET_CHOICES = [
        ('TOUS', 'Tous'),
        ('ETUDIANTS', 'Étudiants'),
        ('PROFESSEURS', 'Professeurs'),
        ('ADMINISTRATION', 'Administration'),
    ]
    PRIORITY_CHOICES = [
        ('NORMALE', 'Normale'),
        ('IMPORTANTE', 'Importante'),
        ('URGENTE', 'Urgente'),
    ]

    id = models.CharField(max_length=40, primary_key=True)
    titre = models.CharField(max_length=255)
    contenu = models.TextField()
    entity_id = models.CharField(max_length=25, default='DREG')
    destinataires = models.CharField(max_length=25, choices=TARGET_CHOICES, default='TOUS')
    date_publication = models.DateField(auto_now_add=True)
    auteur = models.CharField(max_length=160)
    priorite = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default='NORMALE')

    class Meta:
        db_table = 'gp7_announcements'
        ordering = ['-date_publication', 'id']


class AppNotification(models.Model):
    TYPE_CHOICES = [
        ('ALERTE', 'Alerte'),
        ('INFO', 'Information'),
        ('SUCCES', 'Succès'),
    ]

    id = models.CharField(max_length=40, primary_key=True)
    user_id = models.CharField(max_length=60, blank=True, default='')
    titre = models.CharField(max_length=255)
    message = models.TextField()
    date = models.DateTimeField(auto_now_add=True)
    lue = models.BooleanField(default=False)
    entity_id = models.CharField(max_length=25, default='DREG')
    module_cible = models.CharField(max_length=60, blank=True, default='')
    type = models.CharField(max_length=15, choices=TYPE_CHOICES, default='INFO')

    class Meta:
        db_table = 'gp7_notifications'
        ordering = ['-date']


class ContactMessage(models.Model):
    STATUS_CHOICES = [
        ('NOUVEAU', 'Nouveau'),
        ('EN_COURS', 'En cours'),
        ('TRAITE', 'Traité'),
    ]

    id = models.CharField(max_length=40, primary_key=True)
    nom = models.CharField(max_length=160)
    email = models.EmailField()
    destinataire = models.CharField(max_length=40, default='DREG')
    sujet = models.CharField(max_length=255)
    message = models.TextField()
    statut = models.CharField(max_length=20, choices=STATUS_CHOICES, default='NOUVEAU')
    traite_par = models.CharField(max_length=160, blank=True, default='')
    email_envoye = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'gp7_contact_messages'
        ordering = ['-created_at']

    def __str__(self):
        return f'[{self.destinataire}] {self.sujet} ({self.email})'

