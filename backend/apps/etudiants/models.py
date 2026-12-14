"""Modèles étudiants, inscriptions (Notes 1, 2, 3, 5), mouvements et admissions."""
from django.db import models
from core.validators import validate_haiti_cin, validate_haiti_nif, validate_haiti_phone
from apps.entites.models import EntityConfig
from apps.cours.models import AcademicPeriod, Program


class Student(models.Model):
    STATUS_CHOICES = (
        ('EN_COURS', 'En cours'),
        ('DOSSIER_OUVERT', 'Dossier ouvert'),
        ('REPRISE', 'En reprise'),
        ('ECHEC', 'Échec'),
        ('DOSSIER_FERME', 'Dossier fermé'),
        ('ABANDON', 'Abandon'),
        ('CONGE', 'Congé académique'),
        ('DIPLOME', 'Diplômé'),
    )

    id = models.CharField(max_length=40, primary_key=True)
    code_etudiant = models.CharField(max_length=40, unique=True)
    nif = models.CharField(max_length=20, blank=True, default='', db_index=True, validators=[validate_haiti_nif])
    cin = models.CharField(max_length=20, blank=True, default='', db_index=True, validators=[validate_haiti_cin])
    nom = models.CharField(max_length=100)
    prenom = models.CharField(max_length=100)
    sexe = models.CharField(max_length=1, choices=(('M', 'M'), ('F', 'F')))
    date_naissance = models.DateField()
    lieu_naissance = models.CharField(max_length=120)
    email = models.EmailField()
    telephone = models.CharField(max_length=40, validators=[validate_haiti_phone])
    adresse = models.CharField(max_length=255)
    entity = models.ForeignKey(EntityConfig, on_delete=models.PROTECT, related_name='students')
    program = models.ForeignKey(Program, on_delete=models.PROTECT, related_name='students')
    niveau_actuel = models.CharField(max_length=80)
    promotion = models.CharField(max_length=40)
    statut = models.CharField(max_length=20, choices=STATUS_CHOICES, default='DOSSIER_OUVERT')
    frais_acquittes = models.BooleanField(default=False)
    conditions_passage_remplies = models.BooleanField(default=True)
    verification_dossier_effectuee = models.BooleanField(default=False)
    source_admission = models.CharField(max_length=120, default='admission.ueh.edu.ht')
    campagne_admission = models.CharField(max_length=20, blank=True, default='', db_index=True)
    avatar_couleur = models.CharField(max_length=16, default='#14307A')
    date_entree = models.DateField()
    cas_limite_tag = models.CharField(max_length=120, blank=True, null=True)

    class Meta:
        ordering = ['entity_id', 'nom', 'prenom']

    def __str__(self):
        return f'{self.code_etudiant} — {self.prenom} {self.nom}'


class Enrollment(models.Model):
    STATUT_CHOICES = (
        ('VALIDEE', 'Validée'),
        ('EN_ATTENTE', 'En attente'),
        ('MODIFIEE', 'Modifiée'),
    )

    id = models.CharField(max_length=40, primary_key=True)
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='enrollments')
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='enrollments')
    program = models.ForeignKey(Program, on_delete=models.PROTECT)
    period = models.ForeignKey(AcademicPeriod, on_delete=models.PROTECT)
    date_inscription = models.DateField(auto_now_add=True)
    cours_obligatoires_ids = models.JSONField(default=list)
    cours_optionnels_ids = models.JSONField(default=list)
    credits_inscrits = models.PositiveIntegerField(default=0)
    statut = models.CharField(max_length=16, choices=STATUT_CHOICES, default='VALIDEE')
    numero_fiche = models.CharField(max_length=50, unique=True)

    class Meta:
        unique_together = ('student', 'period')
        ordering = ['-date_inscription']


class AcademicMovement(models.Model):
    TYPE_CHOICES = (
        ('TRANSFERT', 'Transfert'),
        ('EQUIVALENCE', 'Équivalence'),
        ('CONGE', 'Congé académique'),
        ('REPRISE_DOSSIER', 'Reprise de dossier'),
        ('ABANDON', 'Abandon'),
    )
    STATUT_CHOICES = (('APPROUVE', 'Approuvé'), ('EN_ETUDE', 'En étude'), ('REFUSE', 'Refusé'))

    id = models.CharField(max_length=40, primary_key=True)
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='movements')
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE)
    type = models.CharField(max_length=24, choices=TYPE_CHOICES)
    date_demande = models.DateField(auto_now_add=True)
    motif = models.TextField()
    entite_cible = models.CharField(max_length=16, blank=True, null=True)
    credits_equivalents = models.PositiveIntegerField(blank=True, null=True)
    statut = models.CharField(max_length=16, choices=STATUT_CHOICES, default='EN_ETUDE')
    traite_par = models.CharField(max_length=160, blank=True, default='')

    class Meta:
        ordering = ['-date_demande']


class AdmissionImportRecord(models.Model):
    STATUT_CHOICES = (
        ('PRET_IMMATRICULATION', 'Prêt immatriculation'),
        ('IMMATRICULE', 'Immatriculé'),
        ('DOUBLON_DETECTE', 'Doublon détecté'),
    )

    id = models.CharField(max_length=40, primary_key=True)
    reference_admission = models.CharField(max_length=60, unique=True)
    nom = models.CharField(max_length=100)
    prenom = models.CharField(max_length=100)
    sexe = models.CharField(max_length=1, choices=(('M', 'M'), ('F', 'F')))
    date_naissance = models.DateField()
    lieu_naissance = models.CharField(max_length=120)
    nif = models.CharField(max_length=20, blank=True, default='', validators=[validate_haiti_nif])
    cin = models.CharField(max_length=20, blank=True, default='', validators=[validate_haiti_cin])
    entity = models.ForeignKey(EntityConfig, on_delete=models.PROTECT)
    program = models.ForeignKey(Program, on_delete=models.PROTECT)
    frais_admission_payes = models.BooleanField(default=False)
    date_import = models.DateField(auto_now_add=True)
    statut_import = models.CharField(max_length=24, choices=STATUT_CHOICES, default='PRET_IMMATRICULATION')
