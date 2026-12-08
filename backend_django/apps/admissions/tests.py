"""Tests unitaires et d'intégration API DRF pour le module Concours & Admissions UEH."""
from datetime import date
from django.contrib.auth import get_user_model
from django.core import mail
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from apps.cours.models import Program
from apps.entites.models import EntityConfig
from apps.etudiants.models import AdmissionImportRecord, Student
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
            code='AGRO-L1',
            nom='Agronomie',
            niveau='Propédeutique',
            systeme='COHORTE',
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

        # 2. Résultat publié mais ajourné => reste CANDIDAT / AUCUNE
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


