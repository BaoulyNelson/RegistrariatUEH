"""Migration initiale Django pour cours (Programmes, Professeurs, Périodes, Cours, Examens, Emplois du temps)."""
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('entites', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='AcademicPeriod',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('annee_academique', models.CharField(max_length=20)),
                ('code', models.CharField(max_length=40)),
                ('nom', models.CharField(max_length=180)),
                ('type', models.CharField(choices=[('QUADRIMESTRE', 'Quadrimestre'), ('SESSION', 'Session'), ('REPRISE', 'Reprise')], default='SESSION', max_length=20)),
                ('date_debut', models.DateField()),
                ('date_fin', models.DateField()),
                ('inscription_ouverte', models.BooleanField(default=True)),
                ('modification_choix_ouverte', models.BooleanField(default=True)),
                ('notes_publiees', models.BooleanField(default=False)),
                ('statut', models.CharField(choices=[('CLOTUREE', 'Clôturée'), ('EN_COURS', 'En cours'), ('A_VENIR', 'À venir')], default='EN_COURS', max_length=16)),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='periods', to='entites.entityconfig')),
            ],
            options={
                'ordering': ['-date_debut'],
            },
        ),
        migrations.CreateModel(
            name='Professor',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('matricule', models.CharField(max_length=40, unique=True)),
                ('nom', models.CharField(max_length=100)),
                ('prenom', models.CharField(max_length=100)),
                ('sexe', models.CharField(choices=[('M', 'M'), ('F', 'F')], max_length=1)),
                ('grade', models.CharField(max_length=120)),
                ('specialite', models.CharField(max_length=180)),
                ('email', models.EmailField(max_length=254)),
                ('telephone', models.CharField(max_length=40)),
                ('statut', models.CharField(choices=[('TITULAIRE', 'Titulaire'), ('VACATAIRE', 'Vacataire'), ('ASSOCIE', 'Associé')], default='TITULAIRE', max_length=16)),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='professors', to='entites.entityconfig')),
            ],
            options={
                'ordering': ['entity_id', 'nom', 'prenom'],
            },
        ),
        migrations.CreateModel(
            name='Program',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('departement', models.CharField(max_length=140)),
                ('code', models.CharField(max_length=40)),
                ('nom', models.CharField(max_length=255)),
                ('type', models.CharField(choices=[('PROPEDEUTIQUE', 'Propédeutique'), ('SPECIALITE', 'Spécialité')], max_length=20)),
                ('niveau', models.CharField(max_length=80)),
                ('duree_annees', models.PositiveIntegerField(default=2)),
                ('credits_total_requis', models.PositiveIntegerField(default=60)),
                ('actif', models.BooleanField(default=True)),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='programs', to='entites.entityconfig')),
            ],
            options={
                'ordering': ['entity_id', 'code'],
                'unique_together': {('entity', 'code')},
            },
        ),
        migrations.CreateModel(
            name='Course',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('code', models.CharField(max_length=40)),
                ('titre', models.CharField(max_length=255)),
                ('type', models.CharField(choices=[('OBLIGATOIRE', 'Obligatoire'), ('OPTIONNEL', 'Optionnel')], default='OBLIGATOIRE', max_length=16)),
                ('credits', models.PositiveIntegerField(default=3)),
                ('coefficient', models.FloatField(default=1.0)),
                ('niveau', models.CharField(max_length=80)),
                ('periode_type', models.CharField(default='SESSION', max_length=32)),
                ('prerequis_codes', models.JSONField(blank=True, default=list)),
                ('heures_total', models.PositiveIntegerField(default=45)),
                ('actif', models.BooleanField(default=True)),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='courses', to='entites.entityconfig')),
                ('professeur', models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='courses', to='cours.professor')),
                ('program', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='courses', to='cours.program')),
            ],
            options={
                'ordering': ['entity_id', 'code'],
                'unique_together': {('entity', 'code')},
            },
        ),
        migrations.CreateModel(
            name='ExamSchedule',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('type_session', models.CharField(choices=[('ORDINAIRE', 'Ordinaire'), ('REPRISE', 'Reprise')], default='ORDINAIRE', max_length=16)),
                ('date_examen', models.DateField()),
                ('heure_debut', models.TimeField()),
                ('heure_fin', models.TimeField()),
                ('salle', models.CharField(max_length=80)),
                ('surveillant', models.CharField(max_length=140)),
                ('course', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='exams', to='cours.course')),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='exams', to='entites.entityconfig')),
                ('period', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='cours.academicperiod')),
                ('program', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='cours.program')),
            ],
            options={
                'ordering': ['date_examen', 'heure_debut'],
            },
        ),
        migrations.CreateModel(
            name='RoomTimetableEntry',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('jour', models.CharField(choices=[('Lundi', 'Lundi'), ('Mardi', 'Mardi'), ('Mercredi', 'Mercredi'), ('Jeudi', 'Jeudi'), ('Vendredi', 'Vendredi'), ('Samedi', 'Samedi')], max_length=16)),
                ('heure_debut', models.TimeField()),
                ('heure_fin', models.TimeField()),
                ('salle', models.CharField(max_length=80)),
                ('capacite', models.PositiveIntegerField(default=40)),
                ('course', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='timetables', to='cours.course')),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='timetables', to='entites.entityconfig')),
                ('program', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='cours.program')),
            ],
            options={
                'ordering': ['jour', 'heure_debut'],
            },
        ),
    ]
