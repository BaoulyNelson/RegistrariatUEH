"""Migration initiale Django 4.2 pour le module Concours & Admissions UEH."""
import django.core.validators
import django.db.models.deletion
from django.db import migrations, models
import apps.admissions.models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('entites', '__first__'),
        ('cours', '__first__'),
    ]

    operations = [
        migrations.CreateModel(
            name='AdmissionCandidateProfile',
            fields=[
                ('id', models.CharField(default=apps.admissions.models._default_cand_id, max_length=40, primary_key=True, serialize=False)),
                ('user_id', models.CharField(blank=True, db_index=True, default='', max_length=40)),
                ('nom', models.CharField(max_length=100)),
                ('prenom', models.CharField(max_length=100)),
                ('sexe', models.CharField(choices=[('M', 'Masculin'), ('F', 'Féminin')], default='M', max_length=1)),
                ('date_naissance', models.DateField()),
                ('lieu_naissance', models.CharField(max_length=120)),
                ('nationalite', models.CharField(default='Haïtienne', max_length=80)),
                ('etat_matrimonial', models.CharField(choices=[('CELIBATAIRE', 'Célibataire'), ('MARIE', 'Marié(e)'), ('AUTRE', 'Autre')], default='CELIBATAIRE', max_length=20)),
                ('nif', models.CharField(blank=True, default='', max_length=24)),
                ('ninu', models.CharField(blank=True, default='', max_length=24)),
                ('cin', models.CharField(blank=True, default='', max_length=24)),
                ('telephone', models.CharField(max_length=40)),
                ('email', models.EmailField(max_length=254, unique=True)),
                ('departement', models.CharField(max_length=80)),
                ('commune', models.CharField(max_length=100)),
                ('adresse', models.CharField(max_length=255)),
                ('photo_data_url', models.TextField(blank=True, null=True)),
                ('parent_nom_complet', models.CharField(blank=True, default='', max_length=180)),
                ('parent_lien', models.CharField(blank=True, default='', max_length=60)),
                ('parent_telephone', models.CharField(blank=True, default='', max_length=40)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'verbose_name': 'Profil candidat admission',
                'verbose_name_plural': 'Profils candidats admission',
                'db_table': 'gp7_admission_profiles',
                'ordering': ['nom', 'prenom'],
            },
        ),
        migrations.CreateModel(
            name='AdmissionRoom',
            fields=[
                ('id', models.CharField(default=apps.admissions.models._default_sal_id, max_length=40, primary_key=True, serialize=False)),
                ('nom', models.CharField(max_length=120)),
                ('horaire', models.CharField(choices=[('AM', 'Matin (AM)'), ('PM', 'Après-midi (PM)')], default='AM', max_length=4)),
                ('capacite', models.PositiveIntegerField(default=40, validators=[django.core.validators.MinValueValidator(1)])),
                ('localisation', models.CharField(blank=True, default='', max_length=180)),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='admission_rooms', to='entites.entityconfig')),
            ],
            options={
                'db_table': 'gp7_admission_rooms',
                'ordering': ['entity_id', 'horaire', 'nom'],
                'unique_together': {('entity', 'nom', 'horaire')},
            },
        ),
        migrations.CreateModel(
            name='AdmissionApplication',
            fields=[
                ('id', models.CharField(default=apps.admissions.models._default_app_id, max_length=40, primary_key=True, serialize=False)),
                ('numero_dossier', models.CharField(max_length=50, unique=True)),
                ('option_concours', models.CharField(max_length=180)),
                ('annee_academique', models.CharField(default='2025-2026', max_length=20)),
                ('horaire_souhaite', models.CharField(choices=[('AM', 'Matin (AM)'), ('PM', 'Après-midi (PM)')], default='AM', max_length=4)),
                ('banque', models.CharField(default='Sogebank', max_length=80)),
                ('seq', models.CharField(max_length=32, validators=[apps.admissions.models.digits_only_validator])),
                ('till', models.CharField(max_length=32, validators=[apps.admissions.models.digits_only_validator])),
                ('date_paiement', models.DateField()),
                ('montant_htg', models.PositiveIntegerField(default=800)),
                ('statut', models.CharField(choices=[('EN_ATTENTE', 'En attente'), ('VALIDE', 'Validé'), ('REJETE', 'Rejeté'), ('IMMATRICULE', 'Immatriculé')], default='EN_ATTENTE', max_length=16)),
                ('motif_rejet', models.TextField(blank=True, default='')),
                ('traite_par', models.CharField(blank=True, default='', max_length=160)),
                ('date_soumission', models.DateTimeField(auto_now_add=True)),
                ('date_traitement', models.DateTimeField(blank=True, null=True)),
                ('linked_admission_import_id', models.CharField(blank=True, default='', max_length=40)),
                ('linked_student_id', models.CharField(blank=True, default='', max_length=40)),
                ('candidate_profile', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='applications', to='admissions.admissioncandidateprofile')),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='admission_applications', to='entites.entityconfig')),
                ('program', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, to='cours.program')),
                ('room', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='applications', to='admissions.admissionroom')),
            ],
            options={
                'verbose_name': 'Dossier de candidature UEH',
                'verbose_name_plural': 'Dossiers de candidature UEH',
                'db_table': 'gp7_admission_applications',
                'ordering': ['-date_soumission'],
            },
        ),
        migrations.CreateModel(
            name='AdmissionAuditLog',
            fields=[
                ('id', models.CharField(default=apps.admissions.models._default_aaud_id, max_length=40, primary_key=True, serialize=False)),
                ('entity_id', models.CharField(default='DREG', max_length=25)),
                ('acteur', models.CharField(max_length=160)),
                ('role', models.CharField(max_length=35)),
                ('action', models.CharField(max_length=180)),
                ('details', models.TextField(blank=True, default='')),
                ('horodatage', models.DateTimeField(auto_now_add=True)),
                ('application', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='audit_logs', to='admissions.admissionapplication')),
            ],
            options={
                'db_table': 'gp7_admission_audit_logs',
                'ordering': ['-horodatage'],
            },
        ),
        migrations.CreateModel(
            name='AdmissionDocument',
            fields=[
                ('id', models.CharField(default=apps.admissions.models._default_doc_id, max_length=40, primary_key=True, serialize=False)),
                ('type', models.CharField(choices=[('NAISSANCE', 'Acte de naissance'), ('PHOTO', "Photo d'identité"), ('DIPLOME', 'Diplôme / Relevé Bacc'), ('PAIEMENT', 'Bordereau de paiement'), ('NIF', 'Carte NIF'), ('NINU', 'Carte NINU / CIN'), ('AUTRE', 'Autre pièce')], max_length=16)),
                ('titre', models.CharField(max_length=180)),
                ('fichier_nom', models.CharField(max_length=200)),
                ('fichier_data_url', models.TextField(blank=True, null=True)),
                ('date_ajout', models.DateField(auto_now_add=True)),
                ('statut_verification', models.CharField(choices=[('EN_ATTENTE', 'En attente'), ('VERIFIE', 'Vérifié'), ('NON_CONFORME', 'Non conforme')], default='EN_ATTENTE', max_length=16)),
                ('profile', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='documents', to='admissions.admissioncandidateprofile')),
            ],
            options={
                'db_table': 'gp7_admission_documents',
                'ordering': ['type', '-date_ajout'],
            },
        ),
        migrations.CreateModel(
            name='AdmissionExamResult',
            fields=[
                ('id', models.CharField(default=apps.admissions.models._default_res_id, max_length=40, primary_key=True, serialize=False)),
                ('moyenne_generale', models.FloatField(default=0.0)),
                ('seuil_admission', models.FloatField(default=65.0)),
                ('admis', models.BooleanField(default=False)),
                ('publie', models.BooleanField(default=False)),
                ('date_publication', models.DateTimeField(blank=True, null=True)),
                ('saisi_par', models.CharField(blank=True, default='', max_length=160)),
                ('application', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='result', to='admissions.admissionapplication')),
            ],
            options={
                'db_table': 'gp7_admission_results',
                'ordering': ['-moyenne_generale'],
            },
        ),
        migrations.CreateModel(
            name='AdmissionHigherTrack',
            fields=[
                ('id', models.CharField(default=apps.admissions.models._default_trk_id, max_length=40, primary_key=True, serialize=False)),
                ('institution', models.CharField(max_length=180)),
                ('faculte_ou_domaine', models.CharField(max_length=180)),
                ('niveau', models.CharField(max_length=80)),
                ('annee_debut', models.PositiveIntegerField()),
                ('annee_fin', models.PositiveIntegerField(blank=True, null=True)),
                ('termine', models.BooleanField(default=False)),
                ('diplome_obtenu', models.CharField(blank=True, default='', max_length=120)),
                ('profile', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='higher_tracks', to='admissions.admissioncandidateprofile')),
            ],
            options={
                'db_table': 'gp7_admission_higher_tracks',
                'ordering': ['-annee_debut'],
            },
        ),
        migrations.CreateModel(
            name='AdmissionPriorSchool',
            fields=[
                ('id', models.CharField(default=apps.admissions.models._default_sch_id, max_length=40, primary_key=True, serialize=False)),
                ('nom_ecole', models.CharField(max_length=180)),
                ('departement', models.CharField(max_length=80)),
                ('commune', models.CharField(max_length=100)),
                ('niveau', models.CharField(max_length=80)),
                ('annee_debut', models.PositiveIntegerField()),
                ('annee_fin', models.PositiveIntegerField()),
                ('type_diplome', models.CharField(blank=True, default='Bacc II / Philo', max_length=80)),
                ('annee_obtention', models.PositiveIntegerField(blank=True, null=True)),
                ('profile', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='prior_schools', to='admissions.admissioncandidateprofile')),
            ],
            options={
                'db_table': 'gp7_admission_prior_schools',
                'ordering': ['-annee_fin'],
            },
        ),
        migrations.CreateModel(
            name='AdmissionDraft',
            fields=[
                ('id', models.CharField(default=apps.admissions.models._default_drf_id, max_length=40, primary_key=True, serialize=False)),
                ('option_concours', models.CharField(blank=True, default='', max_length=180)),
                ('horaire_souhaite', models.CharField(default='AM', max_length=4)),
                ('banque', models.CharField(default='Sogebank', max_length=80)),
                ('seq', models.CharField(blank=True, default='', max_length=32)),
                ('till', models.CharField(blank=True, default='', max_length=32)),
                ('date_paiement', models.DateField(blank=True, null=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('candidate_profile', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='drafts', to='admissions.admissioncandidateprofile')),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='entites.entityconfig')),
            ],
            options={
                'db_table': 'gp7_admission_drafts',
                'unique_together': {('candidate_profile', 'entity')},
            },
        ),
        migrations.CreateModel(
            name='AdmissionExamScore',
            fields=[
                ('id', models.CharField(default=apps.admissions.models._default_scr_id, max_length=40, primary_key=True, serialize=False)),
                ('matiere_code', models.CharField(max_length=32)),
                ('matiere_libelle', models.CharField(max_length=140)),
                ('coefficient', models.PositiveIntegerField(default=1, validators=[django.core.validators.MinValueValidator(1)])),
                ('note_sur_100', models.FloatField(validators=[django.core.validators.MinValueValidator(0.0), django.core.validators.MaxValueValidator(100.0)])),
                ('result', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='scores', to='admissions.admissionexamresult')),
            ],
            options={
                'db_table': 'gp7_admission_scores',
                'unique_together': {('result', 'matiere_code')},
            },
        ),
    ]
