// Traductions complètes de la page d'accueil publique GP7 Web (FR, EN, HT, ES)
import {
  LANDING_CONTACT_INFO,
  LANDING_FAQ_ITEMS,
  LANDING_FEATURES,
  LANDING_HELP_GUIDES,
  LANDING_LEGAL_DOCS,
  LANDING_NEWS_ITEMS,
  LANDING_PROFILES_SHOWCASE,
  LANDING_SECURITY_ITEMS,
  LANDING_STEPS,
  LandingFaqItem,
  LandingNewsItem,
  LegalDocItem,
  ProfileShowcaseItem,
} from '../data/landingData';
import { AppLanguage } from '../types/academic';

export interface LandingCopy {
  nav: {
    dregFull: string;
    dregShort: string;
    announcementFallback: string;
    viewCalendar: string;
    closeBannerAria: string;
    verifyAct: string;
    verifyActFull: string;
    enterWorkspace: string;
    loginOrRegister: string;
    loginShort: string;
    createCandidate: string;
    toggleThemeAria: string;
    openMenuAria: string;
    closeMenuAria: string;
    anchors: Array<{ id: string; label: string }>;
    languageLabel: string;
  };
  hero: {
    title: string;
    subtitle: string;
    admissionBtn: string;
    verifyLink: string;
    systemsLabel: string;
    systemsValue: string;
    controlsLabel: string;
    controlsValue: string;
    traceabilityLabel: string;
    traceabilityValue: string;
    mockupHeader: string;
    mockupYearPrefix: string;
    kpiStudents: string;
    kpiCourses: string;
    kpiActs: string;
    sampleRecordTitle: string;
    sampleRecordBadge: string;
    sampleEntityLabel: string;
    sampleLevelLabel: string;
    sampleLevelValue: string;
    sampleDecisionLabel: string;
    sampleDecisionValue: string;
    sampleActKicker: string;
    sampleActTitle: string;
    sampleQrTag: string;
  };
  trust: {
    headline: string;
  };
  stats: {
    studentsLabel: string;
    studentsSub: string;
    coursesLabel: string;
    coursesSub: string;
    actsLabel: string;
    actsSub: string;
    entitiesLabel: string;
    entitiesSub: string;
    passRateLabel: string;
    passRateSub: string;
    footnote: string;
  };
  features: {
    kicker: string;
    title: string;
    subtitle: string;
    items: typeof LANDING_FEATURES;
  };
  profiles: {
    kicker: string;
    title: string;
    subtitle: string;
    testSpacePrefix: string;
    viewPrefix: string;
    items: ProfileShowcaseItem[];
  };
  simulator: {
    kicker: string;
    title: string;
    subtitle: string;
    activeRuleLabel: string;
    entityLabel: string;
    cycleLabel: string;
    cyclePropa: string;
    cycleSpec: string;
    avgLabel: string;
    passedCoursesLabel: string;
    passedCoursesUnit: string;
    creditsLabel: string;
    creditsUnit: string;
    retakesLabel: string;
    retakesMaxSuffix: string;
    decisionSuccess: string;
    decisionRetake: string;
    decisionClosed: string;
    decisionFail: string;
    mentionPrefix: string;
    entityOptions: Record<'FAMV' | 'FLA' | 'IERAH' | 'FASCH', string>;
    reasons: {
      cohortPass: (avg: string, min: number, sigle: string) => string;
      cohortRetake: (avg: string, min: number, max: number) => string;
      cohortFail: (avg: string, fail: number, sigle: string) => string;
      ierahPropaPass: (avg: string, min: number) => string;
      ierahPropaRetake: (avg: string, min: number, max: number) => string;
      ierahPropaFail: (avg: string, min: number, rate: number) => string;
      ierahSpecPass: (courses: number, cMin: number, cMax: number, avg: string) => string;
      ierahSpecFail: (rate: number, courses: number) => string;
      ierahSpecRetake: (courses: number, cMin: number, avg: string) => string;
      faschClosed: (retakes: number, maxRetakes: number) => string;
      faschPropaPass: (courses: number, req: number, avg: string) => string;
      faschPropaRetake: (courses: number, req: number, maxRetakes: number) => string;
      faschPropaFail: (courses: number, req: number) => string;
      faschSpecPass: (credits: number, req: number, avg: string) => string;
      faschSpecRetake: (credits: number, req: number) => string;
      faschSpecFail: (credits: number, req: number) => string;
    };
  };
  entitiesSection: {
    kicker: string;
    title: string;
    regimePrefix: string;
    cohortLabel: string;
    creditLabel: string;
    propaLabel: string;
    specLabel: string;
    optionsWord: string;
    periodsLabel: string;
    passThresholdLabel: string;
    admissionKicker: string;
    admissionTitle: string;
    admissionSubtitle: string;
    accessAdmissionsBtn: string;
    explorerLabel: string;
    openStatus: string;
    closedStatus: string;
    shiftsLabel: string;
    programWord: string;
    programsWord: string;
    programsOptionsLabel: string;
    examSubjectsLabel: string;
    applyToPrefix: string;
    stepsTitle: string;
    stepWord: string;
    steps6: Array<{ num: string; titre: string; texte: string }>;
    tipsTitle: string;
    tipsSubtitle: string;
    tips7: Array<{ num: string; titre: string; detail: string }>;
    readyTitle: string;
    readyText: string;
    myAdmissionSpace: string;
    createMyAccount: string;
  };
  howItWorks: {
    kicker: string;
    title: string;
    steps: typeof LANDING_STEPS;
  };
  verifyAct: {
    kicker: string;
    title: string;
    subtitle: string;
    examplesLabel: string;
    testUnknownBtn: string;
    inputPlaceholder: string;
    submitBtn: string;
    emptyPrompt: string;
    notFoundTitle: (q: string) => string;
    notFoundHint: string;
    validTitle: string;
    revokedTitle: string;
    holderLabel: string;
    archivedFallback: string;
    studentCodeLabel: string;
    entityProgramLabel: string;
    natureMentionLabel: string;
    issueDateLabel: string;
    signatoryLabel: string;
    diplomaLabel: string;
    attestationLabel: string;
    transcriptLabel: string;
  };
  security: {
    kicker: string;
    title: string;
    subtitle: string;
    items: typeof LANDING_SECURITY_ITEMS;
  };
  news: {
    kicker: string;
    title: string;
    viewAllBtn: string;
    readMoreBtn: string;
    allModalTitle: string;
    allModalSubtitle: string;
    publishedBy: string;
    detailFallbackTitle: string;
    sourceLabel: string;
    items: LandingNewsItem[];
  };
  calendar: {
    yearPrefix: string;
    title: string;
    milestones: Array<{ periode: string; titre: string; detail: string; etat: string }>;
  };
  help: {
    kicker: string;
    title: string;
    cards: {
      guideTitle: string;
      guideDesc: string;
      tourTitle: string;
      tourDesc: string;
      tutorialsTitle: string;
      tutorialsDesc: string;
      helpCenterTitle: string;
      helpCenterDesc: string;
      supportTitle: string;
      supportDesc: string;
    };
    tourModalTitle: string;
    tourModalSubtitle: string;
    tourSteps: string[];
    closeBtn: string;
    guides: typeof LANDING_HELP_GUIDES;
  };
  faq: {
    kicker: string;
    title: string;
    items: LandingFaqItem[];
  };
  contact: {
    kicker: string;
    title: string;
    subtitle: string;
    addressLabel: string;
    phoneHoursLabel: string;
    emailsLabel: string;
    info: typeof LANDING_CONTACT_INFO;
    sentTitle: string;
    sentText: (name: string, subject: string, email: string) => string;
    sendAnotherBtn: string;
    errName: string;
    errEmail: string;
    errSubject: string;
    errMessage: string;
    nameLabel: string;
    namePlaceholder: string;
    emailLabel: string;
    emailPlaceholder: string;
    entityLabel: string;
    subjectLabel: string;
    subjectPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    submitBtn: string;
  };
  finalCta: {
    title: string;
    subtitle: string;
    contactBtn: string;
  };
  footer: {
    desc: string;
    colPlatform: string;
    colServices: string;
    colHelpLegal: string;
    colContact: string;
    linkEngine: string;
    linkEntities: string;
    linkSecurity: string;
    linkHelpCenter: string;
    linkLegal: string;
    linkPrivacy: string;
    linkTerms: string;
    linkAccessibility: string;
    linkSitemap: string;
    statusOk: string;
    lightMode: string;
    darkMode: string;
    backToTop: string;
    legalDocs: Record<LegalDocItem['id'], LegalDocItem>;
  };
}

const FR_LANDING: LandingCopy = {
  nav: {
    dregFull: 'Direction du Bureau du Registraire',
    dregShort: 'DReg · UEH',
    announcementFallback:
      'Ouverture des inscriptions pédagogiques 2025-2026 : consultez le calendrier académique et vérifiez votre dossier.',
    viewCalendar: 'Voir le calendrier',
    closeBannerAria: "Fermer le bandeau d'annonce",
    verifyAct: 'Vérifier un acte',
    verifyActFull: 'Vérifier un acte académique',
    enterWorkspace: 'Accéder à mon espace',
    loginOrRegister: 'Se connecter ou Créer un compte',
    loginShort: 'Se connecter',
    createCandidate: 'Créer un compte candidat',
    toggleThemeAria: 'Changer le thème clair ou sombre',
    openMenuAria: 'Ouvrir le menu de navigation',
    closeMenuAria: 'Fermer le menu',
    anchors: [
      { id: 'fonctionnalites', label: 'Fonctionnalités' },
      { id: 'profils', label: 'Espaces par profil' },
      { id: 'entites', label: 'Entités' },
      { id: 'comment-ca-marche', label: 'Comment ça marche' },
      { id: 'verifier-acte', label: 'Vérifier un acte' },
      { id: 'actualites', label: 'Actualités' },
      { id: 'faq', label: 'FAQ' },
      { id: 'contact', label: 'Contact' },
    ],
    languageLabel: 'Langue',
  },
  hero: {
    title: 'La gestion académique officielle, rigoureuse et unifiée.',
    subtitle:
      'GP7 Web centralise les dossiers étudiants, les admissions UEH, les inscriptions pédagogiques, les délibérations multi-entités et la délivrance d’actes vérifiables par QR code.',
    admissionBtn: 'Admission UEH',
    verifyLink: 'Vérifier l’authenticité d’un diplôme ou relevé',
    systemsLabel: 'Régimes gérés',
    systemsValue: 'Cohorte & Crédit',
    controlsLabel: 'Contrôles natifs',
    controlsValue: 'Notes 3 & 5 actives',
    traceabilityLabel: 'Traçabilité',
    traceabilityValue: 'Audit & QR officiel',
    mockupHeader: 'GP7 Web · Cockpit Registraire DReg',
    mockupYearPrefix: 'Année',
    kpiStudents: 'Étudiants',
    kpiCourses: 'Unités d’ens.',
    kpiActs: 'Actes QR',
    sampleRecordTitle: 'Aperçu dossier type (fictif)',
    sampleRecordBadge: 'Note 3 & 5 OK',
    sampleEntityLabel: 'Entité :',
    sampleLevelLabel: 'Niveau :',
    sampleLevelValue: 'Propédeutique',
    sampleDecisionLabel: 'Décision :',
    sampleDecisionValue: 'Passage autorisé',
    sampleActKicker: 'Acte officiel A4',
    sampleActTitle: 'Diplôme & Relevé sécurisés',
    sampleQrTag: 'Spécimen QR',
  },
  trust: {
    headline: 'Déployé en phase pilote dans 4 entités de l’Université d’État d’Haïti',
  },
  stats: {
    studentsLabel: 'Dossiers étudiants',
    studentsSub: 'Immatriculés sur 4 entités',
    coursesLabel: 'Cours référencés',
    coursesSub: 'Obligatoires & optionnels',
    actsLabel: 'Actes académiques',
    actsSub: 'Vérifiables par code QR',
    entitiesLabel: 'Entités pilotes',
    entitiesSub: 'Règlements propres actifs',
    passRateLabel: 'Parcours réguliers',
    passRateSub: 'En cours ou diplômés',
    footnote:
      'Données de démonstration calculées en direct depuis la base pilote de GP7 Web.',
  },
  features: {
    kicker: 'Couverture fonctionnelle complète',
    title: 'Dix modules intégrés de l’admission jusqu’au diplôme',
    subtitle:
      'Chaque étape de la vie universitaire est encadrée par les règles de l’UEH afin d’éliminer les doubles saisies et de sécuriser les décisions académiques.',
    items: LANDING_FEATURES,
  },
  profiles: {
    kicker: 'Ergonomie adaptée au rôle',
    title: 'Un espace conçu pour chaque profil universitaire',
    subtitle:
      'Sélectionnez un profil ci-dessous pour découvrir son interface dédiée et ses outils quotidiens.',
    testSpacePrefix: 'Tester l’espace',
    viewPrefix: 'Vue',
    items: LANDING_PROFILES_SHOWCASE,
  },
  simulator: {
    kicker: 'Moteur de règles académiques',
    title: 'Simulez les décisions selon chaque règlement d’entité',
    subtitle:
      'GP7 Web intègre les seuils propres aux systèmes Cohorte (FAMV, FLA) et Crédit (IERAH/ISSERS, FASCH). Testez en direct l’évaluation d’un dossier.',
    activeRuleLabel: 'Règlement actif :',
    entityLabel: 'Entité universitaire',
    cycleLabel: 'Cycle / Niveau évalué',
    cyclePropa: 'Propédeutique / Niveau 1',
    cycleSpec: 'Spécialité / Licence',
    avgLabel: 'Moyenne générale obtenue (sur 100)',
    passedCoursesLabel: 'Cours réussis',
    passedCoursesUnit: 'cours',
    creditsLabel: 'Crédits cumulés',
    creditsUnit: 'cr.',
    retakesLabel: 'Nombre d’échecs/reprises sur un même cours',
    retakesMaxSuffix: '/ 3 max',
    decisionSuccess: 'Décision : Succès / Admis',
    decisionRetake: 'Décision : Reprise requise',
    decisionClosed: 'Décision : Dossier fermé (règlement)',
    decisionFail: 'Décision : Échec',
    mentionPrefix: 'Mention :',
    entityOptions: {
      FAMV: 'FAMV — Agronomie & Médecine Vétérinaire (Cohorte)',
      FLA: 'FLA — Linguistique Appliquée (Cohorte)',
      IERAH: 'IERAH/ISSERS — Études Africaines (Crédit)',
      FASCH: 'FASCH — Sciences Humaines (Crédit)',
    },
    reasons: {
      cohortPass: (avg, min, sigle) =>
        `Moyenne ${avg} ≥ ${min}/100 (seuil ${sigle}) → Passage au niveau supérieur autorisé.`,
      cohortRetake: (avg, min, max) =>
        `Moyenne ${avg} comprise entre ${min} et ${max} → Reprise obligatoire lors de la session Juillet–Septembre.`,
      cohortFail: (avg, fail, sigle) =>
        `Moyenne ${avg} < ${fail}/100 → Échec réglementaire en régime Cohorte (${sigle}).`,
      ierahPropaPass: (avg, min) =>
        `Niveau 1 validé avec M = ${avg} ≥ ${min} → Accès aux options de spécialité.`,
      ierahPropaRetake: (avg, min, max) =>
        `M = ${avg} dans l’intervalle [${min} ; ${max}[ → Reprise requise sur les cours non validés.`,
      ierahPropaFail: (avg, min, rate) =>
        `M = ${avg} < ${min} et taux de validation insuffisant (< ${rate} %) → Échec.`,
      ierahSpecPass: (courses, cMin, cMax, avg) =>
        `${courses} cours réussis (norme ${cMin} à ${cMax} cours) et M = ${avg} → Succès en spécialité.`,
      ierahSpecFail: (rate, courses) =>
        `Moins de ${rate} % des cours requis validés (${courses} cours réussis) → Échec en spécialité.`,
      ierahSpecRetake: (courses, cMin, avg) =>
        `${courses} cours réussis / ${cMin} requis (M = ${avg}) → Reprise requise sur les unités ajournées.`,
      faschClosed: (retakes, maxRetakes) =>
        `Plafond atteint : ${retakes} reprises échouées sur un même cours (max ${maxRetakes} selon règlement FASCH) → Fermeture réglementaire du dossier.`,
      faschPropaPass: (courses, req, avg) =>
        `${courses} cours validés (≥ ${req} requis en préparatoire) avec M = ${avg} → Passage en spécialité.`,
      faschPropaRetake: (courses, req, maxRetakes) =>
        `${courses}/${req} cours réussis → Reprise requise (dans la limite de ${maxRetakes} tentatives par cours).`,
      faschPropaFail: (courses, req) =>
        `Seulement ${courses}/${req} cours validés → Critères du niveau préparatoire FASCH non atteints.`,
      faschSpecPass: (credits, req, avg) =>
        `${credits} crédits acquis (≥ ${req} requis) et M = ${avg} → Niveau de spécialité validé.`,
      faschSpecRetake: (credits, req) =>
        `${credits}/${req} crédits cumulés → Reprise requise pour atteindre les ${req} crédits réglementaires.`,
      faschSpecFail: (credits, req) =>
        `${credits} crédits cumulés (< ${req} requis) → Échec au niveau de spécialité FASCH.`,
    },
  },
  entitiesSection: {
    kicker: 'Périmètre pilote UEH',
    title: 'Quatre entités académiques configurées dans GP7 Web',
    regimePrefix: 'Régime',
    cohortLabel: 'Cohorte',
    creditLabel: 'Crédit',
    propaLabel: 'Propédeutique',
    specLabel: 'Spécialités',
    optionsWord: 'options',
    periodsLabel: 'Périodes',
    passThresholdLabel: 'Seuil de succès',
    admissionKicker: 'Portail unifié Concours & Admissions UEH',
    admissionTitle:
      'Entités ouvertes, parcours candidat en 6 étapes & conseils pratiques',
    admissionSubtitle:
      'Créez votre compte candidat, vérifiez votre courriel, complétez votre dossier (max 3 choix) et suivez vos résultats directement dans GP7 Web.',
    accessAdmissionsBtn: 'Accéder aux admissions',
    explorerLabel:
      'Entités et programmes disponibles (cliquez sur une entité pour voir ses options et épreuves)',
    openStatus: 'Inscriptions ouvertes',
    closedStatus: 'Fermées',
    shiftsLabel: 'Vacations :',
    programWord: 'programme',
    programsWord: 'programmes',
    programsOptionsLabel: 'Programmes / options :',
    examSubjectsLabel: 'Épreuves d’admission :',
    applyToPrefix: 'Postuler à',
    stepsTitle: '6 étapes pour soumettre votre candidature à l’UEH',
    stepWord: 'Étape',
    steps6: [
      {
        num: '1',
        titre: 'Créez votre compte',
        texte:
          'Utilisez « Se connecter ou Créer un compte » avec un e-mail valide et un mot de passe sécurisé. Confirmez votre adresse via le lien envoyé automatiquement.',
      },
      {
        num: '2',
        titre: 'Complétez votre profil',
        texte:
          'Renseignez vos informations personnelles, adresse (département et commune) et détails de scolarité secondaire et universitaire.',
      },
      {
        num: '3',
        titre: 'Téléchargez vos documents',
        texte:
          'Préparez et importez acte de naissance, photo d’identité, diplôme Bacc II et NIF/NINU aux formats PDF, JPG ou PNG (≤ 2 MB).',
      },
      {
        num: '4',
        titre: 'Choisissez votre entité et programme',
        texte:
          'Consultez les entités disponibles, sélectionnez la filière souhaitée et votre vacation (AM/PM) avec vos références SEQ/TILL.',
      },
      {
        num: '5',
        titre: 'Soumettez votre candidature',
        texte:
          'Vérifiez toutes vos données puis validez l’envoi. Un e-mail avec votre numéro de dossier officiel à conserver vous est envoyé.',
      },
      {
        num: '6',
        titre: 'Suivez votre candidature',
        texte:
          'Connectez-vous régulièrement pour suivre la validation, votre affectation de salle et la publication des résultats d’admission.',
      },
    ],
    tipsTitle: 'Conseils pratiques pour votre inscription',
    tipsSubtitle:
      '7 recommandations officielles à suivre avant et après validation',
    tips7: [
      {
        num: '1',
        titre: 'Lire attentivement les instructions',
        detail:
          'Prenez le temps de lire toutes les consignes avant de commencer pour éviter toute erreur.',
      },
      {
        num: '2',
        titre: 'Utiliser une adresse e-mail valide',
        detail:
          'Renseignez une boîte consultée régulièrement pour recevoir confirmations et résultats.',
      },
      {
        num: '3',
        titre: 'Préparer les documents nécessaires',
        detail:
          'Rassemblez actes, diplômes, photos et reçu bancaire à l’avance sans retard.',
      },
      {
        num: '4',
        titre: 'Respecter les délais',
        detail:
          'Soumettez votre dossier bien avant la date limite pour éviter les blocages de dernière minute.',
      },
      {
        num: '5',
        titre: 'Vérifier les informations',
        detail:
          'Relisez attentivement chaque champ saisi afin d’assurer leur exactitude complète.',
      },
      {
        num: '6',
        titre: 'Imprimer et conserver la fiche',
        detail:
          'Imprimez votre fiche de préinscription avec votre numéro de dossier immédiatement après l’envoi.',
      },
      {
        num: '7',
        titre: 'Rester attentif aux communications',
        detail:
          'Surveillez régulièrement votre boîte mail (et les spams) pour convocations et résultats.',
      },
    ],
    readyTitle: 'Prêt à démarrer ?',
    readyText:
      'Créez votre compte candidat, confirmez votre e-mail et imprimez votre fiche dès la soumission.',
    myAdmissionSpace: 'Mon espace admission',
    createMyAccount: 'Créer mon compte',
  },
  howItWorks: {
    kicker: 'Chaîne académique maîtrisée',
    title: 'Comment fonctionne le cycle complet dans GP7 Web',
    steps: LANDING_STEPS,
  },
  verifyAct: {
    kicker: 'Service public de vérification',
    title: 'Vérifier l’authenticité d’un acte académique',
    subtitle:
      'Employeurs, institutions partenaires et étudiants peuvent contrôler instantanément un diplôme, un relevé de notes ou une attestation à partir de son numéro de série ou de son code QR.',
    examplesLabel: 'Exemples de numéros de série à tester :',
    testUnknownBtn: 'Tester code inexistant',
    inputPlaceholder:
      'Ex. UEH-DREG-FAMV-2025-00101 ou VERIF-FAMV-00101-UEH',
    submitBtn: 'Vérifier l’acte',
    emptyPrompt:
      'Saisissez un numéro de série ci-dessus pour consulter le registre officiel de la DReg.',
    notFoundTitle: (q) => `Aucun acte enregistré sous la référence « ${q} »`,
    notFoundHint:
      'Vérifiez l’orthographe du numéro de série ou contactez la Direction du Bureau du Registraire pour authentification manuelle.',
    validTitle: 'Acte authentique et valide',
    revokedTitle: 'Acte révoqué — Non valide',
    holderLabel: 'Titulaire',
    archivedFallback: 'Dossier archivé',
    studentCodeLabel: 'Matricule UEH',
    entityProgramLabel: 'Entité & Programme',
    natureMentionLabel: 'Nature & Mention',
    issueDateLabel: 'Date d’émission',
    signatoryLabel: 'Signataire',
    diplomaLabel: 'Diplôme universitaire',
    attestationLabel: 'Attestation de réussite',
    transcriptLabel: 'Relevé de notes officiel',
  },
  security: {
    kicker: 'Confiance et conformité institutionnelle',
    title: 'Sécurité, traçabilité et confidentialité des données',
    subtitle:
      'Conçue pour une institution publique nationale, la plateforme protège l’intégrité de chaque note, paiement et diplôme délivré.',
    items: LANDING_SECURITY_ITEMS,
  },
  news: {
    kicker: 'Communications officielles',
    title: 'Actualités et annonces de la DReg',
    viewAllBtn: 'Voir toutes les annonces',
    readMoreBtn: 'Lire l’annonce complète',
    allModalTitle: 'Toutes les actualités et annonces officielles',
    allModalSubtitle:
      'Communications publiques de la DReg et des entités pilotes',
    publishedBy: 'Publié par :',
    detailFallbackTitle: 'Annonce officielle',
    sourceLabel: 'Source :',
    items: LANDING_NEWS_ITEMS,
  },
  calendar: {
    yearPrefix: 'Année académique',
    title: 'Repères du calendrier académique',
    milestones: [
      {
        periode: 'Septembre – Octobre 2025',
        titre: 'Importation des admissions & vérification (Note 3)',
        detail:
          'Contrôle des pièces NIF/CIN et immatriculation depuis admission.ueh.edu.ht.',
        etat: 'En cours',
      },
      {
        periode: 'Octobre 2025 – Février 2026',
        titre: 'Inscriptions pédagogiques & 1re période',
        detail:
          'Acquittement des frais (Note 5), choix des cours obligatoires et optionnels.',
        etat: 'Ouvert',
      },
      {
        periode: 'Février – Juin 2026',
        titre: '2e période / Quadrimestre & examens ordinaires',
        detail:
          'Enseignements, évaluations intra/finales et saisie des notes dans GP7 Web.',
        etat: 'Programmé',
      },
      {
        periode: 'Juillet – Septembre 2026',
        titre: 'Session de reprise & délibérations annuelles',
        detail:
          'Épreuves de reprise, calcul automatique des décisions et soutenances de mémoires.',
        etat: 'À venir',
      },
    ],
  },
  help: {
    kicker: 'Ressources et prise en main',
    title: 'Aide, guides et accompagnement des utilisateurs',
    cards: {
      guideTitle: 'Guide d’utilisation',
      guideDesc: 'Procédures complètes DReg & registrariats.',
      tourTitle: 'Visite guidée',
      tourDesc: 'Découverte interactive des espaces par rôle.',
      tutorialsTitle: 'Tutoriels courts',
      tutorialsDesc: 'Fiches pratiques en 4 étapes clés.',
      helpCenterTitle: 'Centre d’aide',
      helpCenterDesc: 'Règlements FAMV, FLA, IERAH et FASCH.',
      supportTitle: 'Support technique',
      supportDesc: 'Assistance directe auprès de la DReg.',
    },
    tourModalTitle: 'Visite guidée — Découvrir GP7 Web en 4 étapes',
    tourModalSubtitle:
      'Parcours de prise en main pour visiteurs et nouveaux utilisateurs',
    tourSteps: [
      '1. Explorez les 5 profils ci-dessus : testez l’environnement Étudiant, Professeur, Secrétariat, Doyen ou Administrateur/DReg en un seul clic.',
      '2. Simulez une délibération : comparez les règles Cohorte (FAMV, FLA) et Crédit (IERAH, FASCH) dans la section « Moteur de règles académiques ».',
      '3. Vérifiez un diplôme : utilisez un numéro de série d’exemple dans « Vérifier un acte » pour contrôler son QR code et sa validité.',
      '4. Connectez-vous : accédez aux modules applicatifs complets via les cartes de démonstration de l’écran de connexion.',
    ],
    closeBtn: 'Fermer',
    guides: LANDING_HELP_GUIDES,
  },
  faq: {
    kicker: 'Questions fréquentes',
    title: 'Foire aux questions',
    items: LANDING_FAQ_ITEMS,
  },
  contact: {
    kicker: 'Direction du Bureau du Registraire',
    title: 'Contacter la DReg ou le support GP7 Web',
    subtitle:
      'Pour toute question relative à l’authentification d’un acte, à l’ouverture d’un compte d’entité ou à l’assistance technique, adressez-nous votre demande via ce formulaire.',
    addressLabel: 'Adresse administrative',
    phoneHoursLabel: 'Téléphone & horaires',
    emailsLabel: 'Courriels de contact',
    info: LANDING_CONTACT_INFO,
    sentTitle: 'Message transmis à la DReg (simulation)',
    sentText: (name, subject, email) =>
      `Merci ${name}. Votre demande concernant « ${subject} » a bien été enregistrée pour ${email}. Un accusé de réception simulé a été généré.`,
    sendAnotherBtn: 'Envoyer un autre message',
    errName: 'Veuillez indiquer votre nom complet.',
    errEmail: 'Veuillez saisir une adresse courriel valide.',
    errSubject: 'Veuillez préciser l’objet de votre demande.',
    errMessage:
      'Votre message doit contenir au moins 10 caractères pour être traité.',
    nameLabel: 'Nom complet *',
    namePlaceholder: 'Ex. Marie-Claude Joseph',
    emailLabel: 'Courriel *',
    emailPlaceholder: 'nom@exemple.ht',
    entityLabel: 'Entité concernée',
    subjectLabel: 'Objet de la demande *',
    subjectPlaceholder: 'Ex. Authentification d’un relevé',
    messageLabel: 'Message détaillé *',
    messagePlaceholder: 'Décrivez votre besoin ou indiquez votre matricule UEH…',
    submitBtn: 'Envoyer le message',
  },
  finalCta: {
    title: 'Prêt à accéder à votre espace ?',
    subtitle:
      'Ouvrez votre session GP7 Web ou testez directement chacun des profils institutionnels.',
    contactBtn: 'Contacter la DReg',
  },
  footer: {
    desc: 'Système intégré de gestion académique de l’Université d’État d’Haïti : immatriculation, scolarité, délibérations multi-régimes et délivrance d’actes vérifiables.',
    colPlatform: 'Plateforme',
    colServices: 'Services',
    colHelpLegal: 'Aide et légal',
    colContact: 'Contact (Démo)',
    linkEngine: 'Moteur de règles',
    linkEntities: 'Entités pilotes',
    linkSecurity: 'Sécurité',
    linkHelpCenter: 'Centre d’aide',
    linkLegal: 'Mentions légales',
    linkPrivacy: 'Confidentialité',
    linkTerms: 'Conditions d’utilisation',
    linkAccessibility: 'Accessibilité',
    linkSitemap: 'Plan du site',
    statusOk: 'Plateforme opérationnelle',
    lightMode: 'Mode clair',
    darkMode: 'Mode sombre',
    backToTop: 'Retour en haut',
    legalDocs: LANDING_LEGAL_DOCS,
  },
};

const EN_LANDING: LandingCopy = {
  nav: {
    dregFull: 'Office of the Registrar',
    dregShort: 'DReg · UEH',
    announcementFallback:
      '2025-2026 course registration is now open: check the academic calendar and verify your record.',
    viewCalendar: 'View calendar',
    closeBannerAria: 'Close announcement banner',
    verifyAct: 'Verify a Deed',
    verifyActFull: 'Verify an Academic Deed',
    enterWorkspace: 'Go to my workspace',
    loginOrRegister: 'Sign in or Create Account',
    loginShort: 'Sign in',
    createCandidate: 'Create candidate account',
    toggleThemeAria: 'Toggle light or dark theme',
    openMenuAria: 'Open navigation menu',
    closeMenuAria: 'Close menu',
    anchors: [
      { id: 'fonctionnalites', label: 'Features' },
      { id: 'profils', label: 'Role Spaces' },
      { id: 'entites', label: 'Entities' },
      { id: 'comment-ca-marche', label: 'How It Works' },
      { id: 'verifier-acte', label: 'Verify Deed' },
      { id: 'actualites', label: 'News' },
      { id: 'faq', label: 'FAQ' },
      { id: 'contact', label: 'Contact' },
    ],
    languageLabel: 'Language',
  },
  hero: {
    title: 'Official, rigorous, and unified academic management.',
    subtitle:
      'GP7 Web centralizes student records, UEH admissions, course registrations, multi-entity deliberations, and issuance of QR-verifiable academic deeds.',
    admissionBtn: 'UEH Admissions',
    verifyLink: 'Verify the authenticity of a diploma or transcript',
    systemsLabel: 'Supported Systems',
    systemsValue: 'Cohort & Credit',
    controlsLabel: 'Built-in Controls',
    controlsValue: 'Notes 3 & 5 Active',
    traceabilityLabel: 'Traceability',
    traceabilityValue: 'Audit & Official QR',
    mockupHeader: 'GP7 Web · DReg Registrar Cockpit',
    mockupYearPrefix: 'Year',
    kpiStudents: 'Students',
    kpiCourses: 'Course Units',
    kpiActs: 'QR Deeds',
    sampleRecordTitle: 'Sample record preview (demo)',
    sampleRecordBadge: 'Note 3 & 5 OK',
    sampleEntityLabel: 'Entity:',
    sampleLevelLabel: 'Level:',
    sampleLevelValue: 'Preparatory',
    sampleDecisionLabel: 'Decision:',
    sampleDecisionValue: 'Promotion approved',
    sampleActKicker: 'Official A4 Deed',
    sampleActTitle: 'Verified Diploma & Transcript',
    sampleQrTag: 'QR Specimen',
  },
  trust: {
    headline: 'Deployed in pilot phase across 4 entities of the State University of Haiti',
  },
  stats: {
    studentsLabel: 'Student Records',
    studentsSub: 'Registered across 4 entities',
    coursesLabel: 'Cataloged Courses',
    coursesSub: 'Mandatory & elective',
    actsLabel: 'Academic Deeds',
    actsSub: 'Verifiable by QR code',
    entitiesLabel: 'Pilot Entities',
    entitiesSub: 'Active internal rules',
    passRateLabel: 'Regular Progress',
    passRateSub: 'Active or graduated',
    footnote: 'Demonstration figures computed live from the GP7 Web pilot database.',
  },
  features: {
    kicker: 'Full functional coverage',
    title: 'Ten integrated modules from admission to graduation',
    subtitle:
      'Every stage of university life follows UEH rules to eliminate duplicate entry and secure academic decisions.',
    items: [
      {
        numero: '01',
        titre: 'Matriculation & Course Registration',
        description:
          'Direct import of admitted candidates from admission.ueh.edu.ht, standardized UEH student code generation, and controlled course selection.',
      },
      {
        numero: '02',
        titre: '360° Student Record',
        description:
          'Complete view combining identity (NIF/CIN), progression by level, payments, grades, absences, academic movements, and automatic duplicate detection.',
      },
      {
        numero: '03',
        titre: 'Grade Entry & Import',
        description:
          'Secure grading sheet for professors and secretariats with automatic averages, guided Excel import, and mandatory justification for edits.',
      },
      {
        numero: '04',
        titre: 'Deliberations & Progression Decisions',
        description:
          'Rule engine tailored to each entity (Cohort FAMV/FLA, Credit IERAH/FASCH) to batch-compute passes, retakes, failures, and record closures.',
      },
      {
        numero: '05',
        titre: 'QR-Verified Academic Deeds',
        description:
          'A4-formatted transcripts, attestations, certificates, and diplomas equipped with a unique serial number and online verifiable QR code.',
      },
      {
        numero: '06',
        titre: 'Statistics & Reports',
        description:
          'Decision dashboards by entity, program, cohort, course, and gender, with structured exports for the Rectorate and Deanships.',
      },
      {
        numero: '07',
        titre: 'Users & Permissions Management',
        description:
          'Granular access control across institutional roles, entity isolation, two-factor authentication, and centralized account administration.',
      },
      {
        numero: '08',
        titre: 'Audit Log & Traceability',
        description:
          'Timestamped, tamper-evident logging of payment validations, grade rectifications, deed issuances or revocations, and critical actions.',
      },
      {
        numero: '09',
        titre: 'Academic Calendar',
        description:
          'Management of quarters, regular and retake sessions, registration windows, and official result publication dates.',
      },
      {
        numero: '10',
        titre: 'Institutional Communication',
        description:
          'Broadcast official announcements targeted by entity or profile (students, faculty, registrars) and real-time regulatory alerts.',
      },
    ],
  },
  profiles: {
    kicker: 'Role-adapted ergonomics',
    title: 'A workspace designed for every university role',
    subtitle:
      'Select a profile below to preview its dedicated interface and daily tools.',
    testSpacePrefix: 'Try workspace:',
    viewPrefix: 'View:',
    items: [
      {
        id: 'ETUDIANT',
        onglet: 'Student',
        titre: 'Clear tracking of your university journey',
        sousTitre: 'Personal space · Grades, registration & documents',
        ecranExemple: 'My academic record · UEH-2021-FAMV-00101',
        avantages: [
          'View published grades and averages by course unit',
          'Guided course registration with prerequisite and credit checks',
          'Track dossier verification status and tuition fee payments',
          'Direct access to official transcripts, timetables, and exam dates',
        ],
        apercuLignes: [
          { libelle: 'Record verification (Note 3)', valeur: 'Confirmed', etat: 'ok' },
          { libelle: 'Tuition fees (Note 5)', valeur: 'Paid · 1,500 HTG', etat: 'ok' },
          { libelle: '2025-2026 P1 Registration', valeur: '24 credits validated', etat: 'info' },
          { libelle: 'Previous session average', valeur: '74.20 / 100 · Good', etat: 'ok' },
        ],
      },
      {
        id: 'PROFESSEUR',
        onglet: 'Professor',
        titre: 'Streamlined management of courses, exams & grades',
        sousTitre: 'Faculty space · Grading & thesis supervision',
        ecranExemple: 'Grade sheet · AGR-204 Plant Physiology',
        avantages: [
          'Roster and attendance sheets for students enrolled in each course',
          'Fast entry of midterm, final, and retake exam scores',
          'Excel spreadsheet import with 0–100 boundary validation',
          'Track supervised theses and view defense schedules',
        ],
        apercuLignes: [
          { libelle: 'Assigned courses (2025-2026)', valeur: '3 units · 128 students', etat: 'info' },
          { libelle: 'Midterm grade entry', valeur: '100% completed', etat: 'ok' },
          { libelle: 'Grades pending approval', valeur: '1 group to finalize', etat: 'alerte' },
          { libelle: 'Supervised theses', valeur: '4 seniors tracked', etat: 'info' },
        ],
      },
      {
        id: 'SECRETARIAT',
        onglet: 'Secretariat / Registrar',
        titre: 'Rigorous control of records and registrations',
        sousTitre: 'Entity registrar · Daily operations',
        ecranExemple: 'Academic desk · Verification & Matriculation',
        avantages: [
          'Fast import and matriculation of admitted students from admission.ueh.edu.ht',
          'Regulatory validation of dossiers (Note 3) and bank slips (Note 5)',
          'Instant detection of duplicate NIF, CIN, or existing student codes',
          'Print registration forms with photo and A4 attendance sheets',
        ],
        apercuLignes: [
          { libelle: 'Admissions ready for matriculation', valeur: '8 verified files', etat: 'info' },
          { libelle: 'NIF/CIN duplicate check', valeur: '1 alert to review', etat: 'alerte' },
          { libelle: 'Bank slips validated this month', valeur: '134 payments', etat: 'ok' },
          { libelle: 'Generated A4 sheets', valeur: 'Ready to print', etat: 'ok' },
        ],
      },
      {
        id: 'DOYEN',
        onglet: 'Dean',
        titre: 'Academic steering and sovereign deliberations',
        sousTitre: 'Entity Dean’s Office · Quality & decisions',
        ecranExemple: 'Deliberation board · Specialty Year 2',
        avantages: [
          'Run and approve deliberations using faculty-specific thresholds',
          'Review borderline cases (scores 0.1 away from threshold, retakes)',
          'Oversee official grade publication and thesis defense juries',
          'Customize entity branding (logo, seal, contact info on deeds)',
        ],
        apercuLignes: [
          { libelle: 'Cohort pass rate', valeur: '78.6% (P2 session)', etat: 'ok' },
          { libelle: 'Borderline cases', valeur: '4 files to review', etat: 'alerte' },
          { libelle: 'Scheduled defenses', valeur: '12 juries approved', etat: 'info' },
          { libelle: 'Deeds signed by Dean', valeur: 'Signature compliant', etat: 'ok' },
        ],
      },
      {
        id: 'ADMIN',
        onglet: 'Administrator / DReg',
        titre: 'Central governance, security & UEH consistency',
        sousTitre: 'Rectorate & Office of the Registrar',
        ecranExemple: 'Cross-entity oversight · Audit & General settings',
        avantages: [
          'Consolidated view across all pilot entities (FAMV, FLA, IERAH/ISSERS, FASCH)',
          'Issuance, national registry, and secure revocation of academic deeds',
          'RBAC permission matrix per profile and full audit log monitoring',
          'Global platform configuration, official banners, and maintenance mode',
        ],
        apercuLignes: [
          { libelle: 'Connected entities', valeur: '4 active pilot entities', etat: 'ok' },
          { libelle: 'Immutable audit log', valeur: '100% traceability active', etat: 'ok' },
          { libelle: 'Approved official deeds', valeur: 'QR registry synced', etat: 'info' },
          { libelle: 'Notes 3 & 5 rules', valeur: 'Enforced globally', etat: 'ok' },
        ],
      },
    ],
  },
  simulator: {
    kicker: 'Academic rules engine',
    title: 'Simulate decisions according to each entity’s regulations',
    subtitle:
      'GP7 Web embeds the exact thresholds for Cohort (FAMV, FLA) and Credit (IERAH/ISSERS, FASCH) systems. Test a student’s evaluation live.',
    activeRuleLabel: 'Active regulation:',
    entityLabel: 'University entity',
    cycleLabel: 'Evaluated cycle / level',
    cyclePropa: 'Preparatory / Level 1',
    cycleSpec: 'Specialty / Bachelor',
    avgLabel: 'Overall average obtained (out of 100)',
    passedCoursesLabel: 'Courses passed',
    passedCoursesUnit: 'courses',
    creditsLabel: 'Accumulated credits',
    creditsUnit: 'cr.',
    retakesLabel: 'Failed attempts / retakes on a single course',
    retakesMaxSuffix: '/ 3 max',
    decisionSuccess: 'Decision: Pass / Admitted',
    decisionRetake: 'Decision: Retake Required',
    decisionClosed: 'Decision: Record Closed (Regulation)',
    decisionFail: 'Decision: Fail',
    mentionPrefix: 'Honors:',
    entityOptions: {
      FAMV: 'FAMV — Agronomy & Veterinary Medicine (Cohort)',
      FLA: 'FLA — Applied Linguistics (Cohort)',
      IERAH: 'IERAH/ISSERS — African Studies (Credit)',
      FASCH: 'FASCH — Human Sciences (Credit)',
    },
    reasons: {
      cohortPass: (avg, min, sigle) =>
        `Average ${avg} ≥ ${min}/100 (${sigle} threshold) → Promotion to next level authorized.`,
      cohortRetake: (avg, min, max) =>
        `Average ${avg} between ${min} and ${max} → Mandatory retake during the July–September session.`,
      cohortFail: (avg, fail, sigle) =>
        `Average ${avg} < ${fail}/100 → Regulatory fail under Cohort system (${sigle}).`,
      ierahPropaPass: (avg, min) =>
        `Level 1 validated with Avg = ${avg} ≥ ${min} → Access to specialty options granted.`,
      ierahPropaRetake: (avg, min, max) =>
        `Avg = ${avg} within [${min} ; ${max}[ → Retake required for failed courses.`,
      ierahPropaFail: (avg, min, rate) =>
        `Avg = ${avg} < ${min} and insufficient pass rate (< ${rate}%) → Fail.`,
      ierahSpecPass: (courses, cMin, cMax, avg) =>
        `${courses} courses passed (norm ${cMin} to ${cMax} courses) and Avg = ${avg} → Pass in specialty.`,
      ierahSpecFail: (rate, courses) =>
        `Fewer than ${rate}% of required courses passed (${courses} passed) → Fail in specialty.`,
      ierahSpecRetake: (courses, cMin, avg) =>
        `${courses} courses passed / ${cMin} required (Avg = ${avg}) → Retake required for failed units.`,
      faschClosed: (retakes, maxRetakes) =>
        `Cap reached: ${retakes} failed retakes on one course (max ${maxRetakes} per FASCH rules) → Regulatory closure of student record.`,
      faschPropaPass: (courses, req, avg) =>
        `${courses} courses validated (≥ ${req} required in preparatory) with Avg = ${avg} → Promotion to specialty.`,
      faschPropaRetake: (courses, req, maxRetakes) =>
        `${courses}/${req} courses passed → Retake required (within the ${maxRetakes}-attempt limit per course).`,
      faschPropaFail: (courses, req) =>
        `Only ${courses}/${req} courses validated → FASCH preparatory requirements not met.`,
      faschSpecPass: (credits, req, avg) =>
        `${credits} credits earned (≥ ${req} required) and Avg = ${avg} → Specialty level validated.`,
      faschSpecRetake: (credits, req) =>
        `${credits}/${req} accumulated credits → Retake required to reach the ${req} regulatory credits.`,
      faschSpecFail: (credits, req) =>
        `${credits} accumulated credits (< ${req} required) → Fail at FASCH specialty level.`,
    },
  },
  entitiesSection: {
    kicker: 'UEH Pilot Scope',
    title: 'Four academic entities configured in GP7 Web',
    regimePrefix: 'System:',
    cohortLabel: 'Cohort',
    creditLabel: 'Credit',
    propaLabel: 'Preparatory',
    specLabel: 'Specialties',
    optionsWord: 'options',
    periodsLabel: 'Terms',
    passThresholdLabel: 'Pass threshold',
    admissionKicker: 'Unified UEH Entrance Exam & Admissions Portal',
    admissionTitle:
      'Open entities, 6-step candidate journey & practical guidelines',
    admissionSubtitle:
      'Create your candidate account, verify your email, complete your file (up to 3 choices), and track your results directly in GP7 Web.',
    accessAdmissionsBtn: 'Access admissions',
    explorerLabel:
      'Available entities and programs (click an entity to inspect its options and entrance exams)',
    openStatus: 'Applications open',
    closedStatus: 'Closed',
    shiftsLabel: 'Shifts:',
    programWord: 'program',
    programsWord: 'programs',
    programsOptionsLabel: 'Programs / options:',
    examSubjectsLabel: 'Entrance exam subjects:',
    applyToPrefix: 'Apply to',
    stepsTitle: '6 steps to submit your application to UEH',
    stepWord: 'Step',
    steps6: [
      {
        num: '1',
        titre: 'Create your account',
        texte:
          'Use "Sign in or Create Account" with a valid email and a strong password. Confirm your email via the automated link.',
      },
      {
        num: '2',
        titre: 'Complete your profile',
        texte:
          'Fill in your personal details, address (department and commune), and secondary/higher education background.',
      },
      {
        num: '3',
        titre: 'Upload your documents',
        texte:
          'Prepare and upload birth certificate, ID photo, Bacc II diploma, and NIF/NINU in PDF, JPG, or PNG format (≤ 2 MB).',
      },
      {
        num: '4',
        titre: 'Choose entity and program',
        texte:
          'Review available entities, select your desired track and shift (AM/PM) with your SEQ/TILL payment references.',
      },
      {
        num: '5',
        titre: 'Submit your application',
        texte:
          'Review all information carefully and confirm submission. You will receive an email with your official file number.',
      },
      {
        num: '6',
        titre: 'Track your application',
        texte:
          'Sign in regularly to check validation status, exam room assignment, and published admission results.',
      },
    ],
    tipsTitle: 'Practical tips for your application',
    tipsSubtitle:
      '7 official recommendations to follow before and after submission',
    tips7: [
      {
        num: '1',
        titre: 'Read instructions carefully',
        detail:
          'Take time to review every guideline before starting to avoid errors and delays.',
      },
      {
        num: '2',
        titre: 'Use a valid email address',
        detail:
          'Provide an active email you check regularly for confirmations and exam results.',
      },
      {
        num: '3',
        titre: 'Prepare required documents',
        detail:
          'Gather certificates, diplomas, ID photos, and bank receipt ahead of time.',
      },
      {
        num: '4',
        titre: 'Respect deadlines',
        detail:
          'Submit your application well before the closing date to avoid last-minute issues.',
      },
      {
        num: '5',
        titre: 'Verify your information',
        detail:
          'Double-check every field before submission to guarantee complete accuracy.',
      },
      {
        num: '6',
        titre: 'Print and keep your receipt',
        detail:
          'Print your pre-registration slip showing your dossier number right after submission.',
      },
      {
        num: '7',
        titre: 'Monitor communications',
        detail:
          'Check your inbox (and spam folder) regularly for exam summons and results.',
      },
    ],
    readyTitle: 'Ready to begin?',
    readyText:
      'Create your candidate account, verify your email, and print your slip as soon as you submit.',
    myAdmissionSpace: 'My admission space',
    createMyAccount: 'Create my account',
  },
  howItWorks: {
    kicker: 'End-to-end academic workflow',
    title: 'How the full cycle operates inside GP7 Web',
    steps: [
      {
        etape: '01',
        titre: 'Admission Imported',
        detail:
          'Import admitted candidates from admission.ueh.edu.ht and generate the UEH student ID.',
      },
      {
        etape: '02',
        titre: 'Record Verification',
        detail:
          'Check identity documents (NIF/CIN) and regulatory compliance (Note 3).',
      },
      {
        etape: '03',
        titre: 'Course Registration',
        detail:
          'Confirm tuition payment (Note 5), then select mandatory and elective courses.',
      },
      {
        etape: '04',
        titre: 'Grades & Deliberations',
        detail:
          'Controlled score entry, automated average/credit calculation, and jury decision.',
      },
      {
        etape: '05',
        titre: 'Academic Deed',
        detail:
          'A4 issuance of transcript, attestation, or diploma with a verifiable QR code.',
      },
    ],
  },
  verifyAct: {
    kicker: 'Public verification service',
    title: 'Verify the authenticity of an academic deed',
    subtitle:
      'Employers, partner universities, and students can instantly verify a diploma, transcript, or certificate using its serial number or QR code.',
    examplesLabel: 'Sample serial numbers to test:',
    testUnknownBtn: 'Test unknown code',
    inputPlaceholder: 'E.g. UEH-DREG-FAMV-2025-00101 or VERIF-FAMV-00101-UEH',
    submitBtn: 'Verify deed',
    emptyPrompt:
      'Enter a serial number above to query the official DReg registry.',
    notFoundTitle: (q) => `No deed registered under reference "${q}"`,
    notFoundHint:
      'Check the spelling of the serial number or contact the Office of the Registrar for manual verification.',
    validTitle: 'Authentic and valid deed',
    revokedTitle: 'Revoked deed — Not valid',
    holderLabel: 'Holder',
    archivedFallback: 'Archived record',
    studentCodeLabel: 'UEH Student Code',
    entityProgramLabel: 'Entity & Program',
    natureMentionLabel: 'Type & Honors',
    issueDateLabel: 'Issue Date',
    signatoryLabel: 'Signatory',
    diplomaLabel: 'University Diploma',
    attestationLabel: 'Certificate of Achievement',
    transcriptLabel: 'Official Transcript',
  },
  security: {
    kicker: 'Trust & institutional compliance',
    title: 'Security, traceability, and data privacy',
    subtitle:
      'Built for a national public university, the platform protects the integrity of every grade, payment, and diploma issued.',
    items: [
      {
        titre: 'Role-Based Access Control (RBAC)',
        description:
          'Seven isolated profiles ensuring each user accesses only authorized modules and entities.',
      },
      {
        titre: 'Two-Factor Authentication (2FA)',
        description:
          '6-digit verification enforced for leadership, internal audit, and system admin accounts.',
      },
      {
        titre: 'Tamper-Evident Audit Log',
        description:
          'Every grade change (with mandatory justification), bank slip validation, or deed issuance is timestamped.',
      },
      {
        titre: 'QR-Secured Deeds',
        description:
          'Unique serial number and instant online check to distinguish valid or revoked documents.',
      },
      {
        titre: 'Built-in Notes 3 & 5 Locks',
        description:
          'Native blocking of payments without dossier check and registrations without fee clearance.',
      },
      {
        titre: 'Student Data Protection',
        description:
          'Logical isolation of personal data (NIF, CIN, civil status) compliant with DReg procedures.',
      },
    ],
  },
  news: {
    kicker: 'Official communications',
    title: 'DReg news and announcements',
    viewAllBtn: 'View all announcements',
    readMoreBtn: 'Read full announcement',
    allModalTitle: 'All official news and announcements',
    allModalSubtitle: 'Public communications from DReg and pilot entities',
    publishedBy: 'Published by:',
    detailFallbackTitle: 'Official announcement',
    sourceLabel: 'Source:',
    items: [
      {
        id: 'NEWS-1',
        categorie: 'Calendrier',
        date: 'October 14, 2025',
        entite: 'Central DReg',
        titre: 'Opening of course registration for the 2025-2026 academic year',
        resume:
          'Admitted and returning students across the 4 pilot entities can now confirm their course selection after administrative verification.',
        contenuComplet:
          'The Office of the Registrar (DReg) informs the university community that the course registration window for 2025-2026 is open in GP7 Web for FAMV, FLA, IERAH/ISSERS, and FASCH. Per Notes 3 and 5, dossier verification and tuition clearance are required prior to selecting mandatory and elective courses.',
        auteur: 'Office of the Registrar (DReg)',
      },
      {
        id: 'NEWS-2',
        categorie: 'Système',
        date: 'October 9, 2025',
        entite: 'FAMV · FLA · IERAH · FASCH',
        titre: 'Rollout of public QR verification for diplomas and transcripts',
        resume:
          'Any employer or partner institution can now verify the authenticity of a UEH deed in seconds.',
        contenuComplet:
          'To strengthen academic trust and prevent document forgery, GP7 Web equips every official diploma, attestation, and transcript with a unique serial number and publicly verifiable QR code.',
        auteur: 'UEH Security & Information Systems Unit',
      },
      {
        id: 'NEWS-3',
        categorie: 'Règlement',
        date: 'October 3, 2025',
        entite: 'FASCH · IERAH/ISSERS',
        titre: 'Harmonized automated promotion rules for Credit and Cohort systems',
        resume:
          'Deliberation boards benefit from a rules engine configured to each faculty’s internal regulations.',
        contenuComplet:
          'GP7 Web automatically applies entity-specific thresholds: ≥ 65 average at FAMV, ≥ 60 at FLA, passed course count in specialty at IERAH/ISSERS, and the strict 3-retake cap per course at FASCH.',
        auteur: 'Inter-Entity Academic Commission',
      },
      {
        id: 'NEWS-4',
        categorie: 'Cérémonie',
        date: 'September 26, 2025',
        entite: 'FAMV — Damien',
        titre: 'Completion of thesis defenses and 2024-2025 minutes publication',
        resume:
          'Jury-approved defense minutes are now archived and linked to graduation records.',
        contenuComplet:
          'All theses defended at the Faculty of Agronomy and Veterinary Medicine during the latest session are now recorded in GP7 Web with jury composition, honors, and minutes ID.',
        auteur: 'FAMV Dean’s Office & Registrar',
      },
    ],
  },
  calendar: {
    yearPrefix: 'Academic year',
    title: 'Academic calendar milestones',
    milestones: [
      {
        periode: 'September – October 2025',
        titre: 'Admission import & verification (Note 3)',
        detail:
          'Check NIF/CIN documents and matriculate candidates from admission.ueh.edu.ht.',
        etat: 'In progress',
      },
      {
        periode: 'October 2025 – February 2026',
        titre: 'Course registration & 1st term',
        detail:
          'Tuition payment clearance (Note 5) and selection of mandatory and elective courses.',
        etat: 'Open',
      },
      {
        periode: 'February – June 2026',
        titre: '2nd term & regular exams',
        detail: 'Instruction, midterm/final exams, and grade entry in GP7 Web.',
        etat: 'Scheduled',
      },
      {
        periode: 'July – September 2026',
        titre: 'Retake session & annual deliberations',
        detail:
          'Retake exams, automated decision calculation, and thesis defenses.',
        etat: 'Upcoming',
      },
    ],
  },
  help: {
    kicker: 'Resources & onboarding',
    title: 'Help, guides, and user support',
    cards: {
      guideTitle: 'User Guide',
      guideDesc: 'Full DReg & registrar procedures.',
      tourTitle: 'Guided Tour',
      tourDesc: 'Interactive discovery of role spaces.',
      tutorialsTitle: 'Short Tutorials',
      tutorialsDesc: 'Practical 4-step quick sheets.',
      helpCenterTitle: 'Help Center',
      helpCenterDesc: 'FAMV, FLA, IERAH & FASCH rules.',
      supportTitle: 'Technical Support',
      supportDesc: 'Direct assistance from DReg.',
    },
    tourModalTitle: 'Guided Tour — Discover GP7 Web in 4 steps',
    tourModalSubtitle: 'Quick-start walkthrough for visitors and new users',
    tourSteps: [
      '1. Explore the 5 profiles above: preview Student, Professor, Secretariat, Dean, or Admin/DReg environments in one click.',
      '2. Simulate a deliberation: compare Cohort (FAMV, FLA) and Credit (IERAH, FASCH) rules in the Rules Engine section.',
      '3. Verify a diploma: click a sample serial number under Verify Deed to inspect its QR code and status.',
      '4. Sign in: access all application modules using the demonstration role cards on the login screen.',
    ],
    closeBtn: 'Close',
    guides: [
      {
        id: 'guide',
        titre: 'GP7 Web User Guide',
        badge: 'Full manual',
        resume:
          'Walk through official workflows: matriculation, Notes 3 & 5, grading, and deliberations.',
        etapes: [
          '1. Matriculation: import admitted candidates from admission.ueh.edu.ht or create a verified student record.',
          '2. Regulatory Check (Note 3 & Note 5): verify NIF/CIN before approving bank slips.',
          '3. Course Registration: choose program, mandatory courses, and electives within credit caps.',
          '4. Grading & Deliberations: enter or import grades, then run automated entity deliberation rules.',
          '5. Deeds & A4 Printing: generate transcripts, attestations, and diplomas with verifiable QR codes.',
        ],
      },
      {
        id: 'tutoriels',
        titre: 'Short Task Tutorials',
        badge: '4 quick guides',
        resume: 'Concise step-by-step guides for the most common registrar tasks.',
        etapes: [
          'Tutorial A — Verify dossier & validate payment: open Verification, search by code/NIF, confirm Note 3, then approve payment.',
          'Tutorial B — Simulate & approve deliberation: filter cohort, inspect borderline scores, and publish minutes.',
          'Tutorial C — Issue QR deed: pick student and template (Transcript, Attestation, Diploma), preview A4, and print PDF.',
          'Tutorial D — Add student manually: open Student Records, click New Student, check NIF/CIN duplicates.',
        ],
      },
      {
        id: 'centre_aide',
        titre: 'Help Center & Regulations',
        badge: 'Knowledge base',
        resume: 'Detailed answers on FAMV, FLA, IERAH/ISSERS, and FASCH academic rules.',
        etapes: [
          'FAMV (Cohort): 3-year preparatory + 2-year specialty (6 options). Pass ≥ 65, retake 60–65, fail < 60.',
          'FLA (Cohort): 2-year preparatory + 2-year specialty (2 options). Pass ≥ 60, retake 40–60, fail < 40.',
          'IERAH/ISSERS (Credit): Level 1 (Avg ≥ 60) then specialty (4 to 7 passed courses). Retake 55–60.',
          'FASCH (Credit): Preparatory (8 courses at Avg ≥ 60), then 30 credits per specialty level. Strict 3-retake limit.',
        ],
      },
    ],
  },
  faq: {
    kicker: 'Frequently asked questions',
    title: 'FAQ',
    items: [
      {
        id: 'faq-1',
        question: 'How do I access my GP7 Web workspace for the first time?',
        reponse:
          'Click "Sign in or Create Account" at the top of the page, then enter your UEH student code, NIF, CIN, or email. In demo mode you can also launch any role in one click.',
      },
      {
        id: 'faq-2',
        question: 'What is the official UEH student code format in GP7 Web?',
        reponse:
          'The standardized ID defaults to UEH-YYYY-ENT-NNNNN (e.g. UEH-2021-FAMV-00101), where YYYY is cohort year, ENT is entity code, and NNNNN is the unique sequence.',
      },
      {
        id: 'faq-3',
        question: 'Why might my course registration be blocked?',
        reponse:
          'Per official regulations, three conditions must be met: dossier verified (Note 3), tuition fees paid (Note 5), and academic promotion rules satisfied.',
      },
      {
        id: 'faq-4',
        question: 'How are decisions calculated between Cohort and Credit entities?',
        reponse:
          'FAMV and FLA use Cohort averages (65/100 at FAMV, 60/100 at FLA). IERAH/ISSERS and FASCH apply Credit rules including passed course counts and FASCH’s 3-retake limit.',
      },
      {
        id: 'faq-5',
        question: 'Can an employer or foreign university verify a UEH diploma?',
        reponse:
          'Yes. The public "Verify Deed" section lets anyone enter the serial number or QR code from a GP7 Web diploma, transcript, or attestation to confirm its validity immediately.',
      },
      {
        id: 'faq-6',
        question: 'What if I forget my password or encounter a 2FA block?',
        reponse:
          'From the login screen, use "Forgot password?" to request a reset or contact your entity registrar with valid ID.',
      },
      {
        id: 'faq-7',
        question: 'How are transfers, study leaves, and credit equivalencies handled?',
        reponse:
          'The Academic Movements module records study leaves, credit equivalencies, dossier reopenings, and inter-entity transfers reviewed by the Dean and DReg.',
      },
      {
        id: 'faq-8',
        question: 'Can grades be modified after initial entry?',
        reponse:
          'Any modification of a saved grade requires an authorized role and a mandatory official reason. Both old and new values, author, and timestamp remain permanently in the audit log.',
      },
    ],
  },
  contact: {
    kicker: 'Office of the Registrar',
    title: 'Contact DReg or GP7 Web Support',
    subtitle:
      'For questions regarding deed authentication, entity account setup, or technical assistance, send us your request using this form.',
    addressLabel: 'Administrative address',
    phoneHoursLabel: 'Phone & office hours',
    emailsLabel: 'Contact emails',
    info: {
      ...LANDING_CONTACT_INFO,
      horaires: 'Monday to Friday · 8:00 AM – 4:00 PM',
      noteDemonstration:
        'Demonstration contact details provided for reference in the GP7 Web pilot environment.',
    },
    sentTitle: 'Message sent to DReg (simulation)',
    sentText: (name, subject, email) =>
      `Thank you ${name}. Your inquiry regarding "${subject}" has been logged for ${email}. A simulated confirmation has been generated.`,
    sendAnotherBtn: 'Send another message',
    errName: 'Please enter your full name.',
    errEmail: 'Please enter a valid email address.',
    errSubject: 'Please specify the subject of your inquiry.',
    errMessage: 'Your message must be at least 10 characters long.',
    nameLabel: 'Full name *',
    namePlaceholder: 'E.g. Marie-Claude Joseph',
    emailLabel: 'Email *',
    emailPlaceholder: 'name@example.ht',
    entityLabel: 'Target entity',
    subjectLabel: 'Subject *',
    subjectPlaceholder: 'E.g. Transcript verification',
    messageLabel: 'Detailed message *',
    messagePlaceholder: 'Describe your request or include your UEH student ID…',
    submitBtn: 'Send message',
  },
  finalCta: {
    title: 'Ready to access your workspace?',
    subtitle:
      'Sign in to GP7 Web or test any of the institutional profiles directly.',
    contactBtn: 'Contact DReg',
  },
  footer: {
    desc: 'Integrated academic management system of the State University of Haiti: matriculation, records, multi-system deliberations, and verifiable deeds.',
    colPlatform: 'Platform',
    colServices: 'Services',
    colHelpLegal: 'Help & Legal',
    colContact: 'Contact (Demo)',
    linkEngine: 'Rules Engine',
    linkEntities: 'Pilot Entities',
    linkSecurity: 'Security',
    linkHelpCenter: 'Help Center',
    linkLegal: 'Legal Notice',
    linkPrivacy: 'Privacy Policy',
    linkTerms: 'Terms of Use',
    linkAccessibility: 'Accessibility',
    linkSitemap: 'Sitemap',
    statusOk: 'Platform operational',
    lightMode: 'Light mode',
    darkMode: 'Dark mode',
    backToTop: 'Back to top',
    legalDocs: {
      mentions: {
        id: 'mentions',
        titre: 'Legal Notice',
        sousTitre: 'Official publisher and governance of GP7 Web',
        sections: [
          {
            titre: 'Platform publisher',
            contenu:
              'GP7 Web is the integrated academic management system of the Office of the Registrar (DReg) of the State University of Haiti (UEH).',
          },
          {
            titre: 'Editorial governance',
            contenu:
              'Office of the Registrar (DReg) in coordination with the Deanships of pilot entities (FAMV, FLA, IERAH/ISSERS, FASCH).',
          },
        ],
      },
      confidentialite: {
        id: 'confidentialite',
        titre: 'Privacy Policy',
        sousTitre: 'Protection of academic records and personal data',
        sections: [
          {
            titre: 'Purpose & collection',
            contenu:
              'Civil status data (name, NIF, CIN, birth date) and academic results are processed strictly for enrollment, deliberations, and deed issuance.',
          },
          {
            titre: 'Restricted access',
            contenu:
              'Personal data is isolated by role and entity. Sensitive views, grade changes, and deed issuances are logged.',
          },
        ],
      },
      conditions: {
        id: 'conditions',
        titre: 'Terms of Use',
        sousTitre: 'Rules governing authenticated workspaces and public verification',
        sections: [
          {
            titre: 'Credentials',
            contenu:
              'Login credentials and 2FA codes are strictly personal. Users are accountable for actions logged under their session.',
          },
        ],
      },
      accessibilite: {
        id: 'accessibilite',
        titre: 'Accessibility Statement',
        sousTitre: 'Digital accessibility commitment for the UEH community',
        sections: [
          {
            titre: 'Standards',
            contenu:
              'GP7 Web honors WCAG AA contrast in light and dark modes, full keyboard navigation, and prefers-reduced-motion settings.',
          },
        ],
      },
      plan: {
        id: 'plan',
        titre: 'Public Sitemap',
        sousTitre: 'Quick links to all public sections and services',
        sections: [
          {
            titre: 'Presentation & Features',
            contenu:
              'Home (#accueil) · Features (#fonctionnalites) · Role Spaces (#profils) · Rules Engine (#moteur-regles) · Entities (#entites)',
          },
          {
            titre: 'Online Services',
            contenu:
              'Verify Deed (#verifier-acte) · Security (#securite) · News (#actualites) · Calendar (#calendrier) · Help (#aide) · FAQ (#faq) · Contact (#contact)',
          },
        ],
      },
    },
  },
};

const HT_LANDING: LandingCopy = {
  nav: {
    dregFull: 'Direksyon Biwo Rejistrè a',
    dregShort: 'DReg · UEH',
    announcementFallback:
      'Enskripsyon pedagojik 2025-2026 la louvri : konsilte kalandriye akademik la epi verifye dosye w.',
    viewCalendar: 'Wè kalandriye a',
    closeBannerAria: 'Fèmen banyè anons la',
    verifyAct: 'Verifye yon ak',
    verifyActFull: 'Verifye yon ak akademik',
    enterWorkspace: 'Ale nan espas mwen',
    loginOrRegister: 'Konekte oswa Kreye yon kont',
    loginShort: 'Konekte',
    createCandidate: 'Kreye yon kont kandida',
    toggleThemeAria: 'Chanje tèm klè oswa fonse',
    openMenuAria: 'Louvri meni navigasyon an',
    closeMenuAria: 'Fèmen meni an',
    anchors: [
      { id: 'fonctionnalites', label: 'Fonksyonalite' },
      { id: 'profils', label: 'Espas pa pwofil' },
      { id: 'entites', label: 'Antite yo' },
      { id: 'comment-ca-marche', label: 'Kòman li mache' },
      { id: 'verifier-acte', label: 'Verifye yon ak' },
      { id: 'actualites', label: 'Nouvèl' },
      { id: 'faq', label: 'Kesyon' },
      { id: 'contact', label: 'Kontak' },
    ],
    languageLabel: 'Lang',
  },
  hero: {
    title: 'Jesyon akademik ofisyèl, solid epi inifye.',
    subtitle:
      'GP7 Web santralize dosye etidyan yo, admisyon UEH yo, enskripsyon pedagojik yo, deliberasyon ant plizyè antite ak livrezon ak akademik ki ka verifye ak kòd QR.',
    admissionBtn: 'Admisyon UEH',
    verifyLink: 'Verifye otantisite yon diplòm oswa relve nòt',
    systemsLabel: 'Rejim yo jere',
    systemsValue: 'Kowòt & Kredi',
    controlsLabel: 'Kontwòl entegre',
    controlsValue: 'Nòt 3 & 5 aktif',
    traceabilityLabel: 'Trasabilite',
    traceabilityValue: 'Odit & QR ofisyèl',
    mockupHeader: 'GP7 Web · Tablo Rejistrè DReg',
    mockupYearPrefix: 'Ane',
    kpiStudents: 'Etidyan',
    kpiCourses: 'Inite ans.',
    kpiActs: 'Ak QR',
    sampleRecordTitle: 'Apèsi dosye tip (egzanp)',
    sampleRecordBadge: 'Nòt 3 & 5 OK',
    sampleEntityLabel: 'Antite :',
    sampleLevelLabel: 'Nivo :',
    sampleLevelValue: 'Pwopedetik',
    sampleDecisionLabel: 'Desizyon :',
    sampleDecisionValue: 'Pasaj otorize',
    sampleActKicker: 'Ak ofisyèl A4',
    sampleActTitle: 'Diplòm & Relve sekirize',
    sampleQrTag: 'Echantiyon QR',
  },
  trust: {
    headline: 'Deplwaye an faz pilòt nan 4 antite Inivèsite Leta d Ayiti',
  },
  stats: {
    studentsLabel: 'Dosye etidyan',
    studentsSub: 'Imatrikile sou 4 antite',
    coursesLabel: 'Kou referanse',
    coursesSub: 'Obligatwa & opsyonèl',
    actsLabel: 'Ak akademik',
    actsSub: 'Verifyab ak kòd QR',
    entitiesLabel: 'Antite pilòt',
    entitiesSub: 'Règleman pwòp aktif',
    passRateLabel: 'Pakou regilye',
    passRateSub: 'An kou oswa diplome',
    footnote: 'Done demonstrasyon ki kalkile an dirèk apati baz pilòt GP7 Web la.',
  },
  features: {
    kicker: 'Kouvèti fonksyonèl konplè',
    title: 'Dis modil entegre depi admisyon rive nan diplòm',
    subtitle:
      'Chak etap nan lavi inivèsitè a encadre pa règ UEH yo pou evite doub antre epi sekirize desizyon akademik yo.',
    items: [
      {
        numero: '01',
        titre: 'Imatrikilasyon ak enskripsyon pedagojik',
        description:
          'Enpòtasyon dirèk kandida ki admèt depi admission.ueh.edu.ht, kreyasyon kòd etidyan UEH ak chwa kou obligatwa ak opsyonèl.',
      },
      {
        numero: '02',
        titre: 'Dosye etidyan 360°',
        description:
          'Apèsi konplè ak idantite (NIF/CIN), pakou pa nivo, pèman, nòt, absans, mouvman akademik ak deteksyon otomatik doublon.',
      },
      {
        numero: '03',
        titre: 'Antre ak enpòtasyon nòt',
        description:
          'Griy sekirize pou pwofesè ak sekretarya ak kalkil otomatik mwayèn, enpòtasyon Excel ak jistifikasyon obligatwa pou nenpòt koreksyon.',
      },
      {
        numero: '04',
        titre: 'Deliberasyon ak desizyon pasaj',
        description:
          'Motè règ adapte ak chak antite (Kowòt FAMV/FLA, Kredi IERAH/FASCH) pou kalkile admisyon, repriz, echèk ak fèmti dosye.',
      },
      {
        numero: '05',
        titre: 'Ak akademik ak kòd QR',
        description:
          'Edisyon A4 pou relve nòt, atestasyon, sètifika ak diplòm ak nimewo seri inik epi kòd QR ki verifyab sou entènèt.',
      },
      {
        numero: '06',
        titre: 'Estatistik ak rapò',
        description:
          'Tablo bò pou pran desizyon pa antite, pwogram, kowòt, kou ak sèks, ak ekspòtasyon pou Rektora ak Dwayen yo.',
      },
      {
        numero: '07',
        titre: 'Jesyon itilizatè ak pèmisyon',
        description:
          'Kontwòl aksè presi sou pwofil enstitisyonèl yo, separasyon pa antite, doub otantifikasyon ak jesyon santralize kont yo.',
      },
      {
        numero: '08',
        titre: 'Jounal odit ak trasabilite',
        description:
          'Anrejistreman ak dat ak lè pou validasyon pèman, koreksyon nòt, emisyon oswa revokasyon ak ak aksyon kritik yo.',
      },
      {
        numero: '09',
        titre: 'Kalandriye akademik',
        description:
          'Jesyon kadrimès, sesyon òdinè ak repriz, peryòd enskripsyon ak dat piblikasyon rezilta yo.',
      },
      {
        numero: '10',
        titre: 'Kominikasyon enstitisyonèl',
        description:
          'Difizyon anons ofisyèl sible pa antite oswa pa pwofil (etidyan, pwofesè, rejistrarya) ak alèt reglemantè an tan reyèl.',
      },
    ],
  },
  profiles: {
    kicker: 'Ègonomi adapte ak wòl la',
    title: 'Yon espas ki fèt pou chak pwofil inivèsitè',
    subtitle:
      'Chwazi yon pwofil anba a pou dekouvri entèfas dedye li ak zouti chak jou li yo.',
    testSpacePrefix: 'Teste espas',
    viewPrefix: 'Vi',
    items: [
      {
        id: 'ETUDIANT',
        onglet: 'Etidyan',
        titre: 'Swivi klè nan pakou inivèsitè ou',
        sousTitre: 'Espas pèsonèl · Nòt, enskripsyon ak dokiman',
        ecranExemple: 'Dosye akademik mwen · UEH-2021-FAMV-00101',
        avantages: [
          'Konsilte nòt ki pibliye yo ak mwayèn pa inite ansèyman',
          'Enskripsyon pedagojik gide ak kontwòl prerekiz ak kredi',
          'Swiv estati verifikasyon dosye ak frè eskolarite yo',
          'Aksè dirèk ak relve ofisyèl, orè kou ak kalandriye egzamen',
        ],
        apercuLignes: [
          { libelle: 'Verifikasyon dosye (Nòt 3)', valeur: 'Konfime', etat: 'ok' },
          { libelle: 'Frè eskolarite (Nòt 5)', valeur: 'Peye · 1 500 HTG', etat: 'ok' },
          { libelle: 'Enskripsyon 2025-2026 P1', valeur: '24 kredi valide', etat: 'info' },
          { libelle: 'Mwayèn sesyon anvan', valeur: '74,20 / 100 · Assez Bien', etat: 'ok' },
        ],
      },
      {
        id: 'PROFESSEUR',
        onglet: 'Pwofesè',
        titre: 'Jesyon senplifye kou, egzamen ak nòt',
        sousTitre: 'Espas ansèyan · Antre nòt ak ankadreman',
        ecranExemple: 'Griy evalyasyon · AGR-204 Fizyoloji vejetal',
        avantages: [
          'Lis etidyan ki enskri ak fich prezans pou chak kou',
          'Antre rapid nòt intra, egzamen final ak repriz',
          'Enpòtasyon fèy Excel ak kontwòl limit 0–100',
          'Swivi memwa ak kalandriye soutnans yo',
        ],
        apercuLignes: [
          { libelle: 'Kou afekte (2025-2026)', valeur: '3 inite · 128 etidyan', etat: 'info' },
          { libelle: 'Antre nòt intra', valeur: '100 % konplete', etat: 'ok' },
          { libelle: 'Nòt k ap tann validasyon', valeur: '1 gwoup pou finalize', etat: 'alerte' },
          { libelle: 'Memwa an ankadreman', valeur: '4 etidyan fen etid', etat: 'info' },
        ],
      },
      {
        id: 'SECRETARIAT',
        onglet: 'Sekretarya / Rejistrarya',
        titre: 'Kontwòl solid dosye ak enskripsyon yo',
        sousTitre: 'Rejistrarya antite · Operasyon chak jou',
        ecranExemple: 'Gichè eskolarite · Verifikasyon ak Imatrikilasyon',
        avantages: [
          'Enpòtasyon ak imatrikilasyon rapid etidyan admèt depi admission.ueh.edu.ht',
          'Validasyon reglemantè dosye (Nòt 3) ak bòdwo labank (Nòt 5)',
          'Deteksyon imedya doublon NIF, CIN oswa matrikil',
          'Edisyon fich enskripsyon ak foto epi lis prezans A4',
        ],
        apercuLignes: [
          { libelle: 'Admisyon prè pou imatrikile', valeur: '8 dosye verifye', etat: 'info' },
          { libelle: 'Kontwòl doublon NIF/CIN', valeur: '1 alèt pou verifye', etat: 'alerte' },
          { libelle: 'Bòdwo valide mwa sa a', valeur: '134 pèman', etat: 'ok' },
          { libelle: 'Fich A4 jenere', valeur: 'Prè pou enprime', etat: 'ok' },
        ],
      },
      {
        id: 'DOYEN',
        onglet: 'Dwayen',
        titre: 'Jesyon akademik ak deliberasyon souvren',
        sousTitre: 'Dekanat antite · Kalite ak desizyon',
        ecranExemple: 'Komisyon deliberasyon · Pwomosyon Espesyalite 2',
        avantages: [
          'Lanse epi valide deliberasyon selon papòt fakilte a',
          'Abritraj ka limit yo (mwayèn toupre papòt la, repriz miltip)',
          'Sipèvizyon piblikasyon ofisyèl rezilta ak jiri memwa yo',
          'Pèsonalizasyon idantite antite a (logo, so, kowòdone)',
        ],
        apercuLignes: [
          { libelle: 'To reyisit kowòt', valeur: '78,6 % (sesyon P2)', etat: 'ok' },
          { libelle: 'Dosye ka limit', valeur: '4 dosye pou egzamine', etat: 'alerte' },
          { libelle: 'Soutnans pwograme', valeur: '12 jiri valide', etat: 'info' },
          { libelle: 'Ak vize pa Dekanat', valeur: 'Siyati konfòm', etat: 'ok' },
        ],
      },
      {
        id: 'ADMIN',
        onglet: 'Administratè / DReg',
        titre: 'Gouvènans santral, sekirite ak inite UEH',
        sousTitre: 'Rektora & Direksyon Biwo Rejistrè a',
        ecranExemple: 'Sipèvizyon ant antite · Odit ak Konfigirasyon jeneral',
        avantages: [
          'Vi konsolide sou tout antite pilòt yo (FAMV, FLA, IERAH/ISSERS, FASCH)',
          'Livrezon, rejis nasyonal ak revokasyon sekirize ak akademik yo',
          'Matris RBAC pèmisyon pa pwofil ak siveyans konplè jounal odit la',
          'Konfigirasyon jeneral platfòm nan, anons ofisyèl ak mòd antretyen',
        ],
        apercuLignes: [
          { libelle: 'Antite konekte', valeur: '4 antite pilòt aktif', etat: 'ok' },
          { libelle: 'Jounal odit imutab', valeur: 'Trasabilite 100 % aktif', etat: 'ok' },
          { libelle: 'Ak ofisyèl omologe', valeur: 'Rejis QR senkronize', etat: 'info' },
          { libelle: 'Règ Nòt 3 & 5', valeur: 'Aplike globalman', etat: 'ok' },
        ],
      },
    ],
  },
  simulator: {
    kicker: 'Motè règ akademik',
    title: 'Simile desizyon yo selon règleman chak antite',
    subtitle:
      'GP7 Web entegre papòt pwòp sistèm Kowòt (FAMV, FLA) ak Kredi (IERAH/ISSERS, FASCH). Teste evalyasyon yon dosye an dirèk.',
    activeRuleLabel: 'Règleman aktif :',
    entityLabel: 'Antite inivèsitè',
    cycleLabel: 'Sik / Nivo evalye',
    cyclePropa: 'Pwopedetik / Nivo 1',
    cycleSpec: 'Espesyalite / Lisans',
    avgLabel: 'Mwayèn jeneral (sou 100)',
    passedCoursesLabel: 'Kou reyisi',
    passedCoursesUnit: 'kou',
    creditsLabel: 'Kredi akimile',
    creditsUnit: 'kr.',
    retakesLabel: 'Kantite echèk/repriz sou yon menm kou',
    retakesMaxSuffix: '/ 3 maks',
    decisionSuccess: 'Desizyon : Siksè / Admèt',
    decisionRetake: 'Desizyon : Repriz obligatwa',
    decisionClosed: 'Desizyon : Dosye fèmen (règleman)',
    decisionFail: 'Desizyon : Echèk',
    mentionPrefix: 'Mansyon :',
    entityOptions: {
      FAMV: 'FAMV — Agwonomi ak Medsin Veterinè (Kowòt)',
      FLA: 'FLA — Lengwistik Aplike (Kowòt)',
      IERAH: 'IERAH/ISSERS — Etid Afriken (Kredi)',
      FASCH: 'FASCH — Syans Imèn (Kredi)',
    },
    reasons: {
      cohortPass: (avg, min, sigle) =>
        `Mwayèn ${avg} ≥ ${min}/100 (papòt ${sigle}) → Pasaj nan nivo siperyè otorize.`,
      cohortRetake: (avg, min, max) =>
        `Mwayèn ${avg} ant ${min} ak ${max} → Repriz obligatwa pandan sesyon Jiyè–Septanm.`,
      cohortFail: (avg, fail, sigle) =>
        `Mwayèn ${avg} < ${fail}/100 → Echèk reglemantè nan rejim Kowòt (${sigle}).`,
      ierahPropaPass: (avg, min) =>
        `Nivo 1 valide ak M = ${avg} ≥ ${min} → Aksè nan opsyon espesyalite yo.`,
      ierahPropaRetake: (avg, min, max) =>
        `M = ${avg} nan entèval [${min} ; ${max}[ → Repriz nesesè sou kou ki pa valide yo.`,
      ierahPropaFail: (avg, min, rate) =>
        `M = ${avg} < ${min} epi to validasyon ensifizan (< ${rate} %) → Echèk.`,
      ierahSpecPass: (courses, cMin, cMax, avg) =>
        `${courses} kou reyisi (nòm ${cMin} a ${cMax} kou) ak M = ${avg} → Siksè nan espesyalite.`,
      ierahSpecFail: (rate, courses) =>
        `Mwens pase ${rate} % nan kou egzije yo valide (${courses} kou reyisi) → Echèk nan espesyalite.`,
      ierahSpecRetake: (courses, cMin, avg) =>
        `${courses} kou reyisi / ${cMin} egzije (M = ${avg}) → Repriz nesesè sou inite ki ajoune yo.`,
      faschClosed: (retakes, maxRetakes) =>
        `Limit rive : ${retakes} repriz echwe sou yon menm kou (maks ${maxRetakes} selon règleman FASCH) → Fèmti reglemantè dosye a.`,
      faschPropaPass: (courses, req, avg) =>
        `${courses} kou valide (≥ ${req} egzije nan preparatwa) ak M = ${avg} → Pasaj an espesyalite.`,
      faschPropaRetake: (courses, req, maxRetakes) =>
        `${courses}/${req} kou reyisi → Repriz obligatwa (nan limit ${maxRetakes} tantativ pa kou).`,
      faschPropaFail: (courses, req) =>
        `Sèlman ${courses}/${req} kou valide → Kritè nivo preparatwa FASCH yo pa satisfè.`,
      faschSpecPass: (credits, req, avg) =>
        `${credits} kredi akimile (≥ ${req} egzije) ak M = ${avg} → Nivo espesyalite valide.`,
      faschSpecRetake: (credits, req) =>
        `${credits}/${req} kredi akimile → Repriz obligatwa pou rive nan ${req} kredi reglemantè yo.`,
      faschSpecFail: (credits, req) =>
        `${credits} kredi akimile (< ${req} egzije) → Echèk nan nivo espesyalite FASCH.`,
    },
  },
  entitiesSection: {
    kicker: 'Perimèt pilòt UEH',
    title: 'Kat antite akademik ki konfigire nan GP7 Web',
    regimePrefix: 'Rejim',
    cohortLabel: 'Kowòt',
    creditLabel: 'Kredi',
    propaLabel: 'Pwopedetik',
    specLabel: 'Espesyalite',
    optionsWord: 'opsyon',
    periodsLabel: 'Peryòd',
    passThresholdLabel: 'Papòt siksè',
    admissionKicker: 'Pòtay inifye Konkou & Admisyon UEH',
    admissionTitle:
      'Antite ki louvri, pakou kandida an 6 etap & konsèy pratik',
    admissionSubtitle:
      'Kreye kont kandida w, verifye imèl ou, ranpli dosye w (maks 3 chwa) epi swiv rezilta w dirèkteman nan GP7 Web.',
    accessAdmissionsBtn: 'Ale nan admisyon yo',
    explorerLabel:
      'Antite ak pwogram disponib (klike sou yon antite pou wè opsyon ak eprèv li yo)',
    openStatus: 'Enskripsyon louvri',
    closedStatus: 'Fèmen',
    shiftsLabel: 'Vakasyon :',
    programWord: 'pwogram',
    programsWord: 'pwogram',
    programsOptionsLabel: 'Pwogram / opsyon :',
    examSubjectsLabel: 'Eprèv admisyon :',
    applyToPrefix: 'Postile nan',
    stepsTitle: '6 etap pou soumèt kandidati w nan UEH',
    stepWord: 'Etap',
    steps6: [
      {
        num: '1',
        titre: 'Kreye kont ou',
        texte:
          'Itilize « Konekte oswa Kreye yon kont » ak yon imèl valid ak yon modpas sekirize. Konfime adrès ou ak lyen ki voye otomatikman an.',
      },
      {
        num: '2',
        titre: 'Ranpli pwofil ou',
        texte:
          'Antre enfòmasyon pèsonèl ou, adrès ou (depatman ak komin) ak detay lekòl segondè ak inivèsitè.',
      },
      {
        num: '3',
        titre: 'Telechaje dokiman ou yo',
        texte:
          'Prepare epi enpòte akt nesans, foto idantite, diplòm Bak II ak NIF/NINU nan fòma PDF, JPG oswa PNG (≤ 2 MB).',
      },
      {
        num: '4',
        titre: 'Chwazi antite ak pwogram ou',
        texte:
          'Konsilte antite disponib yo, chwazi filyè ou vle a ak vakasyon ou (AM/PM) ansanm ak referans SEQ/TILL yo.',
      },
      {
        num: '5',
        titre: 'Soumèt kandidati ou',
        texte:
          'Verifye tout enfòmasyon yo epi valide anvwa a. W ap resevwa yon imèl ak nimewo dosye ofisyèl ou pou konsève.',
      },
      {
        num: '6',
        titre: 'Swiv kandidati ou',
        texte:
          'Konekte regilyèman pou swiv validasyon an, sal egzamen ou ak piblikasyon rezilta admisyon yo.',
      },
    ],
    tipsTitle: 'Konsèy pratik pou enskripsyon ou',
    tipsSubtitle: '7 rekòmandasyon ofisyèl pou swiv anvan ak apre validasyon',
    tips7: [
      {
        num: '1',
        titre: 'Li enstriksyon yo ak atansyon',
        detail:
          'Pran tan pou w li tout konsiy yo anvan ou kòmanse pou evite erè.',
      },
      {
        num: '2',
        titre: 'Itilize yon adrès imèl valid',
        detail:
          'Bay yon imèl aktif ou tcheke souvan pou resevwa konfimasyon ak rezilta.',
      },
      {
        num: '3',
        titre: 'Prepare dokiman nesesè yo',
        detail:
          'Rasanble akt, diplòm, foto ak resi labank davans san reta.',
      },
      {
        num: '4',
        titre: 'Respekte delè yo',
        detail:
          'Soumèt dosye w byen lontan anvan dat limit la pou evite blokaj dènye minit.',
      },
      {
        num: '5',
        titre: 'Verifye enfòmasyon yo',
        detail:
          'Reli chak chan ou ranpli ak atansyon pou asire tout done yo egzak.',
      },
      {
        num: '6',
        titre: 'Enprime epi konsève fich la',
        detail:
          'Enprime fich pre-enskripsyon w ak nimewo dosye w la touswit apre ou fin voye l.',
      },
      {
        num: '7',
        titre: 'Rete vijilan pou kominikasyon yo',
        detail:
          'Siveye bwat imèl ou regilyèman (ak spam) pou konvokasyon ak rezilta.',
      },
    ],
    readyTitle: 'Prè pou kòmanse ?',
    readyText:
      'Kreye kont kandida w, konfime imèl ou epi enprime fich ou kou ou fin soumèt.',
    myAdmissionSpace: 'Espas admisyon mwen',
    createMyAccount: 'Kreye kont mwen',
  },
  howItWorks: {
    kicker: 'Chèn akademik metrize',
    title: 'Kòman sik konplè a fonksyone nan GP7 Web',
    steps: [
      {
        etape: '01',
        titre: 'Admisyon enpòte',
        detail:
          'Rekiperasyon kandida ki admèt depi admission.ueh.edu.ht ak kreyasyon matrikil UEH.',
      },
      {
        etape: '02',
        titre: 'Verifikasyon dosye',
        detail: 'Kontwòl pyès idantite (NIF/CIN) ak validasyon reglemantè (Nòt 3).',
      },
      {
        etape: '03',
        titre: 'Enskripsyon pedagojik',
        detail:
          'Pèman frè (Nòt 5), epi seleksyon kou obligatwa ak opsyonèl yo.',
      },
      {
        etape: '04',
        titre: 'Nòt ak deliberasyon',
        detail:
          'Antre nòt anba kontwòl, kalkil otomatik mwayèn/kredi ak desizyon jiri a.',
      },
      {
        etape: '05',
        titre: 'Ak akademik',
        detail:
          'Edisyon A4 pou relve, atestasyon oswa diplòm ki gen kòd QR verifyab.',
      },
    ],
  },
  verifyAct: {
    kicker: 'Sèvis piblik verifikasyon',
    title: 'Verifye otantisite yon ak akademik',
    subtitle:
      'Anplwayè, inivèsite patnè ak etidyan kapab kontwole imedyatman yon diplòm, relve nòt oswa atestasyon apati nimewo seri oswa kòd QR li.',
    examplesLabel: 'Egzanp nimewo seri pou teste :',
    testUnknownBtn: 'Teste yon kòd ki pa egziste',
    inputPlaceholder: 'Egz. UEH-DREG-FAMV-2025-00101 oswa VERIF-FAMV-00101-UEH',
    submitBtn: 'Verifye ak la',
    emptyPrompt:
      'Antre yon nimewo seri anwo a pou konsilte rejis ofisyèl DReg la.',
    notFoundTitle: (q) => `Pa gen okenn ak ki anrejistre sou referans « ${q} »`,
    notFoundHint:
      'Verifye òtograf nimewo seri a oswa kontakte Direksyon Biwo Rejistrè a pou verifikasyon manyèl.',
    validTitle: 'Ak otantik epi valid',
    revokedTitle: 'Ak revòke — Pa valid',
    holderLabel: 'Titilè',
    archivedFallback: 'Dosye achive',
    studentCodeLabel: 'Matrikil UEH',
    entityProgramLabel: 'Antite & Pwogram',
    natureMentionLabel: 'Tip & Mansyon',
    issueDateLabel: 'Dat emisyon',
    signatoryLabel: 'Siyatè',
    diplomaLabel: 'Diplòm inivèsitè',
    attestationLabel: 'Atestasyon reyisit',
    transcriptLabel: 'Relve nòt ofisyèl',
  },
  security: {
    kicker: 'Konfyans ak konfòmite enstitisyonèl',
    title: 'Sekirite, trasabilite ak konfidansyalite done yo',
    subtitle:
      'Konstwi pou yon enstitisyon piblik nasyonal, platfòm nan pwoteje entegrite chak nòt, pèman ak diplòm ki delivre.',
    items: [
      {
        titre: 'Kontwòl aksè pa wòl (RBAC)',
        description:
          'Sèt pwofil separe ki garanti chak itilizatè aksede sèlman ak modil ak antite otorize yo.',
      },
      {
        titre: 'Doub otantifikasyon (2FA)',
        description:
          'Verifikasyon 6 chif aplike pou kont direksyon, odit entèn ak administrasyon sistèm.',
      },
      {
        titre: 'Jounal odit ki pa ka chanje',
        description:
          'Chak koreksyon nòt (ak rezon obligatwa), validasyon bòdwo oswa emisyon ak gen dat ak lè.',
      },
      {
        titre: 'Ak sekirize ak kòd QR',
        description:
          'Nimewo seri inik ak kontwòl sou entènèt pou idantifye ak ki valid oswa revòke.',
      },
      {
        titre: 'Blokaj reglemantè Nòt 3 & 5',
        description:
          'Blokaj natif pèman san kontwòl dosye ak enskripsyon san pèman frè.',
      },
      {
        titre: 'Pwoteksyon dosye etidyan',
        description:
          'Izolasyon lojik done pèsonèl (NIF, CIN, eta sivil) ak respè pwosedi DReg yo.',
      },
    ],
  },
  news: {
    kicker: 'Kominikasyon ofisyèl',
    title: 'Nouvèl ak anons DReg yo',
    viewAllBtn: 'Wè tout anons yo',
    readMoreBtn: 'Li anons konplè a',
    allModalTitle: 'Tout nouvèl ak anons ofisyèl yo',
    allModalSubtitle: 'Kominikasyon piblik DReg ak antite pilòt yo',
    publishedBy: 'Pibliye pa :',
    detailFallbackTitle: 'Anons ofisyèl',
    sourceLabel: 'Sous :',
    items: [
      {
        id: 'NEWS-1',
        categorie: 'Calendrier',
        date: '14 oktòb 2025',
        entite: 'DReg Santral',
        titre: 'Ouvèti enskripsyon pedagojik pou ane 2025-2026 la',
        resume:
          'Etidyan ki admèt ak sa k ap re-enskri nan 4 antite pilòt yo kapab valide chwa kou yo kounye a apre kontwòl administratif.',
        contenuComplet:
          'Direksyon Biwo Rejistrè a (DReg) enfòme tout kominote inivèsitè a ke peryòd enskripsyon pedagojik 2025-2026 la louvri nan GP7 Web pou FAMV, FLA, IERAH/ISSERS ak FASCH.',
        auteur: 'Direksyon Biwo Rejistrè a (DReg)',
      },
      {
        id: 'NEWS-2',
        categorie: 'Système',
        date: '09 oktòb 2025',
        entite: 'FAMV · FLA · IERAH · FASCH',
        titre: 'Deplwaman verifikasyon piblik diplòm ak relve pa kòd QR',
        resume:
          'Nenpòt anplwayè oswa enstitisyon patnè kapab verifye otantisite yon ak UEH nan kèk segonn.',
        contenuComplet:
          'Pou ranfòse konfyans akademik epi anpeche fo dokiman, GP7 Web mete yon nimewo seri inik ak yon kòd QR verifyab sou chak diplòm, atestasyon ak relve nòt ofisyèl.',
        auteur: 'Selil Sekirite & Sistèm Enfòmasyon UEH',
      },
      {
        id: 'NEWS-3',
        categorie: 'Règlement',
        date: '03 oktòb 2025',
        entite: 'FASCH · IERAH/ISSERS',
        titre: 'Amonizasyon kalkil otomatik pasaj nan rejim Kredi ak Kowòt',
        resume:
          'Komisyon deliberasyon yo gen yon motè règ ki adapte ak règleman entèn chak fakilte.',
        contenuComplet:
          'Motè deliberasyon GP7 Web aplike papòt pwòp chak antite : ≥ 65 nan FAMV, ≥ 60 nan FLA, kantite kou reyisi nan IERAH/ISSERS ak limit 3 repriz pa kou nan FASCH.',
        auteur: 'Komisyon Akademik Ant-Antite',
      },
      {
        id: 'NEWS-4',
        categorie: 'Cérémonie',
        date: '26 septanm 2025',
        entite: 'FAMV — Damien',
        titre: 'Fen soutnans memwa ak edisyon pwosè-vèbal 2024-2025 yo',
        resume:
          'Pwosè-vèbal soutnans jiri yo valide yo achive epi lye ak dosye diplomasyon yo.',
        contenuComplet:
          'Tout memwa ki soutni nan Fakilte Agwonomi ak Medsin Veterinè yo anrejistre nan GP7 Web ak konpozisyon jiri yo ak mansyon yo.',
        auteur: 'Dekanat ak Rejistrarya FAMV',
      },
    ],
  },
  calendar: {
    yearPrefix: 'Ane akademik',
    title: 'Repè kalandriye akademik la',
    milestones: [
      {
        periode: 'Septanm – Oktòb 2025',
        titre: 'Enpòtasyon admisyon & verifikasyon (Nòt 3)',
        detail: 'Kontwòl pyès NIF/CIN ak imatrikilasyon depi admission.ueh.edu.ht.',
        etat: 'An kou',
      },
      {
        periode: 'Oktòb 2025 – Fevriye 2026',
        titre: 'Enskripsyon pedagojik & 1ye peryòd',
        detail: 'Pèman frè (Nòt 5), chwa kou obligatwa ak opsyonèl.',
        etat: 'Louvri',
      },
      {
        periode: 'Fevriye – Jen 2026',
        titre: '2e peryòd / Kadrimès & egzamen òdinè',
        detail: 'Kou, evalyasyon intra/final ak antre nòt nan GP7 Web.',
        etat: 'Pwograme',
      },
      {
        periode: 'Jiyè – Septanm 2026',
        titre: 'Sesyon repriz & deliberasyon anyèl',
        detail: 'Eprèv repriz, kalkil otomatik desizyon ak soutnans memwa.',
        etat: 'Ap vini',
      },
    ],
  },
  help: {
    kicker: 'Resous ak akonpayman',
    title: 'Èd, gid ak akonpayman itilizatè yo',
    cards: {
      guideTitle: 'Gid itilizasyon',
      guideDesc: 'Pwosedi konplè DReg & rejistrarya.',
      tourTitle: 'Vizit gide',
      tourDesc: 'Dekouvèt entèaktif espas pa wòl.',
      tutorialsTitle: 'Ti leson rapid',
      tutorialsDesc: 'Fich pratik an 4 etap kle.',
      helpCenterTitle: 'Sant èd',
      helpCenterDesc: 'Règleman FAMV, FLA, IERAH ak FASCH.',
      supportTitle: 'Sipò teknik',
      supportDesc: 'Asistans dirèk nan men DReg.',
    },
    tourModalTitle: 'Vizit gide — Dekouvri GP7 Web an 4 etap',
    tourModalSubtitle: 'Pakou demaraj pou vizitè ak nouvo itilizatè',
    tourSteps: [
      '1. Eksplore 5 pwofil anwo yo : teste espas Etidyan, Pwofesè, Sekretarya, Dwayen oswa Administratè/DReg nan yon sèl klik.',
      '2. Simile yon deliberasyon : konpare règ Kowòt (FAMV, FLA) ak Kredi (IERAH, FASCH) nan seksyon Motè règ yo.',
      '3. Verifye yon diplòm : itilize yon nimewo seri egzanp nan Verifye yon ak pou kontwole kòd QR li.',
      '4. Konekte : aksede ak tout modil yo atravè kat demonstrasyon yo nan ekran koneksyon an.',
    ],
    closeBtn: 'Fèmen',
    guides: [
      {
        id: 'guide',
        titre: 'Gid itilizasyon GP7 Web',
        badge: 'Manyèl konplè',
        resume:
          'Pakouri pwosedi ofisyèl yo : imatrikilasyon, nòt 3 ak 5, antre nòt ak deliberasyon.',
        etapes: [
          '1. Imatrikilasyon : enpòte kandida ki admèt depi admission.ueh.edu.ht oswa kreye yon dosye verifye.',
          '2. Kontwòl reglemantè (Nòt 3 & Nòt 5) : verifye pyès NIF/CIN anvan ou valide bòdwo labank.',
          '3. Enskripsyon pedagojik : chwazi pwogram, kou obligatwa ak opsyonèl nan limit kredi yo.',
          '4. Evalyasyon & deliberasyon : antre nòt yo epi egzekite kalkil otomatik desizyon yo.',
          '5. Ak & enpresyon A4 : jenere relve, atestasyon ak diplòm ak kòd QR verifyab.',
        ],
      },
      {
        id: 'tutoriels',
        titre: 'Ti leson pa tach',
        badge: '4 fich pratik',
        resume: 'Etap senp pou akonpli operasyon ki pi souvan yo.',
        etapes: [
          'Leson A — Verifye yon dosye ak pèman : ouvri Verifikasyon dosye, konfime Nòt 3 epi valide pèman.',
          'Leson B — Simile epi valide deliberasyon : filtre pwomosyon an, revize ka limit yo epi pibliye.',
          'Leson C — Delivre yon ak QR : chwazi etidyan an, gade apèsi A4 epi enprime an PDF.',
          'Leson D — Ajoute yon etidyan manyèlman : ouvri Dosye etidyan epi verifye doublon NIF/CIN.',
        ],
      },
      {
        id: 'centre_aide',
        titre: 'Sant èd ak règleman',
        badge: 'Baz konesans',
        resume: 'Repons detaye sou règ akademik FAMV, FLA, IERAH/ISSERS ak FASCH.',
        etapes: [
          'FAMV (Kowòt) : 3 an pwopedetik + 2 an espesyalite. Siksè M ≥ 65, repriz 60–65, echèk < 60.',
          'FLA (Kowòt) : 2 an pwopedetik + 2 an espesyalite. Siksè M ≥ 60, repriz 40–60, echèk < 40.',
          'IERAH/ISSERS (Kredi) : Nivo 1 (M ≥ 60) epi espesyalite (4 a 7 kou reyisi). Repriz 55–60.',
          'FASCH (Kredi) : Preparatwa (8 kou M ≥ 60), epi 30 kredi pa nivo espesyalite. Maks 3 repriz pa kou.',
        ],
      },
    ],
  },
  faq: {
    kicker: 'Kesyon moun poze souvan',
    title: 'Kesyon ak Repons (FAQ)',
    items: [
      {
        id: 'faq-1',
        question: 'Kòman mwen kapab aksede ak espas GP7 Web mwen pou premye fwa ?',
        reponse:
          'Klike sou bouton « Konekte oswa Kreye yon kont » anwo paj la, epi antre kòd etidyan UEH ou, NIF, CIN oswa imèl ou.',
      },
      {
        id: 'faq-2',
        question: 'Ki fòma ofisyèl kòd etidyan an nan GP7 Web ?',
        reponse:
          'Matrikil la swiv fòma UEH-AAAA-ENT-NNNNN (egzanp UEH-2021-FAMV-00101).',
      },
      {
        id: 'faq-3',
        question: 'Poukisa enskripsyon pedagojik mwen kapab bloke ?',
        reponse:
          'Selon règleman yo, twa kondisyon nesesè : dosye verifye (Nòt 3), frè eskolarite peye (Nòt 5) ak kondisyon pasaj yo respekte.',
      },
      {
        id: 'faq-4',
        question: 'Kòman desizyon yo kalkile ant antite Kowòt ak Kredi ?',
        reponse:
          'FAMV ak FLA fonksyone ak mwayèn Kowòt (65 nan FAMV, 60 nan FLA). IERAH/ISSERS ak FASCH aplike sistèm Kredi ak limit 3 repriz nan FASCH.',
      },
      {
        id: 'faq-5',
        question: 'Èske yon anplwayè oswa inivèsite etranje kapab verifye yon diplòm UEH ?',
        reponse:
          'Wi. Seksyon piblik « Verifye yon ak » la pèmèt nenpòt moun verifye yon diplòm, relve oswa atestasyon touswit.',
      },
      {
        id: 'faq-6',
        question: 'Kisa pou m fè si m bliye modpas mwen oswa si m gen blokaj 2FA ?',
        reponse:
          'Nan ekran koneksyon an, itilize « Bliye modpas ? » oswa kontakte sekretarya antite w la ak yon pyès idantite.',
      },
      {
        id: 'faq-7',
        question: 'Kòman transfè, konje etid oswa ekivalans yo jere ?',
        reponse:
          'Modil « Mouvman akademik » anregistre demann yo epi Dekanat ak DReg valide yo.',
      },
      {
        id: 'faq-8',
        question: 'Èske modifikasyon nòt otorize apre premye antre a ?',
        reponse:
          'Wi, sèlman pou pwofil otorize ak yon rezon ofisyèl obligatwa, epi tout istwa a rete nan jounal odit la.',
      },
    ],
  },
  contact: {
    kicker: 'Direksyon Biwo Rejistrè a',
    title: 'Kontakte DReg oswa sipò GP7 Web la',
    subtitle:
      'Pou nenpòt kesyon sou otantifikasyon yon ak, ouvèti kont oswa asistans teknik, voye demann ou atravè fòm sa a.',
    addressLabel: 'Adrès administratif',
    phoneHoursLabel: 'Telefòn & lè sèvis',
    emailsLabel: 'Imèl kontak',
    info: {
      ...LANDING_CONTACT_INFO,
      horaires: 'Lendi rive vandredi · 8 è – 4 è PM',
      noteDemonstration:
        'Kowòdone demonstrasyon bay pou referans nan anviwònman pilòt GP7 Web la.',
    },
    sentTitle: 'Mesaj voye bay DReg (similasyon)',
    sentText: (name, subject, email) =>
      `Mèsi ${name}. Demann ou sou « ${subject} » anrejistre pou ${email}. Yon akize resepsyon simule jenere.`,
    sendAnotherBtn: 'Voye yon lòt mesaj',
    errName: 'Tanpri endike non konplè ou.',
    errEmail: 'Tanpri antre yon adrès imèl valid.',
    errSubject: 'Tanpri presize sijè demann ou an.',
    errMessage: 'Mesaj ou dwe gen omwen 10 karaktè.',
    nameLabel: 'Non konplè *',
    namePlaceholder: 'Egz. Marie-Claude Joseph',
    emailLabel: 'Imèl *',
    emailPlaceholder: 'non@egzanp.ht',
    entityLabel: 'Antite konsène',
    subjectLabel: 'Sijè demann lan *',
    subjectPlaceholder: 'Egz. Otantifikasyon yon relve nòt',
    messageLabel: 'Mesaj detaye *',
    messagePlaceholder: 'Dekri bezwen ou oswa mete matrikil UEH ou…',
    submitBtn: 'Voye mesaj la',
  },
  finalCta: {
    title: 'Prè pou ale nan espas ou ?',
    subtitle:
      'Louvri sesyon GP7 Web ou oswa teste dirèkteman chak pwofil enstitisyonèl yo.',
    contactBtn: 'Kontakte DReg',
  },
  footer: {
    desc: 'Sistèm entegre jesyon akademik Inivèsite Leta d Ayiti : imatrikilasyon, eskolarite, deliberasyon milti-rejim ak ak verifyab.',
    colPlatform: 'Platfòm',
    colServices: 'Sèvis',
    colHelpLegal: 'Èd ak legal',
    colContact: 'Kontak (Demo)',
    linkEngine: 'Motè règ',
    linkEntities: 'Antite pilòt',
    linkSecurity: 'Sekirite',
    linkHelpCenter: 'Sant èd',
    linkLegal: 'Mansyon legal',
    linkPrivacy: 'Konfidansyalite',
    linkTerms: 'Kondisyon itilizasyon',
    linkAccessibility: 'Aksesibilite',
    linkSitemap: 'Plan sit la',
    statusOk: 'Platfòm operasyonèl',
    lightMode: 'Mòd klè',
    darkMode: 'Mòd fonse',
    backToTop: 'Retounen anwo',
    legalDocs: {
      mentions: {
        id: 'mentions',
        titre: 'Mansyon legal',
        sousTitre: 'Editè ofisyèl ak gouvènans GP7 Web',
        sections: [
          {
            titre: 'Editè platfòm nan',
            contenu:
              'GP7 Web se sistèm jesyon akademik Direksyon Biwo Rejistrè a (DReg) nan Inivèsite Leta d Ayiti (UEH).',
          },
        ],
      },
      confidentialite: {
        id: 'confidentialite',
        titre: 'Politik konfidansyalite',
        sousTitre: 'Pwoteksyon dosye akademik ak done pèsonèl yo',
        sections: [
          {
            titre: 'Kolekte ak itilizasyon',
            contenu:
              'Done eta sivil ak rezilta akademik yo itilize sèlman pou jesyon eskolarite, deliberasyon ak emisyon ak inivèsitè.',
          },
        ],
      },
      conditions: {
        id: 'conditions',
        titre: 'Kondisyon itilizasyon',
        sousTitre: 'Règ itilizasyon espas otantifye ak sèvis verifikasyon',
        sections: [
          {
            titre: 'Idantifyan yo',
            contenu:
              'Idantifyan koneksyon ak kòd 2FA yo pèsonèl. Chak itilizatè responsab operasyon ki fèt anba sesyon li.',
          },
        ],
      },
      accessibilite: {
        id: 'accessibilite',
        titre: 'Deklarasyon aksesibilite',
        sousTitre: 'Angajman aksesibilite dijital pou kominote UEH la',
        sections: [
          {
            titre: 'Konfòmite',
            contenu:
              'GP7 Web respekte kontras AA nan mòd klè ak fonse, navigasyon klavye konplè ak preferans rediksyon animasyon.',
          },
        ],
      },
      plan: {
        id: 'plan',
        titre: 'Plan sit piblik GP7 Web',
        sousTitre: 'Aksè rapid nan tout seksyon yo',
        sections: [
          {
            titre: 'Seksyon prensipal yo',
            contenu:
              'Akèy · Fonksyonalite · Espas pa pwofil · Motè règ · Antite · Verifye yon ak · Nouvèl · Kalandriye · Èd · FAQ · Kontak.',
          },
        ],
      },
    },
  },
};

const ES_LANDING: LandingCopy = {
  nav: {
    dregFull: 'Dirección de la Oficina del Registrador',
    dregShort: 'DReg · UEH',
    announcementFallback:
      'Apertura de inscripciones académicas 2025-2026: consulte el calendario y verifique su expediente.',
    viewCalendar: 'Ver calendario',
    closeBannerAria: 'Cerrar aviso',
    verifyAct: 'Verificar acta',
    verifyActFull: 'Verificar un documento académico',
    enterWorkspace: 'Ir a mi espacio',
    loginOrRegister: 'Iniciar sesión o Crear cuenta',
    loginShort: 'Iniciar sesión',
    createCandidate: 'Crear cuenta candidato',
    toggleThemeAria: 'Cambiar tema claro u oscuro',
    openMenuAria: 'Abrir menú de navegación',
    closeMenuAria: 'Cerrar menú',
    anchors: [
      { id: 'fonctionnalites', label: 'Funciones' },
      { id: 'profils', label: 'Perfiles' },
      { id: 'entites', label: 'Entidades' },
      { id: 'comment-ca-marche', label: 'Cómo funciona' },
      { id: 'verifier-acte', label: 'Verificar acta' },
      { id: 'actualites', label: 'Noticias' },
      { id: 'faq', label: 'FAQ' },
      { id: 'contact', label: 'Contacto' },
    ],
    languageLabel: 'Idioma',
  },
  hero: {
    title: 'Gestión académica oficial, rigurosa y unificada.',
    subtitle:
      'GP7 Web centraliza los expedientes estudiantiles, admisiones UEH, inscripciones académicas, deliberaciones multi-entidad y emisión de actas verificables por código QR.',
    admissionBtn: 'Admisión UEH',
    verifyLink: 'Verificar la autenticidad de un diploma o historial',
    systemsLabel: 'Regímenes gestionados',
    systemsValue: 'Cohorte y Crédito',
    controlsLabel: 'Controles nativos',
    controlsValue: 'Notas 3 y 5 activas',
    traceabilityLabel: 'Trazabilidad',
    traceabilityValue: 'Auditoría y QR oficial',
    mockupHeader: 'GP7 Web · Panel Registrador DReg',
    mockupYearPrefix: 'Año',
    kpiStudents: 'Estudiantes',
    kpiCourses: 'Unidades',
    kpiActs: 'Actas QR',
    sampleRecordTitle: 'Vista previa de expediente (ejemplo)',
    sampleRecordBadge: 'Nota 3 y 5 OK',
    sampleEntityLabel: 'Entidad:',
    sampleLevelLabel: 'Nivel:',
    sampleLevelValue: 'Propedéutico',
    sampleDecisionLabel: 'Decisión:',
    sampleDecisionValue: 'Promoción autorizada',
    sampleActKicker: 'Documento oficial A4',
    sampleActTitle: 'Diploma e Historial seguros',
    sampleQrTag: 'Muestra QR',
  },
  trust: {
    headline: 'Desplegado en fase piloto en 4 entidades de la Universidad Estatal de Haití',
  },
  stats: {
    studentsLabel: 'Expedientes estudiantiles',
    studentsSub: 'Matriculados en 4 entidades',
    coursesLabel: 'Cursos registrados',
    coursesSub: 'Obligatorios y optativos',
    actsLabel: 'Documentos académicos',
    actsSub: 'Verificables por código QR',
    entitiesLabel: 'Entidades piloto',
    entitiesSub: 'Reglamentos propios activos',
    passRateLabel: 'Trayectorias regulares',
    passRateSub: 'En curso o graduados',
    footnote:
      'Datos de demostración calculados en vivo desde la base piloto de GP7 Web.',
  },
  features: {
    kicker: 'Cobertura funcional completa',
    title: 'Diez módulos integrados desde la admisión hasta el diploma',
    subtitle:
      'Cada etapa universitaria sigue las normas de la UEH para eliminar registros duplicados y asegurar las decisiones académicas.',
    items: [
      {
        numero: '01',
        titre: 'Matriculación e inscripción académica',
        description:
          'Importación directa de admitidos desde admission.ueh.edu.ht, generación normalizada del código UEH y selección controlada de cursos.',
      },
      {
        numero: '02',
        titre: 'Expediente estudiantil 360°',
        description:
          'Vista integral con identidad (NIF/CIN), historial por nivel, pagos, notas, ausencias, movimientos académicos y detección de duplicados.',
      },
      {
        numero: '03',
        titre: 'Registro e importación de notas',
        description:
          'Planilla segura para docentes y secretarías con cálculo automático de promedios, importación Excel y justificación obligatoria de cambios.',
      },
      {
        numero: '04',
        titre: 'Deliberaciones y decisiones de promoción',
        description:
          'Motor de reglas adaptado a cada entidad (Cohorte FAMV/FLA, Crédito IERAH/FASCH) para calcular aprobaciones, recuperaciones y cierres.',
      },
      {
        numero: '05',
        titre: 'Actas académicas con código QR',
        description:
          'Emisión en formato A4 de historiales, constancias, certificados y diplomas con número de serie único y QR verificable en línea.',
      },
      {
        numero: '06',
        titre: 'Estadísticas e informes',
        description:
          'Tableros decisionales por entidad, programa, cohorte, curso y género, con exportación para el Rectorado y Decanatos.',
      },
      {
        numero: '07',
        titre: 'Gestión de usuarios y permisos',
        description:
          'Control de acceso granular por perfil institucional, aislamiento por entidad, doble autenticación y administración central.',
      },
      {
        numero: '08',
        titre: 'Registro de auditoría y trazabilidad',
        description:
          'Registro inalterable con fecha y hora de validaciones de pago, correcciones de notas, emisiones o revocaciones de documentos.',
      },
      {
        numero: '09',
        titre: 'Calendario académico',
        description:
          'Gestión de cuatrimestres, sesiones ordinarias y de recuperación, ventanas de inscripción y fechas de publicación.',
      },
      {
        numero: '10',
        titre: 'Comunicación institucional',
        description:
          'Difusión de anuncios oficiales dirigidos por entidad o perfil y alertas reglamentarias en tiempo real.',
      },
    ],
  },
  profiles: {
    kicker: 'Ergonomía adaptada al rol',
    title: 'Un espacio diseñado para cada perfil universitario',
    subtitle:
      'Seleccione un perfil a continuación para explorar su interfaz dedicada y sus herramientas diarias.',
    testSpacePrefix: 'Probar espacio:',
    viewPrefix: 'Vista',
    items: [
      {
        id: 'ETUDIANT',
        onglet: 'Estudiante',
        titre: 'Seguimiento claro de su trayectoria universitaria',
        sousTitre: 'Espacio personal · Notas, inscripción y documentos',
        ecranExemple: 'Mi expediente académico · UEH-2021-FAMV-00101',
        avantages: [
          'Consulta de notas publicadas y promedio por unidad académica',
          'Inscripción guiada con control de prerrequisitos y créditos',
          'Seguimiento de verificación del expediente y pagos de matrícula',
          'Acceso directo a historiales oficiales, horarios y calendario de exámenes',
        ],
        apercuLignes: [
          { libelle: 'Verificación expediente (Nota 3)', valeur: 'Confirmada', etat: 'ok' },
          { libelle: 'Aranceles (Nota 5)', valeur: 'Pagados · 1 500 HTG', etat: 'ok' },
          { libelle: 'Inscripción 2025-2026 P1', valeur: '24 créditos validados', etat: 'info' },
          { libelle: 'Promedio período anterior', valeur: '74,20 / 100 · Notable', etat: 'ok' },
        ],
      },
      {
        id: 'PROFESSEUR',
        onglet: 'Profesor',
        titre: 'Gestión simplificada de cursos, exámenes y notas',
        sousTitre: 'Espacio docente · Calificación y tutoría',
        ecranExemple: 'Planilla de notas · AGR-204 Fisiología vegetal',
        avantages: [
          'Lista nominal y hojas de asistencia por curso asignado',
          'Ingreso ágil de notas parciales, finales y de recuperación',
          'Importación de hojas Excel con validación de rango 0–100',
          'Seguimiento de tesis tutoradas y fechas de defensa',
        ],
        apercuLignes: [
          { libelle: 'Cursos asignados (2025-2026)', valeur: '3 unidades · 128 est.', etat: 'info' },
          { libelle: 'Carga de notas parciales', valeur: '100 % completada', etat: 'ok' },
          { libelle: 'Notas pendientes de aprobar', valeur: '1 grupo por finalizar', etat: 'alerte' },
          { libelle: 'Tesis bajo dirección', valeur: '4 egresados', etat: 'info' },
        ],
      },
      {
        id: 'SECRETARIAT',
        onglet: 'Secretaría / Registro',
        titre: 'Control riguroso de expedientes e inscripciones',
        sousTitre: 'Registro de entidad · Operaciones diarias',
        ecranExemple: 'Ventanilla escolar · Verificación y Matrícula',
        avantages: [
          'Importación y matriculación rápida desde admission.ueh.edu.ht',
          'Validación reglamentaria del expediente (Nota 3) y pagos (Nota 5)',
          'Detección inmediata de duplicados de NIF, CIN o matrícula',
          'Emisión de fichas de inscripción con foto y listas A4',
        ],
        apercuLignes: [
          { libelle: 'Admisiones listas para matricular', valeur: '8 expedientes verificados', etat: 'info' },
          { libelle: 'Control duplicados NIF/CIN', valeur: '1 alerta por revisar', etat: 'alerte' },
          { libelle: 'Comprobantes validados este mes', valeur: '134 pagos', etat: 'ok' },
          { libelle: 'Fichas A4 generadas', valeur: 'Listas para imprimir', etat: 'ok' },
        ],
      },
      {
        id: 'DOYEN',
        onglet: 'Decano',
        titre: 'Dirección académica y deliberaciones soberanas',
        sousTitre: 'Decanato · Calidad y decisiones',
        ecranExemple: 'Comisión de deliberación · Especialidad Año 2',
        avantages: [
          'Ejecución y aprobación de deliberaciones según los umbrales propios',
          'Revisión de casos límite y recuperaciones múltiples',
          'Supervisión de publicación oficial de resultados y jurados de tesis',
          'Personalización de identidad institucional (logo, sello, firma)',
        ],
        apercuLignes: [
          { libelle: 'Tasa de aprobación cohorte', valeur: '78,6 % (sesión P2)', etat: 'ok' },
          { libelle: 'Casos límite', valeur: '4 expedientes por revisar', etat: 'alerte' },
          { libelle: 'Defensas programadas', valeur: '12 jurados aprobados', etat: 'info' },
          { libelle: 'Actas visadas por Decanato', valeur: 'Firma conforme', etat: 'ok' },
        ],
      },
      {
        id: 'ADMIN',
        onglet: 'Administrador / DReg',
        titre: 'Gobernanza central, seguridad y uniformidad UEH',
        sousTitre: 'Rectorado y Dirección del Registro',
        ecranExemple: 'Supervisión entre entidades · Auditoría y Ajustes',
        avantages: [
          'Vista consolidada de todas las entidades piloto (FAMV, FLA, IERAH/ISSERS, FASCH)',
          'Emisión, registro nacional y revocación segura de actas académicas',
          'Matriz RBAC de permisos por perfil y supervisión completa de auditoría',
          'Configuración global de la plataforma, avisos oficiales y mantenimiento',
        ],
        apercuLignes: [
          { libelle: 'Entidades conectadas', valeur: '4 entidades piloto activas', etat: 'ok' },
          { libelle: 'Registro de auditoría inmutable', valeur: 'Trazabilidad 100 % activa', etat: 'ok' },
          { libelle: 'Actas oficiales homologadas', valeur: 'Registro QR sincronizado', etat: 'info' },
          { libelle: 'Reglas Notas 3 y 5', valeur: 'Aplicadas globalmente', etat: 'ok' },
        ],
      },
    ],
  },
  simulator: {
    kicker: 'Motor de reglas académicas',
    title: 'Simule las decisiones según cada reglamento de entidad',
    subtitle:
      'GP7 Web integra los umbrales propios de los regímenes Cohorte (FAMV, FLA) y Crédito (IERAH/ISSERS, FASCH). Pruebe una evaluación en directo.',
    activeRuleLabel: 'Reglamento activo:',
    entityLabel: 'Entidad universitaria',
    cycleLabel: 'Ciclo / Nivel evaluado',
    cyclePropa: 'Propedéutico / Nivel 1',
    cycleSpec: 'Especialidad / Licenciatura',
    avgLabel: 'Promedio general obtenido (sobre 100)',
    passedCoursesLabel: 'Cursos aprobados',
    passedCoursesUnit: 'cursos',
    creditsLabel: 'Créditos acumulados',
    creditsUnit: 'cr.',
    retakesLabel: 'Reprobaciones / recuperaciones en un mismo curso',
    retakesMaxSuffix: '/ 3 máx.',
    decisionSuccess: 'Decisión: Aprobado / Admitido',
    decisionRetake: 'Decisión: Recuperación requerida',
    decisionClosed: 'Decisión: Expediente cerrado (reglamento)',
    decisionFail: 'Decisión: Reprobado',
    mentionPrefix: 'Mención:',
    entityOptions: {
      FAMV: 'FAMV — Agronomía y Medicina Veterinaria (Cohorte)',
      FLA: 'FLA — Lingüística Aplicada (Cohorte)',
      IERAH: 'IERAH/ISSERS — Estudios Africanos (Crédito)',
      FASCH: 'FASCH — Ciencias Humanas (Crédito)',
    },
    reasons: {
      cohortPass: (avg, min, sigle) =>
        `Promedio ${avg} ≥ ${min}/100 (umbral ${sigle}) → Promoción al nivel superior autorizada.`,
      cohortRetake: (avg, min, max) =>
        `Promedio ${avg} entre ${min} y ${max} → Recuperación obligatoria en la sesión Julio–Septiembre.`,
      cohortFail: (avg, fail, sigle) =>
        `Promedio ${avg} < ${fail}/100 → Reprobación reglamentaria en régimen Cohorte (${sigle}).`,
      ierahPropaPass: (avg, min) =>
        `Nivel 1 validado con Prom. = ${avg} ≥ ${min} → Acceso a opciones de especialidad.`,
      ierahPropaRetake: (avg, min, max) =>
        `Prom. = ${avg} en el rango [${min} ; ${max}[ → Recuperación requerida en cursos pendientes.`,
      ierahPropaFail: (avg, min, rate) =>
        `Prom. = ${avg} < ${min} y tasa de aprobación insuficiente (< ${rate}%) → Reprobado.`,
      ierahSpecPass: (courses, cMin, cMax, avg) =>
        `${courses} cursos aprobados (norma ${cMin} a ${cMax} cursos) y Prom. = ${avg} → Aprobado en especialidad.`,
      ierahSpecFail: (rate, courses) =>
        `Menos del ${rate}% de cursos aprobados (${courses} aprobados) → Reprobado en especialidad.`,
      ierahSpecRetake: (courses, cMin, avg) =>
        `${courses} cursos aprobados / ${cMin} requeridos (Prom. = ${avg}) → Recuperación requerida.`,
      faschClosed: (retakes, maxRetakes) =>
        `Límite alcanzado: ${retakes} recuperaciones fallidas en un curso (máx. ${maxRetakes} según FASCH) → Cierre reglamentario del expediente.`,
      faschPropaPass: (courses, req, avg) =>
        `${courses} cursos validados (≥ ${req} requeridos en preparatorio) con Prom. = ${avg} → Pase a especialidad.`,
      faschPropaRetake: (courses, req, maxRetakes) =>
        `${courses}/${req} cursos aprobados → Recuperación requerida (máximo ${maxRetakes} intentos por curso).`,
      faschPropaFail: (courses, req) =>
        `Solo ${courses}/${req} cursos validados → Requisitos de nivel preparatorio FASCH no alcanzados.`,
      faschSpecPass: (credits, req, avg) =>
        `${credits} créditos obtenidos (≥ ${req} requeridos) y Prom. = ${avg} → Nivel de especialidad validado.`,
      faschSpecRetake: (credits, req) =>
        `${credits}/${req} créditos acumulados → Recuperación requerida para completar los ${req} créditos.`,
      faschSpecFail: (credits, req) =>
        `${credits} créditos acumulados (< ${req} requeridos) → Reprobado en especialidad FASCH.`,
    },
  },
  entitiesSection: {
    kicker: 'Alcance piloto UEH',
    title: 'Cuatro entidades académicas configuradas en GP7 Web',
    regimePrefix: 'Régimen',
    cohortLabel: 'Cohorte',
    creditLabel: 'Crédito',
    propaLabel: 'Propedéutico',
    specLabel: 'Especialidades',
    optionsWord: 'opciones',
    periodsLabel: 'Períodos',
    passThresholdLabel: 'Umbral de aprobación',
    admissionKicker: 'Portal unificado de Concursos y Admisiones UEH',
    admissionTitle:
      'Entidades abiertas, proceso en 6 pasos y consejos prácticos',
    admissionSubtitle:
      'Cree su cuenta de candidato, confirme su correo, complete su expediente (máx. 3 opciones) y siga sus resultados directamente en GP7 Web.',
    accessAdmissionsBtn: 'Ir a admisiones',
    explorerLabel:
      'Entidades y programas disponibles (haga clic en una entidad para ver sus opciones y exámenes)',
    openStatus: 'Inscripciones abiertas',
    closedStatus: 'Cerradas',
    shiftsLabel: 'Turnos:',
    programWord: 'programa',
    programsWord: 'programas',
    programsOptionsLabel: 'Programas / opciones:',
    examSubjectsLabel: 'Pruebas de admisión:',
    applyToPrefix: 'Postular a',
    stepsTitle: '6 pasos para enviar su solicitud a la UEH',
    stepWord: 'Paso',
    steps6: [
      {
        num: '1',
        titre: 'Cree su cuenta',
        texte:
          'Use « Iniciar sesión o Crear cuenta » con un correo válido y contraseña segura. Confirme su dirección mediante el enlace enviado.',
      },
      {
        num: '2',
        titre: 'Complete su perfil',
        texte:
          'Ingrese sus datos personales, dirección (departamento y comuna) e historial escolar y universitario.',
      },
      {
        num: '3',
        titre: 'Suba sus documentos',
        texte:
          'Prepare y cargue acta de nacimiento, foto de identidad, diploma Bacc II y NIF/NINU en PDF, JPG o PNG (≤ 2 MB).',
      },
      {
        num: '4',
        titre: 'Elija entidad y programa',
        texte:
          'Revise las entidades disponibles, elija la carrera deseada y su turno (AM/PM) con sus referencias SEQ/TILL.',
      },
      {
        num: '5',
        titre: 'Envíe su solicitud',
        texte:
          'Verifique toda su información y confirme el envío. Recibirá un correo con su número oficial de expediente.',
      },
      {
        num: '6',
        titre: 'Siga su solicitud',
        texte:
          'Inicie sesión regularmente para revisar la validación, aula asignada y resultados publicados.',
      },
    ],
    tipsTitle: 'Consejos prácticos para su inscripción',
    tipsSubtitle:
      '7 recomendaciones oficiales antes y después de la validación',
    tips7: [
      {
        num: '1',
        titre: 'Leer atentamente las instrucciones',
        detail:
          'Tómese el tiempo de leer todas las indicaciones antes de comenzar para evitar errores.',
      },
      {
        num: '2',
        titre: 'Usar un correo electrónico válido',
        detail:
          'Indique una cuenta que revise con frecuencia para recibir confirmaciones y resultados.',
      },
      {
        num: '3',
        titre: 'Preparar los documentos necesarios',
        detail:
          'Reúna actas, diplomas, fotos y recibo bancario con anticipación.',
      },
      {
        num: '4',
        titre: 'Respetar los plazos',
        detail:
          'Envíe su solicitud mucho antes de la fecha límite para evitar inconvenientes.',
      },
      {
        num: '5',
        titre: 'Verificar la información',
        detail:
          'Revise cuidadosamente cada campo ingresado para asegurar su total exactitud.',
      },
      {
        num: '6',
        titre: 'Imprimir y conservar la ficha',
        detail:
          'Imprima su ficha de preinscripción con su número de expediente inmediatamente después de enviarla.',
      },
      {
        num: '7',
        titre: 'Estar atento a las comunicaciones',
        detail:
          'Revise su bandeja de entrada (y correo no deseado) para convocatorias y resultados.',
      },
    ],
    readyTitle: '¿Listo para comenzar?',
    readyText:
      'Cree su cuenta de candidato, confirme su correo e imprima su ficha tras el envío.',
    myAdmissionSpace: 'Mi espacio de admisión',
    createMyAccount: 'Crear mi cuenta',
  },
  howItWorks: {
    kicker: 'Ciclo académico controlado',
    title: 'Cómo funciona el ciclo completo en GP7 Web',
    steps: [
      {
        etape: '01',
        titre: 'Admisión importada',
        detail:
          'Importación de admitidos desde admission.ueh.edu.ht y creación de matrícula UEH.',
      },
      {
        etape: '02',
        titre: 'Verificación de expediente',
        detail:
          'Control de documentos de identidad (NIF/CIN) y validación reglamentaria (Nota 3).',
      },
      {
        etape: '03',
        titre: 'Inscripción académica',
        detail:
          'Pago de aranceles (Nota 5) y selección de cursos obligatorios y optativos.',
      },
      {
        etape: '04',
        titre: 'Notas y deliberaciones',
        detail:
          'Registro controlado, cálculo automático de promedios/créditos y decisión del jurado.',
      },
      {
        etape: '05',
        titre: 'Documento académico',
        detail:
          'Emisión A4 de historial, constancia o diploma con código QR verificable.',
      },
    ],
  },
  verifyAct: {
    kicker: 'Servicio público de verificación',
    title: 'Verificar la autenticidad de un documento académico',
    subtitle:
      'Empleadores, universidades asociadas y estudiantes pueden comprobar al instante un diploma, historial o constancia por su número de serie o código QR.',
    examplesLabel: 'Ejemplos de números de serie para probar:',
    testUnknownBtn: 'Probar código inexistente',
    inputPlaceholder:
      'Ej. UEH-DREG-FAMV-2025-00101 o VERIF-FAMV-00101-UEH',
    submitBtn: 'Verificar acta',
    emptyPrompt:
      'Ingrese un número de serie arriba para consultar el registro oficial de la DReg.',
    notFoundTitle: (q) => `Ningún documento registrado bajo « ${q} »`,
    notFoundHint:
      'Verifique el número de serie o contacte a la Dirección del Registro para autenticación manual.',
    validTitle: 'Documento auténtico y válido',
    revokedTitle: 'Documento revocado — No válido',
    holderLabel: 'Titular',
    archivedFallback: 'Expediente archivado',
    studentCodeLabel: 'Matrícula UEH',
    entityProgramLabel: 'Entidad y Programa',
    natureMentionLabel: 'Tipo y Mención',
    issueDateLabel: 'Fecha de emisión',
    signatoryLabel: 'Firmante',
    diplomaLabel: 'Diploma universitario',
    attestationLabel: 'Constancia de aprobación',
    transcriptLabel: 'Historial oficial de notas',
  },
  security: {
    kicker: 'Confianza y cumplimiento institucional',
    title: 'Seguridad, trazabilidad y confidencialidad de los datos',
    subtitle:
      'Diseñada para una institución pública nacional, la plataforma protege la integridad de cada nota, pago y diploma emitido.',
    items: [
      {
        titre: 'Control de acceso por rol (RBAC)',
        description:
          'Perfiles aislados que garantizan que cada usuario acceda únicamente a sus módulos y entidades autorizadas.',
      },
      {
        titre: 'Doble autenticación (2FA)',
        description:
          'Verificación de 6 dígitos aplicada a cuentas directivas, de auditoría interna y administración.',
      },
      {
        titre: 'Registro de auditoría inalterable',
        description:
          'Cada rectificación de nota (con motivo obligatorio), validación de pago o emisión de acta queda registrada con fecha y hora.',
      },
      {
        titre: 'Actas aseguradas por código QR',
        description:
          'Número de serie único y control en línea inmediato para identificar actas válidas o revocadas.',
      },
      {
        titre: 'Bloqueos reglamentarios Notas 3 y 5',
        description:
          'Bloqueo nativo de pagos sin revisión del expediente e inscripciones sin pago previo.',
      },
      {
        titre: 'Protección de expedientes',
        description:
          'Aislamiento lógico de datos personales (NIF, CIN, estado civil) conforme a normas DReg.',
      },
    ],
  },
  news: {
    kicker: 'Comunicaciones oficiales',
    title: 'Noticias y anuncios de la DReg',
    viewAllBtn: 'Ver todos los anuncios',
    readMoreBtn: 'Leer anuncio completo',
    allModalTitle: 'Todas las noticias y anuncios oficiales',
    allModalSubtitle:
      'Comunicaciones públicas de la DReg y las entidades piloto',
    publishedBy: 'Publicado por:',
    detailFallbackTitle: 'Anuncio oficial',
    sourceLabel: 'Fuente:',
    items: [
      {
        id: 'NEWS-1',
        categorie: 'Calendrier',
        date: '14 de octubre de 2025',
        entite: 'DReg Central',
        titre: 'Apertura de inscripciones académicas para el año 2025-2026',
        resume:
          'Los estudiantes admitidos y reingresados de las 4 entidades piloto ya pueden confirmar su selección de cursos.',
        contenuComplet:
          'La Dirección del Registro (DReg) informa a la comunidad universitaria que la ventana de inscripción académica 2025-2026 está abierta en GP7 Web para FAMV, FLA, IERAH/ISSERS y FASCH.',
        auteur: 'Dirección del Registro (DReg)',
      },
      {
        id: 'NEWS-2',
        categorie: 'Système',
        date: '09 de octubre de 2025',
        entite: 'FAMV · FLA · IERAH · FASCH',
        titre: 'Despliegue de la verificación pública de diplomas por código QR',
        resume:
          'Cualquier empleador o institución socia puede validar un documento oficial de la UEH en segundos.',
        contenuComplet:
          'Para fortalecer la confianza académica y evitar falsificaciones, GP7 Web incorpora un número de serie único y código QR verificable en cada diploma e historial.',
        auteur: 'Unidad de Seguridad y Sistemas UEH',
      },
      {
        id: 'NEWS-3',
        categorie: 'Règlement',
        date: '03 de octubre de 2025',
        entite: 'FASCH · IERAH/ISSERS',
        titre: 'Armonización automática de reglas en régimen Crédito y Cohorte',
        resume:
          'Las comisiones de deliberación cuentan con un motor de reglas configurado por facultad.',
        contenuComplet:
          'GP7 Web aplica automáticamente los umbrales propios de cada entidad: ≥ 65 en FAMV, ≥ 60 en FLA, cursos aprobados en IERAH/ISSERS y máximo 3 recuperaciones en FASCH.',
        auteur: 'Comisión Académica Inter-Entidades',
      },
      {
        id: 'NEWS-4',
        categorie: 'Cérémonie',
        date: '26 de septiembre de 2025',
        entite: 'FAMV — Damien',
        titre: 'Cierre de defensas de tesis y publicación de actas 2024-2025',
        resume:
          'Las actas aprobadas por los jurados quedan archivadas y vinculadas a los expedientes de titulación.',
        contenuComplet:
          'Todas las tesis defendidas en FAMV durante la última sesión se registraron en GP7 Web con sus jurados y menciones.',
        auteur: 'Decanato y Registro FAMV',
      },
    ],
  },
  calendar: {
    yearPrefix: 'Año académico',
    title: 'Hitos del calendario académico',
    milestones: [
      {
        periode: 'Septiembre – Octubre 2025',
        titre: 'Importación de admisiones y verificación (Nota 3)',
        detail:
          'Control de documentos NIF/CIN y matrícula desde admission.ueh.edu.ht.',
        etat: 'En curso',
      },
      {
        periode: 'Octubre 2025 – Febrero 2026',
        titre: 'Inscripciones académicas y 1er período',
        detail:
          'Pago de aranceles (Nota 5), selección de cursos obligatorios y optativos.',
        etat: 'Abierto',
      },
      {
        periode: 'Febrero – Junio 2026',
        titre: '2do período / Cuatrimestre y exámenes ordinarios',
        detail:
          'Clases, evaluaciones parciales/finales y registro de notas en GP7 Web.',
        etat: 'Programado',
      },
      {
        periode: 'Julio – Septiembre 2026',
        titre: 'Sesión de recuperación y deliberaciones anuales',
        detail:
          'Exámenes de recuperación, cálculo automático de decisiones y defensas de tesis.',
        etat: 'Próximamente',
      },
    ],
  },
  help: {
    kicker: 'Recursos y acompañamiento',
    title: 'Ayuda, guías y soporte para usuarios',
    cards: {
      guideTitle: 'Guía de uso',
      guideDesc: 'Procedimientos completos DReg y registros.',
      tourTitle: 'Visita guiada',
      tourDesc: 'Recorrido interactivo por perfiles.',
      tutorialsTitle: 'Tutoriales breves',
      tutorialsDesc: 'Guías prácticas en 4 pasos clave.',
      helpCenterTitle: 'Centro de ayuda',
      helpCenterDesc: 'Reglamentos FAMV, FLA, IERAH y FASCH.',
      supportTitle: 'Soporte técnico',
      supportDesc: 'Asistencia directa con la DReg.',
    },
    tourModalTitle: 'Visita guiada — Descubra GP7 Web en 4 pasos',
    tourModalSubtitle: 'Recorrido inicial para visitantes y nuevos usuarios',
    tourSteps: [
      '1. Explore los 5 perfiles arriba: pruebe Estudiante, Profesor, Secretaría, Decano o Administrador/DReg en un clic.',
      '2. Simule una deliberación: compare las reglas Cohorte (FAMV, FLA) y Crédito (IERAH, FASCH) en el Motor de reglas.',
      '3. Verifique un diploma: pruebe un número de serie en Verificar acta para comprobar su código QR.',
      '4. Inicie sesión: acceda a todos los módulos mediante las tarjetas de demostración.',
    ],
    closeBtn: 'Cerrar',
    guides: [
      {
        id: 'guide',
        titre: 'Guía de usuario GP7 Web',
        badge: 'Manual completo',
        resume:
          'Recorra los flujos oficiales: matrícula, Notas 3 y 5, registro de calificaciones y deliberaciones.',
        etapes: [
          '1. Matrícula: importe admitidos desde admission.ueh.edu.ht o cree un expediente verificado.',
          '2. Control normativo (Nota 3 y Nota 5): verifique NIF/CIN antes de aprobar pagos.',
          '3. Inscripción académica: seleccione programa, cursos obligatorios y optativos.',
          '4. Evaluaciones y deliberaciones: registre notas y ejecute el cálculo automático.',
          '5. Actas e impresión A4: genere historiales, constancias y diplomas con código QR.',
        ],
      },
      {
        id: 'tutoriels',
        titre: 'Tutoriales breves por tarea',
        badge: '4 guías rápidas',
        resume: 'Pasos concretos para completar las operaciones más frecuentes.',
        etapes: [
          'Tutorial A — Verificar expediente y pago: abra Verificación, confirme Nota 3 y apruebe pago.',
          'Tutorial B — Simular y aprobar deliberación: filtre promoción, revise casos límite y publique.',
          'Tutorial C — Emitir acta QR: seleccione estudiante y plantilla, previsualice A4 e imprima PDF.',
          'Tutorial D — Añadir estudiante manualmente: abra Expedientes y verifique duplicados NIF/CIN.',
        ],
      },
      {
        id: 'centre_aide',
        titre: 'Centro de ayuda y reglamentos',
        badge: 'Base de conocimiento',
        resume:
          'Respuestas detalladas sobre las normas de FAMV, FLA, IERAH/ISSERS y FASCH.',
        etapes: [
          'FAMV (Cohorte): 3 años propedéutico + 2 especialidad. Aprobación ≥ 65, recuperación 60–65.',
          'FLA (Cohorte): 2 años propedéutico + 2 especialidad. Aprobación ≥ 60, recuperación 40–60.',
          'IERAH/ISSERS (Crédito): Nivel 1 (≥ 60) y especialidad (4 a 7 cursos). Recuperación 55–60.',
          'FASCH (Crédito): Preparatorio (8 cursos ≥ 60), luego 30 créditos por nivel. Máx. 3 recuperaciones.',
        ],
      },
    ],
  },
  faq: {
    kicker: 'Preguntas frecuentes',
    title: 'Preguntas frecuentes (FAQ)',
    items: [
      {
        id: 'faq-1',
        question: '¿Cómo accedo por primera vez a mi espacio GP7 Web?',
        reponse:
          'Haga clic en « Iniciar sesión o Crear cuenta » arriba e ingrese su código UEH, NIF, CIN o correo institucional.',
      },
      {
        id: 'faq-2',
        question: '¿Cuál es el formato oficial del código estudiantil en GP7 Web?',
        reponse:
          'La matrícula sigue el formato UEH-AAAA-ENT-NNNNN (ej. UEH-2021-FAMV-00101).',
      },
      {
        id: 'faq-3',
        question: '¿Por qué puede estar bloqueada mi inscripción académica?',
        reponse:
          'Se requieren tres condiciones: expediente verificado (Nota 3), aranceles pagados (Nota 5) y requisitos de promoción cumplidos.',
      },
      {
        id: 'faq-4',
        question: '¿Cómo se calculan las decisiones entre entidades Cohorte y Crédito?',
        reponse:
          'FAMV y FLA usan promedios Cohorte (65 en FAMV, 60 en FLA). IERAH/ISSERS y FASCH aplican créditos y el límite de 3 recuperaciones en FASCH.',
      },
      {
        id: 'faq-5',
        question: '¿Un empleador o universidad extranjera puede verificar un diploma UEH?',
        reponse:
          'Sí. La sección pública « Verificar acta » permite comprobar la validez al instante con el número de serie o código QR.',
      },
      {
        id: 'faq-6',
        question: '¿Qué hacer si olvido mi contraseña o tengo bloqueo 2FA?',
        reponse:
          'En la pantalla de acceso use « ¿Olvidó su contraseña? » o acuda a la secretaría de su entidad.',
      },
      {
        id: 'faq-7',
        question: '¿Cómo se gestionan traslados, licencias o equivalencias?',
        reponse:
          'El módulo « Movimientos académicos » registra solicitudes validadas por el Decanato o la DReg.',
      },
      {
        id: 'faq-8',
        question: '¿Se pueden modificar las notas después del registro inicial?',
        reponse:
          'Solo perfiles autorizados con un motivo oficial obligatorio, quedando registro permanente en auditoría.',
      },
    ],
  },
  contact: {
    kicker: 'Dirección de la Oficina del Registrador',
    title: 'Contactar a la DReg o soporte GP7 Web',
    subtitle:
      'Para consultas sobre autenticación de documentos, apertura de cuentas o soporte técnico, envíenos su solicitud.',
    addressLabel: 'Dirección administrativa',
    phoneHoursLabel: 'Teléfono y horario',
    emailsLabel: 'Correos de contacto',
    info: {
      ...LANDING_CONTACT_INFO,
      horaires: 'Lunes a viernes · 8:00 a. m. – 4:00 p. m.',
      noteDemonstration:
        'Datos de contacto de demostración indicados como referencia en el entorno piloto GP7 Web.',
    },
    sentTitle: 'Mensaje enviado a la DReg (simulación)',
    sentText: (name, subject, email) =>
      `Gracias ${name}. Su solicitud sobre « ${subject} » quedó registrada para ${email}. Se generó un acuse simulado.`,
    sendAnotherBtn: 'Enviar otro mensaje',
    errName: 'Por favor ingrese su nombre completo.',
    errEmail: 'Por favor ingrese un correo electrónico válido.',
    errSubject: 'Por favor indique el asunto de su solicitud.',
    errMessage: 'Su mensaje debe tener al menos 10 caracteres.',
    nameLabel: 'Nombre completo *',
    namePlaceholder: 'Ej. Marie-Claude Joseph',
    emailLabel: 'Correo electrónico *',
    emailPlaceholder: 'nombre@ejemplo.ht',
    entityLabel: 'Entidad relacionada',
    subjectLabel: 'Asunto *',
    subjectPlaceholder: 'Ej. Autenticación de historial',
    messageLabel: 'Mensaje detallado *',
    messagePlaceholder: 'Describa su solicitud o incluya su matrícula UEH…',
    submitBtn: 'Enviar mensaje',
  },
  finalCta: {
    title: '¿Listo para acceder a su espacio?',
    subtitle:
      'Inicie sesión en GP7 Web o pruebe directamente cualquiera de los perfiles institucionales.',
    contactBtn: 'Contactar a la DReg',
  },
  footer: {
    desc: 'Sistema integrado de gestión académica de la Universidad Estatal de Haití: matrícula, escolaridad, deliberaciones y actas verificables.',
    colPlatform: 'Plataforma',
    colServices: 'Servicios',
    colHelpLegal: 'Ayuda y legal',
    colContact: 'Contacto (Demo)',
    linkEngine: 'Motor de reglas',
    linkEntities: 'Entidades piloto',
    linkSecurity: 'Seguridad',
    linkHelpCenter: 'Centro de ayuda',
    linkLegal: 'Aviso legal',
    linkPrivacy: 'Privacidad',
    linkTerms: 'Condiciones de uso',
    linkAccessibility: 'Accesibilidad',
    linkSitemap: 'Mapa del sitio',
    statusOk: 'Plataforma operativa',
    lightMode: 'Modo claro',
    darkMode: 'Modo oscuro',
    backToTop: 'Volver arriba',
    legalDocs: {
      mentions: {
        id: 'mentions',
        titre: 'Aviso legal',
        sousTitre: 'Editor oficial y gobernanza de GP7 Web',
        sections: [
          {
            titre: 'Editor de la plataforma',
            contenu:
              'GP7 Web es el sistema integrado de gestión académica de la Dirección del Registro (DReg) de la Universidad Estatal de Haití (UEH).',
          },
        ],
      },
      confidentialite: {
        id: 'confidentialite',
        titre: 'Política de privacidad',
        sousTitre: 'Protección de expedientes académicos y datos personales',
        sections: [
          {
            titre: 'Finalidad',
            contenu:
              'Los datos personales y resultados académicos se procesan exclusivamente para la gestión escolar, deliberaciones y emisión de actas.',
          },
        ],
      },
      conditions: {
        id: 'conditions',
        titre: 'Condiciones de uso',
        sousTitre: 'Normas de uso de espacios autenticados y verificación',
        sections: [
          {
            titre: 'Credenciales',
            contenu:
              'Las credenciales de acceso y códigos 2FA son estrictamente personales.',
          },
        ],
      },
      accessibilite: {
        id: 'accessibilite',
        titre: 'Declaración de accesibilidad',
        sousTitre: 'Compromiso de accesibilidad digital para la comunidad UEH',
        sections: [
          {
            titre: 'Cumplimiento',
            contenu:
              'GP7 Web respeta contrastes AA en modos claro y oscuro, navegación por teclado y reducción de movimiento.',
          },
        ],
      },
      plan: {
        id: 'plan',
        titre: 'Mapa del sitio público GP7 Web',
        sousTitre: 'Acceso rápido a todas las secciones públicas',
        sections: [
          {
            titre: 'Secciones principales',
            contenu:
              'Inicio · Funciones · Perfiles · Motor de reglas · Entidades · Verificar acta · Noticias · Calendario · Ayuda · FAQ · Contacto.',
          },
        ],
      },
    },
  },
};

const LANDING_COPY_MAP: Record<AppLanguage, LandingCopy> = {
  FR: FR_LANDING,
  EN: EN_LANDING,
  HT: HT_LANDING,
  ES: ES_LANDING,
};

export function getLandingCopy(language: AppLanguage): LandingCopy {
  return LANDING_COPY_MAP[language] || FR_LANDING;
}
