"""Migration initiale Django pour actes_paiements (AcademicAct, PaymentRecord)."""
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
            name='AcademicAct',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('numero_serie', models.CharField(max_length=80, unique=True)),
                ('code_verification_qr', models.CharField(max_length=80, unique=True)),
                ('type', models.CharField(choices=[('RELEVE_NOTES', 'Relevé de notes officiel'), ('DIPLOME', 'Diplôme / Grade universitaire'), ('ATTESTATION_REUSSITE', 'Attestation de réussite'), ('ATTESTATION_FREQUENTATION', 'Attestation de fréquentation'), ('CERTIFICAT_ETUDES', 'Certificat d’études')], max_length=35)),
                ('date_emission', models.DateField(auto_now_add=True)),
                ('emis_par', models.CharField(max_length=160)),
                ('signataire', models.CharField(max_length=160)),
                ('mention', models.CharField(blank=True, default='', max_length=60)),
                ('moyenne_generale', models.FloatField(blank=True, null=True)),
                ('statut', models.CharField(choices=[('VALIDE', 'Valide'), ('REVOQUE', 'Révoqué')], default='VALIDE', max_length=20)),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='academic_acts', to='entites.entityconfig')),
                ('period', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='academic_acts', to='cours.academicperiod')),
                ('program', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='academic_acts', to='cours.program')),
                ('student', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='academic_acts', to='etudiants.student')),
            ],
            options={
                'db_table': 'gp7_academic_acts',
                'ordering': ['-date_emission', 'numero_serie'],
            },
        ),
        migrations.CreateModel(
            name='PaymentRecord',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('montant_htg', models.FloatField(validators=[django.core.validators.MinValueValidator(0.0)])),
                ('mode_paiement', models.CharField(choices=[('BANQUE_BNC', 'Banque Nationale de Crédit (BNC)'), ('SOGEBANK', 'Sogebank'), ('CAISSE_UEH', 'Caisse Centrale UEH'), ('VIREMENT', 'Virement bancaire'), ('MONCASH', 'MonCash'), ('NATCASH', 'NatCash')], max_length=25)),
                ('reference_bordereau', models.CharField(max_length=100, unique=True)),
                ('date_paiement', models.DateField()),
                ('statut', models.CharField(choices=[('ACQUITTE', 'Acquitté'), ('EN_ATTENTE', 'En attente'), ('EXONERE', 'Exonéré')], default='EN_ATTENTE', max_length=20)),
                ('valide_par', models.CharField(blank=True, default='', max_length=160)),
                ('date_validation', models.DateField(blank=True, null=True)),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='payments', to='entites.entityconfig')),
                ('period', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='payments', to='cours.academicperiod')),
                ('student', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='payments', to='etudiants.student')),
            ],
            options={
                'db_table': 'gp7_payments',
                'ordering': ['-date_paiement', 'id'],
            },
        ),
    ]
