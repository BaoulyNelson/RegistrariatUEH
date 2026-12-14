"""Migration initiale Django pour portail (Bibliothèque, Prêts, Articles, Audit, Annonces, Notifications)."""
import django.core.validators
import django.db.models.deletion
from django.db import migrations, models
import apps.portail.models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('entites', '0001_initial'),
        ('cours', '0001_initial'),
        ('etudiants', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='AcademicArticle',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('titre', models.CharField(max_length=255)),
                ('categorie', models.CharField(choices=[('RECHERCHE', 'Recherche'), ('COLLOQUE', 'Colloque'), ('NOTE_PEDAGOGIQUE', 'Note pédagogique'), ('TRIBUNE', 'Tribune académique')], default='RECHERCHE', max_length=30)),
                ('resume', models.TextField(blank=True, default='')),
                ('contenu', models.TextField()),
                ('auteur_id', models.CharField(max_length=60)),
                ('auteur_nom', models.CharField(max_length=160)),
                ('date_publication', models.DateField(auto_now_add=True)),
                ('statut', models.CharField(choices=[('BROUILLON', 'Brouillon'), ('PUBLIE', 'Publié')], default='BROUILLON', max_length=20)),
                ('vues', models.PositiveIntegerField(default=0)),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='articles', to='entites.entityconfig')),
            ],
            options={
                'db_table': 'gp7_articles',
                'ordering': ['-date_publication', 'id'],
            },
        ),
        migrations.CreateModel(
            name='Announcement',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('titre', models.CharField(max_length=255)),
                ('contenu', models.TextField()),
                ('entity_id', models.CharField(default='DREG', max_length=25)),
                ('destinataires', models.CharField(choices=[('TOUS', 'Tous'), ('ETUDIANTS', 'Étudiants'), ('PROFESSEURS', 'Professeurs'), ('ADMINISTRATION', 'Administration')], default='TOUS', max_length=25)),
                ('date_publication', models.DateField(auto_now_add=True)),
                ('auteur', models.CharField(max_length=160)),
                ('priorite', models.CharField(choices=[('NORMALE', 'Normale'), ('IMPORTANTE', 'Importante'), ('URGENTE', 'Urgente')], default='NORMALE', max_length=20)),
            ],
            options={
                'db_table': 'gp7_announcements',
                'ordering': ['-date_publication', 'id'],
            },
        ),
        migrations.CreateModel(
            name='AppNotification',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('user_id', models.CharField(blank=True, default='', max_length=60)),
                ('titre', models.CharField(max_length=255)),
                ('message', models.TextField()),
                ('date', models.DateTimeField(auto_now_add=True)),
                ('lue', models.BooleanField(default=False)),
                ('entity_id', models.CharField(default='DREG', max_length=25)),
                ('module_cible', models.CharField(blank=True, default='', max_length=60)),
                ('type', models.CharField(choices=[('ALERTE', 'Alerte'), ('INFO', 'Information'), ('SUCCES', 'Succès')], default='INFO', max_length=15)),
            ],
            options={
                'db_table': 'gp7_notifications',
                'ordering': ['-date'],
            },
        ),
        migrations.CreateModel(
            name='AuditLog',
            fields=[
                ('id', models.CharField(default=apps.portail.models._generate_audit_id, max_length=40, primary_key=True, serialize=False)),
                ('horodatage', models.DateTimeField(auto_now_add=True)),
                ('utilisateur', models.CharField(max_length=160)),
                ('role', models.CharField(max_length=35)),
                ('entity_id', models.CharField(default='DREG', max_length=25)),
                ('module', models.CharField(max_length=60)),
                ('action', models.CharField(max_length=255)),
                ('cible', models.CharField(max_length=255)),
                ('avant', models.TextField(blank=True, default='', null=True)),
                ('apres', models.TextField(blank=True, default='', null=True)),
                ('niveau', models.CharField(choices=[('INFO', 'Information'), ('SENSIBLE', 'Action sensible'), ('CRITIQUE', 'Action critique')], default='INFO', max_length=15)),
            ],
            options={
                'db_table': 'gp7_audit_logs',
                'ordering': ['-horodatage'],
            },
        ),
        migrations.CreateModel(
            name='ArticleComment',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('auteur_id', models.CharField(max_length=60)),
                ('auteur_nom', models.CharField(max_length=160)),
                ('auteur_role', models.CharField(max_length=30)),
                ('contenu', models.TextField()),
                ('date_creation', models.DateTimeField(auto_now_add=True)),
                ('article', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='comments', to='portail.academicarticle')),
            ],
            options={
                'db_table': 'gp7_article_comments',
                'ordering': ['date_creation'],
            },
        ),
        migrations.CreateModel(
            name='LibraryResource',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('type', models.CharField(choices=[('LIVRE', 'Livre / Ouvrage'), ('SUPPORT_COURS', 'Support de cours'), ('MEMOIRE', 'Mémoire / Thèse'), ('ARTICLE_REF', 'Article de référence')], default='LIVRE', max_length=25)),
                ('titre', models.CharField(max_length=255)),
                ('auteur', models.CharField(max_length=180)),
                ('isbn_ou_code', models.CharField(max_length=80)),
                ('annee', models.PositiveIntegerField()),
                ('departement', models.CharField(blank=True, default='', max_length=140)),
                ('resume', models.TextField(blank=True, default='')),
                ('exemplaires_total', models.PositiveIntegerField(default=1, validators=[django.core.validators.MinValueValidator(0)])),
                ('exemplaires_disponibles', models.PositiveIntegerField(default=1, validators=[django.core.validators.MinValueValidator(0)])),
                ('emplacement', models.CharField(blank=True, default='', max_length=120)),
                ('lien_numerique', models.URLField(blank=True, default='')),
                ('course', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='library_resources', to='cours.course')),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='library_resources', to='entites.entityconfig')),
            ],
            options={
                'db_table': 'gp7_library_resources',
                'ordering': ['titre'],
            },
        ),
        migrations.CreateModel(
            name='BookLoan',
            fields=[
                ('id', models.CharField(max_length=40, primary_key=True, serialize=False)),
                ('date_emprunt', models.DateField(auto_now_add=True)),
                ('date_retour_prevue', models.DateField()),
                ('date_retour_effectif', models.DateField(blank=True, null=True)),
                ('statut', models.CharField(choices=[('EMPRUNTE', 'Emprunté'), ('RENDU', 'Rendu'), ('EN_RETARD', 'En retard')], default='EMPRUNTE', max_length=20)),
                ('entity', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='book_loans', to='entites.entityconfig')),
                ('resource', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='loans', to='portail.libraryresource')),
                ('student', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='book_loans', to='etudiants.student')),
            ],
            options={
                'db_table': 'gp7_book_loans',
                'ordering': ['-date_emprunt', 'id'],
            },
        ),
    ]
