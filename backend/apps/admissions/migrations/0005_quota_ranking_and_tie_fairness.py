"""Ajout des champs de classement sélectif par quota, barre dynamique et équité ex æquo."""
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('admissions', '0004_campaign_uniqueness_and_sequence'),
    ]

    operations = [
        migrations.AlterModelOptions(
            name='admissionexamresult',
            options={'ordering': ['rang', '-moyenne_generale']},
        ),
        migrations.AlterField(
            model_name='admissionexamresult',
            name='seuil_admission',
            field=models.FloatField(default=0.0),
        ),
        migrations.AddField(
            model_name='admissionexamresult',
            name='barre_admission',
            field=models.FloatField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='admissionexamresult',
            name='motif_non_admission',
            field=models.CharField(blank=True, default='', max_length=200),
        ),
        migrations.AddField(
            model_name='admissionexamresult',
            name='quota_applique',
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name='admissionexamresult',
            name='rang',
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='admissionexamresult',
            name='retenu_par_ex_aequo',
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='admissionexamresult',
            name='statut_classement',
            field=models.CharField(
                choices=[('PROVISOIRE', 'Provisoire'), ('OFFICIEL', 'Officiel')],
                default='PROVISOIRE',
                max_length=16,
            ),
        ),
        migrations.AddField(
            model_name='admissionexamresult',
            name='total_classes',
            field=models.PositiveIntegerField(default=0),
        ),
    ]
