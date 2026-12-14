"""Modèles Django pour Actes académiques officiels (QR) et Paiements (Note 5)."""
from django.core.validators import MinValueValidator
from django.db import models

from apps.cours.models import AcademicPeriod, Program
from apps.entites.models import EntityConfig
from apps.etudiants.models import Student


class AcademicAct(models.Model):
    ACT_TYPES = [
        ('RELEVE_NOTES', 'Relevé de notes officiel'),
        ('DIPLOME', 'Diplôme / Grade universitaire'),
        ('ATTESTATION_REUSSITE', 'Attestation de réussite'),
        ('ATTESTATION_FREQUENTATION', 'Attestation de fréquentation'),
        ('CERTIFICAT_ETUDES', 'Certificat d’études'),
    ]
    STATUS_CHOICES = [
        ('VALIDE', 'Valide'),
        ('REVOQUE', 'Révoqué'),
    ]

    id = models.CharField(max_length=40, primary_key=True)
    numero_serie = models.CharField(max_length=80, unique=True)
    code_verification_qr = models.CharField(max_length=80, unique=True)
    type = models.CharField(max_length=35, choices=ACT_TYPES)

    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='academic_acts')
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='academic_acts')
    program = models.ForeignKey(Program, on_delete=models.CASCADE, related_name='academic_acts')
    period = models.ForeignKey(AcademicPeriod, on_delete=models.CASCADE, related_name='academic_acts')

    date_emission = models.DateField(auto_now_add=True)
    emis_par = models.CharField(max_length=160)
    signataire = models.CharField(max_length=160)
    mention = models.CharField(max_length=60, blank=True, default='')
    moyenne_generale = models.FloatField(null=True, blank=True)
    statut = models.CharField(max_length=20, choices=STATUS_CHOICES, default='VALIDE')

    class Meta:
        db_table = 'gp7_academic_acts'
        ordering = ['-date_emission', 'numero_serie']

    def __str__(self):
        return f'{self.numero_serie} ({self.type})'


class PaymentRecord(models.Model):
    MODE_CHOICES = [
        ('BANQUE_BNC', 'Banque Nationale de Crédit (BNC)'),
        ('SOGEBANK', 'Sogebank'),
        ('CAISSE_UEH', 'Caisse Centrale UEH'),
        ('VIREMENT', 'Virement bancaire'),
        ('MONCASH', 'MonCash'),
        ('NATCASH', 'NatCash'),
    ]
    STATUS_CHOICES = [
        ('ACQUITTE', 'Acquitté'),
        ('EN_ATTENTE', 'En attente'),
        ('EXONERE', 'Exonéré'),
    ]

    id = models.CharField(max_length=40, primary_key=True)
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name='payments')
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='payments')
    period = models.ForeignKey(AcademicPeriod, on_delete=models.CASCADE, related_name='payments')

    montant_htg = models.FloatField(validators=[MinValueValidator(0.0)])
    mode_paiement = models.CharField(max_length=25, choices=MODE_CHOICES)
    reference_bordereau = models.CharField(max_length=100, unique=True)
    date_paiement = models.DateField()
    statut = models.CharField(max_length=20, choices=STATUS_CHOICES, default='EN_ATTENTE')
    valide_par = models.CharField(max_length=160, blank=True, default='')
    date_validation = models.DateField(null=True, blank=True)

    class Meta:
        db_table = 'gp7_payments'
        ordering = ['-date_paiement', 'id']

    def __str__(self):
        return f'{self.reference_bordereau} — {self.montant_htg} HTG ({self.statut})'
