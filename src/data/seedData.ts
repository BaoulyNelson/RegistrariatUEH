// Générateur déterministe de données de démonstration réalistes et cohérentes pour GP7 Web (UEH)
import {
  AcademicAct,
  AcademicArticle,
  AcademicMovement,
  AcademicPeriod,
  AdmissionApplication,
  AdmissionAuditEntry,
  AdmissionCandidateProfile,
  AdmissionDraft,
  AdmissionImportRecord,
  AdmissionRoom,
  Announcement,
  AppNotification,
  ArticleComment,
  Assignment,
  AssignmentSubmission,
  AuditLog,
  BookLoan,
  Course,
  Enrollment,
  EntityCode,
  EntityConfig,
  ExamSchedule,
  GradeRecord,
  LibraryResource,
  ModuleId,
  PaymentRecord,
  PlatformConfig,
  Professor,
  Program,
  RolePermissionsMap,
  RoomTimetableEntry,
  Student,
  StudentStatus,
  ThesisDefense,
  UserAccount,
  UserInvitation,
} from '../types/academic';
import {
  ADMISSION_OPTIONS_BY_ENTITY,
  ADMISSION_SUBJECTS_BY_ENTITY,
  HAITI_DEPARTMENTS_COMMUNES,
} from './admissionRefData';
import { computeCohortAdmissionRanking } from '../services/validationHelper';

export const DEFAULT_ENTITY_CONFIGS: Record<EntityCode, EntityConfig> = {
  FAMV: {
    id: 'FAMV',
    sigle: 'FAMV',
    nomComplet: "Faculté d'Agronomie et de Médecine Vétérinaire",
    systeme: 'COHORTE',
    adresse: 'Route Nationale #1, Damien, Port-au-Prince',
    telephone: '+509 2229-4100',
    email: 'registrariat.famv@ueh.edu.ht',
    doyen: 'Prof. Jocelyn Jean-Baptiste, Ph.D.',
    registraireEntite: 'Mme Evelyne Saint-Louis',
    propedeutiqueDuree: '3 ans',
    specialiteOptionsCount: 6,
    specialiteDuree: '2 ans',
    periodesDescription: '2 quadrimestres (Octobre – Juin)',
    periodeRepriseDescription: '1 quadrimestre de reprise (Juillet – Septembre)',
    seuilSucces: 65,
    seuilRepriseMin: 60,
    seuilRepriseMax: 65,
    seuilEchec: 60,
    noteEliminatoire: 40,
    creditsRequisNiveau: 30,
    coursMinSpecialite: 6,
    coursMaxSpecialite: 10,
    coursReussisNiveau1: 8,
    maxReprisesParCours: 2,
    tauxReussiteApresRepriseMin: 60,
    creditsOptionnelsMaxParPeriode: 6,
    formatCodeEtudiant: 'UEH-AAAA-ENT-NNNNN',
    fraisScolariteAnnuelHTG: 1500,
    couleurAccent: '#14307A',
    siteWeb: 'https://famv.ueh.edu.ht',
    deviseEntite: 'Cultiver le savoir pour nourrir la nation',
    boitePostale: 'B.P. 1441, Damien, Port-au-Prince',
    piedPageActes: 'Document officiel délivré sous le sceau du Décanat de la FAMV et de la DReg — UEH.',
    inscriptionAdmissionOuverte: true,
    horairesAdmission: ['AM', 'PM'],
    quotaPlacesAdmission: 60,
    seuilMinimalAdmission: 0,
    notePlancherEpreuveAdmission: 0,
    reglementResume: 'Cohorte · Succès M ≥ 65 · Reprise 60 ≤ M < 65 · Échec M < 60',
    mentions: [
      { code: 'TRES_BIEN', label: 'Très Bien', minScore: 85, maxScore: 100 },
      { code: 'BIEN', label: 'Bien', minScore: 75, maxScore: 84.99 },
      { code: 'ASSEZ_BIEN', label: 'Assez Bien', minScore: 70, maxScore: 74.99 },
      { code: 'PASSABLE', label: 'Passable', minScore: 65, maxScore: 69.99 },
      { code: 'AJOURNE', label: 'Ajourné', minScore: 0, maxScore: 64.99 },
    ],
  },
  FLA: {
    id: 'FLA',
    sigle: 'FLA',
    nomComplet: 'Faculté de Linguistique Appliquée',
    systeme: 'COHORTE',
    adresse: '38, Rue Dufort, Bois-Verna, Port-au-Prince',
    telephone: '+509 2244-1820',
    email: 'registrariat.fla@ueh.edu.ht',
    doyen: 'Prof. Renaud Govain, Ph.D.',
    registraireEntite: 'M. Patrick Désir',
    propedeutiqueDuree: '2 ans',
    specialiteOptionsCount: 2,
    specialiteDuree: '2 ans',
    periodesDescription: '2 sessions (Octobre – Juillet)',
    periodeRepriseDescription: 'Session de reprise (Juillet – Septembre)',
    seuilSucces: 60,
    seuilRepriseMin: 40,
    seuilRepriseMax: 60,
    seuilEchec: 40,
    noteEliminatoire: 30,
    creditsRequisNiveau: 30,
    coursMinSpecialite: 5,
    coursMaxSpecialite: 8,
    coursReussisNiveau1: 7,
    maxReprisesParCours: 2,
    tauxReussiteApresRepriseMin: 50,
    creditsOptionnelsMaxParPeriode: 6,
    formatCodeEtudiant: 'UEH-AAAA-ENT-NNNNN',
    fraisScolariteAnnuelHTG: 1200,
    couleurAccent: '#14307A',
    siteWeb: 'https://fla.ueh.edu.ht',
    deviseEntite: 'Langues, cultures et recherche scientifique',
    boitePostale: 'B.P. 1580, Bois-Verna, Port-au-Prince',
    piedPageActes: 'Acte authentifié par le Décanat de la FLA et la Direction du Bureau du Registraire.',
    inscriptionAdmissionOuverte: true,
    horairesAdmission: ['AM', 'PM'],
    quotaPlacesAdmission: 60,
    seuilMinimalAdmission: 0,
    notePlancherEpreuveAdmission: 0,
    reglementResume: 'Cohorte · Succès M ≥ 60 · Reprise 40 ≤ M < 60 · Échec M < 40',
    mentions: [
      { code: 'TRES_BIEN', label: 'Très Bien', minScore: 85, maxScore: 100 },
      { code: 'BIEN', label: 'Bien', minScore: 75, maxScore: 84.99 },
      { code: 'ASSEZ_BIEN', label: 'Assez Bien', minScore: 68, maxScore: 74.99 },
      { code: 'PASSABLE', label: 'Passable', minScore: 60, maxScore: 67.99 },
      { code: 'AJOURNE', label: 'Ajourné', minScore: 0, maxScore: 59.99 },
    ],
  },
  IERAH: {
    id: 'IERAH',
    sigle: 'IERAH/ISSERS',
    nomComplet:
      "Institut d'Études et de Recherches Africaines d'Haïti (IERAH / ISSERS)",
    systeme: 'CREDIT',
    adresse: '92, Rue Lafleur-Duchêne, Port-au-Prince',
    telephone: '+509 2245-3312',
    email: 'registrariat.ierah@ueh.edu.ht',
    doyen: 'Prof. Sterling Jean-Charles, M.Sc.',
    registraireEntite: 'Mme Nadège Toussaint',
    propedeutiqueDuree: '1 an',
    specialiteOptionsCount: 5,
    specialiteDuree: '3–4 ans',
    periodesDescription: '2 sessions (Octobre – Juillet)',
    periodeRepriseDescription: 'Reprise intégrée par unité (55 ≤ M < 60)',
    seuilSucces: 60,
    seuilRepriseMin: 55,
    seuilRepriseMax: 60,
    seuilEchec: 55,
    noteEliminatoire: 40,
    creditsRequisNiveau: 24,
    coursMinSpecialite: 4,
    coursMaxSpecialite: 7,
    coursReussisNiveau1: 6,
    maxReprisesParCours: 2,
    tauxReussiteApresRepriseMin: 50,
    creditsOptionnelsMaxParPeriode: 9,
    formatCodeEtudiant: 'UEH-AAAA-ENT-NNNNN',
    fraisScolariteAnnuelHTG: 1350,
    couleurAccent: '#14307A',
    siteWeb: 'https://ierah.ueh.edu.ht',
    deviseEntite: 'Mémoire, patrimoine et sciences sociales',
    boitePostale: 'B.P. 2104, Port-au-Prince',
    piedPageActes: 'Document certifié conforme par la Direction de l’IERAH/ISSERS et la DReg — UEH.',
    inscriptionAdmissionOuverte: true,
    horairesAdmission: ['AM', 'PM'],
    quotaPlacesAdmission: 60,
    seuilMinimalAdmission: 0,
    notePlancherEpreuveAdmission: 0,
    reglementResume:
      'Crédit · Niveau 1 M ≥ 60 · Spécialités 4 à 7 cours réussis · Reprise 55 ≤ M < 60 · Échec < 50 % après reprise',
    mentions: [
      { code: 'TRES_BIEN', label: 'Très Bien', minScore: 85, maxScore: 100 },
      { code: 'BIEN', label: 'Bien', minScore: 75, maxScore: 84.99 },
      { code: 'ASSEZ_BIEN', label: 'Assez Bien', minScore: 68, maxScore: 74.99 },
      { code: 'PASSABLE', label: 'Passable', minScore: 60, maxScore: 67.99 },
      { code: 'AJOURNE', label: 'Ajourné', minScore: 0, maxScore: 59.99 },
    ],
  },
  FASCH: {
    id: 'FASCH',
    sigle: 'FASCH',
    nomComplet: 'Faculté des Sciences Humaines',
    systeme: 'CREDIT',
    adresse: 'Avenue Christophe, Impasse Lejeune, Port-au-Prince',
    telephone: '+509 2245-0914',
    email: 'registrariat.fasch@ueh.edu.ht',
    doyen: 'Prof. Josué Vaval, Ph.D.',
    registraireEntite: 'M. Frantzky Auguste',
    propedeutiqueDuree: '1 niveau préparatoire',
    specialiteOptionsCount: 4,
    specialiteDuree: '3,5–6 ans',
    periodesDescription: '2 sessions (Octobre – Juillet)',
    periodeRepriseDescription: 'Reprise de cours (M < 60, max 3 reprises)',
    seuilSucces: 60,
    seuilRepriseMin: 40,
    seuilRepriseMax: 60,
    seuilEchec: 40,
    noteEliminatoire: 35,
    creditsRequisNiveau: 30,
    coursMinSpecialite: 5,
    coursMaxSpecialite: 8,
    coursReussisNiveau1: 8,
    maxReprisesParCours: 3,
    tauxReussiteApresRepriseMin: 50,
    creditsOptionnelsMaxParPeriode: 9,
    formatCodeEtudiant: 'UEH-AAAA-ENT-NNNNN',
    fraisScolariteAnnuelHTG: 1250,
    couleurAccent: '#14307A',
    siteWeb: 'https://fasch.ueh.edu.ht',
    deviseEntite: 'Comprendre la société pour transformer le réel',
    boitePostale: 'B.P. 1662, Avenue Christophe, Port-au-Prince',
    piedPageActes: 'Acte visé par le Décanat de la FASCH et le Bureau Central du Registraire (UEH).',
    inscriptionAdmissionOuverte: true,
    horairesAdmission: ['AM', 'PM'],
    quotaPlacesAdmission: 60,
    seuilMinimalAdmission: 0,
    notePlancherEpreuveAdmission: 0,
    reglementResume:
      'Crédit · Préparatoire 8 cours M ≥ 60 · Spécialités ≥ 30 crédits · Échec à 3 reprises ou < 30 crédits',
    mentions: [
      { code: 'TRES_BIEN', label: 'Très Bien', minScore: 85, maxScore: 100 },
      { code: 'BIEN', label: 'Bien', minScore: 75, maxScore: 84.99 },
      { code: 'ASSEZ_BIEN', label: 'Assez Bien', minScore: 68, maxScore: 74.99 },
      { code: 'PASSABLE', label: 'Passable', minScore: 60, maxScore: 67.99 },
      { code: 'AJOURNE', label: 'Ajourné', minScore: 0, maxScore: 59.99 },
    ],
  },
};

export function buildDefaultDeanForEntity(cfg: EntityConfig): UserAccount {
  const code = cfg.id;
  const sigle = cfg.sigle || code;
  const cleanDean = (cfg.doyen || `Doyen ${sigle}`).replace(/,\s*(Ph\.D\.|M\.Sc\.|Dr\.?)$/i, '').trim();
  const idMap: Record<string, string> = {
    FAMV: 'USR-DOYEN',
    FLA: 'USR-DOYEN-FLA',
    IERAH: 'USR-DOYEN-IERAH',
    FASCH: 'USR-DOYEN-FASCH',
  };
  return {
    id: idMap[code] || `USR-DOYEN-${code}`,
    nomComplet: `${cleanDean} (Doyen ${code})`,
    email: `doyen.${code.toLowerCase()}@ueh.edu.ht`,
    role: 'DOYEN',
    entityId: code,
    telephone: cfg.telephone || '+509 2222-4000',
    titrePoste: code === 'IERAH' ? 'Directeur / Doyen IERAH/ISSERS' : 'Doyen de Faculté',
    departement: `Décanat ${sigle}`,
    bio: `Direction académique de ${cfg.nomComplet}, présidence des jurys de délibération et validation des concours et diplômes.`,
    pinCode: '2025',
    actif: true,
    doubleFacteurActive: true,
    doitChangerMotDePasse: false,
    roleEditorial: 'EDITEUR',
    dernierAcces: '2025-10-15 16:40',
  };
}

export const DEFAULT_PLATFORM_CONFIG: PlatformConfig = {
  nomApplication: 'GP7 Web',
  sousTitrePlateforme: 'DReg · Université d’État d’Haïti',
  nomInstitution: "Université d'État d'Haïti",
  directionCentrale: 'Direction du Bureau du Registraire (DReg)',
  republiqueIntitule: "RÉPUBLIQUE D'HAÏTI",
  deviseNationale: 'Liberté · Égalité · Fraternité',
  couleurPrimaire: '#14307A',
  portailAdmissionUrl: 'admission.ueh.edu.ht',
  emailSupportDReg: 'support.gp7@ueh.edu.ht',
  telephoneSupportDReg: '+509 2222-4090',
  adresseRecteur: '21, Rue Rivière, Port-au-Prince, Haïti',
  anneeAcademiqueActive: '2025-2026',
  formatMatriculeGlobal: 'UEH-AAAA-ENT-NNNNN',
  prefixeActesOfficiels: 'UEH-DREG',
  validationDossierNote3Obligatoire: true,
  controlePaiementNote5Obligatoire: true,
  verrouillagePublicationNotesParDoyen: true,
  exigerMotifModificationNote: true,
  exiger2FAPourPersonnel: true,
  exigerChangementMdpPremiereConnexion: true,
  dureeExpirationSessionMin: 30,
  tailleMaxImportMo: 10,
  modeMaintenance: false,
  messageMaintenance:
    'Opération de maintenance technique en cours par la Direction des Systèmes d’Information de l’UEH. Reprise imminente.',
  banniereGlobaleActive: false,
  banniereGlobaleTexte:
    'Session académique 2025-2026 active : pensez à vérifier les bordereaux avant la clôture des inscriptions.',
};

export const ALL_MODULES: ModuleId[] = [
  'dashboard',
  'statistics',
  'admissions',
  'students',
  'enrollment',
  'verification',
  'statuses',
  'movements',
  'structure',
  'courses',
  'calendar',
  'timetable',
  'professors',
  'exams',
  'grades',
  'assignments',
  'deliberations',
  'theses',
  'acts_generator',
  'acts_registry',
  'printable_sheets',
  'payments',
  'library',
  'articles',
  'users',
  'constants',
  'platform_config',
  'audit',
  'communication',
  'imports_exports',
  'profile',
  'settings_help',
];

export const DEFAULT_ROLE_PERMISSIONS: RolePermissionsMap = {
  ADMIN: [...ALL_MODULES],
  REGISTRAIRE_CENTRAL: [
    'dashboard',
    'statistics',
    'admissions',
    'students',
    'enrollment',
    'verification',
    'statuses',
    'movements',
    'structure',
    'courses',
    'calendar',
    'professors',
    'exams',
    'grades',
    'assignments',
    'deliberations',
    'theses',
    'acts_generator',
    'acts_registry',
    'printable_sheets',
    'payments',
    'library',
    'articles',
    'constants',
    'audit',
    'communication',
    'imports_exports',
    'profile',
    'settings_help',
  ],
  DOYEN: [
    'dashboard',
    'statistics',
    'admissions',
    'students',
    'verification',
    'statuses',
    'structure',
    'courses',
    'calendar',
    'timetable',
    'professors',
    'exams',
    'grades',
    'assignments',
    'deliberations',
    'theses',
    'acts_generator',
    'acts_registry',
    'printable_sheets',
    'library',
    'articles',
    'constants',
    'communication',
    'profile',
    'settings_help',
  ],
  SECRETARIAT: [
    'dashboard',
    'statistics',
    'admissions',
    'students',
    'enrollment',
    'verification',
    'statuses',
    'movements',
    'structure',
    'courses',
    'calendar',
    'timetable',
    'professors',
    'exams',
    'grades',
    'assignments',
    'deliberations',
    'theses',
    'acts_generator',
    'acts_registry',
    'printable_sheets',
    'payments',
    'library',
    'articles',
    'communication',
    'imports_exports',
    'profile',
    'settings_help',
  ],
  PROFESSEUR: [
    'dashboard',
    'students',
    'verification',
    'courses',
    'timetable',
    'exams',
    'grades',
    'assignments',
    'theses',
    'library',
    'articles',
    'communication',
    'profile',
    'settings_help',
  ],
  ETUDIANT: [
    'dashboard',
    'admissions',
    'students',
    'enrollment',
    'grades',
    'assignments',
    'theses',
    'acts_registry',
    'printable_sheets',
    'timetable',
    'exams',
    'payments',
    'library',
    'articles',
    'communication',
    'profile',
    'settings_help',
  ],
  CANDIDAT: [
    'candidat_intro',
    'candidat_profil',
    'candidat_inscriptions',
    'candidat_resultats',
  ],
  AUDITEUR: [
    'dashboard',
    'statistics',
    'admissions',
    'students',
    'assignments',
    'acts_registry',
    'library',
    'articles',
    'audit',
    'constants',
    'profile',
    'settings_help',
  ],
};

// Prénoms et noms haïtiens authentiques
const PRENOMS_F = [
  'Widline',
  'Kettia',
  'Fabienne',
  'Mirlène',
  'Stéphanie',
  'Nadège',
  'Guerline',
  'Roodeline',
  'Darline',
  'Nadine',
  'Yvenska',
  'Daphnée',
  'Marie-Claude',
  'Rose-Mirlène',
  'Judeline',
  'Chantal',
  'Sabrina',
  'Lovelie',
  'Géraldine',
  'Berlande',
  'Carline',
  'Vanessa',
];

const PRENOMS_M = [
  'Jean-Marc',
  'Roody',
  'Peterson',
  'Kensley',
  'Widnel',
  'Frantzky',
  'Evens',
  'Jhonny',
  'Schneider',
  'Mackenson',
  'Dieudonné',
  'Réginald',
  'Vladimir',
  'Woodson',
  'Stanley',
  'Wisly',
  'Kervens',
  'Marc-Antoine',
  'Emmanuel',
  'Gérald',
  'Davidson',
  'Junior',
];

const NOMS_FAMILLE = [
  'Jean-Baptiste',
  'Pierre-Louis',
  'Desrosiers',
  'Toussaint',
  'Charles',
  'Saint-Fleur',
  'Augustin',
  'Bazile',
  'Joseph',
  'Célestin',
  'Etienne',
  'Alexandre',
  'François',
  'Michel',
  'Dorval',
  'Moïse',
  'Bellegarde',
  'Antoine',
  'Noël',
  'Sylvestre',
  'Germain',
  'Hyppolite',
  'Dérilus',
  'Valéry',
  'Lafontant',
  'Théodore',
  'Exumé',
  'Bien-Aimé',
  'Chéry',
  'Dorsainvil',
];

const VILLES_HAITI = [
  'Port-au-Prince',
  'Cap-Haïtien',
  'Les Cayes',
  'Gonaïves',
  'Jacmel',
  'Saint-Marc',
  'Jérémie',
  'Port-de-Paix',
  'Hinche',
  'Mirebalais',
  'Léogâne',
  'Pétion-Ville',
];

const AVATAR_COLORS = [
  '#14307A',
  '#1E40AF',
  '#0E7490',
  '#0F766E',
  '#B45309',
  '#7C2D12',
  '#4338CA',
  '#334155',
];

const PROGRAMS_DEF: Program[] = [
  // FAMV (Propédeutique 3 ans + 6 spécialités 2 ans)
  { id: 'PRG-FAMV-PROP', entityId: 'FAMV', departement: 'Sciences de Base', code: 'FAMV-PROP', nom: 'Propédeutique Agronomie (Années 1–3)', type: 'PROPEDEUTIQUE', niveau: 'Propédeutique 3e année', dureeAnnees: 3, creditsTotalRequis: 90, actif: true },
  { id: 'PRG-FAMV-PHYT', entityId: 'FAMV', departement: 'Production Végétale', code: 'FAMV-PHYT', nom: 'Phytotechnie et Production Végétale', type: 'SPECIALITE', niveau: 'Spécialité 1re année', dureeAnnees: 2, creditsTotalRequis: 60, actif: true },
  { id: 'PRG-FAMV-ZOOT', entityId: 'FAMV', departement: 'Production Animale', code: 'FAMV-ZOOT', nom: 'Zootechnie et Santé Animale', type: 'SPECIALITE', niveau: 'Spécialité 1re année', dureeAnnees: 2, creditsTotalRequis: 60, actif: true },
  { id: 'PRG-FAMV-GENR', entityId: 'FAMV', departement: 'Génie Rural', code: 'FAMV-GENR', nom: 'Génie Rural et Gestion de l’Eau', type: 'SPECIALITE', niveau: 'Spécialité 2e année', dureeAnnees: 2, creditsTotalRequis: 60, actif: true },
  { id: 'PRG-FAMV-ECON', entityId: 'FAMV', departement: 'Économie Rurale', code: 'FAMV-ECON', nom: 'Agroéconomie et Développement Rural', type: 'SPECIALITE', niveau: 'Spécialité 1re année', dureeAnnees: 2, creditsTotalRequis: 60, actif: true },
  { id: 'PRG-FAMV-SOLS', entityId: 'FAMV', departement: 'Ressources Naturelles', code: 'FAMV-SOLS', nom: 'Sciences du Sol et Environnement', type: 'SPECIALITE', niveau: 'Spécialité 2e année', dureeAnnees: 2, creditsTotalRequis: 60, actif: true },
  { id: 'PRG-FAMV-ALIM', entityId: 'FAMV', departement: 'Agro-industrie', code: 'FAMV-ALIM', nom: 'Science et Technologie des Aliments', type: 'SPECIALITE', niveau: 'Spécialité 2e année', dureeAnnees: 2, creditsTotalRequis: 60, actif: true },

  // FLA (Propédeutique 2 ans + 2 spécialités 2 ans)
  { id: 'PRG-FLA-PROP', entityId: 'FLA', departement: 'Tronc Commun', code: 'FLA-PROP', nom: 'Propédeutique Linguistique Générale (Années 1–2)', type: 'PROPEDEUTIQUE', niveau: 'Propédeutique 2e année', dureeAnnees: 2, creditsTotalRequis: 60, actif: true },
  { id: 'PRG-FLA-LING', entityId: 'FLA', departement: 'Linguistique', code: 'FLA-LING', nom: 'Linguistique Créole et Aménagement Linguistique', type: 'SPECIALITE', niveau: 'Spécialité 1re année', dureeAnnees: 2, creditsTotalRequis: 60, actif: true },
  { id: 'PRG-FLA-TRAD', entityId: 'FLA', departement: 'Traduction & Didactique', code: 'FLA-TRAD', nom: 'Traduction, Terminologie et Didactique', type: 'SPECIALITE', niveau: 'Spécialité 2e année', dureeAnnees: 2, creditsTotalRequis: 60, actif: true },

  // IERAH/ISSERS (Propédeutique 1 an + 5 spécialités 3-4 ans)
  { id: 'PRG-IERAH-PROP', entityId: 'IERAH', departement: 'Sciences Fondamentales', code: 'IERAH-NIV1', nom: 'Année Propédeutique (Niveau 1)', type: 'PROPEDEUTIQUE', niveau: 'Niveau 1', dureeAnnees: 1, creditsTotalRequis: 30, actif: true },
  { id: 'PRG-IERAH-HIST', entityId: 'IERAH', departement: 'Histoire', code: 'IERAH-HIST', nom: 'Histoire, Patrimoine et Civilisations', type: 'SPECIALITE', niveau: 'Niveau 3', dureeAnnees: 3, creditsTotalRequis: 90, actif: true },
  { id: 'PRG-IERAH-GEOG', entityId: 'IERAH', departement: 'Géographie', code: 'IERAH-GEOG', nom: 'Géographie et Aménagement du Territoire', type: 'SPECIALITE', niveau: 'Niveau 3', dureeAnnees: 3, creditsTotalRequis: 90, actif: true },
  { id: 'PRG-IERAH-TOUR', entityId: 'IERAH', departement: 'Tourisme', code: 'IERAH-TOUR', nom: 'Tourisme Culturel et Écotourisme', type: 'SPECIALITE', niveau: 'Niveau 2', dureeAnnees: 3, creditsTotalRequis: 90, actif: true },
  { id: 'PRG-IERAH-ANTH', entityId: 'IERAH', departement: 'Anthropologie', code: 'IERAH-ANTH', nom: 'Anthropologie et Culture Africaine-Haïtienne', type: 'SPECIALITE', niveau: 'Niveau 4', dureeAnnees: 4, creditsTotalRequis: 120, actif: true },
  { id: 'PRG-IERAH-ARCA', entityId: 'IERAH', departement: 'Archivistique', code: 'IERAH-ARCA', nom: 'Archivistique et Documentation', type: 'SPECIALITE', niveau: 'Niveau 2', dureeAnnees: 3, creditsTotalRequis: 90, actif: true },

  // FASCH (Niveau préparatoire + 4 spécialités 3,5-6 ans)
  { id: 'PRG-FASCH-PROP', entityId: 'FASCH', departement: 'Année Préparatoire', code: 'FASCH-PREP', nom: 'Niveau Préparatoire Sciences Humaines', type: 'PROPEDEUTIQUE', niveau: 'Niveau Préparatoire', dureeAnnees: 1, creditsTotalRequis: 24, actif: true },
  { id: 'PRG-FASCH-PSYC', entityId: 'FASCH', departement: 'Psychologie', code: 'FASCH-PSYC', nom: 'Licence en Psychologie', type: 'SPECIALITE', niveau: 'Niveau 3', dureeAnnees: 4, creditsTotalRequis: 120, actif: true },
  { id: 'PRG-FASCH-SOCI', entityId: 'FASCH', departement: 'Sociologie', code: 'FASCH-SOCI', nom: 'Licence en Sociologie', type: 'SPECIALITE', niveau: 'Niveau 3', dureeAnnees: 4, creditsTotalRequis: 120, actif: true },
  { id: 'PRG-FASCH-TRSO', entityId: 'FASCH', departement: 'Travail Social', code: 'FASCH-TRSO', nom: 'Licence en Service Social', type: 'SPECIALITE', niveau: 'Niveau 2', dureeAnnees: 4, creditsTotalRequis: 120, actif: true },
  { id: 'PRG-FASCH-COMM', entityId: 'FASCH', departement: 'Communication Sociale', code: 'FASCH-COMM', nom: 'Licence en Communication Sociale', type: 'SPECIALITE', niveau: 'Niveau 4', dureeAnnees: 4, creditsTotalRequis: 120, actif: true },
];

const COURSE_TITLES_BY_ENTITY: Record<
  EntityCode,
  Array<{ code: string; titre: string; type: 'OBLIGATOIRE' | 'OPTIONNEL'; credits: number; coef: number }>
> = {
  FAMV: [
    { code: 'AGR-101', titre: 'Botanique et Physiologie Végétale', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'AGR-102', titre: 'Chimie des Sols et Fertilité', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'AGR-103', titre: 'Mathématiques Appliquées à l’Agronomie', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'AGR-201', titre: 'Bioclimatologie Tropicale', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'AGR-202', titre: 'Anatomie et Physiologie Animale', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'AGR-203', titre: 'Microbiologie Agricole', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'AGR-301', titre: 'Phytotechnie Spéciale des Cultures Vivrières', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'AGR-302', titre: 'Entomologie et Protection des Cultures', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'AGR-303', titre: 'Hydraulique Agricole et Irrigation', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'AGR-304', titre: 'Économie Rurale et Filières Haïtiennes', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'AGR-401', titre: 'Zootechnie des Ruminants et Aviculture', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'AGR-402', titre: 'Gestion Conservatoire des Bassins Versants', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'AGR-403', titre: 'Technologie de Transformation Agroalimentaire', type: 'OPTIONNEL', credits: 3, coef: 2 },
    { code: 'AGR-404', titre: 'Agroforesterie et Systèmes Durables', type: 'OPTIONNEL', credits: 3, coef: 2 },
    { code: 'AGR-405', titre: 'Statistiques Expérimentales Agronomiques', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'AGR-501', titre: 'Séminaire de Méthodologie de Recherche', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'AGR-502', titre: 'Politiques Agricoles et Sécurité Alimentaire', type: 'OPTIONNEL', credits: 2, coef: 1 },
    { code: 'AGR-503', titre: 'Pathologie Vétérinaire Préventive', type: 'OPTIONNEL', credits: 3, coef: 2 },
  ],
  FLA: [
    { code: 'LIN-101', titre: 'Introduction à la Linguistique Générale', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'LIN-102', titre: 'Phonétique et Phonologie du Créole Haïtien', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'LIN-103', titre: 'Morphosyntaxe Comparée Français–Créole', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'LIN-104', titre: 'Méthodologie du Travail Universitaire', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'LIN-201', titre: 'Sociolinguistique d’Haïti et de la Caraïbe', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'LIN-202', titre: 'Sémantique et Pragmatique du Discours', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'LIN-203', titre: 'Orthographe Officielle et Standardisation du Créole', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'LIN-204', titre: 'Histoire des Langues Romanes et Créoles', type: 'OPTIONNEL', credits: 3, coef: 2 },
    { code: 'LIN-301', titre: 'Lexicographie et Terminologie Bilingue', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'LIN-302', titre: 'Théories de la Traduction Juridique et Administrative', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'LIN-303', titre: 'Didactique des Langues en Milieu Multilingue', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'LIN-304', titre: 'Analyse de Corpus et Linguistique de Terrain', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'LIN-305', titre: 'Littérature Orale Haïtienne et Tradition', type: 'OPTIONNEL', credits: 3, coef: 2 },
    { code: 'LIN-401', titre: 'Aménagement Linguistique et Politiques Éducatives', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'LIN-402', titre: 'Interprétation Simultanée et Consécutive', type: 'OPTIONNEL', credits: 3, coef: 2 },
    { code: 'LIN-403', titre: 'Séminaire de Recherche en Linguistique Appliquée', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'LIN-404', titre: 'Traitement Automatique des Langues Peu Dotées', type: 'OPTIONNEL', credits: 3, coef: 2 },
    { code: 'LIN-405', titre: 'Psycholinguistique et Acquisition du Langage', type: 'OPTIONNEL', credits: 3, coef: 2 },
  ],
  IERAH: [
    { code: 'IER-101', titre: 'Histoire Générale d’Haïti (1492–1804)', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'IER-102', titre: 'Civilisations Africaines Précoloniales', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'IER-103', titre: 'Géographie Physique et Risques Naturels en Haïti', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'IER-104', titre: 'Introduction à l’Anthropologie Culturelle', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'IER-105', titre: 'Méthodes Quantitatives en Sciences Sociales', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'IER-106', titre: 'Cartographie et Systèmes d’Information Géographique', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'IER-201', titre: 'Histoire Économique et Sociale d’Haïti (XIXe–XXe)', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'IER-202', titre: 'Aménagement du Territoire et Décentralisation', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'IER-203', titre: 'Patrimoine Culturel et Muséologie', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'IER-204', titre: 'Écotourisme et Gestion des Aires Protégées', type: 'OPTIONNEL', credits: 3, coef: 2 },
    { code: 'IER-205', titre: 'Archivistique Générale et Conservation Documentaire', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'IER-301', titre: 'Diaspora Africaine et Cultures Caribéennes', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'IER-302', titre: 'Géopolitique des Petits États Insulaires', type: 'OPTIONNEL', credits: 3, coef: 2 },
    { code: 'IER-303', titre: 'Ethnographie Rurale et Pratiques Agraires', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'IER-304', titre: 'Gestion de Projets Culturels et Touristiques', type: 'OPTIONNEL', credits: 3, coef: 2 },
    { code: 'IER-401', titre: 'Séminaire de Mémoire de Licence (IERAH)', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'IER-402', titre: 'Numérisation des Archives Nationales', type: 'OPTIONNEL', credits: 3, coef: 2 },
    { code: 'IER-403', titre: 'Sociologie des Religions Afro-Caribéennes', type: 'OPTIONNEL', credits: 3, coef: 2 },
  ],
  FASCH: [
    { code: 'FSH-101', titre: 'Introduction à la Sociologie Générale', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'FSH-102', titre: 'Fondements de la Psychologie Générale', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'FSH-103', titre: 'Introduction au Service Social', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'FSH-104', titre: 'Théories de la Communication Sociale', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'FSH-105', titre: 'Statistiques Descriptives en Sciences Humaines', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'FSH-106', titre: 'Philosophie Politique et Droits Humains', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'FSH-107', titre: 'Histoire Sociale d’Haïti Contemporaine', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'FSH-108', titre: 'Expression Écrite et Méthodologie Scientifique', type: 'OBLIGATOIRE', credits: 3, coef: 2 },
    { code: 'FSH-201', titre: 'Psychologie du Développement et de l’Adolescent', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'FSH-202', titre: 'Sociologie Urbaine et Mouvements Sociaux', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'FSH-203', titre: 'Intervention Communautaire et Travail de Terrain', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'FSH-204', titre: 'Journalisme d’Investigation et Éthique des Médias', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'FSH-205', titre: 'Psychopathologie Clinique', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'FSH-301', titre: 'Méthodes d’Enquête Qualitative et Entretiens', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'FSH-302', titre: 'Politiques Publiques et Protection de l’Enfance', type: 'OPTIONNEL', credits: 3, coef: 2 },
    { code: 'FSH-303', titre: 'Psychologie Sociale et Dynamique des Groupes', type: 'OPTIONNEL', credits: 3, coef: 2 },
    { code: 'FSH-401', titre: 'Séminaire de Recherche et Protocole de Mémoire', type: 'OBLIGATOIRE', credits: 4, coef: 3 },
    { code: 'FSH-402', titre: 'Communication pour le Développement', type: 'OPTIONNEL', credits: 3, coef: 2 },
  ],
};

function pad(num: number, size: number): string {
  return String(num).padStart(size, '0');
}

export interface InitialDatabaseState {
  platformConfig: PlatformConfig;
  entityConfigs: Record<EntityCode, EntityConfig>;
  programs: Program[];
  professors: Professor[];
  courses: Course[];
  periods: AcademicPeriod[];
  students: Student[];
  grades: GradeRecord[];
  enrollments: Enrollment[];
  payments: PaymentRecord[];
  theses: ThesisDefense[];
  acts: AcademicAct[];
  movements: AcademicMovement[];
  exams: ExamSchedule[];
  timetables: RoomTimetableEntry[];
  auditLogs: AuditLog[];
  announcements: Announcement[];
  notifications: AppNotification[];
  admissions: AdmissionImportRecord[];
  admissionProfiles: AdmissionCandidateProfile[];
  admissionApplications: AdmissionApplication[];
  admissionDrafts: AdmissionDraft[];
  admissionRooms: AdmissionRoom[];
  admissionAuditLogs: AdmissionAuditEntry[];
  assignments: Assignment[];
  assignmentSubmissions: AssignmentSubmission[];
  libraryResources: LibraryResource[];
  bookLoans: BookLoan[];
  academicArticles: AcademicArticle[];
  articleComments: ArticleComment[];
  users: UserAccount[];
  invitations: UserInvitation[];
  rolePermissions: RolePermissionsMap;
}

export function createSeedData(): InitialDatabaseState {
  const entityConfigs: Record<EntityCode, EntityConfig> = JSON.parse(
    JSON.stringify(DEFAULT_ENTITY_CONFIGS)
  );
  const programs: Program[] = [...PROGRAMS_DEF];
  const professors: Professor[] = [];
  const courses: Course[] = [];
  const periods: AcademicPeriod[] = [];
  const students: Student[] = [];
  const grades: GradeRecord[] = [];
  const enrollments: Enrollment[] = [];
  const payments: PaymentRecord[] = [];
  const theses: ThesisDefense[] = [];
  const acts: AcademicAct[] = [];
  const movements: AcademicMovement[] = [];
  const exams: ExamSchedule[] = [];
  const timetables: RoomTimetableEntry[] = [];
  const auditLogs: AuditLog[] = [];
  const announcements: Announcement[] = [];
  const notifications: AppNotification[] = [];
  const admissions: AdmissionImportRecord[] = [];

  const entities: EntityCode[] = ['FAMV', 'FLA', 'IERAH', 'FASCH'];

  // 1. Périodes académiques (3 périodes par entité)
  for (const ent of entities) {
    const isFAMV = ent === 'FAMV';
    periods.push(
      {
        id: `PER-${ent}-2024-1`,
        entityId: ent,
        anneeAcademique: '2024-2025',
        code: isFAMV ? 'Q1-2425' : 'S1-2425',
        nom: isFAMV ? '1er Quadrimestre 2024-2025 (Oct.–Fév.)' : '1re Session 2024-2025 (Oct.–Fév.)',
        type: isFAMV ? 'QUADRIMESTRE' : 'SESSION',
        dateDebut: '2024-10-07',
        dateFin: '2025-02-14',
        inscriptionOuverte: false,
        modificationChoixOuverte: false,
        notesPubliees: true,
        statut: 'CLOTUREE',
      },
      {
        id: `PER-${ent}-2024-2`,
        entityId: ent,
        anneeAcademique: '2024-2025',
        code: isFAMV ? 'Q2-2425' : 'S2-2425',
        nom: isFAMV ? '2e Quadrimestre 2024-2025 (Mars–Juin)' : '2e Session 2024-2025 (Mars–Juil.)',
        type: isFAMV ? 'QUADRIMESTRE' : 'SESSION',
        dateDebut: '2025-03-03',
        dateFin: '2025-07-11',
        inscriptionOuverte: false,
        modificationChoixOuverte: false,
        notesPubliees: true,
        statut: 'CLOTUREE',
      },
      {
        id: `PER-${ent}-2025-1`,
        entityId: ent,
        anneeAcademique: '2025-2026',
        code: isFAMV ? 'Q1-2526' : 'S1-2526',
        nom: isFAMV ? '1er Quadrimestre 2025-2026 (Oct.–Fév.)' : '1re Session 2025-2026 (Oct.–Fév.)',
        type: isFAMV ? 'QUADRIMESTRE' : 'SESSION',
        dateDebut: '2025-10-06',
        dateFin: '2026-02-20',
        inscriptionOuverte: true,
        modificationChoixOuverte: true,
        notesPubliees: false,
        statut: 'EN_COURS',
      }
    );
  }

  // 2. Professeurs (10 par entité = 40)
  const gradesProf = ['Professeur Titulaire', 'Professeur Associé', 'Chargé de Cours', 'Maître de Conférences'];
  entities.forEach((ent, eIdx) => {
    const entPrograms = programs.filter((p) => p.entityId === ent);
    for (let i = 0; i < 10; i++) {
      const isFemale = i % 3 === 1;
      const prenom = isFemale
        ? PRENOMS_F[(eIdx * 5 + i) % PRENOMS_F.length]
        : PRENOMS_M[(eIdx * 5 + i) % PRENOMS_M.length];
      const nom = NOMS_FAMILLE[(eIdx * 7 + i * 2) % NOMS_FAMILLE.length];
      const specProgram = entPrograms[i % entPrograms.length];
      professors.push({
        id: `PROF-${ent}-${pad(i + 1, 2)}`,
        entityId: ent,
        matricule: `UEH-ENS-${ent}-${pad(100 + i + 1, 3)}`,
        nom,
        prenom,
        sexe: isFemale ? 'F' : 'M',
        grade: gradesProf[i % gradesProf.length],
        specialite: specProgram.departement,
        email: `${prenom.toLowerCase().replace(/[^a-z]/g, '')}.${nom.toLowerCase().replace(/[^a-z]/g, '')}@ueh.edu.ht`,
        telephone: `+509 3${pad(710 + eIdx * 20 + i, 3)}-${pad(1200 + i * 111, 4)}`,
        statut: i < 6 ? 'TITULAIRE' : i < 8 ? 'ASSOCIE' : 'VACATAIRE',
      });
    }
  });

  // 3. Cours (18 par entité = 72)
  const jours: RoomTimetableEntry['jour'][] = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  entities.forEach((ent) => {
    const entPrograms = programs.filter((p) => p.entityId === ent);
    const entProfs = professors.filter((p) => p.entityId === ent);
    const defs = COURSE_TITLES_BY_ENTITY[ent];
    defs.forEach((c, idx) => {
      const targetProgram = idx < 6 ? entPrograms[0] : entPrograms[1 + (idx % (entPrograms.length - 1))];
      const prof = entProfs[idx % entProfs.length];
      const courseId = `CRS-${ent}-${c.code}`;
      courses.push({
        id: courseId,
        entityId: ent,
        programId: targetProgram.id,
        code: c.code,
        titre: c.titre,
        type: c.type,
        credits: c.credits,
        coefficient: c.coef,
        niveau: targetProgram.niveau,
        periodeType: ent === 'FAMV' ? 'Quadrimestre' : 'Session',
        prerequisCodes: idx >= 6 ? [defs[idx % 4].code] : [],
        professeurId: prof.id,
        heuresTotal: c.credits * 15,
        actif: true,
      });

      // Emploi du temps associé
      const jour = jours[idx % jours.length];
      const hStart = 8 + (idx % 4) * 2;
      timetables.push({
        id: `TT-${courseId}`,
        entityId: ent,
        programId: targetProgram.id,
        courseId,
        jour,
        heureDebut: `${pad(hStart, 2)}:00`,
        heureFin: `${pad(hStart + 2, 2)}:00`,
        salle: `Salle ${ent}-${101 + (idx % 8)}`,
        capacite: 45 + (idx % 3) * 15,
      });

      // Programmation d'examen pour la session en cours
      exams.push({
        id: `EXM-${courseId}`,
        entityId: ent,
        programId: targetProgram.id,
        courseId,
        periodId: `PER-${ent}-2025-1`,
        typeSession: idx % 5 === 4 ? 'REPRISE' : 'ORDINAIRE',
        dateExamen: `2026-02-${pad(2 + (idx % 16), 2)}`,
        heureDebut: idx % 2 === 0 ? '09:00' : '13:30',
        heureFin: idx % 2 === 0 ? '11:30' : '16:00',
        salle: `Auditorium ${ent}-${1 + (idx % 3)}`,
        surveillant: `${prof.prenom} ${prof.nom}`,
      });
    });
  });

  // 4. Étudiants (42 par entité = 168 étudiants!) + cas limites précis
  const statusesCycle: StudentStatus[] = [
    'EN_COURS',
    'EN_COURS',
    'EN_COURS',
    'DOSSIER_OUVERT',
    'EN_COURS',
    'REPRISE',
    'EN_COURS',
    'DIPLOME',
    'ECHEC',
    'DOSSIER_FERME',
    'ABANDON',
    'CONGE',
  ];

  entities.forEach((ent, eIdx) => {
    const entPrograms = programs.filter((p) => p.entityId === ent);
    const entCourses = courses.filter((c) => c.entityId === ent);
    const entPeriods = periods.filter((p) => p.entityId === ent);
    const prevPeriod = entPeriods[1]; // 2024-2025 P2
    const currPeriod = entPeriods[2]; // 2025-2026 P1
    const cfg = entityConfigs[ent];

    for (let i = 0; i < 42; i++) {
      const isFemale = i % 2 === 0;
      const prenom = isFemale
        ? PRENOMS_F[(i + eIdx * 3) % PRENOMS_F.length]
        : PRENOMS_M[(i + eIdx * 5) % PRENOMS_M.length];
      const nom = NOMS_FAMILLE[(i * 3 + eIdx * 4) % NOMS_FAMILLE.length];
      const promoYear = 2021 + (i % 5);
      const codeEtudiant = `UEH-${promoYear}-${ent}-${pad(100 + i + 1, 5)}`;
      const studentId = `STU-${ent}-${pad(i + 1, 3)}`;
      const program = entPrograms[i % entPrograms.length];

      // Cas limites explicites sur les 4 premiers indices pour démontrer le moteur de règles
      let statut: StudentStatus = statusesCycle[i % statusesCycle.length];
      let casLimiteTag: string | undefined;
      let fraisAcquittes = i % 5 !== 4;
      let conditionsPassageRemplies =
        statut === 'EN_COURS' || statut === 'DOSSIER_OUVERT' || statut === 'DIPLOME';
      const verificationDossierEffectuee = i % 6 !== 5;

      if (i === 0) {
        statut = 'EN_COURS';
        fraisAcquittes = true;
        conditionsPassageRemplies = true;
        casLimiteTag =
          ent === 'FAMV'
            ? 'Cas limite : Moyenne exacte 65,00 (seuil Succès FAMV)'
            : 'Cas limite : Moyenne exacte 60,00 (seuil Succès)';
      } else if (i === 1) {
        statut = 'REPRISE';
        fraisAcquittes = true;
        conditionsPassageRemplies = false;
        casLimiteTag =
          ent === 'FAMV'
            ? 'Cas limite : Moyenne 59,90 (sous le seuil Reprise 60)'
            : 'Cas limite : Moyenne 59,90 (à 0,1 pt du succès)';
      } else if (i === 2 && (ent === 'FASCH' || ent === 'IERAH')) {
        statut = 'REPRISE';
        fraisAcquittes = true;
        conditionsPassageRemplies = false;
        casLimiteTag = 'Cas limite : 29 crédits cumulés (manque 1 crédit)';
      } else if (i === 3 && ent === 'FASCH') {
        statut = 'DOSSIER_FERME';
        fraisAcquittes = false;
        conditionsPassageRemplies = false;
        casLimiteTag = 'Cas limite : Échec à 3 reprises sur FSH-205';
      }

      const nif = `${pad(100 + eIdx * 10 + (i % 89), 3)}-${pad(200 + i * 7, 3)}-${pad(300 + i * 5, 3)}-${(i + eIdx) % 9}`;
      const cin = `00${eIdx + 1}-${pad(10 + (i % 80), 2)}-${pad(100 + i, 3)}-${pad(1998 + (i % 7), 4)}-${pad(i + 10, 5)}`;

      const student: Student = {
        id: studentId,
        codeEtudiant,
        nif,
        cin,
        nom,
        prenom,
        sexe: isFemale ? 'F' : 'M',
        dateNaissance: `${1997 + (i % 8)}-${pad(1 + (i % 12), 2)}-${pad(1 + ((i * 3) % 27), 2)}`,
        lieuNaissance: VILLES_HAITI[(i + eIdx) % VILLES_HAITI.length],
        email: `${prenom.toLowerCase().replace(/[^a-z]/g, '')}.${nom.toLowerCase().replace(/[^a-z]/g, '')}${i}@etu.ueh.edu.ht`,
        telephone: `+509 4${pad(100 + i * 13 + eIdx * 7, 3)}-${pad(2000 + i * 73, 4)}`,
        adresse: `${12 + i}, Rue Capois, ${VILLES_HAITI[(i + eIdx) % VILLES_HAITI.length]}`,
        entityId: ent,
        programId: program.id,
        niveauActuel:
          statut === 'DIPLOME'
            ? 'Diplômé (Cycle terminé)'
            : program.type === 'PROPEDEUTIQUE'
              ? program.niveau
              : i % 2 === 0
                ? 'Spécialité 1re année'
                : 'Spécialité 2e année',
        promotion: `Promo ${promoYear}`,
        statut,
        fraisAcquittes,
        conditionsPassageRemplies,
        verificationDossierEffectuee,
        sourceAdmission: 'admission.ueh.edu.ht',
        avatarCouleur: AVATAR_COLORS[(i + eIdx) % AVATAR_COLORS.length],
        dateEntree: `${promoYear}-10-05`,
        casLimiteTag,
      };
      students.push(student);

      // Paiements
      payments.push({
        id: `PAY-${studentId}`,
        studentId,
        entityId: ent,
        periodId: currPeriod.id,
        montantHTG: cfg.fraisScolariteAnnuelHTG,
        modePaiement: i % 2 === 0 ? 'BANQUE_BNC' : 'SOGEBANK',
        referenceBordereau: `BNC-${ent}-${promoYear}-${pad(5000 + i, 5)}`,
        datePaiement: `2025-09-${pad(10 + (i % 19), 2)}`,
        statut: fraisAcquittes ? 'ACQUITTE' : 'EN_ATTENTE',
        validePar: fraisAcquittes ? cfg.registraireEntite : undefined,
        dateValidation: fraisAcquittes ? `2025-09-${pad(12 + (i % 17), 2)}` : undefined,
      });

      // Notes sur la période précédente (prevPeriod) — 6 à 8 cours par étudiant
      const nbCourses = ent === 'FASCH' ? 8 : 6;
      const selectedCourses = entCourses.slice(0, nbCourses);
      selectedCourses.forEach((crs, cIdx) => {
        let baseScore = 70 + ((i * 7 + cIdx * 5) % 24);
        let tentatives = 1;
        let noteReprise: number | null = null;

        if (i === 0) {
          baseScore = ent === 'FAMV' ? 65 : 60;
        } else if (i === 1) {
          baseScore = cIdx === 0 ? 59.9 : ent === 'FAMV' ? 62 : 59.9;
        } else if (i === 2 && (ent === 'FASCH' || ent === 'IERAH')) {
          // 29 crédits sur 30 : 7 cours réussis, dernier cours à 58
          baseScore = cIdx === nbCourses - 1 ? 58 : 71;
        } else if (i === 3 && ent === 'FASCH') {
          baseScore = cIdx === 2 ? 44 : 64;
          tentatives = cIdx === 2 ? 3 : 1;
        } else if (statut === 'REPRISE') {
          baseScore = cIdx < 2 ? cfg.seuilRepriseMin + 1 : 68;
        } else if (statut === 'ECHEC' || statut === 'ABANDON') {
          baseScore = Math.max(25, cfg.seuilEchec - 12 + (cIdx % 5));
        }

        const noteIntra = Math.min(100, Math.round((baseScore - 1.5) * 10) / 10);
        const noteFinal = Math.min(100, Math.round((baseScore + 1.5) * 10) / 10);
        const moyenneCours = Math.round(((noteIntra * 0.4 + noteFinal * 0.6)) * 100) / 100;

        // Ajuster exactement pour i=0 et i=1
        const exactMoyenne =
          i === 0
            ? ent === 'FAMV'
              ? 65.0
              : 60.0
            : i === 1
              ? 59.9
              : moyenneCours;

        grades.push({
          id: `GRD-${studentId}-${crs.code}-${prevPeriod.code}`,
          studentId,
          courseId: crs.id,
          entityId: ent,
          programId: program.id,
          periodId: prevPeriod.id,
          noteIntra: i <= 1 ? exactMoyenne : noteIntra,
          noteFinal: i <= 1 ? exactMoyenne : noteFinal,
          noteReprise,
          moyenneCours: exactMoyenne,
          tentatives,
          statutPublication: 'PUBLIE',
          dateSaisie: '2025-07-15',
          saisiPar: professors.find((p) => p.id === crs.professeurId)?.nom || 'Secrétariat',
          historiqueModifications:
            i === 1 && cIdx === 0
              ? [
                  {
                    id: `HIST-${studentId}-1`,
                    date: '2025-07-18 10:42',
                    auteur: cfg.registraireEntite,
                    role: 'SECRETARIAT',
                    ancienneNote: 58.5,
                    nouvelleNote: 59.9,
                    motif: 'Révision de copie validée par le titulaire du cours.',
                  },
                ]
              : [],
        });
      });

      // Inscription pédagogique (pour les étudiants éligibles déjà inscrits)
      if (fraisAcquittes && conditionsPassageRemplies && i < 30) {
        const obliIds = entCourses.filter((c) => c.type === 'OBLIGATOIRE').slice(0, 4).map((c) => c.id);
        const optIds = entCourses.filter((c) => c.type === 'OPTIONNEL').slice(0, 1).map((c) => c.id);
        const credSum = [...obliIds, ...optIds].reduce((acc, cid) => {
          const found = entCourses.find((c) => c.id === cid);
          return acc + (found ? found.credits : 0);
        }, 0);
        enrollments.push({
          id: `ENR-${studentId}-${currPeriod.code}`,
          studentId,
          entityId: ent,
          programId: program.id,
          periodId: currPeriod.id,
          dateInscription: `2025-10-${pad(7 + (i % 15), 2)}`,
          coursObligatoiresIds: obliIds,
          coursOptionnelsIds: optIds,
          creditsInscrits: credSum,
          statut: 'VALIDEE',
          numeroFiche: `FICHE-${ent}-2025-${pad(i + 1, 4)}`,
        });
      }

      // Mémoires et soutenances (pour diplômés et finissants)
      if (statut === 'DIPLOME' || (i % 9 === 7 && program.type === 'SPECIALITE')) {
        const encadreur = professors.filter((p) => p.entityId === ent)[i % 5];
        const noteSout = 76 + (i % 18);
        theses.push({
          id: `THS-${studentId}`,
          studentId,
          entityId: ent,
          programId: program.id,
          periodId: prevPeriod.id,
          titreMemoire:
            ent === 'FAMV'
              ? `Optimisation de la culture vivrière et gestion de l'eau dans la plaine du Cul-de-Sac (${program.nom})`
              : ent === 'FLA'
                ? `Analyse morphosyntaxique et standardisation terminologique du créole haïtien dans les actes administratifs`
                : ent === 'IERAH'
                  ? `Valorisation du patrimoine historique et dynamique territoriale en Haïti : étude de cas`
                  : `Impact des dynamiques communautaires et accompagnement psychosocial en milieu urbain haïtien`,
          encadreurId: encadreur.id,
          presidentJury: cfg.doyen,
          lecteurCritique: professors.filter((p) => p.entityId === ent)[(i + 2) % 10].nom,
          dateSoutenance: `2025-09-${pad(5 + (i % 20), 2)}`,
          salle: `Salle des Actes ${ent}`,
          noteSoutenance: noteSout,
          mention: noteSout >= 85 ? 'Très Bien' : noteSout >= 75 ? 'Bien' : 'Assez Bien',
          numeroPV: `PV-${ent}-2025-${pad(acts.length + 1, 4)}`,
          statut: statut === 'DIPLOME' ? 'SOUTENU' : 'PROGRAMME',
        });
      }

      // Actes académiques délivrés avec QR code vérifiable
      if (statut === 'DIPLOME' || i % 7 === 0) {
        const actType =
          statut === 'DIPLOME'
            ? 'DIPLOME'
            : i % 14 === 0
              ? 'ATTESTATION_REUSSITE'
              : 'RELEVE_NOTES';
        const numeroSerie = `UEH-DREG-${ent}-2025-${pad(acts.length + 101, 5)}`;
        acts.push({
          id: `ACT-${acts.length + 1}`,
          numeroSerie,
          codeVerificationQR: `VERIF-${ent}-${pad(acts.length + 101, 5)}-UEH`,
          type: actType,
          studentId,
          entityId: ent,
          programId: program.id,
          periodId: prevPeriod.id,
          dateEmission: `2025-10-${pad(1 + (i % 24), 2)}`,
          emisPar: cfg.registraireEntite,
          signataire: `Direction du Bureau du Registraire & Décanat ${ent}`,
          mention: statut === 'DIPLOME' ? 'Bien' : 'Assez Bien',
          moyenneGenerale: 78.4,
          statut: 'VALIDE',
        });
      }
    }

    // Mouvements académiques variés
    const entStudents = students.filter((s) => s.entityId === ent);
    movements.push(
      {
        id: `MOV-${ent}-1`,
        studentId: entStudents[11].id,
        entityId: ent,
        type: 'CONGE',
        dateDemande: '2025-09-18',
        motif: 'Congé académique pour raisons familiales justifiées (1 session).',
        statut: 'APPROUVE',
        traitePar: cfg.registraireEntite,
      },
      {
        id: `MOV-${ent}-2`,
        studentId: entStudents[9].id,
        entityId: ent,
        type: 'REPRISE_DOSSIER',
        dateDemande: '2025-10-02',
        motif: 'Demande de réouverture et reprise de dossier d’études après régularisation.',
        statut: 'EN_ETUDE',
        traitePar: 'Commission pédagogique',
      },
      {
        id: `MOV-${ent}-3`,
        studentId: entStudents[15].id,
        entityId: ent,
        type: 'EQUIVALENCE',
        dateDemande: '2025-09-25',
        motif: 'Demande d’équivalence de 12 crédits de tronc commun validés à l’UEH.',
        creditsEquivalents: 12,
        statut: 'APPROUVE',
        traitePar: cfg.doyen,
      }
    );

    // Admissions importées depuis admission.ueh.edu.ht prêtes à être immatriculées
    admissions.push(
      {
        id: `ADM-${ent}-1`,
        referenceAdmission: `ADM-2025-${ent}-881`,
        nom: NOMS_FAMILLE[(eIdx * 4 + 2) % NOMS_FAMILLE.length],
        prenom: PRENOMS_F[(eIdx * 3 + 1) % PRENOMS_F.length],
        sexe: 'F',
        dateNaissance: '2005-04-12',
        lieuNaissance: 'Port-au-Prince',
        nif: `40${eIdx}-812-904-1`,
        cin: `001-44-210-2005-0041${eIdx}`,
        entityId: ent,
        programId: entPrograms[0].id,
        fraisAdmissionPayes: true,
        dateImport: '2025-10-01',
        statutImport: 'PRET_IMMATRICULATION',
      },
      {
        id: `ADM-${ent}-2`,
        referenceAdmission: `ADM-2025-${ent}-882`,
        nom: NOMS_FAMILLE[(eIdx * 4 + 5) % NOMS_FAMILLE.length],
        prenom: PRENOMS_M[(eIdx * 3 + 2) % PRENOMS_M.length],
        sexe: 'M',
        dateNaissance: '2004-11-23',
        lieuNaissance: 'Cap-Haïtien',
        nif: `40${eIdx}-914-312-7`,
        cin: `003-21-518-2004-0092${eIdx}`,
        entityId: ent,
        programId: entPrograms[0].id,
        fraisAdmissionPayes: true,
        dateImport: '2025-10-01',
        statutImport: 'PRET_IMMATRICULATION',
      }
    );
  });

  // Ajouter un doublon volontaire sur NIF pour démonstration du détecteur de doublons
  if (students.length > 10) {
    students[25].nif = students[4].nif;
  }

  // Journal d'audit initial
  auditLogs.push(
    {
      id: 'AUD-001',
      horodatage: '2025-10-14 09:12:04',
      utilisateur: 'Mme Evelyne Saint-Louis',
      role: 'SECRETARIAT',
      entityId: 'FAMV',
      module: 'payments',
      action: 'Validation acquittement frais de scolarité',
      cible: 'UEH-2021-FAMV-00101',
      avant: 'EN_ATTENTE',
      apres: 'ACQUITTE (1 500 HTG)',
      niveau: 'SENSIBLE',
    },
    {
      id: 'AUD-002',
      horodatage: '2025-10-14 10:05:31',
      utilisateur: 'M. Frantzky Auguste',
      role: 'SECRETARIAT',
      entityId: 'FASCH',
      module: 'grades',
      action: 'Modification de note avec motif officiel',
      cible: 'UEH-2022-FASCH-00102 · FSH-101',
      avant: '58,50',
      apres: '59,90 (Motif : Révision copie)',
      niveau: 'CRITIQUE',
    },
    {
      id: 'AUD-003',
      horodatage: '2025-10-15 14:22:19',
      utilisateur: 'Direction DReg Centrale',
      role: 'REGISTRAIRE_CENTRAL',
      entityId: 'DREG',
      module: 'acts_generator',
      action: 'Émission Diplôme officiel',
      cible: 'UEH-DREG-FAMV-2025-00101',
      apres: 'Statut VALIDE · QR généré',
      niveau: 'SENSIBLE',
    },
    {
      id: 'AUD-004',
      horodatage: '2025-10-16 08:40:00',
      utilisateur: 'Administrateur DI-UEH',
      role: 'ADMIN',
      entityId: 'DREG',
      module: 'constants',
      action: 'Vérification des seuils réglementaires',
      cible: 'FAMV / FLA / IERAH / FASCH',
      apres: 'Constantes synchronisées',
      niveau: 'INFO',
    }
  );

  // Annonces
  announcements.push(
    {
      id: 'ANN-1',
      titre: 'Ouverture des inscriptions pédagogiques — Année académique 2025-2026',
      contenu:
        "La Direction du Bureau du Registraire informe les étudiants des entités pilotes (FAMV, FLA, IERAH/ISSERS, FASCH) que la période d'inscription pédagogique et de modification des choix de cours est ouverte. Tout étudiant doit d'abord faire vérifier son dossier et acquitter ses frais de scolarité.",
      entityId: 'DREG',
      destinataires: 'TOUS',
      datePublication: '2025-10-06',
      auteur: 'Direction du Bureau du Registraire (DReg)',
      priorite: 'IMPORTANTE',
    },
    {
      id: 'ANN-2',
      titre: 'Dépôt des notes de reprise — Quadrimestre Juillet–Septembre (FAMV)',
      contenu:
        'Les professeurs titulaires et associés de la FAMV sont priés de finaliser la saisie des notes via la grille GP7 Web ou le modèle Excel officiel avant la clôture de délibération.',
      entityId: 'FAMV',
      destinataires: 'PROFESSEURS',
      datePublication: '2025-10-11',
      auteur: 'Secrétariat académique FAMV',
      priorite: 'URGENTE',
    },
    {
      id: 'ANN-3',
      titre: 'Vérification des dossiers à 3 reprises — FASCH',
      contenu:
        'Conformément au règlement intérieur de la FASCH, les étudiants approchant la limite de 3 reprises pour un même cours doivent rencontrer le registrariat avant la soumission de leur fiche de choix de cours.',
      entityId: 'FASCH',
      destinataires: 'ETUDIANTS',
      datePublication: '2025-10-12',
      auteur: 'Registrariat FASCH',
      priorite: 'NORMALE',
    }
  );

  // Notifications
  notifications.push(
    {
      id: 'NOTIF-1',
      titre: '8 admissions en attente d’immatriculation',
      message: 'Nouveaux dossiers importés depuis admission.ueh.edu.ht prêts à être immatriculés.',
      date: 'Il y a 18 min',
      lue: false,
      entityId: 'DREG',
      moduleCible: 'imports_exports',
      type: 'INFO',
    },
    {
      id: 'NOTIF-2',
      titre: 'Alerte règlement : 1 doublon de NIF détecté',
      message: 'Deux dossiers étudiants partagent un même numéro NIF à vérifier dans l’annuaire.',
      date: 'Il y a 1 h',
      lue: false,
      entityId: 'FAMV',
      moduleCible: 'students',
      type: 'ALERTE',
    },
    {
      id: 'NOTIF-3',
      titre: 'Cas limites prêts pour délibération',
      message: 'Des dossiers à 59,90 ou 29 crédits requièrent une validation en commission.',
      date: 'Aujourd’hui',
      lue: false,
      entityId: 'DREG',
      moduleCible: 'deliberations',
      type: 'ALERTE',
    }
  );

  // Utilisateurs de démonstration (un par rôle)
  const firstFamvStudent = students.find((s) => s.entityId === 'FAMV')!;
  const firstFamvProf = professors.find((p) => p.entityId === 'FAMV')!;

  const users: UserAccount[] = [
    {
      id: 'USR-ADMIN',
      nomComplet: 'Jeff Destinvil (DI / Admin)',
      email: 'admin.gp7@ueh.edu.ht',
      role: 'ADMIN',
      entityId: 'DREG',
      telephone: '+509 3710-2410',
      titrePoste: 'Administrateur Système & Sécurité SI',
      departement: 'Direction de l’Informatique (DI / Rectorat UEH)',
      bio: 'Responsable de l’architecture GP7 Web, du contrôle d’accès RBAC et de l’intégrité inter-entités.',
      pinCode: '2025',
      actif: true,
      doubleFacteurActive: true,
      doitChangerMotDePasse: false,
      roleEditorial: 'EDITEUR',
      dernierAcces: '2025-10-16 09:10',
    },
    {
      id: 'USR-DREG',
      nomComplet: 'Me Régine Pierre (Registraire DReg)',
      email: 'dreg@ueh.edu.ht',
      role: 'REGISTRAIRE_CENTRAL',
      entityId: 'DREG',
      telephone: '+509 2245-8801',
      titrePoste: 'Directrice du Bureau du Registraire',
      departement: 'Direction du Bureau du Registraire (DReg)',
      bio: 'Supervision des immatriculations nationales, homologation des actes académiques et harmonisation des règlements.',
      pinCode: '2025',
      actif: true,
      doubleFacteurActive: true,
      doitChangerMotDePasse: false,
      roleEditorial: 'EDITEUR',
      dernierAcces: '2025-10-16 08:55',
    },
    {
      id: 'USR-DOYEN',
      nomComplet: 'Prof. Jocelyn Jean-Baptiste (Doyen FAMV)',
      email: 'doyen.famv@ueh.edu.ht',
      role: 'DOYEN',
      entityId: 'FAMV',
      telephone: '+509 2229-4105',
      titrePoste: 'Doyen de Faculté',
      departement: 'Décanat FAMV — Damien',
      bio: 'Direction académique de la FAMV, présidence des jurys de délibération et validation des diplômes.',
      pinCode: '2025',
      actif: true,
      doubleFacteurActive: true,
      doitChangerMotDePasse: false,
      roleEditorial: 'EDITEUR',
      dernierAcces: '2025-10-15 16:40',
    },
    buildDefaultDeanForEntity(DEFAULT_ENTITY_CONFIGS.FLA),
    buildDefaultDeanForEntity(DEFAULT_ENTITY_CONFIGS.IERAH),
    buildDefaultDeanForEntity(DEFAULT_ENTITY_CONFIGS.FASCH),
    {
      id: 'USR-SEC',
      nomComplet: 'Mme Evelyne Saint-Louis (Registrariat FAMV)',
      email: 'secretariat.famv@ueh.edu.ht',
      role: 'SECRETARIAT',
      entityId: 'FAMV',
      telephone: '+509 2229-4118',
      titrePoste: 'Registraire d’Entité',
      departement: 'Secrétariat Académique & Registrariat FAMV',
      bio: 'Contrôle des dossiers étudiants, suivi des inscriptions pédagogiques et validation des bordereaux.',
      pinCode: '2025',
      actif: true,
      doubleFacteurActive: false,
      doitChangerMotDePasse: false,
      roleEditorial: 'LECTEUR',
      dernierAcces: '2025-10-16 09:02',
    },
    {
      id: 'USR-PROF',
      nomComplet: `Prof. ${firstFamvProf.prenom} ${firstFamvProf.nom}`,
      email: firstFamvProf.email,
      role: 'PROFESSEUR',
      entityId: 'FAMV',
      linkedProfessorId: firstFamvProf.id,
      telephone: firstFamvProf.telephone,
      titrePoste: `${firstFamvProf.grade} · ${firstFamvProf.specialite}`,
      departement: 'Corps Enseignant — FAMV',
      bio: 'Enseignant-chercheur assurant les cours magistraux, l’évaluation des sessions et l’encadrement de mémoires.',
      pinCode: '2025',
      actif: true,
      doubleFacteurActive: false,
      doitChangerMotDePasse: false,
      roleEditorial: 'AUTEUR',
      dernierAcces: '2025-10-16 07:45',
    },
    {
      id: 'USR-ETU',
      nomComplet: `${firstFamvStudent.prenom} ${firstFamvStudent.nom}`,
      email: firstFamvStudent.email,
      role: 'ETUDIANT',
      entityId: 'FAMV',
      linkedStudentId: firstFamvStudent.id,
      telephone: firstFamvStudent.telephone,
      titrePoste: `Étudiant(e) · ${firstFamvStudent.niveauActuel}`,
      departement: 'FAMV — Promotion active',
      bio: 'Compte étudiant personnel pour le suivi des inscriptions, notes publiées et demandes d’actes.',
      pinCode: '2025',
      actif: true,
      doubleFacteurActive: false,
      doitChangerMotDePasse: false,
      roleEditorial: 'LECTEUR',
      dernierAcces: '2025-10-16 08:30',
    },
    {
      id: 'USR-CAND',
      nomComplet: 'Kettia Dorval',
      prenom: 'Kettia',
      nom: 'Dorval',
      email: 'kettia.dorval@gmail.com',
      role: 'CANDIDAT',
      entityId: 'AUCUNE',
      admittedEntities: [],
      titrePoste: 'Candidat à l’admission UEH',
      departement: 'Aucune entité rattachée',
      bio: 'Compte candidat pour la préparation du profil, le dépôt des inscriptions au concours (max 3) et la consultation des résultats.',
      pinCode: '2025',
      actif: true,
      emailVerifie: true,
      doubleFacteurActive: false,
      doitChangerMotDePasse: false,
      roleEditorial: 'LECTEUR',
      dernierAcces: '2025-10-16 09:15',
    },
    {
      id: 'USR-AUD',
      nomComplet: 'Marc-Manuel Flimerlus (Auditeur)',
      email: 'audit.dreg@ueh.edu.ht',
      role: 'AUDITEUR',
      entityId: 'DREG',
      telephone: '+509 3640-7712',
      titrePoste: 'Auditeur Académique & Conformité',
      departement: 'Cellule d’Audit Interne — UEH',
      bio: 'Contrôle indépendant des journaux d’audit, des rectifications de notes et de l’authenticité des actes émis.',
      pinCode: '2025',
      actif: true,
      doubleFacteurActive: true,
      doitChangerMotDePasse: false,
      roleEditorial: 'LECTEUR',
      dernierAcces: '2025-10-15 11:20',
    },
    {
      id: 'USR-INVITE-PROF',
      nomComplet: 'Prof. Kévens Célestin (Nouveau compte)',
      email: 'kevens.celestin@ueh.edu.ht',
      role: 'PROFESSEUR',
      entityId: 'FASCH',
      linkedProfessorId: professors.find((p) => p.entityId === 'FASCH')?.id,
      telephone: '+509 3821-4490',
      titrePoste: 'Chargé de Cours · Psychologie Sociale',
      departement: 'Corps Enseignant — FASCH',
      bio: 'Compte nouvellement provisionné soumis au changement obligatoire de mot de passe lors de la première connexion.',
      pinCode: '2025',
      actif: true,
      doubleFacteurActive: false,
      doitChangerMotDePasse: true,
      roleEditorial: 'AUTEUR',
      dernierAcces: 'Jamais connecté',
    },
  ];

  // Devoirs & travaux pratiques
  const assignments: Assignment[] = [];
  const assignmentSubmissions: AssignmentSubmission[] = [];
  const famvCoursesForProf = courses.filter(
    (c) => c.entityId === 'FAMV' && c.professeurId === firstFamvProf.id
  );
  const famvFirstCourse = famvCoursesForProf[0] || courses.find((c) => c.entityId === 'FAMV')!;
  const famvSecondCourse = famvCoursesForProf[1] || courses.filter((c) => c.entityId === 'FAMV')[1] || famvFirstCourse;
  const flaCourse = courses.find((c) => c.entityId === 'FLA')!;
  const ierahCourse = courses.find((c) => c.entityId === 'IERAH')!;
  const faschCourse = courses.find((c) => c.entityId === 'FASCH')!;

  const perFamvActive = periods.find((p) => p.entityId === 'FAMV' && p.statut === 'EN_COURS') || periods[0];
  const perFlaActive = periods.find((p) => p.entityId === 'FLA' && p.statut === 'EN_COURS') || periods[0];
  const perIerahActive = periods.find((p) => p.entityId === 'IERAH' && p.statut === 'EN_COURS') || periods[0];
  const perFaschActive = periods.find((p) => p.entityId === 'FASCH' && p.statut === 'EN_COURS') || periods[0];

  const encodeSampleText = (text: string) =>
    `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`;

  assignments.push(
    {
      id: 'DEV-FAMV-01',
      entityId: 'FAMV',
      programId: firstFamvStudent.programId,
      courseId: famvFirstCourse.id,
      periodId: perFamvActive.id,
      professeurId: famvFirstCourse.professeurId,
      titre: 'Analyse pédologique des sols ferrugineux de la plaine du Cul-de-Sac',
      theme: 'Module 1 : Pédologie & Fertilité',
      typeTravail: 'TP',
      description: 'Étude physico-chimique comparative de trois profils pédologiques et recommandations de fertilisation organique.',
      consignes: 'Téléversez votre compte rendu structuré (problématique, protocole d’échantillonnage, interprétation pH/NPK et plan de fumure) en format PDF ou Word.',
      datePublication: '2025-10-08',
      dateLimite: '2026-06-15',
      heureLimite: '23:59',
      baremeMax: 100,
      statut: 'OUVERT',
      autoriserRemiseTardive: true,
      ressourceNom: 'Protocole_Labo_Sols_FAMV_2025.txt',
      attachments: [
        {
          id: 'ATT-SEED-FAMV-01',
          nom: 'Protocole_Labo_Sols_FAMV_2025.txt',
          tailleOctets: 1420,
          typeMime: 'text/plain',
          ajouteLe: '2025-10-08 09:00',
          dataUrl: encodeSampleText(
            [
              'FAMV — UNIVERSITE D’ETAT D’HAITI',
              'PROTOCOLE DE LABORATOIRE : ANALYSE PEDOLOGIQUE (CUL-DE-SAC)',
              '------------------------------------------------------------',
              '1. Prelevements : 3 horizons (0-20 cm, 20-40 cm, 40-60 cm) sur parcelles A, B, C.',
              '2. Parametres obligatoires : pH (eau 1:2.5), Matiere Organique (Walkley-Black), N total, P assimilable, K echangeable.',
              '3. Restitution attendue : tableau comparatif + courbes granulometriques + plan de fumure organique.',
            ].join('\n')
          ),
        },
        {
          id: 'ATT-SEED-FAMV-01B',
          nom: 'Grille_Echantillonnage_Terrain.csv',
          tailleOctets: 680,
          typeMime: 'text/csv',
          ajouteLe: '2025-10-08 09:05',
          dataUrl: encodeSampleText(
            'Parcelle,Profondeur_cm,pH_Eau,MO_pct,N_pct,P_ppm,K_meq\nParcelle_A,0-20,6.8,2.4,0.14,18,0.42\nParcelle_B,0-20,7.4,1.6,0.09,11,0.31\nParcelle_C,0-20,6.2,3.1,0.19,24,0.55\n'
          ),
        },
      ],
      rubric: [
        {
          id: 'RUB-FAMV1-1',
          titre: 'Protocole & méthodologie d’échantillonnage',
          description: 'Rigueur du prélèvement par horizon et respect des normes de laboratoire.',
          pointsMax: 25,
        },
        {
          id: 'RUB-FAMV1-2',
          titre: 'Interprétation physico-chimique (pH, MO, NPK)',
          description: 'Justesse des calculs et diagnostic des carences ou excès minéraux.',
          pointsMax: 45,
        },
        {
          id: 'RUB-FAMV1-3',
          titre: 'Plan de fertilisation & présentation du rapport',
          description: 'Pertinence des doses d’amendement organique et clarté rédactionnelle.',
          pointsMax: 30,
        },
      ],
      classComments: [
        {
          id: 'CC-FAMV-01',
          assignmentId: 'DEV-FAMV-01',
          scope: 'CLASSE',
          auteurId: firstFamvProf.id,
          auteurNom: `Prof. ${firstFamvProf.prenom} ${firstFamvProf.nom}`,
          auteurRole: 'PROFESSEUR',
          contenu: 'Rappel : utilisez les données brutes du fichier CSV joint pour calibrer vos tableaux de synthèse.',
          horodatage: '2025-10-09 10:15',
        },
      ],
    },
    {
      id: 'DEV-FAMV-02',
      entityId: 'FAMV',
      programId: firstFamvStudent.programId,
      courseId: famvSecondCourse.id,
      periodId: perFamvActive.id,
      professeurId: famvSecondCourse.professeurId,
      titre: 'Dimensionnement d’un périmètre d’irrigation gravitaire à Damien',
      theme: 'Module 2 : Hydraulique Agricole',
      typeTravail: 'DEVOIR',
      description: 'Calcul des besoins en eau des cultures maraîchères et bilan hydrique mensuel.',
      consignes: 'Présentez les formules d’évapotranspiration (ETP), le débit d’équipement et les pertes de charge estimées. Joignez votre feuille de calcul ou rapport PDF.',
      datePublication: '2025-10-02',
      dateLimite: '2025-10-28',
      heureLimite: '23:59',
      baremeMax: 100,
      statut: 'OUVERT',
      autoriserRemiseTardive: true,
      ressourceNom: 'Donnees_Pluviometriques_Damien.csv',
      attachments: [
        {
          id: 'ATT-SEED-FAMV-02',
          nom: 'Donnees_Pluviometriques_Damien.csv',
          tailleOctets: 920,
          typeMime: 'text/csv',
          ajouteLe: '2025-10-02 08:30',
          dataUrl: encodeSampleText(
            'Mois,Pluie_mm,ETP_mm_jour,Temperature_C\nJanvier,28,3.9,25.2\nFevrier,34,4.2,25.8\nMars,52,4.7,26.6\nAvril,98,4.9,27.3\nMai,165,4.8,28.1\n'
          ),
        },
      ],
      rubric: [
        {
          id: 'RUB-FAMV2-1',
          titre: 'Calcul de l’ETP et bilan hydrique',
          pointsMax: 35,
        },
        {
          id: 'RUB-FAMV2-2',
          titre: 'Dimensionnement du canal et pertes de charge',
          pointsMax: 45,
        },
        {
          id: 'RUB-FAMV2-3',
          titre: 'Calendrier de tour d’eau',
          pointsMax: 20,
        },
      ],
    },
    {
      id: 'DEV-FLA-01',
      entityId: 'FLA',
      programId: flaCourse.programId,
      courseId: flaCourse.id,
      periodId: perFlaActive.id,
      professeurId: flaCourse.professeurId,
      titre: 'Transcription phonologique et morphosyntaxe de corpus oraux créoles',
      theme: 'Unité 1 : Phonologie & Corpus',
      typeTravail: 'DEVOIR',
      description: 'Analyse de 15 énoncés recueillis dans la région Nord selon les normes graphiques officielles.',
      consignes: 'Fournissez la transcription API, la glose morphématique et une note analytique sur les marqueurs aspecto-temporels.',
      datePublication: '2025-10-09',
      dateLimite: '2026-06-12',
      heureLimite: '23:59',
      baremeMax: 100,
      statut: 'OUVERT',
      autoriserRemiseTardive: false,
      ressourceNom: 'Corpus_Audio_FLA_Unite1.txt',
      attachments: [
        {
          id: 'ATT-SEED-FLA-01',
          nom: 'Corpus_Audio_FLA_Unite1.txt',
          tailleOctets: 840,
          typeMime: 'text/plain',
          ajouteLe: '2025-10-09 14:00',
          dataUrl: encodeSampleText(
            'CORPUS FLA — ENONCES ORAUX DU NORD\n1. Mwen te konn ale nan mache chak samdi.\n2. Yo ap fini travay la anvan midi.\n3. Li poko rive nan lakou a.\n'
          ),
        },
      ],
      rubric: [
        { id: 'RUB-FLA-1', titre: 'Exactitude de la transcription API', pointsMax: 40 },
        { id: 'RUB-FLA-2', titre: 'Glose morphématique et analyse TMA', pointsMax: 60 },
      ],
    },
    {
      id: 'DEV-IERAH-01',
      entityId: 'IERAH',
      programId: ierahCourse.programId,
      courseId: ierahCourse.id,
      periodId: perIerahActive.id,
      professeurId: ierahCourse.professeurId,
      titre: 'Inventaire patrimonial et cartographie SIG d’un site historique',
      theme: 'Séminaire 1 : Patrimoine & SIG',
      typeTravail: 'TP',
      description: 'Fiches descriptives géoréférencées et évaluation de la conservation architecturale.',
      consignes: 'Incluez les coordonnées GPS, l’historique documenté et trois mesures de sauvegarde durable.',
      datePublication: '2025-10-07',
      dateLimite: '2026-06-18',
      heureLimite: '18:00',
      baremeMax: 100,
      statut: 'OUVERT',
      autoriserRemiseTardive: true,
      rubric: [
        { id: 'RUB-IERAH-1', titre: 'Relevé géoréférencé et documentation', pointsMax: 50 },
        { id: 'RUB-IERAH-2', titre: 'Diagnostic de conservation', pointsMax: 50 },
      ],
    },
    {
      id: 'DEV-FASCH-01',
      entityId: 'FASCH',
      programId: faschCourse.programId,
      courseId: faschCourse.id,
      periodId: perFaschActive.id,
      professeurId: faschCourse.professeurId,
      titre: 'Grille d’entretien semi-directif en sociologie urbaine',
      theme: 'Atelier Méthodologique',
      typeTravail: 'DEVOIR',
      description: 'Élaboration d’un guide d’entretien et pré-test méthodologique auprès de ménages métropolitains.',
      consignes: 'Justifiez le choix des variables sociodémographiques et la posture éthique d’enquête.',
      datePublication: '2025-10-05',
      dateLimite: '2026-06-10',
      heureLimite: '23:59',
      baremeMax: 100,
      statut: 'OUVERT',
      autoriserRemiseTardive: true,
      ressourceNom: 'Guide_Methodologique_FASCH.txt',
      attachments: [
        {
          id: 'ATT-SEED-FASCH-01',
          nom: 'Guide_Methodologique_FASCH.txt',
          tailleOctets: 760,
          typeMime: 'text/plain',
          ajouteLe: '2025-10-05 11:00',
          dataUrl: encodeSampleText(
            'FASCH — CANEVAS D’ENTRETIEN SEMI-DIRECTIF\nSection A : Profil du menage\nSection B : Mobilite et acces aux services urbains\nSection C : Consentement eclaire et anonymisation\n'
          ),
        },
      ],
    }
  );

  const famvPeers = students.filter((s) => s.entityId === 'FAMV').slice(0, 4);
  famvPeers.forEach((stu, idx) => {
    const isGradedAndReturned = idx < 2;
    const score = isGradedAndReturned ? 84 - idx * 6 : null;
    assignmentSubmissions.push({
      id: `REM-FAMV-1-${idx + 1}`,
      assignmentId: 'DEV-FAMV-02',
      studentId: stu.id,
      entityId: 'FAMV',
      contenuReponse: `Synthèse soumise par ${stu.prenom} ${stu.nom} : calcul de l'ETP de référence (4,8 mm/jour), dimensionnement du canal primaire à pente 0,4 % et plan de rotation parcellaire sur 6 jours.`,
      fichierNom: `Devoir_${stu.codeEtudiant}_Irrigation.txt`,
      files: [
        {
          id: `SUB-FILE-${idx + 1}`,
          nom: `Devoir_${stu.codeEtudiant}_Irrigation.txt`,
          tailleOctets: 1240 + idx * 140,
          typeMime: 'text/plain',
          ajouteLe: '2025-10-14 15:18',
          dataUrl: encodeSampleText(
            `COPIE ETUDIANTE — ${stu.prenom} ${stu.nom} (${stu.codeEtudiant})\nDevoir : Dimensionnement d’un périmètre d’irrigation gravitaire à Damien\n\nResultats principaux :\n- ETP moyenne estimee : 4.8 mm/j\n- Besoin net journalier : 48 m3/ha\n- Section hydraulique retenue : trapezoïdale, pente 0.4 %\n`
          ),
        },
      ],
      dateRemise: '2025-10-14 15:20',
      enRetard: false,
      note: score,
      rubricScores: isGradedAndReturned
        ? {
            'RUB-FAMV2-1': 30 - idx * 2,
            'RUB-FAMV2-2': 38 - idx * 3,
            'RUB-FAMV2-3': 16 - idx,
          }
        : undefined,
      commentaireProf: isGradedAndReturned
        ? 'Analyse hydrologique rigoureuse et présentation claire des tableaux de débit.'
        : undefined,
      statut: isGradedAndReturned ? 'RENDU_ETUDIANT' : 'SOUMIS',
      corrigePar: isGradedAndReturned
        ? `Prof. ${firstFamvProf.prenom} ${firstFamvProf.nom}`
        : undefined,
      dateCorrection: isGradedAndReturned ? '2025-10-15' : undefined,
      renduLe: isGradedAndReturned ? '2025-10-15 16:40' : undefined,
      privateComments:
        idx === 0
          ? [
              {
                id: 'PC-SEED-01',
                assignmentId: 'DEV-FAMV-02',
                studentId: stu.id,
                scope: 'PRIVE',
                auteurId: stu.id,
                auteurNom: `${stu.prenom} ${stu.nom}`,
                auteurRole: 'ETUDIANT',
                contenu: 'Professeur, j’ai joint le tableau des calculs dans le fichier texte ci-dessus.',
                horodatage: '2025-10-14 15:21',
              },
              {
                id: 'PC-SEED-02',
                assignmentId: 'DEV-FAMV-02',
                studentId: stu.id,
                scope: 'PRIVE',
                auteurId: firstFamvProf.id,
                auteurNom: `Prof. ${firstFamvProf.prenom} ${firstFamvProf.nom}`,
                auteurRole: 'PROFESSEUR',
                contenu: 'Bien reçu, très bonne démarche de calcul sur les pertes de charge.',
                horodatage: '2025-10-15 16:40',
              },
            ]
          : undefined,
    });
  });

  // Bibliothèque & ressources pédagogiques
  const libraryResources: LibraryResource[] = [
    {
      id: 'BIB-FAMV-01',
      entityId: 'FAMV',
      courseId: famvFirstCourse.id,
      type: 'LIVRE',
      titre: 'Agronomie tropicale et gestion conservatoire des sols en Haïti',
      auteur: 'Jean-Baptiste, J. & Pierre, M.',
      isbnOuCode: 'ISBN 978-99935-41-10-2',
      annee: 2023,
      departement: 'Sciences de Base & Sols',
      resume: 'Ouvrage de référence sur la fertilité des bassins versants haïtiens, la lutte antiérosive et les systèmes agroforestiers.',
      exemplairesTotal: 8,
      exemplairesDisponibles: 6,
      emplacement: 'Salle de lecture Damien · Rayon A-14',
    },
    {
      id: 'BIB-FAMV-02',
      entityId: 'FAMV',
      courseId: famvSecondCourse.id,
      type: 'SUPPORT_COURS',
      titre: 'Polycopié officiel d’Hydraulique Agricole et Génie Rural',
      auteur: `Prof. ${firstFamvProf.prenom} ${firstFamvProf.nom}`,
      isbnOuCode: 'SUP-FAMV-2025-02',
      annee: 2025,
      departement: 'Génie Rural',
      resume: 'Support pédagogique complet couvrant les calculs de débits, réseaux gravitaires et micro-irrigation.',
      exemplairesTotal: 30,
      exemplairesDisponibles: 28,
      emplacement: 'Dépôt numérique FAMV',
      lienNumerique: 'https://famv.ueh.edu.ht/ressources/hydraulique-2025',
    },
    {
      id: 'BIB-FAMV-03',
      entityId: 'FAMV',
      type: 'MEMOIRE',
      titre: 'Évaluation de la résilience des cultures vivrières dans le Plateau Central',
      auteur: 'Prom. 2024 — FAMV',
      isbnOuCode: 'MEM-FAMV-2024-088',
      annee: 2024,
      departement: 'Production Végétale',
      resume: 'Mémoire soutenu avec la mention Très Bien portant sur l’adaptation variétale du sorgho et du haricot noir.',
      exemplairesTotal: 2,
      exemplairesDisponibles: 2,
      emplacement: 'Archives Mémoires FAMV · C-04',
    },
    {
      id: 'BIB-FLA-01',
      entityId: 'FLA',
      courseId: flaCourse.id,
      type: 'LIVRE',
      titre: 'Phonologie et aménagement du créole haïtien contemporain',
      auteur: 'Govain, R.',
      isbnOuCode: 'ISBN 978-99935-28-04-9',
      annee: 2022,
      departement: 'Linguistique',
      resume: 'Étude approfondie des structures phonologiques, de la standardisation orthographique et des usages institutionnels.',
      exemplairesTotal: 10,
      exemplairesDisponibles: 9,
      emplacement: 'Bibliothèque FLA Bois-Verna · L-02',
    },
    {
      id: 'BIB-FLA-02',
      entityId: 'FLA',
      type: 'SUPPORT_COURS',
      titre: 'Recueil de textes bilingues pour la traduction juridique et administrative',
      auteur: 'Département Traduction FLA',
      isbnOuCode: 'SUP-FLA-2025-04',
      annee: 2025,
      departement: 'Traduction & Didactique',
      resume: 'Corpus annoté de textes constitutionnels, arrêtés et documents académiques français–créole.',
      exemplairesTotal: 20,
      exemplairesDisponibles: 19,
      emplacement: 'Salle des séminaires FLA',
    },
    {
      id: 'BIB-IERAH-01',
      entityId: 'IERAH',
      courseId: ierahCourse.id,
      type: 'LIVRE',
      titre: 'Histoire, mémoire et patrimoine architectural d’Haïti (XVIIIe–XXe siècle)',
      auteur: 'Toussaint, N. & Jean-Charles, S.',
      isbnOuCode: 'ISBN 978-99935-52-19-8',
      annee: 2021,
      departement: 'Histoire & Patrimoine',
      resume: 'Synthèse historiographique et inventaire des monuments classés du Nord et de l’Ouest.',
      exemplairesTotal: 6,
      exemplairesDisponibles: 5,
      emplacement: 'Fonds documentaire IERAH · H-09',
    },
    {
      id: 'BIB-IERAH-02',
      entityId: 'IERAH',
      type: 'ARTICLE_REF',
      titre: 'Cartographie participative et gestion des risques côtiers en Haïti',
      auteur: 'Revue IERAH/ISSERS',
      isbnOuCode: 'ART-IERAH-2024-11',
      annee: 2024,
      departement: 'Géographie',
      resume: 'Article scientifique analysant l’apport des SIG libres dans la planification communale.',
      exemplairesTotal: 15,
      exemplairesDisponibles: 15,
      emplacement: 'Portail numérique IERAH',
    },
    {
      id: 'BIB-FASCH-01',
      entityId: 'FASCH',
      courseId: faschCourse.id,
      type: 'LIVRE',
      titre: 'Méthodes d’enquête qualitative et dynamique sociale en Haïti',
      auteur: 'Vaval, J.',
      isbnOuCode: 'ISBN 978-99935-77-03-4',
      annee: 2023,
      departement: 'Sociologie',
      resume: 'Manuel universitaire sur la construction d’objet sociologique, les récits de vie et l’analyse thématique.',
      exemplairesTotal: 12,
      exemplairesDisponibles: 10,
      emplacement: 'Bibliothèque FASCH · S-18',
    },
    {
      id: 'BIB-FASCH-02',
      entityId: 'FASCH',
      type: 'MEMOIRE',
      titre: 'Accompagnement psychosocial en milieu scolaire à Port-au-Prince',
      auteur: 'Prom. 2024 — Psychologie FASCH',
      isbnOuCode: 'MEM-FASCH-2024-041',
      annee: 2024,
      departement: 'Psychologie',
      resume: 'Recherche empirique menée auprès de six lycées nationaux sur les dispositifs d’écoute.',
      exemplairesTotal: 3,
      exemplairesDisponibles: 3,
      emplacement: 'Salle des thèses FASCH · P-12',
    },
  ];

  const bookLoans: BookLoan[] = [
    {
      id: 'EMP-001',
      resourceId: 'BIB-FAMV-01',
      studentId: firstFamvStudent.id,
      entityId: 'FAMV',
      dateEmprunt: '2025-10-05',
      dateRetourPrevue: '2025-10-26',
      statut: 'EMPRUNTE',
    },
    {
      id: 'EMP-002',
      resourceId: 'BIB-FAMV-02',
      studentId: firstFamvStudent.id,
      entityId: 'FAMV',
      dateEmprunt: '2025-09-18',
      dateRetourPrevue: '2025-10-02',
      dateRetourEffectif: '2025-10-01',
      statut: 'RENDU',
    },
    {
      id: 'EMP-003',
      resourceId: 'BIB-FASCH-01',
      studentId: students.find((s) => s.entityId === 'FASCH')!.id,
      entityId: 'FASCH',
      dateEmprunt: '2025-10-08',
      dateRetourPrevue: '2025-10-29',
      statut: 'EMPRUNTE',
    },
  ];

  // Articles & revue académique (système éditorial)
  const academicArticles: AcademicArticle[] = [
    {
      id: 'ART-001',
      entityId: 'FAMV',
      titre: 'Transition agroécologique dans les bassins versants d’Haïti : résultats de trois campagnes expérimentales',
      categorie: 'RECHERCHE',
      resume: 'Synthèse des essais agronomiques menés par la FAMV à Damien et dans l’Artibonite sur l’association légumineuses–céréales et le paillage conservatoire.',
      contenu:
        "L'érosion hydrique des sols en pente constitue l'un des principaux facteurs de baisse de rendement des cultures vivrières en Haïti. Entre 2022 et 2025, les équipes de la Faculté d'Agronomie et de Médecine Vétérinaire ont conduit des parcelles expérimentales comparant les pratiques conventionnelles aux systèmes agroécologiques intégrant des bandes enherbées et des légumineuses fixatrices d'azote.\n\nLes résultats démontrent une réduction moyenne du ruissellement de 38 % et une stabilisation du taux de matière organique dans l'horizon superficiel dès la deuxième année. Ces observations alimentent directement les travaux pratiques des étudiants de spécialité en Phytotechnie et Sciences du Sol.",
      auteurId: 'USR-DOYEN',
      auteurNom: 'Prof. Jocelyn Jean-Baptiste (Doyen FAMV)',
      datePublication: '2025-10-10',
      statut: 'PUBLIE',
      vues: 184,
    },
    {
      id: 'ART-002',
      entityId: 'FLA',
      titre: 'Normalisation terminologique du créole dans l’enseignement supérieur scientifique',
      categorie: 'NOTE_PEDAGOGIQUE',
      resume: 'Note de cadrage méthodologique à l’usage des enseignants pour l’élaboration de lexiques bilingues français–créole en licence.',
      contenu:
        "La production de ressources pédagogiques accessibles en langue nationale exige une rigueur terminologique partagée entre linguistes et spécialistes disciplinaires. La Faculté de Linguistique Appliquée propose un protocole en quatre étapes : repérage des concepts clés dans les programmes UEH, attestation d'usages existants, néologie morphosyntaxiquement transparente et validation en atelier inter-facultaire.\n\nCe dispositif favorise l'appropriation conceptuelle des étudiants dès l'année propédeutique et prépare les travaux de traduction spécialisée de 3e et 4e années.",
      auteurId: 'USR-PROF',
      auteurNom: `Prof. ${firstFamvProf.prenom} ${firstFamvProf.nom}`,
      datePublication: '2025-10-12',
      statut: 'PUBLIE',
      vues: 129,
    },
    {
      id: 'ART-003',
      entityId: 'IERAH',
      titre: 'Colloque annuel sur les archives nationales et la numérisation du patrimoine documentaire',
      categorie: 'COLLOQUE',
      resume: 'Appel à communications et programme préliminaire des journées d’études organisées par le département d’Archivistique et d’Histoire.',
      contenu:
        "L'IERAH/ISSERS convie enseignants-chercheurs, conservateurs et étudiants de mémoire à soumettre leurs propositions autour de la préservation numérique des fonds paroissiaux, notariaux et universitaires. Des ateliers pratiques de catalogage normalisé (ISAD-G) et de conservation préventive seront assurés tout au long du colloque.",
      auteurId: 'USR-DREG',
      auteurNom: 'Me Régine Pierre (Registraire DReg)',
      datePublication: '2025-10-14',
      statut: 'PUBLIE',
      vues: 96,
    },
    {
      id: 'ART-004',
      entityId: 'FASCH',
      titre: 'Éthique de l’entretien clinique et protection des données en enquête de terrain',
      categorie: 'TRIBUNE',
      resume: 'Brouillon de note méthodologique en cours de relecture éditoriale pour les mémoires de Psychologie et Service Social.',
      contenu:
        "Tout protocole de recherche impliquant des personnes vulnérables doit garantir le consentement éclairé, l'anonymisation stricte des verbatim et la sécurisation des enregistrements. Cette note détaille les modèles de formulaires de consentement approuvés par la commission pédagogique de la FASCH.",
      auteurId: 'USR-INVITE-PROF',
      auteurNom: 'Prof. Kévens Célestin',
      datePublication: '2025-10-15',
      statut: 'BROUILLON',
      vues: 18,
    },
  ];

  const articleComments: ArticleComment[] = [
    {
      id: 'COM-001',
      articleId: 'ART-001',
      auteurId: 'USR-PROF',
      auteurNom: `Prof. ${firstFamvProf.prenom} ${firstFamvProf.nom}`,
      auteurRole: 'PROFESSEUR',
      contenu:
        'Ces résultats corroborent les mesures effectuées avec les étudiants de 4e année sur les parcelles de Damien.',
      dateCreation: '2025-10-11 10:15',
    },
    {
      id: 'COM-002',
      articleId: 'ART-001',
      auteurId: 'USR-ETU',
      auteurNom: `${firstFamvStudent.prenom} ${firstFamvStudent.nom}`,
      auteurRole: 'ETUDIANT',
      contenu:
        'Article très utile pour préparer notre rapport de terrain en Sciences du Sol. Merci pour le partage des données.',
      dateCreation: '2025-10-12 14:40',
    },
    {
      id: 'COM-003',
      articleId: 'ART-002',
      auteurId: 'USR-DREG',
      auteurNom: 'Me Régine Pierre (Registraire DReg)',
      auteurRole: 'REGISTRAIRE_CENTRAL',
      contenu:
        'La DReg encourage la diffusion de ces fiches terminologiques auprès de toutes les entités pilotes.',
      dateCreation: '2025-10-13 09:05',
    },
  ];

  const {
    admissionProfiles,
    admissionApplications,
    admissionDrafts,
    admissionRooms,
    admissionAuditLogs,
  } = createAdmissionSeedData({
    entities,
    firstFamvStudent,
    programs,
  });

  return {
    platformConfig: { ...DEFAULT_PLATFORM_CONFIG },
    entityConfigs,
    programs,
    professors,
    courses,
    periods,
    students,
    grades,
    enrollments,
    payments,
    theses,
    acts,
    movements,
    exams,
    timetables,
    auditLogs,
    announcements,
    notifications,
    admissions,
    admissionProfiles,
    admissionApplications,
    admissionDrafts,
    admissionRooms,
    admissionAuditLogs,
    assignments,
    assignmentSubmissions,
    libraryResources,
    bookLoans,
    academicArticles,
    articleComments,
    users,
    invitations: [],
    rolePermissions: JSON.parse(JSON.stringify(DEFAULT_ROLE_PERMISSIONS)),
  };
}

export function createAdmissionSeedData(params?: {
  entities?: EntityCode[];
  firstFamvStudent?: Student;
  programs?: Program[];
}): {
  admissionProfiles: AdmissionCandidateProfile[];
  admissionApplications: AdmissionApplication[];
  admissionDrafts: AdmissionDraft[];
  admissionRooms: AdmissionRoom[];
  admissionAuditLogs: AdmissionAuditEntry[];
} {
  const entities = params?.entities || ['FAMV', 'FLA', 'IERAH', 'FASCH'];
  const deptNames = Object.keys(HAITI_DEPARTMENTS_COMMUNES);

  const admissionRooms: AdmissionRoom[] = [];
  entities.forEach((ent) => {
    admissionRooms.push(
      {
        id: `SAL-ADM-${ent}-AM1`,
        entityId: ent,
        nom: `Salle Concours ${ent}-A (Matin)`,
        capacite: 45,
        horaire: 'AM',
      },
      {
        id: `SAL-ADM-${ent}-PM1`,
        entityId: ent,
        nom: `Salle Concours ${ent}-B (Après-midi)`,
        capacite: 40,
        horaire: 'PM',
      }
    );
  });

  const admissionProfiles: AdmissionCandidateProfile[] = [];
  const admissionApplications: AdmissionApplication[] = [];
  const admissionDrafts: AdmissionDraft[] = [];
  const admissionAuditLogs: AdmissionAuditEntry[] = [];

  // Profil candidat associé à l'étudiant de démonstration pour consultation de son dossier d'admission initial
  const stu = params?.firstFamvStudent;
  const stuProfileId = 'CAND-USR-ETU';
  admissionProfiles.push({
    id: stuProfileId,
    userId: 'USR-ETU',
    nom: stu?.nom || 'Jean-Baptiste',
    prenom: stu?.prenom || 'Widline',
    email: stu?.email || 'widline.jeanbaptiste0@etu.ueh.edu.ht',
    sexe: stu?.sexe === 'M' ? 'MASCULIN' : 'FEMININ',
    nationalite: 'Haïtienne',
    telephone: stu?.telephone || '+509 4100-2000',
    dateNaissance: stu?.dateNaissance || '2004-03-14',
    lieuNaissance: stu?.lieuNaissance || 'Port-au-Prince',
    nif: stu?.nif || '100-200-300-0',
    ninu: '1045238901',
    adresse: stu?.adresse || '12, Rue Capois, Port-au-Prince',
    departementGeographique: 'Ouest',
    ville: 'Port-au-Prince',
    etablissementScolaire: 'Lycée Marie-Jeanne',
    anneeObtention: '2024',
    ecoles: [
      {
        id: 'ECO-SEED-1',
        nom: 'Lycée Marie-Jeanne',
        zone: 'Port-au-Prince',
        anneeObtention: '2024',
        certificatNom: 'Certificat_BacII_MarieJeanne.pdf',
      },
    ],
    parcours: [],
    documents: [
      {
        id: 'DOC-SEED-1',
        typeDocument: 'NAISSANCE',
        nomFichier: 'Acte_Naissance_Archive.pdf',
        dateTeleversement: '2025-08-18',
      },
      {
        id: 'DOC-SEED-2',
        typeDocument: 'PHOTO',
        nomFichier: 'Photo_Identite_Candidat.jpg',
        dateTeleversement: '2025-08-18',
      },
      {
        id: 'DOC-SEED-3',
        typeDocument: 'DIPLOME',
        nomFichier: 'Releve_Bacc_II.pdf',
        dateTeleversement: '2025-08-18',
      },
      {
        id: 'DOC-SEED-4',
        typeDocument: 'NIF',
        nomFichier: 'Carte_NIF_Recto.pdf',
        dateTeleversement: '2025-08-18',
      },
    ],
  });

  const famvSubjects = ADMISSION_SUBJECTS_BY_ENTITY.FAMV || ['Mathématiques', 'Français'];
  admissionApplications.push({
    id: 'APP-SEED-ETU-1',
    numeroDossier: '100100',
    rang: 0,
    candidatId: stuProfileId,
    entityId: 'FAMV',
    optionNom: 'Génie Rural',
    anneeAcademique: '2025-2026',
    horaire: 'AM',
    seq: '84920145',
    till: '3014',
    dateDepot: '2025-08-20',
    recuPaiementNom: 'Fiche_Sogebank_84920145.pdf',
    salleId: 'SAL-ADM-FAMV-AM1',
    salleNom: 'Salle Concours FAMV-A (Matin)',
    statut: 'VALIDE',
    dateInscription: '2025-08-21 10:15',
    importeDansGP7: true,
    studentIdGP7: stu?.id,
    resultat: {
      moyenne: 76.4,
      admis: true,
      publie: true,
      datePublication: '2025-09-18 14:00',
      epreuves: famvSubjects.map((mat, mIdx) => ({
        id: `EPR-ETU-${mIdx + 1}`,
        matiere: mat,
        note: [78, 74, 72, 81, 77][mIdx % 5],
        bareme: 100,
        coefficient: mIdx === 0 || mIdx === 3 ? 2 : 1,
      })),
    },
  });

  // 3 candidats par entité (12 dossiers variés)
  entities.forEach((ent, eIdx) => {
    const opts = ADMISSION_OPTIONS_BY_ENTITY[ent] || ['Tronc commun'];
    const subjects = ADMISSION_SUBJECTS_BY_ENTITY[ent] || ['Français', 'Culture Générale'];
    const amRoom = admissionRooms.find((r) => r.entityId === ent && r.horaire === 'AM')!;
    const pmRoom = admissionRooms.find((r) => r.entityId === ent && r.horaire === 'PM')!;

    for (let k = 0; k < 3; k++) {
      const idx = eIdx * 3 + k + 1;
      const isF = idx % 2 === 0;
      const prenom = isF
        ? PRENOMS_F[(idx + 4) % PRENOMS_F.length]
        : PRENOMS_M[(idx + 3) % PRENOMS_M.length];
      const nom = NOMS_FAMILLE[(idx * 2 + 1) % NOMS_FAMILLE.length];
      const dept = deptNames[(eIdx * 2 + k) % deptNames.length];
      const communes = HAITI_DEPARTMENTS_COMMUNES[dept] || ['Port-au-Prince'];
      const ville = communes[k % communes.length];
      const candId = `CAND-${ent}-${k + 1}`;
      const numDossier = String((200 + idx) * 100);

      admissionProfiles.push({
        id: candId,
        nom,
        prenom,
        email: `${prenom.toLowerCase().replace(/[^a-z]/g, '')}.${nom.toLowerCase().replace(/[^a-z]/g, '')}.adm${idx}@gmail.com`,
        sexe: isF ? 'FEMININ' : 'MASCULIN',
        nationalite: 'Haïtienne',
        telephone: `+509 3${pad(810 + idx * 7, 3)}-${pad(4100 + idx * 53, 4)}`,
        dateNaissance: `${2003 + (idx % 4)}-${pad(1 + (idx % 12), 2)}-${pad(5 + idx, 2)}`,
        lieuNaissance: ville,
        nif: `${pad(310 + idx, 3)}-${pad(420 + idx, 3)}-${pad(530 + idx, 3)}-${idx % 9}`,
        ninu: `1190${pad(100000 + idx * 137, 6)}`,
        adresse: `${14 + idx}, Rue Jean-Jacques Dessalines`,
        departementGeographique: dept,
        ville,
        etablissementScolaire: idx % 2 === 0 ? 'Lycée Toussaint Louverture' : 'Collège Canado-Haïtien',
        anneeObtention: '2025',
        ecoles: [
          {
            id: `ECO-${candId}`,
            nom: idx % 2 === 0 ? 'Lycée Toussaint Louverture' : 'Collège Canado-Haïtien',
            zone: ville,
            anneeObtention: '2025',
            certificatNom: `Certificat_Philo_${idx}.pdf`,
          },
        ],
        parcours:
          k === 2
            ? [
                {
                  id: `PAR-${candId}`,
                  etablissement: 'École Normale / Institut Supérieur',
                  niveau: 'LICENCE',
                  programme: opts[0],
                  anneeObtention: '2024',
                  typeDocument: 'Relevé de notes antérieur',
                },
              ]
            : [],
        documents:
          k === 1
            ? [
                {
                  id: `DOC-${candId}-1`,
                  typeDocument: 'NAISSANCE',
                  nomFichier: `Acte_Naissance_${nom}.pdf`,
                  dateTeleversement: '2025-09-28',
                },
                {
                  id: `DOC-${candId}-2`,
                  typeDocument: 'PHOTO',
                  nomFichier: `Photo_${prenom}.jpg`,
                  dateTeleversement: '2025-09-28',
                },
                {
                  id: `DOC-${candId}-3`,
                  typeDocument: 'NIF',
                  nomFichier: `NIF_${nom}.pdf`,
                  dateTeleversement: '2025-09-28',
                },
              ]
            : [
                {
                  id: `DOC-${candId}-1`,
                  typeDocument: 'NAISSANCE',
                  nomFichier: `Acte_Naissance_${nom}.pdf`,
                  dateTeleversement: '2025-09-26',
                },
                {
                  id: `DOC-${candId}-2`,
                  typeDocument: 'PHOTO',
                  nomFichier: `Photo_${prenom}.jpg`,
                  dateTeleversement: '2025-09-26',
                },
                {
                  id: `DOC-${candId}-3`,
                  typeDocument: 'DIPLOME',
                  nomFichier: `Bacc_II_${nom}.pdf`,
                  dateTeleversement: '2025-09-26',
                },
                {
                  id: `DOC-${candId}-4`,
                  typeDocument: 'PAIEMENT',
                  nomFichier: `Recu_Sogebank_${idx}.pdf`,
                  dateTeleversement: '2025-09-26',
                },
                {
                  id: `DOC-${candId}-5`,
                  typeDocument: 'NIF',
                  nomFichier: `Carte_NIF_${nom}.pdf`,
                  dateTeleversement: '2025-09-26',
                },
              ],
      });

      const statut = k === 0 ? 'VALIDE' : k === 1 ? 'EN_ATTENTE' : 'REJETE';
      const chosenShift = k % 2 === 0 ? 'AM' : 'PM';
      const room = chosenShift === 'AM' ? amRoom : pmRoom;
      const epreuves = subjects.map((mat, sIdx) => ({
        id: `EPR-${ent}-${k}-${sIdx}`,
        matiere: mat,
        note: k === 0 ? 70 + ((sIdx * 5 + eIdx * 3) % 20) : 54 + ((sIdx * 4) % 12),
        bareme: 100,
        coefficient: sIdx === 0 ? 2 : 1,
      }));
      const totalCoef = epreuves.reduce((a, b) => a + b.coefficient, 0);
      const weightedSum = epreuves.reduce((a, b) => a + (b.note / b.bareme) * 100 * b.coefficient, 0);
      const moyenne = Math.round((weightedSum / totalCoef) * 100) / 100;

      admissionApplications.push({
        id: `APP-${ent}-${k + 1}`,
        numeroDossier: numDossier,
        rang: 0,
        candidatId: candId,
        entityId: ent,
        optionNom: opts[k % opts.length],
        anneeAcademique: '2025-2026',
        horaire: chosenShift,
        seq: `${70100000 + idx * 137}`,
        till: `${2100 + idx}`,
        dateDepot: `2025-09-${pad(20 + k * 3, 2)}`,
        recuPaiementNom: `Fiche_Paiement_${numDossier}.pdf`,
        salleId: statut === 'VALIDE' ? room.id : undefined,
        salleNom: statut === 'VALIDE' ? room.nom : undefined,
        statut,
        motifRejet:
          statut === 'REJETE'
            ? 'Numéro SEQ illisible sur le bordereau Sogebank déposé ; merci de soumettre une copie lisible.'
            : undefined,
        dateInscription: `2025-09-${pad(21 + k * 3, 2)} 11:${pad(10 + idx * 3, 2)}`,
        importeDansGP7: false,
        resultat:
          statut === 'VALIDE'
            ? {
                moyenne,
                admis: moyenne >= 65,
                publie: eIdx < 2,
                datePublication: eIdx < 2 ? '2025-10-12 09:00' : undefined,
                epreuves,
              }
            : undefined,
      });
    }
  });

  admissionDrafts.push({
    id: 'DRF-SEED-1',
    candidatId: stuProfileId,
    entityId: 'IERAH',
    optionNom: 'Histoire',
    anneeAcademique: '2025-2026',
    horaire: 'PM',
    seq: '90412210',
    till: '4012',
    dateDepot: '2025-10-14',
    dateModification: '2025-10-14 16:20',
  });

  admissionAuditLogs.push(
    {
      id: 'ADMAUD-1',
      horodatage: '2025-10-12 09:00:00',
      utilisateur: 'Mme Evelyne Saint-Louis',
      entityId: 'FAMV',
      numeroDossier: '20100',
      action: 'VALIDATION',
      details: 'Dossier validé et affecté à Salle Concours FAMV-A (Matin).',
    },
    {
      id: 'ADMAUD-2',
      horodatage: '2025-10-12 09:15:00',
      utilisateur: 'Prof. Jocelyn Jean-Baptiste',
      entityId: 'FAMV',
      numeroDossier: '20100',
      action: 'CREATION_RESULTAT',
      details: 'Notes du concours enregistrées et publiées (statut : Admis).',
    },
    {
      id: 'ADMAUD-3',
      horodatage: '2025-10-13 11:20:00',
      utilisateur: 'Mme Nadège Toussaint',
      entityId: 'IERAH',
      numeroDossier: '20900',
      action: 'REJET',
      details: 'Motif : Numéro SEQ illisible sur le bordereau Sogebank déposé.',
    }
  );

  const rankedSeed = computeCohortAdmissionRanking({
    applications: admissionApplications.map((a) =>
      a.resultat
        ? {
            ...a,
            resultat: {
              ...a.resultat,
              statutClassement: a.resultat.publie ? 'OFFICIEL' : 'PROVISOIRE',
            },
          }
        : a
    ),
    entityConfigs: DEFAULT_ENTITY_CONFIGS,
  }).applications;

  return {
    admissionProfiles,
    admissionApplications: rankedSeed,
    admissionDrafts,
    admissionRooms,
    admissionAuditLogs,
  };
}
