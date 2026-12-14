"""Tests unitaires et d'intégration API DRF pour le module Concours & Admissions UEH."""
from datetime import date
from django.contrib.auth import get_user_model
from django.core import mail
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from apps.cours.models import AcademicPeriod, Course, Program
from apps.entites.models import EntityConfig
from apps.etudiants.models import AdmissionImportRecord, Student
from apps.notes.models import GradeRecord
from apps.admissions.models import (
    AdmissionApplication,
    AdmissionCandidateProfile,
    AdmissionDocument,
    AdmissionPriorSchool,
    AdmissionRoom,
)

User = get_user_model()


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class AdmissionsWorkflowAPITests(APITestCase):
    def setUp(self):
        self.famv = EntityConfig.objects.create(
            id='FAMV',
            sigle='FAMV',
            nom_complet='Faculté d’Agronomie et de Médecine Vétérinaire',
            email='famv@ueh.edu.ht',
            doyen='Dr. Pierre',
            registraire_entite='Mme Jean',
            inscription_admission_ouverte=True,
            horaires_admission=['AM', 'PM'],
        )
        self.fla = EntityConfig.objects.create(
            id='FLA',
            sigle='FLA',
            nom_complet='Faculté de Linguistique Appliquée',
            email='fla@ueh.edu.ht',
            doyen='Dr. Paul',
            registraire_entite='M. Jacques',
            inscription_admission_ouverte=True,
            horaires_admission=['AM', 'PM'],
        )
        self.ierah = EntityConfig.objects.create(
            id='IERAH',
            sigle='IERAH',
            nom_complet="Institut d'Études et de Recherches Africaines",
            email='ierah@ueh.edu.ht',
            doyen='Dr. Louis',
            registraire_entite='Mme Thomas',
            inscription_admission_ouverte=True,
            horaires_admission=['AM', 'PM'],
        )
        self.fasch = EntityConfig.objects.create(
            id='FASCH',
            sigle='FASCH',
            nom_complet='Faculté des Sciences Humaines',
            email='fasch@ueh.edu.ht',
            doyen='Dr. Moïse',
            registraire_entite='M. Alexis',
            inscription_admission_ouverte=True,
            horaires_admission=['AM', 'PM'],
        )
        self.program_famv = Program.objects.create(
            id='PRG-FAMV-AGRO',
            entity=self.famv,
            departement='Agronomie',
            code='AGRO-L1',
            nom='Agronomie',
            type='PROPEDEUTIQUE',
            niveau='Propédeutique',
        )
        self.admin_user = User.objects.create_superuser(
            username='admin',
            email='admin@ueh.edu.ht',
            password='AdminPassword123!',
            nom_complet='Admin UEH',
        )
        self.doyen_famv = User.objects.create_user(
            username='doyen_famv',
            email='doyen.famv@ueh.edu.ht',
            password='DoyenPassword123!',
            nom_complet='Doyen FAMV',
            role='DOYEN',
            entity_id='FAMV',
        )
        self.auditor_user = User.objects.create_user(
            username='auditeur',
            email='auditeur@ueh.edu.ht',
            password='AuditPassword123!',
            nom_complet='Auditeur UEH',
            role='AUDITEUR',
            entity_id='DREG',
        )
        self.student_user = User.objects.create_user(
            username='candidat1',
            email='candidat1@gmail.com',
            password='StudentPassword123!',
            nom_complet='Jean Candidat',
            role='ETUDIANT',
            entity_id='FAMV',
        )

    def _create_complete_profile(self, email='candidat1@gmail.com', nif='123-456-789-0', cin='0012345678', birth_date=date(2003, 5, 10)):
        profile = AdmissionCandidateProfile.objects.create(
            user_id=self.student_user.id if email == self.student_user.email else '',
            nom='Jean',
            prenom='Marc',
            sexe='M',
            date_naissance=birth_date,
            lieu_naissance='Port-au-Prince',
            nif=nif,
            cin=cin,
            telephone='+509 3710-2211',
            email=email,
            departement='Ouest',
            commune='Delmas',
            adresse='Delmas 33, #12',
        )
        AdmissionPriorSchool.objects.create(
            profile=profile,
            nom_ecole='Lycée Toussaint Louverture',
            departement='Ouest',
            commune='Port-au-Prince',
            niveau='Philo',
            annee_debut=2019,
            annee_fin=2023,
        )
        for doc_type in ('NAISSANCE', 'PHOTO', 'DIPLOME'):
            AdmissionDocument.objects.create(
                profile=profile,
                type=doc_type,
                titre=f'Pièce {doc_type}',
                fichier_nom=f'{doc_type.lower()}.pdf',
            )
        return profile

    def test_completeness_requires_parent_for_minor(self):
        minor = self._create_complete_profile(
            email='mineur@gmail.com',
            birth_date=date(date.today().year - 16, 1, 15),
        )
        comp = minor.evaluate_completeness()
        self.assertFalse(comp['complete'])
        self.assertTrue(any('Responsable légal' in m for m in comp['missing']))

        minor.parent_nom_complet = 'Marie Jean'
        minor.parent_telephone = '+509 3400-1122'
        minor.save()
        self.assertTrue(minor.evaluate_completeness()['complete'])

    def test_serializer_blocks_direct_status_modification(self):
        profile = self._create_complete_profile()
        app_obj = AdmissionApplication.objects.create(
            numero_dossier='UEH-ADM-FAMV-0001',
            candidate_profile=profile,
            entity=self.famv,
            option_concours='Agronomie',
            program=self.program_famv,
            horaire_souhaite='AM',
            seq='123456',
            till='42',
            date_paiement=date.today(),
        )
        self.client.force_authenticate(user=self.doyen_famv)
        resp = self.client.patch(
            f'/api/admissions/applications/{app_obj.id}/',
            {'statut': 'VALIDE'},
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        app_obj.refresh_from_db()
        # Le statut reste protégé (lecture seule dans le sérialiseur)
        self.assertEqual(app_obj.statut, 'EN_ATTENTE')

    def test_max_three_applications_entity_uniqueness_and_consecutive_numbers(self):
        profile1 = self._create_complete_profile()
        profile2 = self._create_complete_profile(email='candidat2@gmail.com')
        self.client.force_authenticate(user=self.student_user)

        base_payload = {
            'candidate_profile': profile1.id,
            'entity': 'FAMV',
            'option_concours': 'Agronomie',
            'annee_academique': '2025-2026',
            'horaire_souhaite': 'AM',
            'banque': 'Sogebank',
            'seq': '100001',
            'till': '12',
            'date_paiement': str(date.today()),
        }
        # 1re inscription candidat 1 (FAMV) -> #31501
        r1 = self.client.post('/api/admissions/applications/', base_payload, format='json')
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r1.data['numero_dossier'], '31501')
        self.assertTrue(r1.data.get('confirmation_email_sent'))
        self.assertIn('31501', mail.outbox[-1].body)

        # Doublon dans la même entité (FAMV) refusé
        r_dup = self.client.post('/api/admissions/applications/', {**base_payload, 'seq': '100009'}, format='json')
        self.assertEqual(r_dup.status_code, status.HTTP_400_BAD_REQUEST)

        # Inscription intercalée d'un autre candidat -> plage distincte #31601
        self.client.force_authenticate(user=self.admin_user)
        r_other = self.client.post(
            '/api/admissions/applications/',
            {**base_payload, 'candidate_profile': profile2.id, 'entity': 'FAMV', 'seq': '200001'},
            format='json',
        )
        self.assertEqual(r_other.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r_other.data['numero_dossier'], '31601')

        # 2e et 3e inscriptions du candidat 1 (FLA, IERAH) -> #31502 et #31503 sans intercalation
        self.client.force_authenticate(user=self.student_user)
        r2 = self.client.post(
            '/api/admissions/applications/',
            {**base_payload, 'entity': 'FLA', 'option_concours': 'Linguistique', 'seq': '100002'},
            format='json',
        )
        self.assertEqual(r2.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r2.data['numero_dossier'], '31502')

        r3 = self.client.post(
            '/api/admissions/applications/',
            {**base_payload, 'entity': 'IERAH', 'option_concours': 'Histoire', 'seq': '100003'},
            format='json',
        )
        self.assertEqual(r3.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r3.data['numero_dossier'], '31503')

        # 4e inscription sur une 4e entité -> plafond 3 atteint
        resp_4th = self.client.post(
            '/api/admissions/applications/',
            {**base_payload, 'entity': 'FASCH', 'option_concours': 'Sociologie', 'seq': '100004'},
            format='json',
        )
        self.assertEqual(resp_4th.status_code, status.HTTP_400_BAD_REQUEST)

        # Entité fermée -> refusée
        self.famv.inscription_admission_ouverte = False
        self.famv.save()
        profile3 = self._create_complete_profile(email='autre@gmail.com')
        self.client.force_authenticate(user=self.admin_user)
        resp_closed = self.client.post(
            '/api/admissions/applications/',
            {**base_payload, 'candidate_profile': profile3.id, 'seq': '300001'},
            format='json',
        )
        self.assertEqual(resp_closed.status_code, status.HTTP_400_BAD_REQUEST)

    def test_full_workflow_room_result_and_immatriculation_without_fake_ids(self):
        # Candidat sans NIF valide -> validation OK mais immatriculation refusée
        profile_no_nif = self._create_complete_profile(email='sansnif@gmail.com', nif='', cin='0012345678')
        app_no_nif = AdmissionApplication.objects.create(
            numero_dossier='UEH-ADM-FAMV-NONIF',
            candidate_profile=profile_no_nif,
            entity=self.famv,
            option_concours='Agronomie',
            program=self.program_famv,
            horaire_souhaite='AM',
            seq='888888',
            till='11',
            date_paiement=date.today(),
        )

        self.client.force_authenticate(user=self.doyen_famv)
        r_val = self.client.post(
            f'/api/admissions/applications/{app_no_nif.id}/validate_or_reject/',
            {'decision': 'VALIDE'},
            format='json',
        )
        self.assertEqual(r_val.status_code, status.HTTP_200_OK)
        self.assertEqual(AdmissionImportRecord.objects.count(), 0)

        r_imm_fail = self.client.post(
            f'/api/admissions/applications/{app_no_nif.id}/immatriculate/',
            {},
            format='json',
        )
        self.assertEqual(r_imm_fail.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Student.objects.count(), 0)

        # Candidat avec NIF & CIN réels -> salle + notes + publication + immatriculation
        profile = self._create_complete_profile(email='valide@gmail.com', nif='123-456-789-0', cin='0012345678')
        app_ok = AdmissionApplication.objects.create(
            numero_dossier='UEH-ADM-FAMV-OK',
            candidate_profile=profile,
            entity=self.famv,
            option_concours='Agronomie',
            program=self.program_famv,
            horaire_souhaite='AM',
            seq='777777',
            till='09',
            date_paiement=date.today(),
        )
        room_pm = AdmissionRoom.objects.create(entity=self.famv, nom='Salle B1', horaire='PM', capacite=1)
        room_am = AdmissionRoom.objects.create(entity=self.famv, nom='Salle A1', horaire='AM', capacite=1)

        # Vérifie le blocage de l'incompatibilité horaire AM vs PM
        r_room_pm = self.client.post(
            f'/api/admissions/applications/{app_ok.id}/assign_room/',
            {'room_id': room_pm.id},
            format='json',
        )
        self.assertEqual(r_room_pm.status_code, status.HTTP_400_BAD_REQUEST)

        r_room_am = self.client.post(
            f'/api/admissions/applications/{app_ok.id}/assign_room/',
            {'room_id': room_am.id},
            format='json',
        )
        self.assertEqual(r_room_am.status_code, status.HTTP_200_OK)

        # Notes pondérées >= 65 => admis
        r_res = self.client.post(
            f'/api/admissions/applications/{app_ok.id}/save_result/',
            {
                'publie': True,
                'scores': [
                    {'matiere_code': 'BIO', 'matiere_libelle': 'Biologie', 'coefficient': 3, 'note_sur_100': 80},
                    {'matiere_code': 'CHIM', 'matiere_libelle': 'Chimie', 'coefficient': 2, 'note_sur_100': 70},
                ],
            },
            format='json',
        )
        self.assertEqual(r_res.status_code, status.HTTP_200_OK)
        self.assertEqual(r_res.data['moyenne_generale'], 76.0)
        self.assertTrue(r_res.data['admis'])

        self.client.post(
            f'/api/admissions/applications/{app_ok.id}/validate_or_reject/',
            {'decision': 'VALIDE'},
            format='json',
        )
        r_imm = self.client.post(
            f'/api/admissions/applications/{app_ok.id}/immatriculate/',
            {},
            format='json',
        )
        self.assertEqual(r_imm.status_code, status.HTTP_200_OK)
        self.assertEqual(Student.objects.count(), 1)
        self.assertEqual(Student.objects.first().nif, '123-456-789-0')

    def test_auditor_is_read_only(self):
        self.client.force_authenticate(user=self.auditor_user)
        resp_get = self.client.get('/api/admissions/applications/')
        self.assertEqual(resp_get.status_code, status.HTTP_200_OK)

        resp_post = self.client.post('/api/admissions/rooms/', {'entity': 'FAMV', 'nom': 'Salle X', 'horaire': 'AM', 'capacite': 30}, format='json')
        self.assertEqual(resp_post.status_code, status.HTTP_403_FORBIDDEN)

        resp_del = self.client.delete('/api/admissions/applications/NONEXISTENT/')
        self.assertEqual(resp_del.status_code, status.HTTP_403_FORBIDDEN)

    def test_delete_application_rbac_and_options_configuration(self):
        profile = self._create_complete_profile(email='del@gmail.com')
        app_obj = AdmissionApplication.objects.create(
            numero_dossier='UEH-ADM-FAMV-DEL1',
            candidate_profile=profile,
            entity=self.famv,
            option_concours='Agronomie',
            program=self.program_famv,
            horaire_souhaite='AM',
            seq='654321',
            till='05',
            date_paiement=date.today(),
        )
        # Étudiant ne peut pas supprimer
        self.client.force_authenticate(user=self.student_user)
        r_stu_del = self.client.delete(f'/api/admissions/applications/{app_obj.id}/')
        self.assertEqual(r_stu_del.status_code, status.HTTP_403_FORBIDDEN)

        # Doyen FAMV peut supprimer un dossier non immatriculé
        self.client.force_authenticate(user=self.doyen_famv)
        r_doyen_del = self.client.delete(f'/api/admissions/applications/{app_obj.id}/')
        self.assertEqual(r_doyen_del.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(AdmissionApplication.objects.filter(id=app_obj.id).exists())

        # Configuration options concours par entité
        r_opt = self.client.post(
            '/api/admissions/applications/toggle_entity_open/',
            {
                'entity_id': 'FAMV',
                'inscription_admission_ouverte': True,
                'horaires_admission': ['AM', 'PM'],
                'options_admission': ['Génie Rural', 'Production Animale'],
            },
            format='json',
        )
        self.assertEqual(r_opt.status_code, status.HTTP_200_OK)
        self.famv.refresh_from_db()
        self.assertEqual(self.famv.options_admission, ['Génie Rural', 'Production Animale'])

    def test_candidate_promotion_only_on_published_passing_result(self):
        cand_user = User.objects.create_user(
            username='cand_promote',
            email='promote.cand@gmail.com',
            password='CandPassword123!',
            nom_complet='Lina Pierre',
            first_name='Lina',
            last_name='Pierre',
            role='CANDIDAT',
            entity_id='AUCUNE',
            email_verifie=True,
            actif=True,
        )
        profile = self._create_complete_profile(email='promote.cand@gmail.com', nif='222-333-444-5', cin='0098765432')
        profile.user_id = cand_user.id
        profile.save(update_fields=['user_id'])

        app_obj = AdmissionApplication.objects.create(
            numero_dossier='UEH-ADM-FAMV-PROMO1',
            candidate_profile=profile,
            entity=self.famv,
            option_concours='Agronomie',
            program=self.program_famv,
            horaire_souhaite='AM',
            seq='990011',
            till='01',
            date_paiement=date.today(),
        )

        # Le candidat peut consulter son propre dossier et profil malgré entity_id='AUCUNE'
        self.client.force_authenticate(user=cand_user)
        r_list = self.client.get('/api/admissions/applications/')
        self.assertEqual(r_list.status_code, status.HTTP_200_OK)

        self.client.force_authenticate(user=self.doyen_famv)
        # 1. Résultat non publié => reste CANDIDAT / AUCUNE
        self.client.post(
            f'/api/admissions/applications/{app_obj.id}/save_result/',
            {'publie': False, 'scores': [{'matiere_code': 'BIO', 'matiere_libelle': 'Biologie', 'coefficient': 1, 'note_sur_100': 82}]},
            format='json',
        )
        cand_user.refresh_from_db()
        self.assertEqual(cand_user.role, 'CANDIDAT')
        self.assertEqual(cand_user.entity_id, 'AUCUNE')

        # 2. Résultat publié mais échoué => reste CANDIDAT / AUCUNE
        self.client.post(
            f'/api/admissions/applications/{app_obj.id}/save_result/',
            {'publie': True, 'scores': [{'matiere_code': 'BIO', 'matiere_libelle': 'Biologie', 'coefficient': 1, 'note_sur_100': 50}]},
            format='json',
        )
        cand_user.refresh_from_db()
        self.assertEqual(cand_user.role, 'CANDIDAT')
        self.assertEqual(cand_user.entity_id, 'AUCUNE')

        # 3. Résultat publié ET admis => promu ETUDIANT et rattaché à l'entité
        self.client.post(
            f'/api/admissions/applications/{app_obj.id}/save_result/',
            {'publie': True, 'scores': [{'matiere_code': 'BIO', 'matiere_libelle': 'Biologie', 'coefficient': 1, 'note_sur_100': 78}]},
            format='json',
        )
        cand_user.refresh_from_db()
        self.assertEqual(cand_user.role, 'ETUDIANT')
        self.assertEqual(cand_user.entity_id, 'FAMV')
        self.assertEqual(cand_user.admitted_entities, ['FAMV'])

    def test_global_identity_blocks_immatriculation_until_active_track_closed(self):
        inaghei = EntityConfig.objects.create(
            id='INAGHEI',
            sigle='INAGHEI',
            nom_complet="Institut National d'Administration, de Gestion et des Hautes Études Internationales",
            email='inaghei@ueh.edu.ht',
            doyen='Dr. Charles',
            registraire_entite='Mme Joseph',
            inscription_admission_ouverte=True,
            horaires_admission=['AM', 'PM'],
        )
        program_fasch = Program.objects.create(
            id='PRG-FASCH-SOC',
            entity=self.fasch,
            code='SOC-L1',
            nom='Sociologie',
            niveau='Propédeutique',
            systeme='CREDIT',
        )
        program_inaghei = Program.objects.create(
            id='PRG-INAGHEI-GES',
            entity=inaghei,
            code='GES-L1',
            nom='Sciences de la Gestion',
            niveau='Propédeutique',
            systeme='CREDIT',
        )
        profile = self._create_complete_profile(
            email='parcours.global@gmail.com',
            nif='444-555-666-7',
            cin='0044556677',
        )
        self.client.force_authenticate(user=self.admin_user)

        # Campagne 2025-2026 : FASCH, FLA, IERAH (3 choix)
        r_fasch = self.client.post(
            '/api/admissions/applications/',
            {
                'candidate_profile': profile.id,
                'entity': 'FASCH',
                'option_concours': 'Sociologie',
                'program': program_fasch.id,
                'annee_academique': '2025-2026',
                'horaire_souhaite': 'AM',
                'banque': 'Sogebank',
                'seq': '510001',
                'till': '10',
                'date_paiement': str(date.today()),
            },
            format='json',
        )
        self.assertEqual(r_fasch.status_code, status.HTTP_201_CREATED)
        app_fasch_id = r_fasch.data['id']

        r_val_fasch = self.client.post(
            f'/api/admissions/applications/{app_fasch_id}/validate_or_reject/',
            {'decision': 'VALIDE'},
            format='json',
        )
        self.assertEqual(r_val_fasch.status_code, status.HTTP_200_OK)

        r_imm_fasch = self.client.post(
            f'/api/admissions/applications/{app_fasch_id}/immatriculate/',
            {},
            format='json',
        )
        self.assertEqual(r_imm_fasch.status_code, status.HTTP_200_OK)
        fasch_student_id = r_imm_fasch.data['student_id']

        # Campagne suivante 2026-2027 : nouvelle candidature INAGHEI autorisée dans l'historique
        r_inaghei = self.client.post(
            '/api/admissions/applications/',
            {
                'candidate_profile': profile.id,
                'entity': 'INAGHEI',
                'option_concours': 'Sciences de la Gestion',
                'program': program_inaghei.id,
                'annee_academique': '2026-2027',
                'horaire_souhaite': 'AM',
                'banque': 'Sogebank',
                'seq': '610001',
                'till': '15',
                'date_paiement': str(date.today()),
            },
            format='json',
        )
        self.assertEqual(r_inaghei.status_code, status.HTTP_201_CREATED)
        app_inaghei_id = r_inaghei.data['id']

        # Tant que FASCH est actif, l'examen/validation et l'immatriculation à INAGHEI sont bloqués
        r_val_blocked = self.client.post(
            f'/api/admissions/applications/{app_inaghei_id}/validate_or_reject/',
            {'decision': 'VALIDE'},
            format='json',
        )
        self.assertEqual(r_val_blocked.status_code, status.HTTP_409_CONFLICT)

        # Clôture du parcours FASCH -> débloque examen et immatriculation INAGHEI
        r_close = self.client.post(
            f'/api/etudiants/students/{fasch_student_id}/update_status/',
            {'statut': 'DOSSIER_FERME', 'motif': 'Clôture réglementaire UEH'},
            format='json',
        )
        self.assertEqual(r_close.status_code, status.HTTP_200_OK)

        r_val_ok = self.client.post(
            f'/api/admissions/applications/{app_inaghei_id}/validate_or_reject/',
            {'decision': 'VALIDE'},
            format='json',
        )
        self.assertEqual(r_val_ok.status_code, status.HTTP_200_OK)

        r_imm_ok = self.client.post(
            f'/api/admissions/applications/{app_inaghei_id}/immatriculate/',
            {},
            format='json',
        )
        self.assertEqual(r_imm_ok.status_code, status.HTTP_200_OK)
        self.assertEqual(Student.objects.count(), 2)
        self.assertEqual(AdmissionApplication.objects.filter(candidate_profile=profile).count(), 2)

    def test_same_campaign_multi_entity_immatriculation_and_cross_campaign_blocking(self):
        inaghei = EntityConfig.objects.create(
            id='INAGHEI',
            sigle='INAGHEI',
            nom_complet="Institut National d'Administration, de Gestion et des Hautes Études Internationales",
            email='inaghei@ueh.edu.ht',
            doyen='Dr. Charles',
            registraire_entite='Mme Joseph',
            inscription_admission_ouverte=True,
            horaires_admission=['AM', 'PM'],
        )
        program_fla = Program.objects.create(
            id='PRG-FLA-LING',
            entity=self.fla,
            departement='Linguistique',
            code='LING-L1',
            nom='Linguistique',
            type='PROPEDEUTIQUE',
            niveau='Propédeutique',
        )
        program_fasch = Program.objects.create(
            id='PRG-FASCH-SOC2',
            entity=self.fasch,
            departement='Sociologie',
            code='SOC-L1',
            nom='Sociologie',
            type='PROPEDEUTIQUE',
            niveau='Propédeutique',
        )
        program_inaghei = Program.objects.create(
            id='PRG-INAGHEI-GES2',
            entity=inaghei,
            departement='Gestion',
            code='GES-L1',
            nom='Sciences de la Gestion',
            type='PROPEDEUTIQUE',
            niveau='Propédeutique',
        )
        profile = self._create_complete_profile(
            email='multi.entite@gmail.com',
            nif='777-888-999-1',
            cin='0077889911',
        )
        self.client.force_authenticate(user=self.admin_user)

        # 1. Même campagne 2025-2026 : dépôt + validation + immatriculation dans FAMV, FLA et FASCH
        created_students = []
        for idx, (ent_code, opt, prg_id) in enumerate([
            ('FAMV', 'Agronomie', self.program_famv.id),
            ('FLA', 'Linguistique', program_fla.id),
            ('FASCH', 'Sociologie', program_fasch.id),
        ]):
            r_app = self.client.post(
                '/api/admissions/applications/',
                {
                    'candidate_profile': profile.id,
                    'entity': ent_code,
                    'option_concours': opt,
                    'program': prg_id,
                    'annee_academique': '2025-2026',
                    'horaire_souhaite': 'AM',
                    'banque': 'Sogebank',
                    'seq': f'71000{idx + 1}',
                    'till': '22',
                    'date_paiement': str(date.today()),
                },
                format='json',
            )
            self.assertEqual(r_app.status_code, status.HTTP_201_CREATED)
            app_id = r_app.data['id']

            r_res = self.client.post(
                f'/api/admissions/applications/{app_id}/save_result/',
                {
                    'publie': True,
                    'scores': [{'matiere_code': 'EP1', 'matiere_libelle': 'Épreuve 1', 'coefficient': 1, 'note_sur_100': 80}],
                },
                format='json',
            )
            self.assertEqual(r_res.status_code, status.HTTP_200_OK)

            r_val = self.client.post(
                f'/api/admissions/applications/{app_id}/validate_or_reject/',
                {'decision': 'VALIDE'},
                format='json',
            )
            self.assertEqual(r_val.status_code, status.HTTP_200_OK)

            r_imm = self.client.post(
                f'/api/admissions/applications/{app_id}/immatriculate/',
                {},
                format='json',
            )
            self.assertEqual(r_imm.status_code, status.HTTP_200_OK)
            self.assertIn(f'UEH-2025-{ent_code}-', r_imm.data['code_etudiant'])
            created_students.append(r_imm.data['student_id'])

        # Vérifie que les 3 dossiers appartiennent bien à la même personne (même NIF/CIN)
        self.assertEqual(Student.objects.filter(nif='777-888-999-1', cin='0077889911').count(), 3)
        self.assertEqual(len({Student.objects.get(pk=sid).code_etudiant for sid in created_students}), 3)

        # 2. Campagne suivante 2026-2027 : bloquée tant qu'au moins un parcours 2025-2026 est actif
        r_inaghei = self.client.post(
            '/api/admissions/applications/',
            {
                'candidate_profile': profile.id,
                'entity': 'INAGHEI',
                'option_concours': 'Sciences de la Gestion',
                'program': program_inaghei.id,
                'annee_academique': '2026-2027',
                'horaire_souhaite': 'AM',
                'banque': 'Sogebank',
                'seq': '810001',
                'till': '25',
                'date_paiement': str(date.today()),
            },
            format='json',
        )
        self.assertEqual(r_inaghei.status_code, status.HTTP_201_CREATED)
        app_inaghei_id = r_inaghei.data['id']

        r_val_blocked = self.client.post(
            f'/api/admissions/applications/{app_inaghei_id}/validate_or_reject/',
            {'decision': 'VALIDE'},
            format='json',
        )
        self.assertEqual(r_val_blocked.status_code, status.HTTP_409_CONFLICT)

        # Clôture de 2 parcours sur 3 -> toujours bloqué tant que le 3e reste actif
        for sid in created_students[:2]:
            r_c = self.client.post(
                f'/api/etudiants/students/{sid}/update_status/',
                {'statut': 'DOSSIER_FERME', 'motif': 'Clôture entité'},
                format='json',
            )
            self.assertEqual(r_c.status_code, status.HTTP_200_OK)

        r_still_blocked = self.client.post(
            f'/api/admissions/applications/{app_inaghei_id}/validate_or_reject/',
            {'decision': 'VALIDE'},
            format='json',
        )
        self.assertEqual(r_still_blocked.status_code, status.HTTP_409_CONFLICT)

        # Clôture du 3e parcours -> déblocage effectif pour 2026-2027 INAGHEI
        r_c3 = self.client.post(
            f'/api/etudiants/students/{created_students[2]}/update_status/',
            {'statut': 'DOSSIER_FERME', 'motif': 'Clôture finale'},
            format='json',
        )
        self.assertEqual(r_c3.status_code, status.HTTP_200_OK)

        r_val_ok = self.client.post(
            f'/api/admissions/applications/{app_inaghei_id}/validate_or_reject/',
            {'decision': 'VALIDE'},
            format='json',
        )
        self.assertEqual(r_val_ok.status_code, status.HTTP_200_OK)

        r_imm_ok = self.client.post(
            f'/api/admissions/applications/{app_inaghei_id}/immatriculate/',
            {},
            format='json',
        )
        self.assertEqual(r_imm_ok.status_code, status.HTTP_200_OK)
        self.assertIn('UEH-2026-INAGHEI-', r_imm_ok.data['code_etudiant'])
        self.assertEqual(Student.objects.filter(nif='777-888-999-1').count(), 4)

        # 3. Même après clôture de FAMV (2025-2026), une seconde immatriculation à FAMV sur la même campagne 2025-2026 est bloquée
        r_dup_same_ent_same_camp = self.client.post(
            '/api/etudiants/students/',
            {
                'id': 'STU-DUP-FAMV-2025',
                'code_etudiant': 'UEH-2025-FAMV-99999',
                'nif': '777-888-999-1',
                'cin': '0077889911',
                'nom': 'Jean',
                'prenom': 'Marc',
                'sexe': 'M',
                'date_naissance': '2003-05-10',
                'lieu_naissance': 'Port-au-Prince',
                'email': 'multi.entite@gmail.com',
                'telephone': '+509 3710-2211',
                'adresse': 'Delmas 33',
                'entity': 'FAMV',
                'program': self.program_famv.id,
                'niveau_actuel': '1ère année / Propédeutique',
                'promotion': 'Promo 2025',
                'campagne_admission': '2025-2026',
                'statut': 'DOSSIER_OUVERT',
                'date_entree': str(date.today()),
            },
            format='json',
        )
        self.assertEqual(r_dup_same_ent_same_camp.status_code, status.HTTP_409_CONFLICT)

    def test_preparatory_grade_carryover_on_readmission(self):
        prop_program = Program.objects.create(
            id='PRG-FAMV-PROP-TEST',
            entity=self.famv,
            departement='Sciences de Base',
            code='FAMV-PROP-T',
            nom='Propédeutique Agronomie',
            type='PROPEDEUTIQUE',
            niveau='Propédeutique 1ère année',
            duree_annees=1,
            credits_total_requis=30,
        )
        period_2025 = AcademicPeriod.objects.create(
            id='PER-FAMV-2025-T',
            entity=self.famv,
            annee_academique='2025-2026',
            code='Q1-2526-T',
            nom='1er Quadrimestre 2025-2026',
            type='QUADRIMESTRE',
            date_debut=date(2025, 10, 6),
            date_fin=date(2026, 2, 20),
            statut='CLOTUREE',
        )
        period_2026 = AcademicPeriod.objects.create(
            id='PER-FAMV-2026-T',
            entity=self.famv,
            annee_academique='2026-2027',
            code='Q1-2627-T',
            nom='1er Quadrimestre 2026-2027',
            type='QUADRIMESTRE',
            date_debut=date(2026, 10, 5),
            date_fin=date(2027, 2, 19),
            statut='EN_COURS',
        )
        crs_bot = Course.objects.create(
            id='CRS-FAMV-BOT-T',
            entity=self.famv,
            program=prop_program,
            code='AGR-101',
            titre='Botanique Générale',
            type='OBLIGATOIRE',
            credits=4,
            coefficient=3,
            niveau='Propédeutique 1ère année',
        )
        crs_chim = Course.objects.create(
            id='CRS-FAMV-CHIM-T',
            entity=self.famv,
            program=prop_program,
            code='AGR-102',
            titre='Chimie des Sols',
            type='OBLIGATOIRE',
            credits=4,
            coefficient=3,
            niveau='Propédeutique 1ère année',
        )
        crs_math = Course.objects.create(
            id='CRS-FAMV-MATH-T',
            entity=self.famv,
            program=prop_program,
            code='AGR-103',
            titre='Mathématiques Agronomiques',
            type='OBLIGATOIRE',
            credits=3,
            coefficient=2,
            niveau='Propédeutique 1ère année',
        )
        profile = self._create_complete_profile(
            email='report.prop@gmail.com',
            nif='888-999-111-2',
            cin='0088991112',
        )
        self.client.force_authenticate(user=self.admin_user)

        # 1. Année 2025-2026 : immatriculation en Propédeutique
        r_app1 = self.client.post(
            '/api/admissions/applications/',
            {
                'candidate_profile': profile.id,
                'entity': 'FAMV',
                'option_concours': 'Agronomie',
                'program': prop_program.id,
                'annee_academique': '2025-2026',
                'horaire_souhaite': 'AM',
                'banque': 'Sogebank',
                'seq': '910001',
                'till': '01',
                'date_paiement': str(date.today()),
            },
            format='json',
        )
        self.assertEqual(r_app1.status_code, status.HTTP_201_CREATED)
        app1_id = r_app1.data['id']
        self.client.post(f'/api/admissions/applications/{app1_id}/validate_or_reject/', {'decision': 'VALIDE'}, format='json')
        r_imm1 = self.client.post(f'/api/admissions/applications/{app1_id}/immatriculate/', {}, format='json')
        self.assertEqual(r_imm1.status_code, status.HTTP_200_OK)
        stu1_id = r_imm1.data['student_id']
        stu1 = Student.objects.get(pk=stu1_id)

        # L'étudiant réussit AGR-101 (78) et AGR-102 (70), mais échoue AGR-103 (42)
        GradeRecord.objects.create(
            id='GRD-T-BOT',
            student=stu1,
            course=crs_bot,
            entity=self.famv,
            program=prop_program,
            period=period_2025,
            note_intra=76,
            note_final=80,
            statut_publication='PUBLIE',
            saisi_par='Prof Test',
        )
        GradeRecord.objects.create(
            id='GRD-T-CHIM',
            student=stu1,
            course=crs_chim,
            entity=self.famv,
            program=prop_program,
            period=period_2025,
            note_intra=70,
            note_final=70,
            statut_publication='PUBLIE',
            saisi_par='Prof Test',
        )
        GradeRecord.objects.create(
            id='GRD-T-MATH',
            student=stu1,
            course=crs_math,
            entity=self.famv,
            program=prop_program,
            period=period_2025,
            note_intra=40,
            note_final=43,
            statut_publication='PUBLIE',
            saisi_par='Prof Test',
        )

        # Clôture de l'année propédeutique non validée
        r_close = self.client.post(
            f'/api/etudiants/students/{stu1_id}/update_status/',
            {'statut': 'DOSSIER_FERME', 'motif': 'Année propédeutique non validée'},
            format='json',
        )
        self.assertEqual(r_close.status_code, status.HTTP_200_OK)

        # 2. Année 2026-2027 : repasse le concours d'admission, réussit et est réimmatriculé
        r_app2 = self.client.post(
            '/api/admissions/applications/',
            {
                'candidate_profile': profile.id,
                'entity': 'FAMV',
                'option_concours': 'Agronomie',
                'program': prop_program.id,
                'annee_academique': '2026-2027',
                'horaire_souhaite': 'AM',
                'banque': 'Sogebank',
                'seq': '920001',
                'till': '02',
                'date_paiement': str(date.today()),
            },
            format='json',
        )
        self.assertEqual(r_app2.status_code, status.HTTP_201_CREATED)
        app2_id = r_app2.data['id']
        self.client.post(
            f'/api/admissions/applications/{app2_id}/save_result/',
            {'publie': True, 'scores': [{'matiere_code': 'BIO', 'matiere_libelle': 'Biologie', 'coefficient': 1, 'note_sur_100': 81}]},
            format='json',
        )
        self.client.post(f'/api/admissions/applications/{app2_id}/validate_or_reject/', {'decision': 'VALIDE'}, format='json')
        r_imm2 = self.client.post(f'/api/admissions/applications/{app2_id}/immatriculate/', {}, format='json')
        self.assertEqual(r_imm2.status_code, status.HTTP_200_OK)
        self.assertEqual(r_imm2.data['carried_over_count'], 2)

        stu2_id = r_imm2.data['student_id']
        carried_grades = GradeRecord.objects.filter(student_id=stu2_id, note_reportee=True).order_by('course__code')
        self.assertEqual(carried_grades.count(), 2)
        self.assertEqual([g.course.code for g in carried_grades], ['AGR-101', 'AGR-102'])
        self.assertEqual(carried_grades[0].period_id, period_2026.id)
        self.assertEqual(carried_grades[0].reporte_depuis_code, stu1.code_etudiant)
        self.assertFalse(GradeRecord.objects.filter(student_id=stu2_id, course=crs_math).exists())
