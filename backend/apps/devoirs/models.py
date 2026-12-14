"""Modèles Django pour le module Devoirs (style Google Classroom)."""
from django.core.validators import MinValueValidator
from django.db import models

from apps.cours.models import AcademicPeriod, Course, Professor, Program
from apps.entites.models import EntityConfig
from apps.etudiants.models import Student


class Assignment(models.Model):
    TYPE_CHOICES = [
        ('DEVOIR', 'Devoir'),
        ('TP', 'Travaux pratiques'),
        ('QUESTIONNAIRE', 'Questionnaire'),
        ('DOCUMENTATION', 'Documentation / Support'),
    ]
    STATUS_CHOICES = [
        ('OUVERT', 'Ouvert'),
        ('CLOTURE', 'Clôturé'),
    ]

    id = models.CharField(max_length=40, primary_key=True)
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='assignments')
    program = models.ForeignKey(Program, on_delete=models.CASCADE, related_name='assignments')
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='assignments')
    period = models.ForeignKey(AcademicPeriod, on_delete=models.CASCADE, related_name='assignments')
    professeur = models.ForeignKey(Professor, on_delete=models.CASCADE, related_name='assignments')

    titre = models.CharField(max_length=255)
    theme = models.CharField(max_length=120, blank=True, default='')
    type_travail = models.CharField(max_length=20, choices=TYPE_CHOICES, default='DEVOIR')
    description = models.TextField(blank=True, default='')
    consignes = models.TextField(blank=True, default='')

    date_publication = models.DateField(auto_now_add=True)
    date_limite = models.DateField()
    heure_limite = models.CharField(max_length=10, blank=True, default='23:59')
    bareme_max = models.FloatField(default=100.0, validators=[MinValueValidator(1.0)])
    statut = models.CharField(max_length=20, choices=STATUS_CHOICES, default='OUVERT')
    autoriser_remise_tardive = models.BooleanField(default=True)
    ressource_nom = models.CharField(max_length=255, blank=True, default='')

    class Meta:
        db_table = 'gp7_assignments'
        ordering = ['-date_publication', 'titre']

    def __str__(self):
        return f'{self.course.code} — {self.titre}'


class AssignmentRubricCriterion(models.Model):
    id = models.CharField(max_length=40, primary_key=True)
    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name='rubric')
    titre = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')
    points_max = models.FloatField(validators=[MinValueValidator(0.5)])
    ordre = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'gp7_assignment_rubric'
        ordering = ['ordre', 'id']


class AssignmentSubmission(models.Model):
    STATUS_CHOICES = [
        ('ATTRIBUE', 'Attribué'),
        ('SOUMIS', 'Remis'),
        ('CORRIGE', 'Corrigé'),
        ('RENDU_ETUDIANT', 'Rendu à l’étudiant'),
    ]

    id = models.CharField(max_length=40, primary_key=True)
    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name='submissions')
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='assignment_submissions')
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='assignment_submissions')

    contenu_reponse = models.TextField(blank=True, default='')
    fichier_nom = models.CharField(max_length=255, blank=True, default='')
    date_remise = models.DateTimeField(null=True, blank=True)
    en_retard = models.BooleanField(default=False)

    note = models.FloatField(null=True, blank=True)
    rubric_scores = models.JSONField(default=dict, blank=True)
    commentaire_prof = models.TextField(blank=True, default='')
    statut = models.CharField(max_length=20, choices=STATUS_CHOICES, default='ATTRIBUE')
    corrige_par = models.CharField(max_length=160, blank=True, default='')
    date_correction = models.DateTimeField(null=True, blank=True)
    rendu_le = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'gp7_assignment_submissions'
        unique_together = ('assignment', 'student')
        ordering = ['-date_remise', 'id']


class AssignmentFileAttachment(models.Model):
    id = models.CharField(max_length=40, primary_key=True)
    assignment = models.ForeignKey(
        Assignment,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='attachments',
    )
    submission = models.ForeignKey(
        AssignmentSubmission,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='files',
    )
    nom = models.CharField(max_length=255)
    taille_octets = models.PositiveBigIntegerField(default=0)
    type_mime = models.CharField(max_length=120, default='application/octet-stream')
    fichier = models.FileField(upload_to='assignments/%Y/%m/', null=True, blank=True)
    data_url = models.TextField(blank=True, default='')
    lien_externe = models.URLField(blank=True, default='')
    ajoute_le = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'gp7_assignment_attachments'
        ordering = ['ajoute_le']


class AssignmentComment(models.Model):
    SCOPE_CHOICES = [
        ('CLASSE', 'Flux de classe'),
        ('PRIVE', 'Commentaire privé'),
    ]

    id = models.CharField(max_length=40, primary_key=True)
    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name='comments')
    submission = models.ForeignKey(
        AssignmentSubmission,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='private_comments',
    )
    student = models.ForeignKey(
        Student,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='assignment_comments',
    )
    scope = models.CharField(max_length=10, choices=SCOPE_CHOICES, default='CLASSE')
    auteur_id = models.CharField(max_length=60)
    auteur_nom = models.CharField(max_length=160)
    auteur_role = models.CharField(max_length=30)
    contenu = models.TextField()
    horodatage = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'gp7_assignment_comments'
        ordering = ['horodatage']
