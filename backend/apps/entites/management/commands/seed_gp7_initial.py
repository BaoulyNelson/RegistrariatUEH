"""Commande d'initialisation idempotente de la base MySQL GP7 Web (entités UEH, périodes, programmes, salles, matrice RBAC)."""
from django.core.management.base import BaseCommand

from apps.entites.seed_defaults import DEFAULT_ROLE_MODULES, SEED_ENTITIES, ensure_all_seed_entities


class Command(BaseCommand):
    help = 'Initialise la plateforme GP7 Web dans MySQL (entités UEH, périodes, programmes, salles concours, matrice RBAC).'

    def handle(self, *args, **options):
        ensure_all_seed_entities()
        self.stdout.write(
            self.style.SUCCESS(
                'Initialisation GP7 Web UEH terminée (4 entités UEH, périodes, programmes, salles et matrice RBAC).'
            )
        )
