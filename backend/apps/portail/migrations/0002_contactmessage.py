from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('portail', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='ContactMessage',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('nom', models.CharField(max_length=160)),
                ('email', models.EmailField(max_length=254)),
                ('destinataire', models.CharField(default='DREG', max_length=40)),
                ('sujet', models.CharField(max_length=255)),
                ('message', models.TextField()),
                ('statut', models.CharField(choices=[('NOUVEAU', 'Nouveau'), ('EN_COURS', 'En cours'), ('TRAITE', 'Traité')], default='NOUVEAU', max_length=20)),
                ('traite_par', models.CharField(blank=True, default='', max_length=160)),
                ('email_envoye', models.BooleanField(default=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
            ],
            options={
                'db_table': 'gp7_contact_messages',
                'ordering': ['-created_at'],
            },
        ),
    ]
