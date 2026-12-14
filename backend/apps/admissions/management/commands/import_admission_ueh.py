"""Commande Django pour transférer les données existantes du portail Admission_UEH vers GP7 Web."""
import json
import re
from datetime import date
from pathlib import Path
from django.core.management.base import BaseCommand, CommandError
from django.db import connections, transaction

from apps.entites.models import EntityConfig
from apps.admissions.models import (
    AdmissionApplication,
    AdmissionCandidateProfile,
    AdmissionDocument,
    AdmissionExamResult,
    AdmissionExamScore,
    AdmissionHigherTrack,
    AdmissionPriorSchool,
    AdmissionRoom,
)

STATUS_MAP = {
    'EN_ATTENTE': 'EN_ATTENTE',
    'ATTENTE': 'EN_ATTENTE',
    'SOUMIS': 'EN_ATTENTE',
    'VALIDE': 'VALIDE',
    'VALIDEE': 'VALIDE',
    'REJETE': 'REJETE',
    'REJETEE': 'REJETE',
    'IMMATRICULE': 'IMMATRICULE',
}


def _digits_only(value):
    return re.sub(r'\D', '', str(value or ''))


def _normalize_sexe(value):
    v = str(value or 'M').strip().upper()
    return 'F' if v.startswith('F') else 'M'


class Command(BaseCommand):
    help = (
        "Transfère les candidats, écoles antérieures, parcours, pièces, salles, "
        "inscriptions et résultats du portail séparé Admission_UEH vers apps.admissions."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--db-alias',
            default='admission_ueh',
            help="Alias de base Django configuré via ADMISSION_UEH_DB_* dans .env (défaut: admission_ueh).",
        )
        parser.add_argument(
            '--json-file',
            default='',
            help="Chemin vers un export JSON (python manage.py dumpdata) de l'ancien portail Admission_UEH.",
        )
        parser.add_argument(
            '--annee',
            default='2025-2026',
            help='Année académique cible si absente des enregistrements source.',
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Simule le transfert et annule la transaction en fin de traitement.',
        )

    def handle(self, *args, **options):
        json_path = options['json_file']
        db_alias = options['db_alias']
        annee = options['annee']
        dry_run = options['dry_run']

        if json_path:
            stats = self._import_from_json(Path(json_path), annee, dry_run)
        else:
            if db_alias not in connections.databases:
                raise CommandError(
                    f"Alias base de données '{db_alias}' non configuré. "
                    "Renseignez ADMISSION_UEH_DB_NAME dans le .env racine ou utilisez --json-file."
                )
            stats = self._import_from_database(db_alias, annee, dry_run)

        mode_label = 'SIMULATION (dry-run)' if dry_run else 'TRANSFERT EFFECTUÉ'
        self.stdout.write(self.style.SUCCESS(f'[{mode_label}] Résumé import Admission_UEH : {stats}'))

    def _ensure_entity(self, code):
        code_clean = (code or 'FAMV').strip().upper()[:16]
        entity = EntityConfig.objects.filter(id=code_clean).first()
        if not entity:
            entity = EntityConfig.objects.create(
                id=code_clean,
                sigle=code_clean,
                nom_complet=f'Entité {code_clean}',
                email=f'registraire.{code_clean.lower()}@ueh.edu.ht',
                doyen='À configurer',
                registraire_entite='À configurer',
            )
        return entity

    def _import_from_json(self, path: Path, annee: str, dry_run: bool):
        if not path.exists():
            raise CommandError(f'Fichier JSON introuvable : {path}')
        records = json.loads(path.read_text(encoding='utf-8'))
        by_model = {}
        for item in records:
            model_name = str(item.get('model', '')).lower()
            by_model.setdefault(model_name, []).append({'pk': item.get('pk'), **item.get('fields', {})})

        return self._persist_normalized_payload(
            entites=by_model.get('entites.entite', []),
            salles=by_model.get('entites.salle', []),
            candidats=by_model.get('candidats.candidat', []),
            ecoles=by_model.get('candidats.ecolecandidat', []),
            parcours=by_model.get('candidats.parcourscandidat', []),
            documents=by_model.get('documents.documentcandidat', []),
            inscriptions=by_model.get('candidatures.inscription', []),
            resultats=by_model.get('resultats.resultat', []),
            epreuves=by_model.get('resultats.epreuveresultat', []),
            options_list=by_model.get('entites.option', []),
            annee=annee,
            dry_run=dry_run,
        )

    def _import_from_database(self, db_alias: str, annee: str, dry_run: bool):
        conn = connections[db_alias]

        def fetch_rows(table_name):
            # Liste blanche stricte des tables Admission_UEH
            allowed_tables = {
                'entites_entite',
                'entites_option',
                'entites_salle',
                'candidats_candidat',
                'candidats_ecolecandidat',
                'candidats_parcourscandidat',
                'documents_documentcandidat',
                'candidatures_inscription',
                'resultats_resultat',
                'resultats_epreuveresultat',
            }
            if table_name not in allowed_tables:
                return []
            with conn.cursor() as cursor:
                existing_tables = set(conn.introspection.table_names(cursor))
                if table_name not in existing_tables:
                    return []
                cursor.execute(f'SELECT * FROM {conn.ops.quote_name(table_name)}')
                cols = [col[0] for col in cursor.description]
                return [
                    {**dict(zip(cols, row)), 'pk': dict(zip(cols, row)).get('id')}
                    for row in cursor.fetchall()
                ]

        return self._persist_normalized_payload(
            entites=fetch_rows('entites_entite'),
            salles=fetch_rows('entites_salle'),
            candidats=fetch_rows('candidats_candidat'),
            ecoles=fetch_rows('candidats_ecolecandidat'),
            parcours=fetch_rows('candidats_parcourscandidat'),
            documents=fetch_rows('documents_documentcandidat'),
            inscriptions=fetch_rows('candidatures_inscription'),
            resultats=fetch_rows('resultats_resultat'),
            epreuves=fetch_rows('resultats_epreuveresultat'),
            options_list=fetch_rows('entites_option'),
            annee=annee,
            dry_run=dry_run,
        )

    def _persist_normalized_payload(
        self,
        *,
        entites,
        salles,
        candidats,
        ecoles,
        parcours,
        documents,
        inscriptions,
        resultats,
        epreuves,
        options_list,
        annee,
        dry_run,
    ):
        stats = {
            'profiles': 0,
            'schools': 0,
            'tracks': 0,
            'documents': 0,
            'rooms': 0,
            'applications': 0,
            'results': 0,
        }
        entite_pk_to_code = {}
        option_pk_to_name = {o.get('pk') or o.get('id'): o.get('nom', 'Tronc commun') for o in options_list}
        cand_pk_to_obj = {}
        room_pk_to_obj = {}
        inscr_pk_to_obj = {}
        res_pk_to_obj = {}

        with transaction.atomic():
            for ent in entites:
                code = str(ent.get('code') or ent.get('sigle') or 'FAMV').strip().upper()
                entite_pk_to_code[ent.get('pk') or ent.get('id')] = code
                cfg = self._ensure_entity(code)
                cfg.inscription_admission_ouverte = bool(ent.get('inscription_ouverte', True))
                cfg.save(update_fields=['inscription_admission_ouverte'])

            for sal in salles:
                ent_code = entite_pk_to_code.get(sal.get('entite_id') or sal.get('entite'), 'FAMV')
                cfg = self._ensure_entity(ent_code)
                horaire = str(sal.get('horaire') or 'AM').upper()
                if horaire not in ('AM', 'PM'):
                    horaire = 'AM'
                room_obj, _ = AdmissionRoom.objects.update_or_create(
                    entity=cfg,
                    nom=str(sal.get('nom') or 'Salle Principale')[:120],
                    horaire=horaire,
                    defaults={'capacite': max(1, int(sal.get('capacite') or 40))},
                )
                room_pk_to_obj[sal.get('pk') or sal.get('id')] = room_obj
                stats['rooms'] += 1

            for c in candidats:
                email = str(c.get('email') or '').strip().lower()
                if not email:
                    continue
                profile, _ = AdmissionCandidateProfile.objects.update_or_create(
                    email=email,
                    defaults={
                        'nom': str(c.get('nom') or '').strip()[:100],
                        'prenom': str(c.get('prenom') or '').strip()[:100],
                        'sexe': _normalize_sexe(c.get('sexe')),
                        'date_naissance': c.get('date_naissance') or date(2004, 1, 1),
                        'lieu_naissance': str(c.get('lieu_naissance') or c.get('commune') or 'Port-au-Prince')[:120],
                        'nationalite': str(c.get('nationalite') or 'Haïtienne')[:80],
                        'nif': str(c.get('nif') or '').strip()[:24],
                        'ninu': str(c.get('ninu') or '').strip()[:24],
                        'cin': str(c.get('cin') or '').strip()[:24],
                        'telephone': str(c.get('telephone') or '')[:40],
                        'departement': str(c.get('departement') or 'Ouest')[:80],
                        'commune': str(c.get('commune') or 'Port-au-Prince')[:100],
                        'adresse': str(c.get('adresse') or 'Port-au-Prince')[:255],
                        'parent_nom_complet': str(c.get('parent_nom') or c.get('responsable_nom') or '')[:180],
                        'parent_telephone': str(c.get('parent_telephone') or '')[:40],
                    },
                )
                cand_pk_to_obj[c.get('pk') or c.get('id')] = profile
                stats['profiles'] += 1

            for sch in ecoles:
                prof = cand_pk_to_obj.get(sch.get('candidat_id') or sch.get('candidat'))
                if not prof:
                    continue
                AdmissionPriorSchool.objects.get_or_create(
                    profile=prof,
                    nom_ecole=str(sch.get('nom_ecole') or sch.get('nom') or 'École secondaire')[:180],
                    annee_fin=int(sch.get('annee_fin') or 2024),
                    defaults={
                        'departement': str(sch.get('departement') or prof.departement)[:80],
                        'commune': str(sch.get('commune') or prof.commune)[:100],
                        'niveau': str(sch.get('niveau') or 'Secondaire IV / Philo')[:80],
                        'annee_debut': int(sch.get('annee_debut') or 2020),
                        'type_diplome': str(sch.get('type_diplome') or 'Bacc II')[:80],
                    },
                )
                stats['schools'] += 1

            for trk in parcours:
                prof = cand_pk_to_obj.get(trk.get('candidat_id') or trk.get('candidat'))
                if not prof:
                    continue
                AdmissionHigherTrack.objects.get_or_create(
                    profile=prof,
                    institution=str(trk.get('institution') or 'Université')[:180],
                    niveau=str(trk.get('niveau') or 'Licence')[:80],
                    defaults={
                        'faculte_ou_domaine': str(trk.get('faculte') or trk.get('domaine') or '')[:180],
                        'annee_debut': int(trk.get('annee_debut') or 2023),
                        'annee_fin': trk.get('annee_fin'),
                        'termine': bool(trk.get('termine', False)),
                        'diplome_obtenu': str(trk.get('diplome_obtenu') or '')[:120],
                    },
                )
                stats['tracks'] += 1

            for doc in documents:
                prof = cand_pk_to_obj.get(doc.get('candidat_id') or doc.get('candidat'))
                if not prof:
                    continue
                doc_type = str(doc.get('type_document') or 'AUTRE').upper()[:16]
                filename = Path(str(doc.get('fichier') or 'piece.pdf')).name[:200]
                AdmissionDocument.objects.get_or_create(
                    profile=prof,
                    type=doc_type,
                    fichier_nom=filename,
                    defaults={'titre': f'{doc_type} — {filename}'[:180]},
                )
                stats['documents'] += 1

            for ins in inscriptions:
                prof = cand_pk_to_obj.get(ins.get('candidat_id') or ins.get('candidat'))
                if not prof:
                    continue
                ent_code = entite_pk_to_code.get(ins.get('entite_id') or ins.get('entite'), 'FAMV')
                cfg = self._ensure_entity(ent_code)
                numero = str(ins.get('numero_dossier') or f'UEH-LEG-{ins.get("pk")}')[:50]
                option_name = option_pk_to_name.get(ins.get('option_id') or ins.get('option'), 'Concours d’entrée')
                horaire = str(ins.get('horaire') or 'AM').upper()
                if horaire not in ('AM', 'PM'):
                    horaire = 'AM'
                statut_src = str(ins.get('statut') or 'EN_ATTENTE').upper()
                statut = STATUS_MAP.get(statut_src, 'EN_ATTENTE')
                app_obj, _ = AdmissionApplication.objects.update_or_create(
                    numero_dossier=numero,
                    defaults={
                        'candidate_profile': prof,
                        'entity': cfg,
                        'option_concours': option_name[:180],
                        'annee_academique': str(ins.get('annee_academique') or annee)[:20],
                        'horaire_souhaite': horaire,
                        'room': room_pk_to_obj.get(ins.get('salle_id') or ins.get('salle')),
                        'banque': str(ins.get('banque') or 'Sogebank')[:80],
                        'seq': _digits_only(ins.get('seq') or '0000')[:32] or '0000',
                        'till': _digits_only(ins.get('till') or '00')[:32] or '00',
                        'date_paiement': ins.get('date_paiement') or date.today(),
                        'statut': statut,
                        'motif_rejet': str(ins.get('motif_rejet') or ''),
                    },
                )
                inscr_pk_to_obj[ins.get('pk') or ins.get('id')] = app_obj
                stats['applications'] += 1

            for res in resultats:
                app_obj = inscr_pk_to_obj.get(res.get('inscription_id') or res.get('inscription'))
                if not app_obj:
                    continue
                res_obj, _ = AdmissionExamResult.objects.update_or_create(
                    application=app_obj,
                    defaults={
                        'moyenne_generale': float(res.get('note') or 0.0),
                        'admis': bool(res.get('admis', False)),
                        'publie': bool(res.get('publie', False)),
                        'date_publication': res.get('date_publication'),
                    },
                )
                res_pk_to_obj[res.get('pk') or res.get('id')] = res_obj
                stats['results'] += 1

            for ep in epreuves:
                res_obj = res_pk_to_obj.get(ep.get('resultat_id') or ep.get('resultat'))
                if not res_obj:
                    continue
                bareme = float(ep.get('bareme') or 100.0)
                note = float(ep.get('note') or 0.0)
                note_100 = round((note / bareme) * 100.0, 2) if bareme > 0 else 0.0
                label = str(ep.get('nom') or 'Épreuve')[:140]
                code = re.sub(r'[^A-Z0-9]+', '_', label.upper())[:32] or 'EPREUVE'
                AdmissionExamScore.objects.update_or_create(
                    result=res_obj,
                    matiere_code=code,
                    defaults={
                        'matiere_libelle': label,
                        'coefficient': max(1, int(round(float(ep.get('coefficient') or 1)))),
                        'note_sur_100': min(100.0, max(0.0, note_100)),
                    },
                )

            for res_obj in res_pk_to_obj.values():
                if res_obj.scores.exists():
                    res_obj.recompute_average()

            if dry_run:
                transaction.set_rollback(True)

        return stats
