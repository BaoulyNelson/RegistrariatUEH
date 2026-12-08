// Moteur de terminologie dynamique et contextuelle GP7 Web (selon rôle, entité et régime Cohorte/Crédit)
import { FR } from '../i18n/fr';
import {
  AcademicSystem,
  ModuleId,
  ScopeEntity,
  UserRole,
} from '../types/academic';

export type NavGroupKey = keyof typeof FR.groupesMenu;

export interface TerminologyContext {
  role: UserRole;
  scope: ScopeEntity;
  entitySystem?: AcademicSystem;
  entitySigle?: string;
  entityCount?: number;
}

export interface ContextualModuleMeta {
  navLabel: string;
  titre: string;
  description: string;
}

export interface ContextualVocabulary {
  globalSearchPlaceholder: string;
  scopeBadgeLabel: string;
  regimeProgressionLabel: string;
  academicUnitSingular: string;
  academicUnitPlural: string;
  studentsExportLabel: string;
  paymentsExportLabel: string;
  paymentsEmptyTitle: string;
  paymentsEmptyDescription: string;
  examsEmptyTitle: string;
  examsEmptyDescription: string;
  thesesEmptyTitle: string;
  thesesEmptyDescription: string;
  timetableEmptyTitle: string;
  timetableEmptyDescription: string;
  dashboardTasksTitle: string;
  dashboardTasksSubtitle: string;
  enrollmentSubmitLabel: string;
}

const DEFAULT_NAV_LABELS: Record<ModuleId, string> = {
  dashboard: 'Tableau de bord',
  statistics: 'Statistiques & rapports',
  admissions: 'Concours & admission',
  students: 'Dossiers étudiants',
  enrollment: 'Inscription pédagogique',
  verification: 'Vérification de dossier',
  statuses: 'Statuts et parcours',
  movements: 'Mouvements académiques',
  structure: 'Structure académique',
  courses: 'Cours et unités',
  calendar: 'Calendrier et périodes',
  timetable: 'Emplois du temps & salles',
  professors: 'Affectation professeurs',
  exams: 'Programmation examens',
  grades: 'Saisie & import notes',
  assignments: 'Devoirs & travaux',
  deliberations: 'Délibérations & palmarès',
  theses: 'Mémoires & soutenances',
  acts_generator: 'Génération des actes',
  acts_registry: 'Registre & vérif. QR',
  printable_sheets: 'Cartes & fiches A4',
  payments: 'Paiements de scolarité',
  library: 'Bibliothèque & supports',
  articles: 'Revue académique',
  users: 'Utilisateurs & rôles',
  constants: 'Paramétrage des entités',
  platform_config: 'Configuration générale',
  audit: 'Journal d’audit',
  communication: 'Communication',
  imports_exports: 'Imports & admission UEH',
  profile: 'Mon profil',
  settings_help: 'Paramètres & guide',
  candidat_intro: 'Introductions',
  candidat_profil: 'Mon Profil',
  candidat_inscriptions: 'Mes Inscriptions',
  candidat_resultats: 'Mes Résultats',
};

const ROLE_GROUP_OVERRIDES: Partial<
  Record<UserRole, Partial<Record<NavGroupKey, string>>>
> = {
  CANDIDAT: {
    PILOTAGE: 'Espace candidat',
  },
  ETUDIANT: {
    PILOTAGE: 'Mon espace',
    SCOLARITE: 'Ma scolarité',
    ENSEIGNEMENT: 'Mes cours & planning',
    EVALUATIONS: 'Mes résultats',
    ACTES: 'Mes documents',
    FINANCES: 'Mes frais',
    ADMINISTRATION: 'Informations & compte',
  },
  PROFESSEUR: {
    PILOTAGE: 'Mon espace',
    SCOLARITE: 'Mes étudiants',
    ENSEIGNEMENT: 'Mes enseignements',
    EVALUATIONS: 'Évaluations & notes',
    ACTES: 'Documents',
    FINANCES: 'Finances',
    ADMINISTRATION: 'Communication & compte',
  },
  AUDITEUR: {
    PILOTAGE: 'Supervision',
    SCOLARITE: 'Contrôle scolarité',
    ENSEIGNEMENT: 'Programmes',
    EVALUATIONS: 'Contrôle évaluations',
    ACTES: 'Contrôle des actes',
    FINANCES: 'Contrôle financier',
    ADMINISTRATION: 'Audit & conformité',
  },
  DOYEN: {
    PILOTAGE: 'Pilotage décanal',
    ADMINISTRATION: 'Gouvernance entité',
  },
};

const ROLE_MODULE_OVERRIDES: Partial<
  Record<UserRole, Partial<Record<ModuleId, ContextualModuleMeta>>>
> = {
  ETUDIANT: {
    dashboard: {
      navLabel: 'Mon espace',
      titre: 'Mon espace étudiant',
      description:
        'Synthèse personnelle de votre parcours, moyenne, crédits et éligibilité académique.',
    },
    admissions: {
      navLabel: 'Mes candidatures UEH',
      titre: 'Mes candidatures au concours UEH',
      description:
        'Suivi de votre dossier de candidature (max 3 choix), reçus officiels et résultats publiés.',
    },
    students: {
      navLabel: 'Mon dossier',
      titre: 'Mon dossier académique',
      description:
        'Votre fiche personnelle, pièces administratives, parcours et situation d’inscription.',
    },
    enrollment: {
      navLabel: 'Mon inscription',
      titre: 'Mon inscription pédagogique',
      description:
        'Sélection guidée de vos cours obligatoires et optionnels pour la période active.',
    },
    verification: {
      navLabel: 'État de mon dossier',
      titre: 'État administratif de mon dossier',
      description:
        'Suivi de la conformité et de la vérification réglementaire de votre dossier (Note 3).',
    },
    statuses: {
      navLabel: 'Mon statut',
      titre: 'Mon statut académique',
      description:
        'Suivi de votre statut réglementaire et de vos conditions de passage.',
    },
    movements: {
      navLabel: 'Mes demandes',
      titre: 'Mes mouvements académiques',
      description:
        'Historique de vos transferts, congés académiques, équivalences ou reprises.',
    },
    structure: {
      navLabel: 'Mon programme',
      titre: 'Mon programme d’études',
      description:
        'Présentation de votre entité, département, spécialité et niveaux de formation.',
    },
    courses: {
      navLabel: 'Mes cours',
      titre: 'Catalogue de mes cours',
      description:
        'Unités d’enseignement rattachées à votre programme, crédits et prérequis.',
    },
    calendar: {
      navLabel: 'Calendrier académique',
      titre: 'Calendrier et périodes',
      description:
        'Dates officielles des sessions, fenêtres d’inscription et publication des notes.',
    },
    timetable: {
      navLabel: 'Mon emploi du temps',
      titre: 'Mon emploi du temps',
      description:
        'Horaires hebdomadaires et salles attribuées à vos séances de cours.',
    },
    professors: {
      navLabel: 'Mes enseignants',
      titre: 'Corps professoral',
      description:
        'Enseignants titulaires affectés aux cours de votre programme.',
    },
    exams: {
      navLabel: 'Mes examens',
      titre: 'Calendrier de mes examens',
      description:
        'Dates, horaires et salles de vos épreuves ordinaires et de reprise.',
    },
    grades: {
      navLabel: 'Mes notes & résultats',
      titre: 'Consultation de mes notes et résultats',
      description:
        'Consultation confidentielle de vos notes d’intra, d’examen final et de vos moyennes (Note 8).',
    },
    assignments: {
      navLabel: 'Mes devoirs & remises',
      titre: 'Mes devoirs et travaux pratiques',
      description:
        'Consultez les travaux demandés dans vos cours, déposez vos réponses avant la date limite et suivez vos corrections.',
    },
    deliberations: {
      navLabel: 'Ma délibération',
      titre: 'Ma décision de délibération',
      description:
        'Résultat annuel calculé automatiquement selon les règlements de votre entité.',
    },
    theses: {
      navLabel: 'Mon mémoire',
      titre: 'Mon mémoire et ma soutenance',
      description:
        'Suivi de votre sujet de mémoire, jury et procès-verbal de soutenance (Note 8).',
    },
    acts_generator: {
      navLabel: 'Mes attestations & relevés',
      titre: 'Consultation de mes actes',
      description:
        'Visualisation de vos documents académiques (l’impression officielle relève du registrariat).',
    },
    acts_registry: {
      navLabel: 'Mes actes & vérif. QR',
      titre: 'Mes actes académiques et vérification QR',
      description:
        'Consultation de vos actes délivrés et vérification d’authenticité par numéro ou code QR.',
    },
    printable_sheets: {
      navLabel: 'Ma carte & fiche',
      titre: 'Ma carte étudiante et fiche pédagogique',
      description:
        'Téléchargez ou imprimez votre badge officiel QR UEH et votre fiche d’inscription pédagogique.',
    },
    payments: {
      navLabel: 'Mes frais & scolarité',
      titre: 'Mes frais et paiements de scolarité',
      description:
        'Suivi de vos bordereaux bancaires ou règlement local MonCash / NatCash après vérification du dossier.',
    },
    library: {
      navLabel: 'Bibliothèque & supports',
      titre: 'Bibliothèque et supports de cours',
      description:
        'Parcourez les ouvrages, supports de cours et mémoires de votre entité et suivez vos emprunts.',
    },
    articles: {
      navLabel: 'Revue académique',
      titre: 'Publications et revue académique',
      description:
        'Consultez les articles de recherche et notes pédagogiques publiés par le corps professoral.',
    },
    communication: {
      navLabel: 'Annonces & avis',
      titre: 'Annonces officielles',
      description:
        'Communiqués officiels et avis académiques de votre entité et de la DReg.',
    },
    profile: {
      navLabel: 'Mon profil',
      titre: 'Mon profil étudiant',
      description:
        'Photo, coordonnées personnelles, code PIN et préférences de sécurité.',
    },
    settings_help: {
      navLabel: 'Sécurité & guide',
      titre: 'Sécurité et guide étudiant',
      description:
        'Confidentialité de votre compte, double authentification et manuel GP7 Web.',
    },
  },
  PROFESSEUR: {
    dashboard: {
      navLabel: 'Espace enseignant',
      titre: 'Tableau de bord enseignant',
      description:
        'Vos cours attribués, étudiants inscrits (Note 6) et prochaines épreuves.',
    },
    students: {
      navLabel: 'Mes étudiants',
      titre: 'Étudiants inscrits à mes cours',
      description:
        'Périmètre strictement limité aux étudiants inscrits ou évalués dans vos cours (Note 6).',
    },
    verification: {
      navLabel: 'Éligibilité inscrits',
      titre: 'Conformité des étudiants inscrits',
      description:
        'Vérification de l’inscription pédagogique des étudiants suivis dans vos cours (Note 6).',
    },
    courses: {
      navLabel: 'Mes cours attribués',
      titre: 'Mes cours et unités d’enseignement',
      description:
        'Unités d’enseignement dont vous assurez la charge, crédits et coefficients.',
    },
    timetable: {
      navLabel: 'Mon planning',
      titre: 'Mon emploi du temps enseignant',
      description:
        'Créneaux hebdomadaires et salles attribuées à vos enseignements.',
    },
    exams: {
      navLabel: 'Mes examens',
      titre: 'Calendrier de mes examens',
      description:
        'Dates, horaires et salles des épreuves ordinaires et de reprise de vos cours.',
    },
    grades: {
      navLabel: 'Saisie notes (mes cours)',
      titre: 'Saisie des notes de mes cours',
      description:
        'Grille de saisie et import Excel limités à vos cours et étudiants inscrits (Note 6).',
    },
    assignments: {
      navLabel: 'Devoirs & corrections',
      titre: 'Devoirs et travaux pratiques',
      description:
        'Créez vos devoirs par cours attribué, suivez les remises étudiantes et attribuez notes et remarques.',
    },
    theses: {
      navLabel: 'Mémoires & jurys',
      titre: 'Mémoires encadrés et soutenances',
      description:
        'Suivi des soutenances, jurys et procès-verbaux dans votre entité.',
    },
    library: {
      navLabel: 'Ressources & bibliothèque',
      titre: 'Bibliothèque et supports pédagogiques',
      description:
        'Consultez et référencez les ouvrages et supports de cours rattachés à vos enseignements.',
    },
    articles: {
      navLabel: 'Revue & publications',
      titre: 'Publications et revue académique',
      description:
        'Rédigez, commentez et publiez des articles scientifiques selon votre rôle éditorial.',
    },
    communication: {
      navLabel: 'Annonces & avis',
      titre: 'Communication académique',
      description:
        'Diffusion et lecture des avis officiels destinés aux étudiants et enseignants.',
    },
    settings_help: {
      navLabel: 'Sécurité & guide',
      titre: 'Sécurité et guide enseignant',
      description:
        'Sécurité de session, code PIN et consignes de saisie des notes.',
    },
  },
  AUDITEUR: {
    dashboard: {
      navLabel: 'Synthèse d’audit',
      titre: 'Tableau de bord d’audit (lecture seule)',
      description:
        'Vue consolidée de conformité, effectifs et contrôles réglementaires de l’UEH.',
    },
    statistics: {
      navLabel: 'Rapports de conformité',
      titre: 'Statistiques et rapports d’audit',
      description:
        'Indicateurs décisionnels, taux de réussite et exports réglementaires en lecture seule.',
    },
    admissions: {
      navLabel: 'Audit des admissions',
      titre: 'Contrôle des concours et admissions',
      description:
        'Consultation en lecture seule des dossiers de candidature, salles, validations et résultats de concours.',
    },
    students: {
      navLabel: 'Inspection dossiers',
      titre: 'Consultation des dossiers étudiants',
      description:
        'Inspection en lecture seule des dossiers, doublons NIF/CIN et parcours.',
    },
    enrollment: {
      navLabel: 'Audit inscriptions',
      titre: 'Consultation des inscriptions pédagogiques',
      description:
        'Vérification en lecture seule des inscriptions et listes réglementaires.',
    },
    verification: {
      navLabel: 'Audit conformité',
      titre: 'Audit des vérifications de dossiers',
      description:
        'Contrôle en lecture seule de l’application des Notes 3 et 5.',
    },
    statuses: {
      navLabel: 'Audit statuts',
      titre: 'Consultation des statuts et parcours',
      description:
        'Revue en lecture seule des dossiers ouverts, fermés, reprises et abandons.',
    },
    movements: {
      navLabel: 'Audit mouvements',
      titre: 'Consultation des mouvements académiques',
      description:
        'Inspection des transferts, équivalences, congés et reprises approuvés.',
    },
    exams: {
      navLabel: 'Audit examens',
      titre: 'Consultation du calendrier d’examens',
      description:
        'Inspection en lecture seule des épreuves ordinaires et de reprise.',
    },
    grades: {
      navLabel: 'Audit des notes',
      titre: 'Consultation et audit des notes',
      description:
        'Revue des notes saisies et de l’historique des modifications justifiées (lecture seule).',
    },
    assignments: {
      navLabel: 'Audit des devoirs',
      titre: 'Consultation des devoirs et remises',
      description:
        'Revue en lecture seule des travaux pratiques et évaluations continues.',
    },
    deliberations: {
      navLabel: 'Revue délibérations',
      titre: 'Audit des délibérations et décisions',
      description:
        'Vérification de la conformité des décisions avec les seuils réglementaires (lecture seule).',
    },
    theses: {
      navLabel: 'Audit soutenances',
      titre: 'Consultation des mémoires et soutenances',
      description:
        'Inspection des procès-verbaux et jurys de soutenance (lecture seule).',
    },
    acts_generator: {
      navLabel: 'Modèles d’actes',
      titre: 'Consultation des modèles d’actes',
      description:
        'Inspection des formats A4 de relevés, attestations et diplômes (sans émission).',
    },
    acts_registry: {
      navLabel: 'Registre & contrôle QR',
      titre: 'Registre d’audit et vérification QR',
      description:
        'Contrôle d’authenticité, statuts de révocation et traçabilité des actes délivrés.',
    },
    printable_sheets: {
      navLabel: 'Consultation fiches',
      titre: 'Consultation des fiches réglementaires',
      description:
        'Revue des cartes étudiantes, fiches d’inscription, de paiement et listes officielles.',
    },
    payments: {
      navLabel: 'Audit des paiements',
      titre: 'Consultation des paiements de scolarité',
      description:
        'Revue en lecture seule des bordereaux bancaires, règlements MonCash/NatCash et états d’acquittement.',
    },
    library: {
      navLabel: 'Inventaire bibliothèque',
      titre: 'Consultation du fonds documentaire',
      description:
        'Revue en lecture seule du catalogue, des supports pédagogiques et des emprunts.',
    },
    articles: {
      navLabel: 'Revue académique',
      titre: 'Consultation des publications',
      description:
        'Inspection en lecture seule des articles scientifiques et commentaires.',
    },
    constants: {
      navLabel: 'Règlements des entités',
      titre: 'Constantes et règlements (lecture seule)',
      description:
        'Consultation des seuils académiques, régimes et identités officielles des entités.',
    },
    audit: {
      navLabel: 'Journal d’audit',
      titre: 'Journal d’audit et traçabilité',
      description:
        'Inspection complète des événements sensibles, validations et traces horodatées.',
    },
    communication: {
      navLabel: 'Annonces diffusées',
      titre: 'Consultation des annonces',
      description:
        'Lecture des communications officielles diffusées dans les entités.',
    },
    imports_exports: {
      navLabel: 'Audit admissions & exports',
      titre: 'Consultation des admissions UEH',
      description:
        'Suivi en lecture seule des flux admission.ueh.edu.ht et exports réglementaires.',
    },
  },
  DOYEN: {
    dashboard: {
      navLabel: 'Pilotage entité',
      titre: 'Tableau de bord décanal',
      description:
        'Supervision académique de l’entité, validations et avancement des cohortes.',
    },
    admissions: {
      navLabel: 'Concours & admissions',
      titre: 'Supervision du concours d’admission',
      description:
        'Ouverture des inscriptions au concours, validation des dossiers, salles d’examen et publication des résultats.',
    },
    grades: {
      navLabel: 'Validation & notes',
      titre: 'Supervision et validation des notes',
      description:
        'Contrôle des notes saisies, approbation décanale avant publication et suivi des écarts.',
    },
    deliberations: {
      navLabel: 'Délibérations & palmarès',
      titre: 'Délibérations, palmarès et décisions de passage',
      description:
        'Validation officielle des décisions de jury et classement GPA selon les règlements de l’entité.',
    },
    articles: {
      navLabel: 'Revue décanale',
      titre: 'Supervision des publications académiques',
      description:
        'Validation éditoriale des articles de recherche, colloques et notes pédagogiques.',
    },
    constants: {
      navLabel: 'Paramètres entité',
      titre: 'Paramétrage réglementaire de l’entité',
      description:
        'Logo, signataires officiels, coordonnées et constantes académiques de votre entité.',
    },
  },
};

export function getContextualGroupLabel(
  groupKey: NavGroupKey,
  ctx: TerminologyContext
): string {
  return (
    ROLE_GROUP_OVERRIDES[ctx.role]?.[groupKey] || FR.groupesMenu[groupKey]
  );
}

export function getContextualModuleMeta(
  moduleId: ModuleId,
  ctx: TerminologyContext
): ContextualModuleMeta {
  const base = FR.modules[moduleId];
  const roleOverride = ROLE_MODULE_OVERRIDES[ctx.role]?.[moduleId];

  if (roleOverride) {
    return roleOverride;
  }

  let navLabel = DEFAULT_NAV_LABELS[moduleId] || base.titre;
  let titre = base.titre;
  let description = base.description;

  // Raffinements contextuels selon l'entité ou le régime (Cohorte vs Crédit)
  if (
    moduleId === 'constants' &&
    ctx.scope !== 'DREG' &&
    ctx.entitySigle &&
    (ctx.role === 'DOYEN' || ctx.role === 'SECRETARIAT')
  ) {
    navLabel = `Paramètres ${ctx.entitySigle}`;
    titre = `Paramétrage de l’entité (${ctx.entitySigle})`;
  }

  if (moduleId === 'deliberations' && ctx.entitySystem) {
    description =
      ctx.entitySystem === 'COHORTE'
        ? 'Calcul automatique en régime Cohorte (seuils de moyenne annuelle et reprises) et validation par lot.'
        : 'Calcul automatique en régime Crédit (capitalisation des crédits, unités validées et reprises) et validation.';
  }

  if (moduleId === 'courses' && ctx.entitySystem) {
    navLabel =
      ctx.entitySystem === 'CREDIT'
        ? 'Unités d’enseignement'
        : 'Cours et matières';
    titre =
      ctx.entitySystem === 'CREDIT'
        ? 'Unités d’enseignement et crédits'
        : 'Catalogue des cours et coefficients';
  }

  return {
    navLabel,
    titre,
    description,
  };
}

export function getContextualVocabulary(
  ctx: TerminologyContext
): ContextualVocabulary {
  const isCohorte = ctx.entitySystem === 'COHORTE';
  const isCredit = ctx.entitySystem === 'CREDIT';

  const scopeBadgeLabel =
    ctx.scope === 'AUCUNE'
      ? 'NON RATTACHÉ'
      : ctx.scope === 'DREG'
        ? `TRANSVERSAL · ${ctx.entityCount || 4} ENTITÉS`
        : isCohorte
          ? 'RÉGIME COHORTE'
          : isCredit
            ? 'RÉGIME CRÉDIT'
            : 'PÉRIMÈTRE ACTIF';

  const regimeProgressionLabel =
    ctx.scope === 'AUCUNE'
      ? 'Admission en cours — aucune entité rattachée'
      : ctx.scope === 'DREG'
        ? 'Moyenne annuelle (Cohorte) et crédits capitalisés (Crédit)'
        : isCohorte
          ? 'Moyenne pondérée annuelle de cohorte'
          : 'Crédits capitalisés et cours validés';

  const academicUnitSingular = isCredit
    ? 'Unité d’enseignement'
    : 'Cours / Matière';
  const academicUnitPlural = isCredit ? 'Unités d’enseignement' : 'Cours';

  if (ctx.role === 'CANDIDAT') {
    return {
      globalSearchPlaceholder: 'Rechercher une rubrique candidat…',
      scopeBadgeLabel: 'NON RATTACHÉ',
      regimeProgressionLabel: 'Admission en cours — aucune entité rattachée',
      academicUnitSingular,
      academicUnitPlural,
      studentsExportLabel: 'Exporter mon dossier',
      paymentsExportLabel: 'Exporter mon reçu',
      paymentsEmptyTitle: 'Aucun frais enregistré',
      paymentsEmptyDescription: 'Vos reçus de concours apparaîtront dans Mes Inscriptions.',
      examsEmptyTitle: 'Aucune convocation',
      examsEmptyDescription: 'Vos salles et horaires s’afficheront après soumission.',
      thesesEmptyTitle: 'Non applicable',
      thesesEmptyDescription: 'Disponible après admission officielle.',
      timetableEmptyTitle: 'Non applicable',
      timetableEmptyDescription: 'Disponible après admission officielle.',
      dashboardTasksTitle: 'Parcours d’admission UEH',
      dashboardTasksSubtitle: 'Préparez votre profil et suivez vos candidatures',
      enrollmentSubmitLabel: 'Soumettre ma candidature',
    };
  }

  if (ctx.role === 'ETUDIANT') {
    return {
      globalSearchPlaceholder:
        'Rechercher un de mes modules, un cours ou un acte…',
      scopeBadgeLabel,
      regimeProgressionLabel,
      academicUnitSingular,
      academicUnitPlural,
      studentsExportLabel: 'Exporter ma fiche',
      paymentsExportLabel: 'Exporter mon relevé financier',
      paymentsEmptyTitle: 'Aucune information financière trouvée',
      paymentsEmptyDescription:
        'Aucun dossier de frais de scolarité n’est rattaché à votre compte.',
      examsEmptyTitle: 'Aucun examen programmé pour vos cours',
      examsEmptyDescription:
        'Vos prochaines dates et salles d’examens s’afficheront ici dès leur publication.',
      thesesEmptyTitle: 'Aucun mémoire enregistré',
      thesesEmptyDescription:
        'Votre sujet de mémoire et votre procès-verbal de soutenance apparaîtront ici dès leur enregistrement.',
      timetableEmptyTitle: 'Aucune séance prévue pour ce jour',
      timetableEmptyDescription:
        'Sélectionnez un autre jour pour consulter le reste de votre emploi du temps.',
      dashboardTasksTitle: 'Mon parcours et mes échéances',
      dashboardTasksSubtitle: 'Suivi personnel de votre scolarité',
      enrollmentSubmitLabel: 'Valider mon choix de cours',
    };
  }

  if (ctx.role === 'PROFESSEUR') {
    return {
      globalSearchPlaceholder:
        'Rechercher un étudiant de mes cours ou un module…',
      scopeBadgeLabel,
      regimeProgressionLabel,
      academicUnitSingular,
      academicUnitPlural,
      studentsExportLabel: 'Exporter mes étudiants',
      paymentsExportLabel: 'Exporter Excel',
      paymentsEmptyTitle: 'Aucun dossier financier',
      paymentsEmptyDescription: 'Aucune donnée financière dans ce périmètre.',
      examsEmptyTitle: 'Aucun examen programmé pour vos cours',
      examsEmptyDescription:
        'Aucune épreuve n’est encore planifiée pour vos unités d’enseignement.',
      thesesEmptyTitle: 'Aucune soutenance enregistrée',
      thesesEmptyDescription:
        'Aucun procès-verbal de soutenance n’est encore enregistré dans cette entité.',
      timetableEmptyTitle: 'Aucun cours planifié pour ce jour',
      timetableEmptyDescription:
        'Sélectionnez un autre jour de la semaine pour consulter vos créneaux.',
      dashboardTasksTitle: 'Mes tâches d’enseignement',
      dashboardTasksSubtitle: 'Suivi de vos cours et évaluations',
      enrollmentSubmitLabel: 'Enregistrer',
    };
  }

  if (ctx.role === 'AUDITEUR') {
    return {
      globalSearchPlaceholder: 'Rechercher un dossier, un NIF ou un module…',
      scopeBadgeLabel,
      regimeProgressionLabel,
      academicUnitSingular,
      academicUnitPlural,
      studentsExportLabel: 'Exporter rapport Excel',
      paymentsExportLabel: 'Exporter audit Excel',
      paymentsEmptyTitle: 'Aucun dossier de paiement',
      paymentsEmptyDescription:
        'Aucun dossier financier ne correspond aux critères d’audit.',
      examsEmptyTitle: 'Aucun examen enregistré',
      examsEmptyDescription:
        'Aucune épreuve programmée n’est enregistrée dans ce périmètre.',
      thesesEmptyTitle: 'Aucun mémoire ou soutenance',
      thesesEmptyDescription:
        'Aucun procès-verbal de soutenance n’est enregistré pour ce périmètre.',
      timetableEmptyTitle: 'Aucune séance planifiée pour ce filtre',
      timetableEmptyDescription:
        'Sélectionnez un autre jour de la semaine pour inspecter le planning.',
      dashboardTasksTitle: 'Points de contrôle (Audit)',
      dashboardTasksSubtitle: 'Indicateurs de conformité réglementaire UEH',
      enrollmentSubmitLabel: 'Consultation seule',
    };
  }

  // Rôles administratifs et décanaux (ADMIN, REGISTRAIRE_CENTRAL, DOYEN, SECRETARIAT)
  const dashboardTasksTitle =
    ctx.role === 'DOYEN'
      ? `Validations décanales (${ctx.entitySigle || 'Entité'})`
      : ctx.role === 'SECRETARIAT'
        ? `Opérations du secrétariat (${ctx.entitySigle || 'Entité'})`
        : 'À faire aujourd’hui (DReg)';

  return {
    globalSearchPlaceholder: 'Rechercher par code, NIF, CIN ou nom…',
    scopeBadgeLabel,
    regimeProgressionLabel,
    academicUnitSingular,
    academicUnitPlural,
    studentsExportLabel: 'Exporter Excel',
    paymentsExportLabel: 'Exporter Excel',
    paymentsEmptyTitle: 'Aucun dossier de paiement',
    paymentsEmptyDescription:
      'Aucun étudiant ne correspond au filtre de paiement sélectionné.',
    examsEmptyTitle: 'Aucun examen programmé',
    examsEmptyDescription:
      'Programmez une nouvelle épreuve pour cette entité afin de constituer le calendrier d’examens.',
    thesesEmptyTitle: 'Aucun mémoire ou soutenance',
    thesesEmptyDescription:
      'Aucun procès-verbal de soutenance n’est encore enregistré pour cette sélection.',
    timetableEmptyTitle: 'Aucune séance planifiée pour ce filtre',
    timetableEmptyDescription:
      'Sélectionnez un autre jour de la semaine ou planifiez une nouvelle séance de cours.',
    dashboardTasksTitle,
    dashboardTasksSubtitle: 'Alertes réglementaires et dossiers prioritaires',
    enrollmentSubmitLabel: 'Enregistrer l’inscription pédagogique',
  };
}
