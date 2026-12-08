"""Envoi sécurisé des courriels d'invitation et de création de mot de passe GP7 Web."""
from urllib.parse import urlencode

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.utils import timezone
from django.utils.html import escape

from .models import UserAccount, UserInvitation


def build_activation_link(raw_token: str) -> str:
    base = (getattr(settings, 'FRONTEND_BASE_URL', '') or 'http://localhost:3000').rstrip('/')
    query = urlencode({'invite': raw_token})
    return f'{base}/?{query}'


def send_invitation_email(invitation: UserInvitation, raw_token: str) -> tuple[bool, str]:
    """Envoie le courriel d'invitation contenant le lien unique de création de mot de passe."""
    activation_url = build_activation_link(raw_token)
    role_label = dict(UserAccount.ROLE_CHOICES).get(invitation.role, invitation.role)
    entity_label = 'Direction du Bureau du Registraire (DReg)' if invitation.entity_id == 'DREG' else invitation.entity_id
    recipient_name = invitation.nom_complet.strip() or invitation.email.split('@')[0]
    fonction_line = (
        f'{role_label} — {invitation.titre_poste.strip()}'
        if invitation.titre_poste.strip()
        else role_label
    )
    expires_local = timezone.localtime(invitation.expires_at).strftime('%d/%m/%Y à %H:%M')
    inviter = invitation.invited_by_name.strip() or 'Administration GP7 Web (UEH)'

    subject = f'GP7 Web UEH — Invitation et activation de votre compte ({role_label})'

    text_body = (
        f'Bonjour {recipient_name},\n\n'
        f'Vous avez été invité(e) par {inviter} à rejoindre la plateforme académique GP7 Web '
        f"de l'Université d'État d'Haïti (UEH).\n\n"
        f'• Courriel de connexion : {invitation.email}\n'
        f'• Fonction attribuée : {fonction_line}\n'
        f'• Entité / Périmètre : {entity_label}\n\n'
        'Pour activer votre accès et créer votre mot de passe personnel quand vous le souhaitez, '
        'cliquez sur le lien sécurisé ci-dessous :\n'
        f'{activation_url}\n\n'
        f'Ce lien personnel et à usage unique demeure valide jusqu’au {expires_local}.\n'
        "Si vous n'attendiez pas cette invitation, vous pouvez ignorer ce message.\n\n"
        "— Direction du Bureau du Registraire (DReg) · Université d'État d'Haïti"
    )

    safe_name = escape(recipient_name)
    safe_inviter = escape(inviter)
    safe_email = escape(invitation.email)
    safe_fonction = escape(fonction_line)
    safe_entity = escape(entity_label)
    safe_url = escape(activation_url)
    safe_expires = escape(expires_local)

    html_body = f"""<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background-color:#F6F8FB;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E3E8EF;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="background:#14307A;padding:20px 24px;color:#FFFFFF;">
        <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#F3D37A;font-weight:700;">Université d'État d'Haïti · DReg</div>
        <div style="font-size:20px;font-weight:700;margin-top:4px;">Invitation à GP7 Web</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;font-size:14px;line-height:1.6;color:#334155;">
        <p style="margin-top:0;">Bonjour <strong>{safe_name}</strong>,</p>
        <p><strong>{safe_inviter}</strong> vous invite à activer votre compte sur la plateforme académique unifiée <strong>GP7 Web</strong>.</p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8FAFC;border:1px solid #E3E8EF;border-radius:8px;margin:16px 0;">
          <tr><td style="padding:12px 16px;font-size:13px;">
            <div><strong>Courriel :</strong> {safe_email}</div>
            <div style="margin-top:4px;"><strong>Fonction :</strong> {safe_fonction}</div>
            <div style="margin-top:4px;"><strong>Entité :</strong> {safe_entity}</div>
          </td></tr>
        </table>
        <p>Cliquez sur le bouton ci-dessous à l’heure qui vous convient pour choisir votre mot de passe personnel et ouvrir votre session :</p>
        <p style="margin:22px 0;text-align:center;">
          <a href="{safe_url}" style="display:inline-block;background:#14307A;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:8px;">
            Créer mon mot de passe et accéder
          </a>
        </p>
        <p style="font-size:12px;color:#64748B;">
          Si le bouton ne s’ouvre pas, copiez et collez ce lien dans votre navigateur :<br />
          <span style="word-break:break-all;color:#14307A;">{safe_url}</span>
        </p>
        <p style="font-size:12px;color:#64748B;margin-bottom:0;">
          Lien à usage unique valide jusqu’au <strong>{safe_expires}</strong>.
        </p>
      </td>
    </tr>
  </table>
</body>
</html>"""

    try:
        msg = EmailMultiAlternatives(
            subject=subject,
            body=text_body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[invitation.email],
        )
        msg.attach_alternative(html_body, 'text/html')
        msg.send(fail_silently=False)
        return True, ''
    except Exception as exc:  # pragma: no cover - dépend de la config SMTP externe
        return False, str(exc)[:250]
