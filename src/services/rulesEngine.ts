// Moteur de règles académiques configurable par entité (FAMV, FLA, IERAH/ISSERS, FASCH)
import {
  AcademicDecision,
  Course,
  DecisionEvaluation,
  EntityConfig,
  GradeRecord,
  Program,
  Student,
} from '../types/academic';

export function computeMention(moyenne: number, config?: EntityConfig): string {
  const mentions = config?.mentions || [];
  const seuil = config?.seuilSucces ?? 60;
  const matched = mentions.find(
    (m) => moyenne >= m.minScore && moyenne <= m.maxScore
  );
  if (matched) return matched.label;
  if (moyenne >= seuil) return 'Passable';
  return 'Ajourné';
}

export function computeGpaFromScore(score: number): number {
  if (!Number.isFinite(score) || score < 0) return 0;
  if (score >= 90) return 4.0;
  if (score >= 85) return 3.8;
  if (score >= 80) return 3.5;
  if (score >= 75) return 3.2;
  if (score >= 70) return 2.8;
  if (score >= 65) return 2.4;
  if (score >= 60) return 2.0;
  if (score >= 55) return 1.5;
  if (score >= 50) return 1.0;
  return 0.0;
}

export function evaluateStudentAcademicStanding(
  student: Student,
  config: EntityConfig | undefined,
  program: Program | undefined,
  studentGrades: GradeRecord[],
  coursesById: Record<string, Course>
): DecisionEvaluation {
  if (!config) {
    return {
      decision: 'EN_ATTENTE',
      moyenneGenerale: 0,
      gpa: 0,
      creditsValides: 0,
      creditsInscrits: 0,
      coursReussis: 0,
      coursTotaux: studentGrades.length,
      coursEnReprise: [],
      coursEnEchec: [],
      eligibleNiveauSuivant: student.conditionsPassageRemplies,
      eligibleMemoire: false,
      mention: 'En attente',
      explicationDetaillee:
        'Aucune configuration réglementaire enregistrée en base pour cette entité.',
      reglesAppliquees: [],
    };
  }

  if (student.statut === 'DOSSIER_FERME') {
    return {
      decision: 'DOSSIER_FERME',
      moyenneGenerale: 0,
      gpa: 0,
      creditsValides: 0,
      creditsInscrits: 0,
      coursReussis: 0,
      coursTotaux: studentGrades.length,
      coursEnReprise: [],
      coursEnEchec: [],
      eligibleNiveauSuivant: false,
      eligibleMemoire: false,
      mention: 'Dossier fermé',
      explicationDetaillee:
        "Le dossier d'études est fermé conformément au règlement intérieur. Une demande de réouverture ou de reprise de dossier est requise.",
      reglesAppliquees: [
        `Statut administratif : ${student.statut}`,
        config.reglementResume,
      ],
    };
  }

  if (studentGrades.length === 0) {
    return {
      decision: 'EN_ATTENTE',
      moyenneGenerale: 0,
      gpa: 0,
      creditsValides: 0,
      creditsInscrits: 0,
      coursReussis: 0,
      coursTotaux: 0,
      coursEnReprise: [],
      coursEnEchec: [],
      eligibleNiveauSuivant: student.conditionsPassageRemplies,
      eligibleMemoire: false,
      mention: 'En attente',
      explicationDetaillee:
        'Aucune note enregistrée pour la période évaluée. En attente de saisie et de délibération.',
      reglesAppliquees: [config.reglementResume],
    };
  }

  let totalPondere = 0;
  let totalCoef = 0;
  let totalGpaPoints = 0;
  let totalGpaWeight = 0;
  let creditsInscrits = 0;
  let creditsValides = 0;
  let coursReussis = 0;
  let tripleEchecDetecte = false;
  const coursEnReprise: Course[] = [];
  const coursEnEchec: Course[] = [];
  const reglesAppliquees: string[] = [];

  for (const grade of studentGrades) {
    const course = coursesById[grade.courseId];
    if (!course) continue;

    const noteEffective =
      grade.noteReprise !== undefined && grade.noteReprise !== null
        ? Math.max(grade.moyenneCours, grade.noteReprise)
        : grade.moyenneCours;

    const coef = course.coefficient || 1;
    const gpaWeight = course.credits || coef;
    totalPondere += noteEffective * coef;
    totalCoef += coef;
    totalGpaPoints += computeGpaFromScore(noteEffective) * gpaWeight;
    totalGpaWeight += gpaWeight;
    creditsInscrits += course.credits;

    if (config.systeme === 'COHORTE' || config.id === 'IERAH') {
      if (noteEffective >= config.seuilSucces) {
        creditsValides += course.credits;
        coursReussis += 1;
      } else if (noteEffective >= config.seuilRepriseMin) {
        coursEnReprise.push(course);
      } else {
        coursEnEchec.push(course);
      }
    } else {
      // Système Crédit standard (FASCH et nouvelles entités en régime crédit) :
      // cours sous le seuil => reprise, maxReprisesParCours échouées => échec définitif
      if (noteEffective >= config.seuilSucces) {
        creditsValides += course.credits;
        coursReussis += 1;
      } else {
        if (grade.tentatives >= config.maxReprisesParCours) {
          tripleEchecDetecte = true;
          coursEnEchec.push(course);
        } else {
          coursEnReprise.push(course);
        }
      }
    }
  }

  const moyenneGenerale =
    totalCoef > 0 ? Math.round((totalPondere / totalCoef) * 100) / 100 : 0;
  const gpa =
    totalGpaWeight > 0
      ? Math.round((totalGpaPoints / totalGpaWeight) * 100) / 100
      : 0;
  const coursTotaux = studentGrades.length;

  let decision: AcademicDecision = 'EN_ATTENTE';
  let eligibleNiveauSuivant = false;
  let eligibleMemoire = false;
  let explicationDetaillee = '';

  const isPropedeutique =
    program?.type === 'PROPEDEUTIQUE' ||
    student.niveauActuel.toLowerCase().includes('propédeutique') ||
    student.niveauActuel.toLowerCase().includes('niveau 1') ||
    student.niveauActuel.toLowerCase().includes('préparatoire');

  if (config.systeme === 'COHORTE') {
    reglesAppliquees.push(
      `Système Cohorte ${config.sigle} : Succès ≥ ${config.seuilSucces} · Reprise [${config.seuilRepriseMin} ; ${config.seuilRepriseMax}[ · Échec < ${config.seuilEchec}`
    );
    const isStrictNoElim = config.id !== 'FLA';
    if (
      moyenneGenerale >= config.seuilSucces &&
      (!isStrictNoElim || coursEnEchec.length === 0)
    ) {
      decision =
        student.niveauActuel.includes('5') ||
        student.niveauActuel.includes('4') ||
        student.niveauActuel.includes('2e année Spécialité') ||
        student.niveauActuel.includes('Spécialité 2')
          ? 'MEMOIRE_ELIGIBLE'
          : 'SUCCES';
      eligibleNiveauSuivant = true;
      eligibleMemoire = decision === 'MEMOIRE_ELIGIBLE';
      explicationDetaillee = `M = ${moyenneGenerale.toFixed(2)} ≥ ${config.seuilSucces} → Succès complet. Passage au niveau supérieur autorisé.`;
    } else if (moyenneGenerale >= config.seuilRepriseMin) {
      decision = 'REPRISE';
      eligibleNiveauSuivant = false;
      explicationDetaillee = `M = ${moyenneGenerale.toFixed(2)} comprise entre ${config.seuilRepriseMin} et ${config.seuilRepriseMax} → Reprise requise (${coursEnReprise.length + coursEnEchec.length} cours concerné(s)).`;
    } else {
      decision = 'ECHEC';
      eligibleNiveauSuivant = false;
      explicationDetaillee = `M = ${moyenneGenerale.toFixed(2)} < ${config.seuilEchec} → Échec selon les critères ${config.sigle}.`;
    }
  } else if (config.id === 'IERAH') {
    reglesAppliquees.push(
      `Système Crédit ${config.sigle} : Niveau 1 M ≥ ${config.seuilSucces} · Spécialités : ${config.coursMinSpecialite} à ${config.coursMaxSpecialite} cours réussis · Reprise [${config.seuilRepriseMin} ; ${config.seuilRepriseMax}[ · Échec < ${config.tauxReussiteApresRepriseMin}% après reprise`
    );
    const ratioReussite = coursTotaux > 0 ? (coursReussis / coursTotaux) * 100 : 0;
    if (isPropedeutique) {
      if (moyenneGenerale >= config.seuilSucces && coursEnEchec.length === 0) {
        decision = 'SUCCES';
        eligibleNiveauSuivant = true;
        explicationDetaillee = `Niveau 1 validé avec M = ${moyenneGenerale.toFixed(2)} ≥ ${config.seuilSucces} (${coursReussis}/${coursTotaux} cours réussis).`;
      } else if (ratioReussite < config.tauxReussiteApresRepriseMin) {
        decision = 'ECHEC';
        eligibleNiveauSuivant = false;
        explicationDetaillee = `Taux de réussite de ${ratioReussite.toFixed(0)}% inférieur au seuil réglementaire de ${config.tauxReussiteApresRepriseMin}% → Échec.`;
      } else {
        decision = 'REPRISE';
        eligibleNiveauSuivant = false;
        explicationDetaillee = `M = ${moyenneGenerale.toFixed(2)} : reprise requise sur ${coursEnReprise.length + coursEnEchec.length} cours (intervalle ${config.seuilRepriseMin}–${config.seuilRepriseMax}).`;
      }
    } else {
      if (
        coursReussis >= config.coursMinSpecialite &&
        coursReussis <= config.coursMaxSpecialite &&
        moyenneGenerale >= config.seuilSucces
      ) {
        decision = student.niveauActuel.includes('4') ? 'MEMOIRE_ELIGIBLE' : 'SUCCES';
        eligibleNiveauSuivant = true;
        eligibleMemoire = decision === 'MEMOIRE_ELIGIBLE';
        explicationDetaillee = `${coursReussis} cours réussis (norme : ${config.coursMinSpecialite} à ${config.coursMaxSpecialite} cours) avec M = ${moyenneGenerale.toFixed(2)} → Succès en spécialité.`;
      } else if (ratioReussite < config.tauxReussiteApresRepriseMin) {
        decision = 'ECHEC';
        eligibleNiveauSuivant = false;
        explicationDetaillee = `Seulement ${coursReussis}/${coursTotaux} cours validés (${ratioReussite.toFixed(0)}% < ${config.tauxReussiteApresRepriseMin}%) → Échec en spécialité.`;
      } else {
        decision = 'REPRISE';
        eligibleNiveauSuivant = false;
        explicationDetaillee = `${coursReussis} cours réussis sur ${config.coursMinSpecialite} requis : reprise nécessaire sur ${coursEnReprise.length + coursEnEchec.length} cours.`;
      }
    }
  } else {
    // Système Crédit standard (FASCH et toute nouvelle entité en régime Crédit)
    reglesAppliquees.push(
      `Système Crédit ${config.sigle} : Préparatoire ${config.coursReussisNiveau1} cours M ≥ ${config.seuilSucces} · Spécialités ≥ ${config.creditsRequisNiveau} crédits · Échec à ${config.maxReprisesParCours} reprises par cours`
    );
    if (tripleEchecDetecte) {
      decision = 'DOSSIER_FERME';
      eligibleNiveauSuivant = false;
      explicationDetaillee = `Échec à ${config.maxReprisesParCours} reprises constaté sur un cours (${coursEnEchec.map((c) => c.code).join(', ')}) → Fermeture réglementaire du dossier.`;
    } else if (isPropedeutique) {
      if (coursReussis >= config.coursReussisNiveau1 && moyenneGenerale >= config.seuilSucces) {
        decision = 'SUCCES';
        eligibleNiveauSuivant = true;
        explicationDetaillee = `${coursReussis} cours validés (≥ ${config.coursReussisNiveau1} requis) et M = ${moyenneGenerale.toFixed(2)} ≥ ${config.seuilSucces} → Passage en spécialité autorisé.`;
      } else if (coursEnReprise.length > 0 && creditsValides >= Math.round(config.creditsRequisNiveau * 0.6)) {
        decision = 'REPRISE';
        eligibleNiveauSuivant = false;
        explicationDetaillee = `${coursReussis}/${config.coursReussisNiveau1} cours réussis (${creditsValides} crédits) → Reprise requise sur ${coursEnReprise.length} cours avec M < ${config.seuilSucces}.`;
      } else {
        decision = 'ECHEC';
        eligibleNiveauSuivant = false;
        explicationDetaillee = `${coursReussis}/${config.coursReussisNiveau1} cours réussis (${creditsValides} crédits) → Critères préparatoires non atteints.`;
      }
    } else {
      if (creditsValides >= config.creditsRequisNiveau && coursEnReprise.length === 0) {
        decision = student.niveauActuel.includes('4') || student.niveauActuel.includes('5')
          ? 'MEMOIRE_ELIGIBLE'
          : 'SUCCES';
        eligibleNiveauSuivant = true;
        eligibleMemoire = decision === 'MEMOIRE_ELIGIBLE';
        explicationDetaillee = `${creditsValides} crédits cumulés (≥ ${config.creditsRequisNiveau} requis) et M = ${moyenneGenerale.toFixed(2)} → Niveau validé.`;
      } else if (creditsValides >= config.creditsRequisNiveau && coursEnReprise.length > 0) {
        decision = 'REPRISE';
        eligibleNiveauSuivant = true;
        explicationDetaillee = `${creditsValides} crédits acquis, mais ${coursEnReprise.length} cours sous ${config.seuilSucces} nécessitent une reprise.`;
      } else if (creditsValides >= Math.round(config.creditsRequisNiveau * 0.6)) {
        decision = 'REPRISE';
        eligibleNiveauSuivant = false;
        explicationDetaillee = `Crédits cumulés : ${creditsValides}/${config.creditsRequisNiveau} requis → Reprise requise sur ${coursEnReprise.length} cours avant passage complet.`;
      } else {
        decision = 'ECHEC';
        eligibleNiveauSuivant = false;
        explicationDetaillee = `Moins de ${config.creditsRequisNiveau} crédits cumulés (${creditsValides} crédits acquis) → Échec au niveau.`;
      }
    }
  }

  return {
    decision,
    moyenneGenerale,
    gpa,
    creditsValides,
    creditsInscrits,
    coursReussis,
    coursTotaux,
    coursEnReprise,
    coursEnEchec,
    eligibleNiveauSuivant,
    eligibleMemoire,
    mention: computeMention(moyenneGenerale, config),
    explicationDetaillee,
    reglesAppliquees,
  };
}

export function canStudentRegisterPedagogically(student: Student): {
  allowed: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];
  if (student.statut === 'DOSSIER_FERME' || student.statut === 'ABANDON') {
    reasons.push(
      `Le dossier est actuellement au statut « ${student.statut === 'DOSSIER_FERME' ? 'Dossier fermé' : 'Abandon'} ».`
    );
  }
  if (!student.verificationDossierEffectuee) {
    reasons.push("La vérification préalable du dossier (Note 3) n'a pas encore été confirmée.");
  }
  if (!student.conditionsPassageRemplies) {
    reasons.push(
      'Les conditions académiques de passage (moyenne ou crédits réglementaires) ne sont pas remplies.'
    );
  }
  if (!student.fraisAcquittes) {
    reasons.push("L'acquittement des frais de scolarité n'est pas encore validé.");
  }
  return {
    allowed: reasons.length === 0,
    reasons,
  };
}
