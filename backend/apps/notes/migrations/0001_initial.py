"""Migration initiale Django pour notes (GradeRecord, GradeAuditEntry, ThesisDefense)."""
import django.db.models.deletion
from django.db import migrations, models
import core.validators


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('entites', '0001_initial'),
        ('cours', '0001_initial'),
        ('etudiants', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='GradeRecord',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('note_intra', models.FloatField(validators=[core.validators.validate_grade_score])),
                ('note_final', models.FloatField(validators=[core.validators.validate_grade_score])),
                ('note_reprise', models.FloatField(blank=True, null=True, validators=[core.validators.validate_grade_score])),
                ('moyenne_cours', models.FloatField(default=0.0, validators=[core.validators.validate_grade_score])),
                ('tentatives', models.PositiveIntegerField(default=1)),
                ('statut_publication', models.CharField(choices=[('BROUILLON', 'Brouillon'), ('VALIDE', 'Validé'), ('PUBLIE', 'Publié')], default='BROUILLON', max_length=16)),
                ('date_saisie', models.DateField(auto_now=True)),
                ('saisi_par', models.CharField(max_length=160)),
                ('note_reportee', models.BooleanField(default=False)),
                ('reporte_depuis_code', models.CharField(blank=True, default='', max_length=40)),
                ('reporte_depuis_campagne', models.CharField(blank=True, default='', max_length=20)),
                ('course', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='grades', to='cours.course')),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='grades', to='entites.entityconfig')),
                ('period', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to='cours.academicperiod')),
                ('program', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to='cours.program')),
                ('student', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='grades', to='etudiants.student')),
            ],
            options={
                'ordering': ['student_id', 'course_id'],
                'unique_together': {('student', 'course', 'period')},
            },
        ),
        migrations.CreateModel(
            name='GradeAuditEntry',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('date', models.DateTimeField(auto_now_add=True)),
                ('auteur', models.CharField(max_length=160)),
                ('role', models.CharField(max_length=24)),
                ('ancienne_note', models.FloatField(blank=True, null=True)),
                ('nouvelle_note', models.FloatField()),
                ('motif', models.TextField()),
                ('grade', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='historique_modifications', to='notes.graderecord')),
            ],
            options={
                'ordering': ['-date'],
            },
        ),
        migrations.CreateModel(
            name='ThesisDefense',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('titre_memoire', models.CharField(max_length=300)),
                ('president_jury', models.CharField(max_length=160)),
                ('lecteur_critique', models.CharField(max_length=160)),
                ('date_soutenance', models.DateField()),
                ('salle', models.CharField(max_length=80)),
                ('note_soutenance', models.FloatField(default=0.0, validators=[core.validators.validate_grade_score])),
                ('mention', models.CharField(max_length=40)),
                ('numero_pv', models.CharField(max_length=60, unique=True)),
                ('statut', models.CharField(choices=[('SOUTENU', 'Soutenu'), ('PROGRAMME', 'Programmé'), ('AJOURNE', 'Ajourné')], default='PROGRAMME', max_length=16)),
                ('encadreur', models.ForeignKey(null=True, on_delete=django.db.models.deletion.SET_NULL, to='cours.professor')),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, to='entites.entityconfig')),
                ('period', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to='cours.academicperiod')),
                ('program', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to='cours.program')),
                ('student', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='theses', to='etudiants.student')),
            ],
            options={
                'ordering': ['-date_soutenance'],
            },
        ),
    ]
