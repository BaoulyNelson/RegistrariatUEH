"""Ajout des champs de reçu de paiement sur AdmissionApplication."""
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('admissions', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='admissionapplication',
            name='recu_paiement_nom',
            field=models.CharField(blank=True, default='', max_length=200),
        ),
        migrations.AddField(
            model_name='admissionapplication',
            name='recu_paiement_data_url',
            field=models.TextField(blank=True, null=True),
        ),
    ]
