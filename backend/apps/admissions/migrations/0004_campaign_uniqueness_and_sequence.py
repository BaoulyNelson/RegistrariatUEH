"""Étend l'unicité candidat-entité par campagne et réserve une plage de 3 numéros par campagne."""
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('admissions', '0003_candidate_entity_uniqueness_and_sequence'),
    ]

    operations = [
        migrations.RemoveConstraint(
            model_name='admissionapplication',
            name='uniq_admission_candidate_entity',
        ),
        migrations.AddConstraint(
            model_name='admissionapplication',
            constraint=models.UniqueConstraint(
                fields=('candidate_profile', 'entity', 'annee_academique'),
                name='uniq_admission_candidate_entity_campaign',
            ),
        ),
        migrations.CreateModel(
            name='AdmissionCandidateCampaignBlock',
            fields=[
                ('id', models.AutoField(primary_key=True, serialize=False)),
                ('annee_academique', models.CharField(max_length=20)),
                ('dossier_base', models.PositiveIntegerField(unique=True)),
                (
                    'candidate_profile',
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='campaign_blocks',
                        to='admissions.admissioncandidateprofile',
                    ),
                ),
            ],
            options={
                'db_table': 'gp7_admission_campaign_blocks',
                'unique_together': {('candidate_profile', 'annee_academique')},
            },
        ),
    ]
