"""Configuration de l'application Django Concours & Admissions UEH."""
from django.apps import AppConfig


class AdmissionsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'apps.admissions'
    verbose_name = 'Concours & Admissions UEH'
