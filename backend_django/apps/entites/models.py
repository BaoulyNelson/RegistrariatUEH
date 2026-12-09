"""Modèles de configuration dynamique des entités UEH et de la plateforme."""
from django.db import models


def default_mentions():
    return [
        {'label': 'Très Bien', 'minScore': 85, 'maxScore': 100, 'code': 'TRES_BIEN'},
        {'label': 'Bien', 'minScore': 75, 'maxScore': 84.99, 'code': 'BIEN'},
        {'label': 'Assez Bien', 'minScore': 65, 'maxScore': 74.99, 'code': 'ASSEZ_BIEN'},
        {'label': 'Passable', 'minScore': 60, 'maxScore': 64.99, 'code': 'PASSABLE'},
    ]


class EntityConfig(models.Model):
    SYSTEM_CHOICES = (
        ('COHORTE', 'Cohorte (Moyenne annuelle)'),
        ('CREDIT', 'Crédit (Crédits capitalisés)'),
    )

    id = models.CharField(max_length=16, primary_key=True)
    sigle = models.CharField(max_length=24)
    nom_complet = models.CharField(max_length=255)
    systeme = models.CharField(max_length=16, choices=SYSTEM_CHOICES, default='CREDIT')
    adresse = models.CharField(max_length=255, default='Port-au-Prince, Haïti')
    telephone = models.CharField(max_length=40, default='+509 2222-0000')
    email = models.EmailField()
    doyen = models.CharField(max_length=160)
    registraire_entite = models.CharField(max_length=160)
    propedeutique_duree = models.CharField(max_length=60, default='1 an')
    specialite_options_count = models.PositiveIntegerField(default=1)
    specialite_duree = models.CharField(max_length=60, default='3 ans')
    periodes_description = models.CharField(max_length=160, default='2 sessions par an')
    periode_reprise_description = models.CharField(max_length=160, default='Session de reprise annuelle')
    seuil_succes = models.FloatField(default=60.0)
    seuil_reprise_min = models.FloatField(default=40.0)
    seuil_reprise_max = models.FloatField(default=59.99)
    seuil_echec = models.FloatField(default=40.0)
    note_eliminatoire = models.FloatField(default=35.0)
    credits_requis_niveau = models.PositiveIntegerField(default=30)
    cours_min_specialite = models.PositiveIntegerField(default=4)
    cours_max_specialite = models.PositiveIntegerField(default=7)
    cours_reussis_niveau_1 = models.PositiveIntegerField(default=3)
    max_reprises_par_cours = models.PositiveIntegerField(default=3)
    taux_reussite_apres_reprise_min = models.FloatField(default=50.0)
    credits_optionnels_max_par_periode = models.PositiveIntegerField(default=6)
    format_code_etudiant = models.CharField(max_length=60, default='UEH-AAAA-ENT-NNNNN')
    frais_scolarite_annuel_htg = models.PositiveIntegerField(default=1250)
    mentions = models.JSONField(default=default_mentions)
    couleur_accent = models.CharField(max_length=16, default='#14307A')
    reglement_resume = models.CharField(max_length=255, blank=True, default='')
    logo_data_url = models.TextField(blank=True, null=True)
    site_web = models.URLField(blank=True, null=True)
    devise_entite = models.CharField(max_length=255, blank=True, null=True)
    boite_postale = models.CharField(max_length=80, blank=True, null=True)
    pied_page_actes = models.TextField(blank=True, null=True)
    inscription_admission_ouverte = models.BooleanField(default=True)
    horaires_admission = models.JSONField(default=list)
    options_admission = models.JSONField(default=list, blank=True)
    quota_places_admission = models.PositiveIntegerField(default=60)
    seuil_minimal_admission = models.FloatField(default=0.0)
    note_plancher_epreuve_admission = models.FloatField(default=0.0)
    quotas_options_admission = models.JSONField(default=dict, blank=True)

    class Meta:
        ordering = ['id']
        verbose_name = 'Entité universitaire UEH'
        verbose_name_plural = 'Entités universitaires UEH'

    def __str__(self):
        return f'{self.sigle} — {self.nom_complet}'


class PlatformConfig(models.Model):
    nom_application = models.CharField(max_length=80, default='GP7 Web')
    sous_titre_plateforme = models.CharField(max_length=200, default='Portail Académique UEH')
    nom_institution = models.CharField(max_length=200, default="Université d'État d'Haïti")
    direction_centrale = models.CharField(max_length=200, default='Direction du Bureau du Registraire (DReg)')
    republique_intitule = models.CharField(max_length=120, default="République d'Haïti")
    devise_nationale = models.CharField(max_length=120, default="L'Union Fait la Force")
    logo_plateforme_data_url = models.TextField(blank=True, null=True)
    couleur_primaire = models.CharField(max_length=16, default='#14307A')
    portail_admission_url = models.URLField(default='https://admission.ueh.edu.ht')
    email_support_dreg = models.EmailField(default='support.dreg@ueh.edu.ht')
    telephone_support_dreg = models.CharField(max_length=40, default='+509 2245-8801')
    adresse_recteur = models.CharField(max_length=255, default='Rue Rivière, Port-au-Prince')
    annee_academique_active = models.CharField(max_length=20, default='2025-2026')
    format_matricule_global = models.CharField(max_length=60, default='UEH-AAAA-ENT-NNNNN')
    prefixe_actes_officiels = models.CharField(max_length=40, default='UEH-DREG')
    validation_dossier_note3_obligatoire = models.BooleanField(default=True)
    controle_paiement_note5_obligatoire = models.BooleanField(default=True)
    verrouillage_publication_notes_par_doyen = models.BooleanField(default=True)
    exiger_motif_modification_note = models.BooleanField(default=True)
    exiger_2fa_pour_personnel = models.BooleanField(default=True)
    exiger_changement_mdp_premiere_connexion = models.BooleanField(default=True)
    duree_expiration_session_min = models.PositiveIntegerField(default=45)
    taille_max_import_mo = models.PositiveIntegerField(default=10)
    mode_maintenance = models.BooleanField(default=False)
    message_maintenance = models.TextField(blank=True, default='')
    banniere_globale_active = models.BooleanField(default=False)
    banniere_globale_texte = models.CharField(max_length=255, blank=True, default='')

    class Meta:
        verbose_name = 'Configuration générale GP7 Web'
