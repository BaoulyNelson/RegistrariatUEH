"""Commande d'initialisation idempotente de la base MySQL GP7 Web (entités UEH, périodes, programmes, salles, matrice RBAC)."""
from datetime import date
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.admissions.models import AdmissionRoom
from apps.comptes.models import RolePermissionMatrix
from apps.cours.models import AcademicPeriod, Professor, Program
from apps.entites.models import EntityConfig, PlatformConfig

DEFAULT_ROLE_MODULES = {
    'ADMIN': [
        'dashboard', 'admissions', 'students', 'enrollment', 'verification', 'courses', 'professors',
        'timetables', 'grades', 'exams', 'assignments', 'library', 'articles', 'deliberations',
        'honors', 'theses', 'statuses', 'movements', 'acts_generator', 'acts_registry', 'payments',
        'notifications', 'audit', 'users', 'constants', 'platform_config', 'permissions',
        'admin_import', 'profile',
    ],
    'REGISTRAIRE_CENTRAL': [
        'dashboard', 'admissions', 'students', 'enrollment', 'verification', 'courses', 'professors',
        'timetables', 'grades', 'exams', 'assignments', 'library', 'articles', 'deliberations',
        'honors', 'theses', 'statuses', 'movements', 'acts_generator', 'acts_registry', 'payments',
        'notifications', 'audit', 'users', 'constants', 'admin_import', 'profile',
    ],
    'DOYEN': [
        'dashboard', 'admissions', 'students', 'enrollment', 'verification', 'courses', 'professors',
        'timetables', 'grades', 'exams', 'assignments', 'library', 'articles', 'deliberations',
        'honors', 'theses', 'statuses', 'movements', 'acts_generator', 'acts_registry', 'payments',
        'notifications', 'audit', 'users', 'admin_import', 'profile',
    ],
    'SECRETARIAT': [
        'dashboard', 'admissions', 'students', 'enrollment', 'verification', 'courses', 'professors',
        'timetables', 'grades', 'exams', 'assignments', 'library', 'articles', 'deliberations',
        'honors', 'theses', 'statuses', 'movements', 'acts_generator', 'acts_registry', 'payments',
        'notifications', 'users', 'admin_import', 'profile',
    ],
    'PROFESSEUR': [
        'dashboard', 'students', 'courses', 'timetables', 'grades', 'exams', 'assignments',
        'library', 'articles', 'theses', 'notifications', 'profile',
    ],
    'CANDIDAT': ['admissions', 'articles', 'notifications', 'profile'],
    'ETUDIANT': [
        'dashboard', 'admissions', 'enrollment', 'timetables', 'grades', 'exams', 'assignments',
        'library', 'articles', 'honors', 'acts_registry', 'payments', 'notifications', 'profile',
    ],
    'AUDITEUR': [
        'dashboard', 'admissions', 'students', 'courses', 'grades', 'deliberations', 'honors',
        'acts_registry', 'payments', 'articles', 'audit', 'notifications', 'profile',
    ],
}

SEED_ENTITIES = [
    {
        'id': 'FAMV',
        'sigle': 'FAMV',
        'nom_complet': 'Faculté d’Agronomie et de Médecine Vétérinaire',
        'systeme': 'COHORTE',
        'adresse': 'Route Nationale #1, Damien, Port-au-Prince',
        'telephone': '+509 2222-3410',
        'email': 'registraire.famv@ueh.edu.ht',
        'doyen': 'Dr. Jocelyn Pierre-Louis',
        'registraire_entite': 'Mme. Farah Dorcé',
        'seuil_succes': 65.0,
        'seuil_reprise_min': 50.0,
        'seuil_reprise_max': 64.99,
        'seuil_echec': 50.0,
        'note_eliminatoire': 40.0,
        'credits_requis_niveau': 32,
        'frais_scolarite_annuel_htg': 1500,
        'couleur_accent': '#14307A',
        'horaires_admission': ['AM', 'PM'],
        'options_admission': ['Agronomie', 'Médecine Vétérinaire'],
        'quota_places_admission': 60,
        'quotas_options_admission': {'Agronomie': 40, 'Médecine Vétérinaire': 20},
        'program_code': 'FAMV-AGRO',
        'program_nom': 'Agronomie & Sciences du Sol',
        'program_type': 'PROPEDEUTIQUE',
        'program_niveau': 'Propédeutique 1ère année',
    },
    {
        'id': 'FLA',
        'sigle': 'FLA',
        'nom_complet': 'Faculté de Linguistique Appliquée',
        'systeme': 'CREDIT',
        'adresse': '38, Rue Dufort, Bois Verna, Port-au-Prince',
        'telephone': '+509 2245-1190',
        'email': 'registraire.fla@ueh.edu.ht',
        'doyen': 'Prof. Renaud Govain',
        'registraire_entite': 'M. Édouard Jean-Baptiste',
        'seuil_succes': 60.0,
        'seuil_reprise_min': 40.0,
        'seuil_reprise_max': 59.99,
        'seuil_echec': 40.0,
        'note_eliminatoire': 35.0,
        'credits_requis_niveau': 30,
        'frais_scolarite_annuel_htg': 1250,
        'couleur_accent': '#0E7490',
        'horaires_admission': ['AM', 'PM'],
        'options_admission': ['Linguistique Appliquée', 'Sciences du Langage'],
        'quota_places_admission': 50,
        'quotas_options_admission': {'Linguistique Appliquée': 30, 'Sciences du Langage': 20},
        'program_code': 'FLA-LING',
        'program_nom': 'Linguistique Appliquée',
        'program_type': 'PROPEDEUTIQUE',
        'program_niveau': '1ère année / Propédeutique',
    },
    {
        'id': 'IERAH',
        'sigle': 'IERAH / ISERSS',
        'nom_complet': 'Institut d’Études et de Recherches Africaines d’Haïti',
        'systeme': 'CREDIT',
        'adresse': '92, Avenue Christophe, Port-au-Prince',
        'telephone': '+509 2245-6721',
        'email': 'registraire.ierah@ueh.edu.ht',
        'doyen': 'Prof. Fritz Calixte',
        'registraire_entite': 'Mme. Kettly Charles',
        'seuil_succes': 60.0,
        'seuil_reprise_min': 40.0,
        'seuil_reprise_max': 59.99,
        'seuil_echec': 40.0,
        'note_eliminatoire': 35.0,
        'credits_requis_niveau': 30,
        'frais_scolarite_annuel_htg': 1250,
        'couleur_accent': '#0F766E',
        'horaires_admission': ['AM', 'PM'],
        'options_admission': ['Histoire de l’Art & Archéologie', 'Tourisme & Patrimoine', 'Sciences Sociales'],
        'quota_places_admission': 55,
        'quotas_options_admission': {'Histoire de l’Art & Archéologie': 20, 'Tourisme & Patrimoine': 15, 'Sciences Sociales': 20},
        'program_code': 'IERAH-PAT',
        'program_nom': 'Histoire de l’Art & Patrimoine',
        'program_type': 'PROPEDEUTIQUE',
        'program_niveau': '1ère année / Propédeutique',
    },
    {
        'id': 'FASCH',
        'sigle': 'FASCH',
        'nom_complet': 'Faculté des Sciences Humaines',
        'systeme': 'CREDIT',
        'adresse': 'Impasse Lejeune, Avenue Christophe, Port-au-Prince',
        'telephone': '+509 2244-0932',
        'email': 'registraire.fasch@ueh.edu.ht',
        'doyen': 'Prof. Josué Vaval',
        'registraire_entite': 'M. Wilson Cadet',
        'seuil_succes': 60.0,
        'seuil_reprise_min': 45.0,
        'seuil_reprise_max': 59.99,
        'seuil_echec': 45.0,
        'note_eliminatoire': 35.0,
        'credits_requis_niveau': 30,
        'frais_scolarite_annuel_htg': 1250,
        'couleur_accent': '#B45309',
        'horaires_admission': ['AM', 'PM'],
        'options_admission': ['Psychologie', 'Sociologie', 'Communication Sociale', 'Travail Social'],
        'quota_places_admission': 80,
        'quotas_options_admission': {'Psychologie': 25, 'Sociologie': 20, 'Communication Sociale': 20, 'Travail Social': 15},
        'program_code': 'FASCH-SOC',
        'program_nom': 'Sociologie & Sciences Humaines',
        'program_type': 'PROPEDEUTIQUE',
        'program_niveau': '1ère année / Propédeutique',
    },
]


class Command(BaseCommand):
    help = 'Initialise la plateforme GP7 Web dans MySQL (entités UEH, périodes, programmes, salles concours, matrice RBAC).'

    def handle(self, *args, **options):
        with transaction.atomic():
            PlatformConfig.objects.get_or_create(pk=1)

            for role, modules in DEFAULT_ROLE_MODULES.items():
                RolePermissionMatrix.objects.get_or_create(role=role, defaults={'modules': modules})

            for item in SEED_ENTITIES:
                ent, _ = EntityConfig.objects.get_or_create(
                    id=item['id'],
                    defaults={
                        'sigle': item['sigle'],
                        'nom_complet': item['nom_complet'],
                        'systeme': item['systeme'],
                        'adresse': item['adresse'],
                        'telephone': item['telephone'],
                        'email': item['email'],
                        'doyen': item['doyen'],
                        'registraire_entite': item['registraire_entite'],
                        'seuil_succes': item['seuil_succes'],
                        'seuil_reprise_min': item['seuil_reprise_min'],
                        'seuil_reprise_max': item['seuil_reprise_max'],
                        'seuil_echec': item['seuil_echec'],
                        'note_eliminatoire': item['note_eliminatoire'],
                        'credits_requis_niveau': item['credits_requis_niveau'],
                        'frais_scolarite_annuel_htg': item['frais_scolarite_annuel_htg'],
                        'couleur_accent': item['couleur_accent'],
                        'horaires_admission': item['horaires_admission'],
                        'options_admission': item['options_admission'],
                        'quota_places_admission': item['quota_places_admission'],
                        'quotas_options_admission': item['quotas_options_admission'],
                    },
                )
                AcademicPeriod.objects.get_or_create(
                    id=f'PER-{ent.id}-2025-S1',
                    defaults={
                        'entity': ent,
                        'annee_academique': '2025-2026',
                        'code': f'{ent.id}-2025-S1',
                        'nom': f'{ent.sigle} — Session 1 (2025-2026)',
                        'type': 'QUADRIMESTRE' if ent.systeme == 'COHORTE' else 'SESSION',
                        'date_debut': date(2025, 10, 6),
                        'date_fin': date(2026, 2, 20),
                        'inscription_ouverte': True,
                        'modification_choix_ouverte': True,
                        'notes_publiees': False,
                        'statut': 'EN_COURS',
                    },
                )
                Program.objects.get_or_create(
                    id=f'PRG-{ent.id}-PROP',
                    defaults={
                        'entity': ent,
                        'departement': 'Tronc Commun',
                        'code': item['program_code'],
                        'nom': item['program_nom'],
                        'type': item['program_type'],
                        'niveau': item['program_niveau'],
                        'duree_annees': 1,
                        'credits_total_requis': ent.credits_requis_niveau,
                        'actif': True,
                    },
                )
                parts = ent.doyen.split()
                Professor.objects.get_or_create(
                    id=f'PRF-{ent.id}-001',
                    defaults={
                        'entity': ent,
                        'matricule': f'PRF-{ent.id}-001',
                        'nom': parts[-1] if parts else ent.id,
                        'prenom': parts[0] if len(parts) > 1 else 'Prof.',
                        'sexe': 'M',
                        'grade': 'Professeur Titulaire',
                        'specialite': ent.nom_complet,
                        'email': f'coordination.{ent.id.lower()}@ueh.edu.ht',
                        'telephone': ent.telephone,
                        'statut': 'TITULAIRE',
                    },
                )
                AdmissionRoom.objects.get_or_create(
                    id=f'SAL-{ent.id}-AM1',
                    defaults={
                        'entity': ent,
                        'nom': f'Salle Concours {ent.sigle}-A (Matin)',
                        'horaire': 'AM',
                        'capacite': 45,
                        'localisation': f'Campus {ent.sigle} — Pavillon Principal',
                    },
                )
                AdmissionRoom.objects.get_or_create(
                    id=f'SAL-{ent.id}-PM1',
                    defaults={
                        'entity': ent,
                        'nom': f'Salle Concours {ent.sigle}-B (Après-midi)',
                        'horaire': 'PM',
                        'capacite': 40,
                        'localisation': f'Campus {ent.sigle} — Annexe 1',
                    },
                )

        self.stdout.write(
            self.style.SUCCESS(
                'Initialisation GP7 Web UEH terminée (4 entités UEH, périodes, programmes, salles et matrice RBAC).'
            )
        )
