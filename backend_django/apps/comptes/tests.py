"""Tests API DRF pour le flux d'invitation individuelle et groupée et la création de mot de passe."""
from datetime import timedelta
from urllib.parse import parse_qs, urlparse

from django.contrib.auth import get_user_model
from django.core import mail
from django.test import override_settings
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.comptes.models import UserInvitation

User = get_user_model()


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class UserInvitationAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            username='admin_ueh',
            email='admin@ueh.edu.ht',
            password='AdminPassword123!',
            nom_complet='Administrateur UEH',
        )
        self.secretariat_ierah = User.objects.create_user(
            username='sec_ierah',
            email='sec.ierah@ueh.edu.ht',
            password='SecPassword123!',
            nom_complet='Secrétariat IERAH',
            role='SECRETARIAT',
            entity_id='IERAH',
        )

    def _extract_token(self, activation_link: str) -> str:
        query = urlparse(activation_link).query
        return parse_qs(query)['invite'][0]

    def test_single_invitation_sends_email_and_allows_password_creation(self):
        self.client.force_authenticate(user=self.admin)
        resp = self.client.post(
            '/api/auth/invitations/',
            {
                'email': 'prof.nouveau@ueh.edu.ht',
                'role': 'PROFESSEUR',
                'entity_id': 'IERAH',
                'nom_complet': 'Prof. Jean-Luc Jean',
                'titre_poste': 'Enseignant Histoire',
            },
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn('prof.nouveau@ueh.edu.ht', mail.outbox[0].to)

        token = self._extract_token(resp.data['activation_link'])
        self.client.force_authenticate(user=None)

        verify_resp = self.client.get(f'/api/auth/invitations/verify/?token={token}')
        self.assertEqual(verify_resp.status_code, status.HTTP_200_OK)
        self.assertTrue(verify_resp.data['valid'])
        self.assertEqual(verify_resp.data['invitation']['role'], 'PROFESSEUR')
        self.assertEqual(verify_resp.data['invitation']['entity_id'], 'IERAH')

        accept_resp = self.client.post(
            '/api/auth/invitations/accept/',
            {'token': token, 'new_password': 'MonMotDePasse2026!'},
            format='json',
        )
        self.assertEqual(accept_resp.status_code, status.HTTP_200_OK)
        self.assertIn('access', accept_resp.data)

        # Le lien est à usage unique : une deuxième tentative doit être refusée
        reuse_resp = self.client.post(
            '/api/auth/invitations/accept/',
            {'token': token, 'new_password': 'AutrePassword2026!'},
            format='json',
        )
        self.assertEqual(reuse_resp.status_code, status.HTTP_410_GONE)

        # L'utilisateur peut se connecter avec le mot de passe choisi
        login_resp = self.client.post(
            '/api/auth/login/',
            {'identifier': 'prof.nouveau@ueh.edu.ht', 'password': 'MonMotDePasse2026!'},
            format='json',
        )
        self.assertEqual(login_resp.status_code, status.HTTP_200_OK)
        self.assertIn('access', login_resp.data)

    def test_bulk_invitation_and_rbac_isolation(self):
        self.client.force_authenticate(user=self.secretariat_ierah)
        resp = self.client.post(
            '/api/auth/invitations/bulk/',
            {
                'invitations': [
                    {
                        'email': 'etu1.ierah@ueh.edu.ht',
                        'role': 'ETUDIANT',
                        'entity_id': 'IERAH',
                    },
                    {
                        'email': 'pirate@ueh.edu.ht',
                        'role': 'ADMIN',
                        'entity_id': 'DREG',
                    },
                ]
            },
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp.data['sent_count'], 1)
        self.assertEqual(resp.data['error_count'], 1)
        self.assertEqual(len(mail.outbox), 1)

    def test_expired_and_revoked_tokens_rejected(self):
        self.client.force_authenticate(user=self.admin)
        resp = self.client.post(
            '/api/auth/invitations/',
            {
                'email': 'expire.test@ueh.edu.ht',
                'role': 'SECRETARIAT',
                'entity_id': 'FAMV',
            },
            format='json',
        )
        inv_id = resp.data['invitation']['id']
        token = self._extract_token(resp.data['activation_link'])

        UserInvitation.objects.filter(id=inv_id).update(
            expires_at=timezone.now() - timedelta(hours=1)
        )
        self.client.force_authenticate(user=None)
        verify_exp = self.client.get(f'/api/auth/invitations/verify/?token={token}')
        self.assertEqual(verify_exp.status_code, status.HTTP_410_GONE)

        # Renvoi génère un nouveau lien actif puis révocation le bloque
        self.client.force_authenticate(user=self.admin)
        resend_resp = self.client.post(f'/api/auth/invitations/{inv_id}/resend/')
        self.assertEqual(resend_resp.status_code, status.HTTP_200_OK)
        new_token = self._extract_token(resend_resp.data['activation_link'])

        revoke_resp = self.client.post(f'/api/auth/invitations/{inv_id}/revoke/')
        self.assertEqual(revoke_resp.status_code, status.HTTP_200_OK)

        self.client.force_authenticate(user=None)
        verify_rev = self.client.get(f'/api/auth/invitations/verify/?token={new_token}')
        self.assertEqual(verify_rev.status_code, status.HTTP_410_GONE)
