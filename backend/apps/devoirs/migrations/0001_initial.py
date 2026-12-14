"""Migration initiale Django pour devoirs (Assignments, Rubric, Submissions, Attachments, Comments)."""
import django.core.validators
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('entites', '0001_initial'),
        ('cours', '0001_initial'),
        ('etudiants', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='Assignment',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('titre', models.CharField(max_length=255)),
                ('theme', models.CharField(blank=True, default='', max_length=120)),
                ('type_travail', models.CharField(choices=[('DEVOIR', 'Devoir'), ('TP', 'Travaux pratiques'), ('QUESTIONNAIRE', 'Questionnaire'), ('DOCUMENTATION', 'Documentation / Support')], default='DEVOIR', max_length=20)),
                ('description', models.TextField(blank=True, default='')),
                ('consignes', models.TextField(blank=True, default='')),
                ('date_publication', models.DateField(auto_now_add=True)),
                ('date_limite', models.DateField()),
                ('heure_limite', models.CharField(blank=True, default='23:59', max_length=10)),
                ('bareme_max', models.FloatField(default=100.0, validators=[django.core.validators.MinValueValidator(1.0)])),
                ('statut', models.CharField(choices=[('OUVERT', 'Ouvert'), ('CLOTURE', 'Clôturé')], default='OUVERT', max_length=20)),
                ('autoriser_remise_tardive', models.BooleanField(default=True)),
                ('ressource_nom', models.CharField(blank=True, default='', max_length=255)),
                ('course', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='assignments', to='cours.course')),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='assignments', to='entites.entityconfig')),
                ('period', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='assignments', to='cours.academicperiod')),
                ('professeur', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='assignments', to='cours.professor')),
                ('program', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='assignments', to='cours.program')),
            ],
            options={
                'db_table': 'gp7_assignments',
                'ordering': ['-date_publication', 'titre'],
            },
        ),
        migrations.CreateModel(
            name='AssignmentRubricCriterion',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('titre', models.CharField(max_length=200)),
                ('description', models.TextField(blank=True, default='')),
                ('points_max', models.FloatField(validators=[django.core.validators.MinValueValidator(0.5)])),
                ('ordre', models.PositiveIntegerField(default=0)),
                ('assignment', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='rubric', to='devoirs.assignment')),
            ],
            options={
                'db_table': 'gp7_assignment_rubric',
                'ordering': ['ordre', 'id'],
            },
        ),
        migrations.CreateModel(
            name='AssignmentSubmission',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('contenu_reponse', models.TextField(blank=True, default='')),
                ('fichier_nom', models.CharField(blank=True, default='', max_length=255)),
                ('date_remise', models.DateTimeField(blank=True, null=True)),
                ('en_retard', models.BooleanField(default=False)),
                ('note', models.FloatField(blank=True, null=True)),
                ('rubric_scores', models.JSONField(blank=True, default=dict)),
                ('commentaire_prof', models.TextField(blank=True, default='')),
                ('statut', models.CharField(choices=[('ATTRIBUE', 'Attribué'), ('SOUMIS', 'Remis'), ('CORRIGE', 'Corrigé'), ('RENDU_ETUDIANT', 'Rendu à l’étudiant')], default='ATTRIBUE', max_length=20)),
                ('corrige_par', models.CharField(blank=True, default='', max_length=160)),
                ('date_correction', models.DateTimeField(blank=True, null=True)),
                ('rendu_le', models.DateTimeField(blank=True, null=True)),
                ('assignment', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='submissions', to='devoirs.assignment')),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='assignment_submissions', to='entites.entityconfig')),
                ('student', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='assignment_submissions', to='etudiants.student')),
            ],
            options={
                'db_table': 'gp7_assignment_submissions',
                'ordering': ['-date_remise', 'id'],
                'unique_together': {('assignment', 'student')},
            },
        ),
        migrations.CreateModel(
            name='AssignmentFileAttachment',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('nom', models.CharField(max_length=255)),
                ('taille_octets', models.PositiveBigIntegerField(default=0)),
                ('type_mime', models.CharField(default='application/octet-stream', max_length=120)),
                ('fichier', models.FileField(blank=True, null=True, upload_to='assignments/%Y/%m/')),
                ('data_url', models.TextField(blank=True, default='')),
                ('lien_externe', models.URLField(blank=True, default='')),
                ('ajoute_le', models.DateTimeField(auto_now_add=True)),
                ('assignment', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='attachments', to='devoirs.assignment')),
                ('submission', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='files', to='devoirs.assignmentsubmission')),
            ],
            options={
                'db_table': 'gp7_assignment_attachments',
                'ordering': ['ajoute_le'],
            },
        ),
        migrations.CreateModel(
            name='AssignmentComment',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('scope', models.CharField(choices=[('CLASSE', 'Flux de classe'), ('PRIVE', 'Commentaire privé')], default='CLASSE', max_length=10)),
                ('auteur_id', models.CharField(max_length=60)),
                ('auteur_nom', models.CharField(max_length=160)),
                ('auteur_role', models.CharField(max_length=30)),
                ('contenu', models.TextField()),
                ('horodatage', models.DateTimeField(auto_now_add=True)),
                ('assignment', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='comments', to='devoirs.assignment')),
                ('student', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='assignment_comments', to='etudiants.student')),
                ('submission', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name='private_comments', to='devoirs.assignmentsubmission')),
            ],
            options={
                'db_table': 'gp7_assignment_comments',
                'ordering': ['horodatage'],
            },
        ),
    ]
