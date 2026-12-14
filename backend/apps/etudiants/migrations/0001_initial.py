"""Migration initiale Django pour etudiants (Student, Enrollment, AcademicMovement, AdmissionImportRecord)."""
import django.db.models.deletion
from django.db import migrations, models
import core.validators


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('entites', '0001_initial'),
        ('cours', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='Student',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('code_etudiant', models.CharField(max_length=40, unique=True)),
                ('nif', models.CharField(blank=True, db_index=True, default='', max_length=20, validators=[core.validators.validate_haiti_nif])),
                ('cin', models.CharField(blank=True, db_index=True, default='', max_length=20, validators=[core.validators.validate_haiti_cin])),
                ('nom', models.CharField(max_length=100)),
                ('prenom', models.CharField(max_length=100)),
                ('sexe', models.CharField(choices=[('M', 'M'), ('F', 'F')], max_length=1)),
                ('date_naissance', models.DateField()),
                ('lieu_naissance', models.CharField(max_length=120)),
                ('email', models.EmailField(max_length=254)),
                ('telephone', models.CharField(max_length=40, validators=[core.validators.validate_haiti_phone])),
                ('adresse', models.CharField(max_length=255)),
                ('niveau_actuel', models.CharField(max_length=80)),
                ('promotion', models.CharField(max_length=40)),
                ('statut', models.CharField(choices=[('EN_COURS', 'En cours'), ('DOSSIER_OUVERT', 'Dossier ouvert'), ('REPRISE', 'En reprise'), ('ECHEC', 'Échec'), ('DOSSIER_FERME', 'Dossier fermé'), ('ABANDON', 'Abandon'), ('CONGE', 'Congé académique'), ('DIPLOME', 'Diplômé')], default='DOSSIER_OUVERT', max_length=20)),
                ('frais_acquittes', models.BooleanField(default=False)),
                ('conditions_passage_remplies', models.BooleanField(default=True)),
                ('verification_dossier_effectuee', models.BooleanField(default=False)),
                ('source_admission', models.CharField(default='admission.ueh.edu.ht', max_length=120)),
                ('campagne_admission', models.CharField(blank=True, db_index=True, default='', max_length=20)),
                ('avatar_couleur', models.CharField(default='#14307A', max_length=16)),
                ('date_entree', models.DateField()),
                ('cas_limite_tag', models.CharField(blank=True, max_length=120, null=True)),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='students', to='entites.entityconfig')),
                ('program', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='students', to='cours.program')),
            ],
            options={
                'ordering': ['entity_id', 'nom', 'prenom'],
            },
        ),
        migrations.CreateModel(
            name='AdmissionImportRecord',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('reference_admission', models.CharField(max_length=60, unique=True)),
                ('nom', models.CharField(max_length=100)),
                ('prenom', models.CharField(max_length=100)),
                ('sexe', models.CharField(choices=[('M', 'M'), ('F', 'F')], max_length=1)),
                ('date_naissance', models.DateField()),
                ('lieu_naissance', models.CharField(max_length=120)),
                ('nif', models.CharField(blank=True, default='', max_length=20, validators=[core.validators.validate_haiti_nif])),
                ('cin', models.CharField(blank=True, default='', max_length=20, validators=[core.validators.validate_haiti_cin])),
                ('frais_admission_payes', models.BooleanField(default=False)),
                ('date_import', models.DateField(auto_now_add=True)),
                ('statut_import', models.CharField(choices=[('PRET_IMMATRICULATION', 'Prêt immatriculation'), ('IMMATRICULE', 'Immatriculé'), ('DOUBLON_DETECTE', 'Doublon détecté')], default='PRET_IMMATRICULATION', max_length=24)),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to='entites.entityconfig')),
                ('program', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to='cours.program')),
            ],
        ),
        migrations.CreateModel(
            name='AcademicMovement',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('type', models.CharField(choices=[('TRANSFERT', 'Transfert'), ('EQUIVALENCE', 'Équivalence'), ('CONGE', 'Congé académique'), ('REPRISE_DOSSIER', 'Reprise de dossier'), ('ABANDON', 'Abandon')], max_length=24)),
                ('date_demande', models.DateField(auto_now_add=True)),
                ('motif', models.TextField()),
                ('entite_cible', models.CharField(blank=True, max_length=16, null=True)),
                ('credits_equivalents', models.PositiveIntegerField(blank=True, null=True)),
                ('statut', models.CharField(choices=[('APPROUVE', 'Approuvé'), ('EN_ETUDE', 'En étude'), ('REFUSE', 'Refusé')], default='EN_ETUDE', max_length=16)),
                ('traite_par', models.CharField(blank=True, default='', max_length=160)),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='entites.entityconfig')),
                ('student', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='movements', to='etudiants.student')),
            ],
            options={
                'ordering': ['-date_demande'],
            },
        ),
        migrations.CreateModel(
            name='Enrollment',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('date_inscription', models.DateField(auto_now_add=True)),
                ('cours_obligatoires_ids', models.JSONField(default=list)),
                ('cours_optionnels_ids', models.JSONField(default=list)),
                ('credits_inscrits', models.PositiveIntegerField(default=0)),
                ('statut', models.CharField(choices=[('VALIDEE', 'Validée'), ('EN_ATTENTE', 'En attente'), ('MODIFIEE', 'Modifiée')], default='VALIDEE', max_length=16)),
                ('numero_fiche', models.CharField(max_length=50, unique=True)),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='enrollments', to='entites.entityconfig')),
                ('period', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to='cours.academicperiod')),
                ('program', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to='cours.program')),
                ('student', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='enrollments', to='etudiants.student')),
            ],
            options={
                'ordering': ['-date_inscription'],
                'unique_together': {('student', 'period')},
            },
        ),
    ]
