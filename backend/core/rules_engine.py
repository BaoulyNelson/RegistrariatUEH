"""Moteur de règles académiques GP7 Web (Cohorte & Crédit dynamiques, Notes 1 à 8)."""
from typing import Any


def compute_gpa_from_score(score: float) -> float:
    if score >= 90:
        return 4.0
    if score >= 85:
        return 3.8
    if score >= 80:
        return 3.5
    if score >= 75:
        return 3.2
    if score >= 70:
        return 2.8
    if score >= 65:
        return 2.4
    if score >= 60:
        return 2.0
    if score >= 55:
        return 1.5
    if score >= 50:
        return 1.0
    return 0.0


def compute_mention(moyenne: float, config) -> str:
    for rule in config.mentions or []:
        if rule.get('minScore', 0) <= moyenne <= rule.get('maxScore', 100):
            return rule.get('label', 'Passable')
    if moyenne >= config.seuil_succes:
        return 'Passable'
    return 'Ajourné'


def can_student_register_pedagogically(student) -> dict[str, Any]:
    reasons: list[str] = []
    if student.statut in ('DOSSIER_FERME', 'ABANDON'):
        reasons.append(f'Le dossier est actuellement au statut « {student.statut} ».')
    if not student.verification_dossier_effectuee:
        reasons.append("La vérification préalable du dossier (Note 3) n'a pas encore été confirmée.")
    if not student.conditions_passage_remplies:
        reasons.append('Les conditions académiques de passage ne sont pas remplies (Note 1).')
    if not student.frais_acquittes:
        reasons.append("L'acquittement des frais de scolarité (Note 5) n'est pas encore validé.")
    return {'allowed': len(reasons) == 0, 'reasons': reasons}


def evaluate_student_academic_standing(student, config, program, grades) -> dict[str, Any]:
    """Calcule la décision réglementaire (Cohorte ou Crédit) à partir de l'EntityConfig active."""
    if student.statut == 'DOSSIER_FERME':
        return {
            'decision': 'DOSSIER_FERME',
            'moyenneGenerale': 0.0,
            'gpa': 0.0,
            'creditsValides': 0,
            'creditsInscrits': 0,
            'coursReussis': 0,
            'coursTotaux': len(grades),
            'eligibleNiveauSuivant': False,
            'eligibleMemoire': False,
            'mention': 'Dossier fermé',
            'explicationDetaillee': "Le dossier d'études est fermé conformément au règlement intérieur.",
            'reglesAppliquees': [f'Statut administratif : {student.statut}', config.reglement_resume],
        }

    if not grades:
        return {
            'decision': 'EN_ATTENTE',
            'moyenneGenerale': 0.0,
            'gpa': 0.0,
            'creditsValides': 0,
            'creditsInscrits': 0,
            'coursReussis': 0,
            'coursTotaux': 0,
            'eligibleNiveauSuivant': bool(student.conditions_passage_remplies),
            'eligibleMemoire': False,
            'mention': 'En attente',
            'explicationDetaillee': 'Aucune note enregistrée pour la période évaluée.',
            'reglesAppliquees': [config.reglement_resume],
        }

    total_pondere = 0.0
    total_coef = 0.0
    total_gpa = 0.0
    total_gpa_weight = 0.0
    credits_inscrits = 0
    credits_valides = 0
    cours_reussis = 0
    cours_en_reprise = []
    cours_en_echec = []
    triple_echec = False
    regles: list[str] = []

    for g in grades:
        course = g.course
        note_eff = max(g.moyenne_cours, g.note_reprise) if g.note_reprise is not None else g.moyenne_cours
        coef = course.coefficient or 1.0
        gpa_w = course.credits or coef
        total_pondere += note_eff * coef
        total_coef += coef
        total_gpa += compute_gpa_from_score(note_eff) * gpa_w
        total_gpa_weight += gpa_w
        credits_inscrits += course.credits

        if config.systeme == 'COHORTE' or config.id == 'IERAH':
            if note_eff >= config.seuil_succes:
                credits_valides += course.credits
                cours_reussis += 1
            elif note_eff >= config.seuil_reprise_min:
                cours_en_reprise.append(course.code)
            else:
                cours_en_echec.append(course.code)
        else:
            if note_eff >= config.seuil_succes:
                credits_valides += course.credits
                cours_reussis += 1
            elif g.tentatives >= config.max_reprises_par_cours:
                triple_echec = True
                cours_en_echec.append(course.code)
            else:
                cours_en_reprise.append(course.code)

    moyenne = round(total_pondere / total_coef, 2) if total_coef > 0 else 0.0
    gpa = round(total_gpa / total_gpa_weight, 2) if total_gpa_weight > 0 else 0.0
    cours_totaux = len(grades)
    niv = (student.niveau_actuel or '').lower()
    is_propedeutique = (
        (program and program.type == 'PROPEDEUTIQUE')
        or 'propédeutique' in niv
        or 'niveau 1' in niv
        or 'préparatoire' in niv
    )

    decision = 'EN_ATTENTE'
    eligible_suivant = False
    eligible_memoire = False
    explication = ''

    if config.systeme == 'COHORTE':
        regles.append(
            f'Système Cohorte {config.sigle} : Succès ≥ {config.seuil_succes} · '
            f'Reprise [{config.seuil_reprise_min} ; {config.seuil_reprise_max}[ · Échec < {config.seuil_echec}'
        )
        strict_no_elim = config.id != 'FLA'
        if moyenne >= config.seuil_succes and (not strict_no_elim or not cours_en_echec):
            is_final_year = any(k in niv for k in ('5', '4', 'spécialité 2', '2e année spécialité'))
            decision = 'MEMOIRE_ELIGIBLE' if is_final_year else 'SUCCES'
            eligible_suivant = True
            eligible_memoire = decision == 'MEMOIRE_ELIGIBLE'
            explication = f'M = {moyenne:.2f} ≥ {config.seuil_succes} → Succès complet.'
        elif moyenne >= config.seuil_reprise_min:
            decision = 'REPRISE'
            explication = f'M = {moyenne:.2f} → Reprise requise.'
        else:
            decision = 'ECHEC'
            explication = f'M = {moyenne:.2f} < {config.seuil_echec} → Échec réglementaire.'
    elif config.id == 'IERAH':
        ratio = (cours_reussis / cours_totaux * 100) if cours_totaux else 0
        if is_propedeutique:
            if moyenne >= config.seuil_succes and not cours_en_echec:
                decision = 'SUCCES'
                eligible_suivant = True
                explication = f'Niveau 1 validé avec M = {moyenne:.2f}.'
            elif ratio < config.taux_reussite_apres_reprise_min:
                decision = 'ECHEC'
                explication = f'Taux de réussite {ratio:.0f}% < {config.taux_reussite_apres_reprise_min}%.'
            else:
                decision = 'REPRISE'
                explication = f'Reprise requise ({len(cours_en_reprise) + len(cours_en_echec)} cours).'
        else:
            if config.cours_min_specialite <= cours_reussis <= config.cours_max_specialite and moyenne >= config.seuil_succes:
                decision = 'MEMOIRE_ELIGIBLE' if '4' in niv else 'SUCCES'
                eligible_suivant = True
                eligible_memoire = decision == 'MEMOIRE_ELIGIBLE'
                explication = f'{cours_reussis} cours réussis et M = {moyenne:.2f} → Validé.'
            elif ratio < config.taux_reussite_apres_reprise_min:
                decision = 'ECHEC'
                explication = f'Taux de réussite {ratio:.0f}% insuffisant.'
            else:
                decision = 'REPRISE'
                explication = 'Reprise réglementaire requise.'
    else:
        regles.append(
            f'Système Crédit {config.sigle} : ≥ {config.credits_requis_niveau} crédits · '
            f'Max {config.max_reprises_par_cours} reprises/cours'
        )
        if triple_echec:
            decision = 'DOSSIER_FERME'
            explication = f'Plafond de {config.max_reprises_par_cours} reprises échouées atteint → Fermeture de dossier.'
        elif is_propedeutique:
            if cours_reussis >= config.cours_reussis_niveau_1 and moyenne >= config.seuil_succes:
                decision = 'SUCCES'
                eligible_suivant = True
                explication = f'{cours_reussis}/{config.cours_reussis_niveau_1} cours validés → Passage en Spécialité.'
            elif cours_reussis >= max(1, config.cours_reussis_niveau_1 - 1) or moyenne >= config.seuil_reprise_min:
                decision = 'REPRISE'
                explication = 'Reprise requise avant passage en Spécialité.'
            else:
                decision = 'ECHEC'
                explication = 'Critères préparatoires non atteints.'
        else:
            if credits_valides >= config.credits_requis_niveau and not cours_en_reprise:
                decision = 'MEMOIRE_ELIGIBLE' if ('4' in niv or '5' in niv) else 'SUCCES'
                eligible_suivant = True
                eligible_memoire = decision == 'MEMOIRE_ELIGIBLE'
                explication = f'{credits_valides} crédits cumulés et M = {moyenne:.2f} → Niveau validé.'
            elif credits_valides >= config.credits_requis_niveau:
                decision = 'REPRISE'
                eligible_suivant = True
                explication = f'{credits_valides} crédits acquis, reprise requise sur {len(cours_en_reprise)} cours.'
            elif credits_valides >= round(config.credits_requis_niveau * 0.6):
                decision = 'REPRISE'
                explication = f'Crédits cumulés {credits_valides}/{config.credits_requis_niveau} → Reprise requise.'
            else:
                decision = 'ECHEC'
                explication = f'{credits_valides} crédits cumulés (< {config.credits_requis_niveau}) → Échec.'

    return {
        'decision': decision,
        'moyenneGenerale': moyenne,
        'gpa': gpa,
        'creditsValides': credits_valides,
        'creditsInscrits': credits_inscrits,
        'coursReussis': cours_reussis,
        'coursTotaux': cours_totaux,
        'coursEnReprise': cours_en_reprise,
        'coursEnEchec': cours_en_echec,
        'eligibleNiveauSuivant': eligible_suivant,
        'eligibleMemoire': eligible_memoire,
        'mention': compute_mention(moyenne, config),
        'explicationDetaillee': explication,
        'reglesAppliquees': regles,
    }
