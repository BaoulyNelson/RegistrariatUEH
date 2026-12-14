"""Migration initiale Django pour comptes (UserAccount, RBAC, invitations, vérification e-mail)."""
import django.contrib.auth.validators
import django.db.models.deletion
import django.utils.timezone
from django.conf import settings
from django.db import migrations, models
import apps.comptes.models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ('auth', '0012_alter_user_first_name_max_length'),
    ]

    operations = [
        migrations.CreateModel(
            name='UserAccount',
            fields=[
                ('password', models.CharField(max_length=128, verbose_name='password')),
                ('last_login', models.DateTimeField(blank=True, null=True, verbose_name='last login')),
                ('is_superuser', models.BooleanField(default=False, help_text='Designates that this user has all permissions without explicitly assigning them.', verbose_name='superuser status')),
                ('username', models.CharField(error_messages={'unique': 'A user with that username already exists.'}, help_text='Required. 150 characters or fewer. Letters, digits and @/./+/-/_ only.', max_length=150, unique=True, validators=[django.contrib.auth.validators.UnicodeUsernameValidator()], verbose_name='username')),
                ('first_name', models.CharField(blank=True, max_length=150, verbose_name='first name')),
                ('last_name', models.CharField(blank=True, max_length=150, verbose_name='last name')),
                ('is_staff', models.BooleanField(default=False, help_text='Designates whether the user can log into this admin site.', verbose_name='staff status')),
                ('is_active', models.BooleanField(default=True, help_text='Designates whether this user should be treated as active. Unselect this instead of deleting accounts.', verbose_name='active')),
                ('date_joined', models.DateTimeField(default=django.utils.timezone.now, verbose_name='date joined')),
                ('id', models.CharField(default=apps.comptes.models._default_user_id, max_length=36, primary_key=True, serialize=False)),
                ('email', models.EmailField(max_length=254, unique=True)),
                ('nom_complet', models.CharField(max_length=180)),
                ('role', models.CharField(choices=[('ADMIN', 'Administrateur'), ('REGISTRAIRE_CENTRAL', 'Registraire central (DReg)'), ('DOYEN', 'Doyen / Directeur'), ('SECRETARIAT', 'Secrétariat académique'), ('PROFESSEUR', 'Professeur'), ('CANDIDAT', 'Candidat à l’admission'), ('ETUDIANT', 'Étudiant'), ('AUDITEUR', 'Auditeur interne')], default='ETUDIANT', max_length=24)),
                ('entity_id', models.CharField(default='FAMV', max_length=16)),
                ('admitted_entities', models.JSONField(blank=True, default=list)),
                ('linked_student_id', models.CharField(blank=True, max_length=40, null=True)),
                ('linked_professor_id', models.CharField(blank=True, max_length=40, null=True)),
                ('actif', models.BooleanField(default=True)),
                ('email_verifie', models.BooleanField(default=True)),
                ('double_facteur_active', models.BooleanField(default=False)),
                ('dernier_acces', models.DateTimeField(blank=True, null=True)),
                ('photo_data_url', models.TextField(blank=True, null=True)),
                ('telephone', models.CharField(blank=True, default='', max_length=40)),
                ('titre_poste', models.CharField(blank=True, default='', max_length=160)),
                ('departement', models.CharField(blank=True, default='', max_length=160)),
                ('bio', models.TextField(blank=True, default='')),
                ('pin_code', models.CharField(blank=True, default='2025', max_length=16)),
                ('doit_changer_mot_de_passe', models.BooleanField(default=False)),
                ('role_editorial', models.CharField(choices=[('LECTEUR', 'Lecteur'), ('AUTEUR', 'Auteur'), ('EDITEUR', 'Éditeur')], default='LECTEUR', max_length=16)),
                ('groups', models.ManyToManyField(blank=True, help_text='The groups this user belongs to. A user will get all permissions granted to each of their groups.', related_name='user_set', related_query_name='user', to='auth.group', verbose_name='groups')),
                ('user_permissions', models.ManyToManyField(blank=True, help_text='Specific permissions for this user.', related_name='user_set', related_query_name='user', to='auth.permission', verbose_name='user permissions')),
            ],
            options={
                'verbose_name': 'Compte utilisateur',
                'verbose_name_plural': 'Comptes utilisateurs',
                'ordering': ['role', 'nom_complet'],
            },
            managers=[
                ('objects', apps.comptes.models.UserAccountManager()),
            ],
        ),
        migrations.CreateModel(
            name='RolePermissionMatrix',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('role', models.CharField(max_length=24, unique=True)),
                ('modules', models.JSONField(default=list)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'verbose_name': 'Permission RBAC par rôle',
                'verbose_name_plural': 'Permissions RBAC par rôle',
            },
        ),
        migrations.CreateModel(
            name='UserInvitation',
            fields=[
                ('id', models.CharField(default=apps.comptes.models._default_invitation_id, max_length=40, primary_key=True, serialize=False)),
                ('email', models.EmailField(db_index=True, max_length=254)),
                ('nom_complet', models.CharField(blank=True, default='', max_length=180)),
                ('role', models.CharField(choices=[('ADMIN', 'Administrateur'), ('REGISTRAIRE_CENTRAL', 'Registraire central (DReg)'), ('DOYEN', 'Doyen / Directeur'), ('SECRETARIAT', 'Secrétariat académique'), ('PROFESSEUR', 'Professeur'), ('CANDIDAT', 'Candidat à l’admission'), ('ETUDIANT', 'Étudiant'), ('AUDITEUR', 'Auditeur interne')], default='SECRETARIAT', max_length=24)),
                ('entity_id', models.CharField(default='FAMV', max_length=16)),
                ('titre_poste', models.CharField(blank=True, default='', max_length=160)),
                ('role_editorial', models.CharField(choices=[('LECTEUR', 'Lecteur'), ('AUTEUR', 'Auteur'), ('EDITEUR', 'Éditeur')], default='LECTEUR', max_length=16)),
                ('token_hash', models.CharField(db_index=True, max_length=64, unique=True)),
                ('status', models.CharField(choices=[('EN_ATTENTE', 'En attente'), ('ACCEPTEE', 'Acceptée'), ('REVOQUEE', 'Révoquée'), ('EXPIREE', 'Expirée')], default='EN_ATTENTE', max_length=16)),
                ('invited_by_name', models.CharField(blank=True, default='', max_length=180)),
                ('expires_at', models.DateTimeField()),
                ('accepted_at', models.DateTimeField(blank=True, null=True)),
                ('revoked_at', models.DateTimeField(blank=True, null=True)),
                ('email_sent', models.BooleanField(default=False)),
                ('email_error', models.CharField(blank=True, default='', max_length=255)),
                ('email_sent_at', models.DateTimeField(blank=True, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('invited_by', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='sent_invitations', to=settings.AUTH_USER_MODEL)),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='invitations', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'verbose_name': 'Invitation utilisateur',
                'verbose_name_plural': 'Invitations utilisateurs',
                'db_table': 'gp7_user_invitations',
                'ordering': ['-created_at'],
            },
        ),
        migrations.CreateModel(
            name='EmailVerificationToken',
            fields=[
                ('id', models.CharField(default=apps.comptes.models._default_verification_id, max_length=40, primary_key=True, serialize=False)),
                ('email', models.EmailField(db_index=True, max_length=254)),
                ('token_hash', models.CharField(db_index=True, max_length=64, unique=True)),
                ('expires_at', models.DateTimeField()),
                ('verified_at', models.DateTimeField(blank=True, null=True)),
                ('revoked', models.BooleanField(default=False)),
                ('email_sent', models.BooleanField(default=False)),
                ('email_error', models.CharField(blank=True, default='', max_length=255)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='email_verification_tokens', to=settings.AUTH_USER_MODEL)),
            ],
            options={
                'verbose_name': 'Jeton de vérification e-mail',
                'verbose_name_plural': 'Jetons de vérification e-mail',
                'db_table': 'gp7_email_verification_tokens',
                'ordering': ['-created_at'],
            },
        ),
    ]
