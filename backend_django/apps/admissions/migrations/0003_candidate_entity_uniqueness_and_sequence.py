"""Ajout de la plage consécutive par candidat et de l'unicité candidat-entité."""
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('admissions', '0002_admissionapplication_recu'),
    ]

    operations = [
        migrations.CreateModel(
            name='AdmissionDossierSequence',
            fields=[
                ('id', models.PositiveSmallIntegerField(default=1, primary_key=True, serialize=False)),
                ('next_base', models.PositiveIntegerField(default=315)),
            ],
            options={
                'db_table': 'gp7_admission_dossier_sequence',
            },
        ),
        migrations.AddField(
            model_name='admissioncandidateprofile',
            name='dossier_base',
            field=models.PositiveIntegerField(blank=True, null=True, unique=True),
        ),
        migrations.AddConstraint(
            model_name='admissionapplication',
            constraint=models.UniqueConstraint(
                fields=('candidate_profile', 'entity'),
                name='uniq_admission_candidate_entity',
            ),
        ),
    ]
