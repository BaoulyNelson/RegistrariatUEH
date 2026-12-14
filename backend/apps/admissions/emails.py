"""Envoi sécurisé des courriels de confirmation de candidature GP7 Web — Admission UEH."""
from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.utils.html import escape

from .models import AdmissionApplication


def send_admission_confirmation_email(application: AdmissionApplication) -> tuple[bool, str]:
    """Envoie un courriel de confirmation au candidat avec son numéro de dossier à conserver."""
    profile = application.candidate_profile
    recipient_email = (profile.email or '').strip()
    if not recipient_email:
        return False, 'Adresse courriel candidat manquante.'

    full_name = f'{profile.prenom} {profile.nom}'.strip() or recipient_email.split('@')[0]
    entity_sigle = application.entity.sigle if application.entity else application.entity_id
    entity_name = application.entity.nom_complet if application.entity else entity_sigle
    numero_dossier = application.numero_dossier
    option_nom = application.option_concours
    horaire = 'Matin (AM)' if application.horaire_souhaite == 'AM' else 'Après-midi (PM)'
    date_paiement = str(application.date_paiement)

    subject = f'UEH Admission — Confirmation de votre candidature (#{numero_dossier})'

    text_body = (
        f'Bonjour {full_name},\n\n'
        'Votre dossier de candidature au concours d’admission de l’Université d’État d’Haïti (UEH) '
        'a bien été soumis dans GP7 Web.\n\n'
        f'• Numéro de dossier à conserver : {numero_dossier}\n'
        f'• Entité choisie : {entity_sigle} — {entity_name}\n'
        f'• Programme / Option : {option_nom}\n'
        f'• Vacation : {horaire}\n'
        f'• Référence paiement (SEQ / TILL) : {application.seq} / {application.till} ({date_paiement})\n\n'
        'Prochaines étapes :\n'
        '1. Imprimez et conservez votre fiche de préinscription depuis le module Admissions.\n'
        '2. Surveillez régulièrement votre boîte de réception (et vos spams) pour la validation de votre dossier, '
        'l’affectation de votre salle d’examen et la publication des résultats.\n\n'
        "— Direction du Bureau du Registraire (DReg) · Université d'État d'Haïti"
    )

    safe_name = escape(full_name)
    safe_numero = escape(numero_dossier)
    safe_entity = escape(f'{entity_sigle} — {entity_name}')
    safe_option = escape(option_nom)
    safe_horaire = escape(horaire)
    safe_seq = escape(application.seq)
    safe_till = escape(application.till)
    safe_date = escape(date_paiement)

    html_body = f"""<!DOCTYPE html>
<html lang="fr">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background-color:#F6F8FB;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E3E8EF;border-radius:12px;overflow:hidden;">
    <tr>
      <td style="background:#14307A;padding:20px 24px;color:#FFFFFF;">
        <div style="font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#F3D37A;font-weight:700;">Université d'État d'Haïti · Concours d'Admission</div>
        <div style="font-size:20px;font-weight:700;margin-top:4px;">Confirmation de candidature</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;font-size:14px;line-height:1.6;color:#334155;">
        <p style="margin-top:0;">Bonjour <strong>{safe_name}</strong>,</p>
        <p>Votre dossier de candidature a bien été enregistré dans le portail unifié <strong>GP7 Web</strong>.</p>
        <div style="background:#EEF4FF;border:1px solid #C7D7FE;border-radius:10px;padding:16px;text-align:center;margin:18px 0;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#475569;font-weight:700;">Numéro de dossier à conserver</div>
          <div style="font-size:24px;font-weight:800;color:#14307A;margin-top:4px;font-family:monospace;">#{safe_numero}</div>
        </div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F8FAFC;border:1px solid #E3E8EF;border-radius:8px;margin:16px 0;">
          <tr><td style="padding:12px 16px;font-size:13px;">
            <div><strong>Entité :</strong> {safe_entity}</div>
            <div style="margin-top:4px;"><strong>Option / Programme :</strong> {safe_option}</div>
            <div style="margin-top:4px;"><strong>Vacation :</strong> {safe_horaire}</div>
            <div style="margin-top:4px;"><strong>Paiement (SEQ / TILL) :</strong> {safe_seq} / {safe_till} · {safe_date}</div>
          </td></tr>
        </table>
        <p style="font-size:13px;color:#334155;">
          <strong>Conseils pratiques :</strong> imprimez et conservez votre fiche de préinscription, puis connectez-vous régulièrement à GP7 Web pour suivre la validation du dossier, votre salle d'examen et les résultats publiés.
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
            to=[recipient_email],
        )
        msg.attach_alternative(html_body, 'text/html')
        msg.send(fail_silently=False)
        return True, ''
    except Exception as exc:  # pragma: no cover
        return False, str(exc)[:250]
