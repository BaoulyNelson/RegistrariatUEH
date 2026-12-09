"""Modèles Concours & Admissions UEH (intégrés depuis Admission_UEH) pour GP7 Web."""
import uuid
from datetime import date
from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models
from apps.entites.models import EntityConfig
from apps.cours.models import Program


digits_only_validator = RegexValidator(
    regex=r'^\d+$',
    message='Ce champ doit contenir uniquement des chiffres.',
)


def _gen_id(prefix):
    return f'{prefix}-{uuid.uuid4().hex[:8].upper()}'


def _default_cand_id():
    return _gen_id('CAND')


def _default_sch_id():
    return _gen_id('SCH')


def _default_trk_id():
    return _gen_id('TRK')


def _default_doc_id():
    return _gen_id('DOC')


def _default_sal_id():
    return _gen_id('SAL')


def _default_app_id():
    return _gen_id('ADM-APP')


def _default_res_id():
    return _gen_id('RES')


def _default_scr_id():
    return _gen_id('SCR')


def _default_drf_id():
    return _gen_id('DRF')


def _default_aaud_id():
    return _gen_id('AAUD')


class AdmissionCandidateProfile(models.Model):
    SEXE_CHOICES = (('M', 'Masculin'), ('F', 'Féminin'))
    ETAT_CIVIL_CHOICES = (
        ('CELIBATAIRE', 'Célibataire'),
        ('MARIE', 'Marié(e)'),
        ('AUTRE', 'Autre'),
    )

    id = models.CharField(max_length=40, primary_key=True, default=_default_cand_id)
    user_id = models.CharField(max_length=40, blank=True, default='', db_index=True)
    nom = models.CharField(max_length=100)
    prenom = models.CharField(max_length=100)
    sexe = models.CharField(max_length=1, choices=SEXE_CHOICES, default='M')
    date_naissance = models.DateField()
    lieu_naissance = models.CharField(max_length=120)
    nationalite = models.CharField(max_length=80, default='Haïtienne')
    etat_matrimonial = models.CharField(max_length=20, choices=ETAT_CIVIL_CHOICES, default='CELIBATAIRE')
    nif = models.CharField(max_length=24, blank=True, default='')
    ninu = models.CharField(max_length=24, blank=True, default='')
    cin = models.CharField(max_length=24, blank=True, default='')
    telephone = models.CharField(max_length=40)
    email = models.EmailField(unique=True)
    departement = models.CharField(max_length=80)
    commune = models.CharField(max_length=100)
    adresse = models.CharField(max_length=255)
    photo_data_url = models.TextField(blank=True, null=True)
    # Tuteur légal requis pour les mineurs (< 18 ans) selon progression.py
    parent_nom_complet = models.CharField(max_length=180, blank=True, default='')
    parent_lien = models.CharField(max_length=60, blank=True, default='')
    parent_telephone = models.CharField(max_length=40, blank=True, default='')
    # Base réservée d'une plage de 3 numéros consécutifs (ex: 315 -> 31501, 31502, 31503)
    dossier_base = models.PositiveIntegerField(null=True, blank=True, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'gp7_admission_profiles'
        ordering = ['nom', 'prenom']
        verbose_name = 'Profil candidat admission'
        verbose_name_plural = 'Profils candidats admission'

    def __str__(self):
        return f'{self.prenom} {self.nom} ({self.email})'

    def age_years(self):
        today = date.today()
        born = self.date_naissance
        return today.year - born.year - ((today.month, today.day) < (born.month, born.day))

    def evaluate_completeness(self):
        """Évalue l'exhaustivité du dossier candidat selon les règles Admission_UEH."""
        missing = []
        if not (self.nom and self.prenom and self.date_naissance and self.lieu_naissance):
            missing.append('Identité complète')
        if not (self.telephone and self.email and self.departement and self.commune and self.adresse):
            missing.append('Coordonnées et résidence (département/commune)')
        if not (self.nif or self.ninu or self.cin):
            missing.append('Identifiant fiscal/national (NIF, NINU ou CIN)')
        if self.age_years() < 18 and not (self.parent_nom_complet and self.parent_telephone):
            missing.append('Responsable légal obligatoire (candidat mineur)')
        if not self.prior_schools.exists():
            missing.append('Au moins un établissement secondaire antérieur')

        doc_types = set(self.documents.values_list('type', flat=True))
        for req_type, label in (('NAISSANCE', 'Acte de naissance'), ('PHOTO', "Photo d'identité"), ('DIPLOME', 'Diplôme / Bac II')):
            if req_type not in doc_types:
                missing.append(f'Pièce requise : {label}')

        return {
            'complete': len(missing) == 0,
            'missing': missing,
            'is_minor': self.age_years() < 18,
        }


class AdmissionPriorSchool(models.Model):
    id = models.CharField(max_length=40, primary_key=True, default=_default_sch_id)
    profile = models.ForeignKey(AdmissionCandidateProfile, on_delete=models.CASCADE, related_name='prior_schools')
    nom_ecole = models.CharField(max_length=180)
    departement = models.CharField(max_length=80)
    commune = models.CharField(max_length=100)
    niveau = models.CharField(max_length=80)
    annee_debut = models.PositiveIntegerField()
    annee_fin = models.PositiveIntegerField()
    type_diplome = models.CharField(max_length=80, blank=True, default='Bacc II / Philo')
    annee_obtention = models.PositiveIntegerField(null=True, blank=True)

    class Meta:
        db_table = 'gp7_admission_prior_schools'
        ordering = ['-annee_fin']


class AdmissionHigherTrack(models.Model):
    id = models.CharField(max_length=40, primary_key=True, default=_default_trk_id)
    profile = models.ForeignKey(AdmissionCandidateProfile, on_delete=models.CASCADE, related_name='higher_tracks')
    institution = models.CharField(max_length=180)
    faculte_ou_domaine = models.CharField(max_length=180)
    niveau = models.CharField(max_length=80)
    annee_debut = models.PositiveIntegerField()
    annee_fin = models.PositiveIntegerField(null=True, blank=True)
    termine = models.BooleanField(default=False)
    diplome_obtenu = models.CharField(max_length=120, blank=True, default='')

    class Meta:
        db_table = 'gp7_admission_higher_tracks'
        ordering = ['-annee_debut']


class AdmissionDocument(models.Model):
    TYPE_CHOICES = (
        ('NAISSANCE', 'Acte de naissance'),
        ('PHOTO', "Photo d'identité"),
        ('DIPLOME', 'Diplôme / Relevé Bacc'),
        ('PAIEMENT', 'Bordereau de paiement'),
        ('NIF', 'Carte NIF'),
        ('NINU', 'Carte NINU / CIN'),
        ('AUTRE', 'Autre pièce'),
    )
    VERIF_CHOICES = (
        ('EN_ATTENTE', 'En attente'),
        ('VERIFIE', 'Vérifié'),
        ('NON_CONFORME', 'Non conforme'),
    )

    id = models.CharField(max_length=40, primary_key=True, default=_default_doc_id)
    profile = models.ForeignKey(AdmissionCandidateProfile, on_delete=models.CASCADE, related_name='documents')
    type = models.CharField(max_length=16, choices=TYPE_CHOICES)
    titre = models.CharField(max_length=180)
    fichier_nom = models.CharField(max_length=200)
    fichier_data_url = models.TextField(blank=True, null=True)
    date_ajout = models.DateField(auto_now_add=True)
    statut_verification = models.CharField(max_length=16, choices=VERIF_CHOICES, default='EN_ATTENTE')

    class Meta:
        db_table = 'gp7_admission_documents'
        ordering = ['type', '-date_ajout']


class AdmissionRoom(models.Model):
    SHIFT_CHOICES = (('AM', 'Matin (AM)'), ('PM', 'Après-midi (PM)'))

    id = models.CharField(max_length=40, primary_key=True, default=_default_sal_id)
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE, related_name='admission_rooms')
    nom = models.CharField(max_length=120)
    horaire = models.CharField(max_length=4, choices=SHIFT_CHOICES, default='AM')
    capacite = models.PositiveIntegerField(default=40, validators=[MinValueValidator(1)])
    localisation = models.CharField(max_length=180, blank=True, default='')

    class Meta:
        db_table = 'gp7_admission_rooms'
        unique_together = ('entity', 'nom', 'horaire')
        ordering = ['entity_id', 'horaire', 'nom']

    def __str__(self):
        return f'{self.entity_id} — {self.nom} ({self.horaire})'


class AdmissionApplication(models.Model):
    STATUS_CHOICES = (
        ('EN_ATTENTE', 'En attente'),
        ('VALIDE', 'Validé'),
        ('REJETE', 'Rejeté'),
        ('IMMATRICULE', 'Immatriculé'),
    )
    SHIFT_CHOICES = (('AM', 'Matin (AM)'), ('PM', 'Après-midi (PM)'))

    id = models.CharField(max_length=40, primary_key=True, default=_default_app_id)
    numero_dossier = models.CharField(max_length=50, unique=True)
    candidate_profile = models.ForeignKey(
        AdmissionCandidateProfile,
        on_delete=models.CASCADE,
        related_name='applications',
    )
    entity = models.ForeignKey(EntityConfig, on_delete=models.PROTECT, related_name='admission_applications')
    option_concours = models.CharField(max_length=180)
    program = models.ForeignKey(Program, on_delete=models.SET_NULL, null=True, blank=True)
    annee_academique = models.CharField(max_length=20, default='2025-2026')
    horaire_souhaite = models.CharField(max_length=4, choices=SHIFT_CHOICES, default='AM')
    room = models.ForeignKey(AdmissionRoom, on_delete=models.SET_NULL, null=True, blank=True, related_name='applications')
    banque = models.CharField(max_length=80, default='Sogebank')
    seq = models.CharField(max_length=32, validators=[digits_only_validator])
    till = models.CharField(max_length=32, validators=[digits_only_validator])
    date_paiement = models.DateField()
    montant_htg = models.PositiveIntegerField(default=800)
    recu_paiement_nom = models.CharField(max_length=200, blank=True, default='')
    recu_paiement_data_url = models.TextField(blank=True, null=True)
    statut = models.CharField(max_length=16, choices=STATUS_CHOICES, default='EN_ATTENTE')
    motif_rejet = models.TextField(blank=True, default='')
    traite_par = models.CharField(max_length=160, blank=True, default='')
    date_soumission = models.DateTimeField(auto_now_add=True)
    date_traitement = models.DateTimeField(null=True, blank=True)
    linked_admission_import_id = models.CharField(max_length=40, blank=True, default='')
    linked_student_id = models.CharField(max_length=40, blank=True, default='')

    class Meta:
        db_table = 'gp7_admission_applications'
        ordering = ['-date_soumission']
        verbose_name = 'Dossier de candidature UEH'
        verbose_name_plural = 'Dossiers de candidature UEH'
        constraints = [
            models.UniqueConstraint(
                fields=['candidate_profile', 'entity', 'annee_academique'],
                name='uniq_admission_candidate_entity_campaign',
            )
        ]

    def __str__(self):
        return f'{self.numero_dossier} — {self.candidate_profile.nom} ({self.entity_id})'


class AdmissionDossierSequence(models.Model):
    """Compteur atomique côté serveur pour réserver des plages consécutives de 3 numéros par candidat."""

    id = models.PositiveSmallIntegerField(primary_key=True, default=1)
    next_base = models.PositiveIntegerField(default=315)

    class Meta:
        db_table = 'gp7_admission_dossier_sequence'


class AdmissionCandidateCampaignBlock(models.Model):
    """Plage consécutive de 3 numéros attribuée à un candidat pour une campagne académique donnée."""

    id = models.AutoField(primary_key=True)
    candidate_profile = models.ForeignKey(
        AdmissionCandidateProfile,
        on_delete=models.CASCADE,
        related_name='campaign_blocks',
    )
    annee_academique = models.CharField(max_length=20)
    dossier_base = models.PositiveIntegerField(unique=True)

    class Meta:
        db_table = 'gp7_admission_campaign_blocks'
        unique_together = ('candidate_profile', 'annee_academique')


class AdmissionExamResult(models.Model):
    RANKING_STATUS_CHOICES = (
        ('PROVISOIRE', 'Provisoire'),
        ('OFFICIEL', 'Officiel'),
    )

    id = models.CharField(max_length=40, primary_key=True, default=_default_res_id)
    application = models.OneToOneField(AdmissionApplication, on_delete=models.CASCADE, related_name='result')
    moyenne_generale = models.FloatField(default=0.0)
    seuil_admission = models.FloatField(default=0.0)
    rang = models.PositiveIntegerField(null=True, blank=True)
    total_classes = models.PositiveIntegerField(default=0)
    quota_applique = models.PositiveIntegerField(default=0)
    barre_admission = models.FloatField(null=True, blank=True)
    retenu_par_ex_aequo = models.BooleanField(default=False)
    motif_non_admission = models.CharField(max_length=200, blank=True, default='')
    statut_classement = models.CharField(max_length=16, choices=RANKING_STATUS_CHOICES, default='PROVISOIRE')
    admis = models.BooleanField(default=False)
    publie = models.BooleanField(default=False)
    date_publication = models.DateTimeField(null=True, blank=True)
    saisi_par = models.CharField(max_length=160, blank=True, default='')

    class Meta:
        db_table = 'gp7_admission_results'
        ordering = ['rang', '-moyenne_generale']

    def recompute_average(self):
        scores = list(self.scores.all())
        total_coef = sum(max(1.0, float(s.coefficient)) for s in scores)
        if total_coef <= 0:
            avg = 0.0
        else:
            weighted = sum(float(s.note_sur_100) * max(1.0, float(s.coefficient)) for s in scores)
            avg = round(weighted / total_coef, 2)
        self.moyenne_generale = avg
        self.save(update_fields=['moyenne_generale'])
        return avg


class AdmissionExamScore(models.Model):
    id = models.CharField(max_length=40, primary_key=True, default=_default_scr_id)
    result = models.ForeignKey(AdmissionExamResult, on_delete=models.CASCADE, related_name='scores')
    matiere_code = models.CharField(max_length=32)
    matiere_libelle = models.CharField(max_length=140)
    coefficient = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    note_sur_100 = models.FloatField(validators=[MinValueValidator(0.0), MaxValueValidator(100.0)])

    class Meta:
        db_table = 'gp7_admission_scores'
        unique_together = ('result', 'matiere_code')


class AdmissionDraft(models.Model):
    id = models.CharField(max_length=40, primary_key=True, default=_default_drf_id)
    candidate_profile = models.ForeignKey(AdmissionCandidateProfile, on_delete=models.CASCADE, related_name='drafts')
    entity = models.ForeignKey(EntityConfig, on_delete=models.CASCADE)
    option_concours = models.CharField(max_length=180, blank=True, default='')
    horaire_souhaite = models.CharField(max_length=4, default='AM')
    banque = models.CharField(max_length=80, default='Sogebank')
    seq = models.CharField(max_length=32, blank=True, default='')
    till = models.CharField(max_length=32, blank=True, default='')
    date_paiement = models.DateField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'gp7_admission_drafts'
        unique_together = ('candidate_profile', 'entity')


class AdmissionAuditLog(models.Model):
    id = models.CharField(max_length=40, primary_key=True, default=_default_aaud_id)
    application = models.ForeignKey(
        AdmissionApplication,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='audit_logs',
    )
    entity_id = models.CharField(max_length=25, default='DREG')
    acteur = models.CharField(max_length=160)
    role = models.CharField(max_length=35)
    action = models.CharField(max_length=180)
    details = models.TextField(blank=True, default='')
    horodatage = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'gp7_admission_audit_logs'
        ordering = ['-horodatage']
