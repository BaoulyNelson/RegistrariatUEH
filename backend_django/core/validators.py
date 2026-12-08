"""Validateurs métier Haïti / UEH (NIF, CIN, téléphone, âge, notes)."""
import re
from django.core.exceptions import ValidationError


NIF_REGEX = re.compile(r'^\d{3}-\d{3}-\d{3}-\d$')
CIN_REGEX = re.compile(r'^\d{10}$')
PHONE_HT_REGEX = re.compile(r'^(\+509\s?)?[2345]\d{3}[-\s]?\d{4}$')


def validate_haiti_nif(value: str) -> None:
    digits = re.sub(r'\D', '', value or '')
    if len(digits) != 10:
        raise ValidationError('Le NIF haïtien doit contenir exactement 10 chiffres (format 000-000-000-0).')


def validate_haiti_cin(value: str) -> None:
    digits = re.sub(r'\D', '', value or '')
    if len(digits) != 10:
        raise ValidationError('Le CIN (Carte d’Identification Nationale) doit contenir 10 chiffres.')


def validate_haiti_phone(value: str) -> None:
    if value and not PHONE_HT_REGEX.match(value.strip()):
        raise ValidationError('Format téléphone haïtien invalide (ex. +509 3710-2410).')


def validate_grade_score(value: float) -> None:
    if value < 0 or value > 100:
        raise ValidationError('La note doit être comprise entre 0 et 100.')
