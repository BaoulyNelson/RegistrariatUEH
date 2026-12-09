"""Modèles notes, historique d'audit (Notes 4 & 6) et mémoires / soutenances."""
from django.db import models
from core.validators import validate_grade_score
from apps.entites.models import EntityConfig
from apps.cours.models import AcademicPeriod, Course, Professor, Program
from apps.etudiants.models import Student


class GradeRecord(models.Model):
    PUB_CHOICES = (('BROUILLON', 'Brouillon'), ('VALIDE', 'Validé'), ('PUBLIE', 'Publié'))

    id = models.CharField(max_length=40, primary_key=True)
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='grades')
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name='grades')
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='grades')
    program = models.ForeignKey(Program, on_delete=models.PROTECT)
    period = models.ForeignKey(AcademicPeriod, on_delete=models.PROTECT)
    note_intra = models.FloatField(validators=[validate_grade_score])
    note_final = models.FloatField(validators=[validate_grade_score])
    note_reprise = models.FloatField(blank=True, null=True, validators=[validate_grade_score])
    moyenne_cours = models.FloatField(default=0.0, validators=[validate_grade_score])
    tentatives = models.PositiveIntegerField(default=1)
    statut_publication = models.CharField(max_length=16, choices=PUB_CHOICES, default='BROUILLON')
    date_saisie = models.DateField(auto_now=True)
    saisi_par = models.CharField(max_length=160)
    note_reportee = models.BooleanField(default=False)
    reporte_depuis_code = models.CharField(max_length=40, blank=True, default='')
    reporte_depuis_campagne = models.CharField(max_length=20, blank=True, default='')

    class Meta:
        unique_together = ('student', 'course', 'period')
        ordering = ['student_id', 'course_id']

    def save(self, *args, **kwargs):
        if not (self.note_reportee and self.moyenne_cours and self.moyenne_cours > 0):
            base = round(self.note_intra * 0.4 + self.note_final * 0.6, 2)
            self.moyenne_cours = max(base, self.note_reprise) if self.note_reprise is not None else base
        super().save(*args, **kwargs)


class GradeAuditEntry(models.Model):
    id = models.CharField(max_length=40, primary_key=True)
    grade = models.ForeignKey(GradeRecord, on_delete=models.CASCADE, related_name='historique_modifications')
    date = models.DateTimeField(auto_now_add=True)
    auteur = models.CharField(max_length=160)
    role = models.CharField(max_length=24)
    ancienne_note = models.FloatField(blank=True, null=True)
    nouvelle_note = models.FloatField()
    motif = models.TextField()

    class Meta:
        ordering = ['-date']


class ThesisDefense(models.Model):
    STATUT_CHOICES = (('SOUTENU', 'Soutenu'), ('PROGRAMME', 'Programmé'), ('AJOURNE', 'Ajourné'))

    id = models.CharField(max_length=40, primary_key=True)
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='theses')
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE)
    program = models.ForeignKey(Program, on_delete=models.PROTECT)
    period = models.ForeignKey(AcademicPeriod, on_delete=models.PROTECT)
    titre_memoire = models.CharField(max_length=300)
    encadreur = models.ForeignKey(Professor, on_delete=models.SET_NULL, null=True)
    president_jury = models.CharField(max_length=160)
    lecteur_critique = models.CharField(max_length=160)
    date_soutenance = models.DateField()
    salle = models.CharField(max_length=80)
    note_soutenance = models.FloatField(default=0.0, validators=[validate_grade_score])
    mention = models.CharField(max_length=40)
    numero_pv = models.CharField(max_length=60, unique=True)
    statut = models.CharField(max_length=16, choices=STATUT_CHOICES, default='PROGRAMME')

    class Meta:
        ordering = ['-date_soutenance']
