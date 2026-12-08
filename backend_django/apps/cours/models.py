"""Modèles pédagogiques GP7 Web : Programmes, Professeurs, Périodes, Cours, Examens, Salles."""
from django.db import models
from apps.entites.models import EntityConfig


class Program(models.Model):
    TYPE_CHOICES = (('PROPEDEUTIQUE', 'Propédeutique'), ('SPECIALITE', 'Spécialité'))

    id = models.CharField(max_length=40, primary_key=True)
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='programs')
    departement = models.CharField(max_length=140)
    code = models.CharField(max_length=40)
    nom = models.CharField(max_length=255)
    type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    niveau = models.CharField(max_length=80)
    duree_annees = models.PositiveIntegerField(default=2)
    credits_total_requis = models.PositiveIntegerField(default=60)
    actif = models.BooleanField(default=True)

    class Meta:
        unique_together = ('entity', 'code')
        ordering = ['entity_id', 'code']

    def __str__(self):
        return f'{self.code} — {self.nom}'


class Professor(models.Model):
    STATUT_CHOICES = (('TITULAIRE', 'Titulaire'), ('VACATAIRE', 'Vacataire'), ('ASSOCIE', 'Associé'))

    id = models.CharField(max_length=40, primary_key=True)
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='professors')
    matricule = models.CharField(max_length=40, unique=True)
    nom = models.CharField(max_length=100)
    prenom = models.CharField(max_length=100)
    sexe = models.CharField(max_length=1, choices=(('M', 'M'), ('F', 'F')))
    grade = models.CharField(max_length=120)
    specialite = models.CharField(max_length=180)
    email = models.EmailField()
    telephone = models.CharField(max_length=40)
    statut = models.CharField(max_length=16, choices=STATUT_CHOICES, default='TITULAIRE')

    class Meta:
        ordering = ['entity_id', 'nom', 'prenom']

    def __str__(self):
        return f'{self.prenom} {self.nom} ({self.entity_id})'


class AcademicPeriod(models.Model):
    TYPE_CHOICES = (('QUADRIMESTRE', 'Quadrimestre'), ('SESSION', 'Session'), ('REPRISE', 'Reprise'))
    STATUT_CHOICES = (('CLOTUREE', 'Clôturée'), ('EN_COURS', 'En cours'), ('A_VENIR', 'À venir'))

    id = models.CharField(max_length=40, primary_key=True)
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='periods')
    annee_academique = models.CharField(max_length=20)
    code = models.CharField(max_length=40)
    nom = models.CharField(max_length=180)
    type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='SESSION')
    date_debut = models.DateField()
    date_fin = models.DateField()
    inscription_ouverte = models.BooleanField(default=True)
    modification_choix_ouverte = models.BooleanField(default=True)
    notes_publiees = models.BooleanField(default=False)
    statut = models.CharField(max_length=16, choices=STATUT_CHOICES, default='EN_COURS')

    class Meta:
        ordering = ['-date_debut']

    def __str__(self):
        return f'{self.code} ({self.statut})'


class Course(models.Model):
    TYPE_CHOICES = (('OBLIGATOIRE', 'Obligatoire'), ('OPTIONNEL', 'Optionnel'))

    id = models.CharField(max_length=40, primary_key=True)
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='courses')
    program = models.ForeignKey(Program, on_delete=models.CASCADE, related_name='courses')
    code = models.CharField(max_length=40)
    titre = models.CharField(max_length=255)
    type = models.CharField(max_length=16, choices=TYPE_CHOICES, default='OBLIGATOIRE')
    credits = models.PositiveIntegerField(default=3)
    coefficient = models.FloatField(default=1.0)
    niveau = models.CharField(max_length=80)
    periode_type = models.CharField(max_length=32, default='SESSION')
    prerequis_codes = models.JSONField(default=list, blank=True)
    professeur = models.ForeignKey(Professor, on_delete=models.SET_NULL, null=True, related_name='courses')
    heures_total = models.PositiveIntegerField(default=45)
    actif = models.BooleanField(default=True)

    class Meta:
        unique_together = ('entity', 'code')
        ordering = ['entity_id', 'code']

    def __str__(self):
        return f'{self.code} — {self.titre}'


class ExamSchedule(models.Model):
    SESSION_CHOICES = (('ORDINAIRE', 'Ordinaire'), ('REPRISE', 'Reprise'))

    id = models.CharField(max_length=40, primary_key=True)
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='exams')
    program = models.ForeignKey(Program, on_delete=models.CASCADE)
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='exams')
    period = models.ForeignKey(AcademicPeriod, on_delete=models.CASCADE)
    type_session = models.CharField(max_length=16, choices=SESSION_CHOICES, default='ORDINAIRE')
    date_examen = models.DateField()
    heure_debut = models.TimeField()
    heure_fin = models.TimeField()
    salle = models.CharField(max_length=80)
    surveillant = models.CharField(max_length=140)

    class Meta:
        ordering = ['date_examen', 'heure_debut']


class RoomTimetableEntry(models.Model):
    JOURS = (
        ('Lundi', 'Lundi'),
        ('Mardi', 'Mardi'),
        ('Mercredi', 'Mercredi'),
        ('Jeudi', 'Jeudi'),
        ('Vendredi', 'Vendredi'),
        ('Samedi', 'Samedi'),
    )

    id = models.CharField(max_length=40, primary_key=True)
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='timetables')
    program = models.ForeignKey(Program, on_delete=models.CASCADE)
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='timetables')
    jour = models.CharField(max_length=16, choices=JOURS)
    heure_debut = models.TimeField()
    heure_fin = models.TimeField()
    salle = models.CharField(max_length=80)
    capacite = models.PositiveIntegerField(default=40)

    class Meta:
        ordering = ['jour', 'heure_debut']
