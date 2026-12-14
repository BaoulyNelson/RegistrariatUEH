// Store global GP7 Web avec persistance locale et journalisation d'audit automatique
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildDefaultDeanForEntity,
  createSeedData,
  DEFAULT_ENTITY_CONFIGS,
  DEFAULT_PLATFORM_CONFIG,
  InitialDatabaseState,
} from '../data/seedData';
import { FR } from '../i18n/fr';
import {
  getDictionary,
  LANGUAGE_OPTIONS,
  LocaleDictionary,
} from '../i18n/translations';
import {
  buildCarriedOverGradeRecords,
  buildHaitiFullPhone,
  CLOSED_STUDENT_STATUSES,
  computeCohortAdmissionRanking,
  computeExamWeightedAverage,
  doesAdmissionProfileMatchUser,
  findCampaignAdmissionConflicts,
  findEligiblePreparatoryCarryoverGrades,
  findStudentTracksForIdentity,
  formatHaitiNif,
  formatStudentTracksSummary,
  isStudentTrackActive,
  isValidBirthDate,
  isValidEmail,
  isValidHaitiCin,
  isValidHaitiNif,
  isValidPersonName,
  isValidPhone,
  normalizeCampaignYear,
  normalizeCinDigits,
  normalizeNifDigits,
  resolveStudentCampaign,
  resolveStudentForUser,
  validateEntityConfig,
} from './validationHelper';
import {
  ContextualModuleMeta,
  ContextualVocabulary,
  getContextualGroupLabel,
  getContextualModuleMeta,
  getContextualVocabulary,
  NavGroupKey,
  TerminologyContext,
} from './terminologyEngine';
import {
  AcademicAct,
  AcademicArticle,
  AcademicMovement,
  AcademicPeriod,
  AcademicSystem,
  ActType,
  AdmissionApplication,
  AdmissionApplicationStatus,
  AdmissionAuditEntry,
  AdmissionCandidateProfile,
  AdmissionDraft,
  AdmissionExamSubjectScore,
  AdmissionPriorSchool,
  AdmissionRoom,
  AdmissionShift,
  Announcement,
  AppLanguage,
  ArticleComment,
  Assignment,
  AssignmentComment,
  AssignmentFileAttachment,
  AssignmentRubricCriterion,
  AssignmentSubmission,
  AuditLog,
  BookLoan,
  Course,
  EditorialRole,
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
  ScopeEntity,
  Student,
  StudentStatus,
  ThesisDefense,
  UserAccount,
  UserInvitation,
  UserRole,
} from '../types/academic';
import {
  createAdmissionSeedData,
  DEFAULT_ROLE_PERMISSIONS,
} from '../data/seedData';
import {
  ADMISSION_MAX_CANDIDATURES,
} from '../data/admissionRefData';
import {
  ParsedCourseImportRow,
  ParsedStudentImportRow,
  ParsedTimetableImportRow,
} from './excelHelper';
import {
  acceptInvitationViaApi,
  ApiAuthUser,
  ApiInvitePayload,
  ApiRequestError,
  ApiUserInvitation,
  bulkInviteUsersViaApi,
  clearAuthTokens,
  fetchInvitationsViaApi,
  fetchPublicOverviewViaApi,
  firstLoginPasswordViaApi,
  googleAuthViaApi,
  hasAuthToken,
  inviteUserViaApi,
  IS_BACKEND_API_MODE,
  loginViaApi,
  logoutViaApi,
  PublicContactPayload,
  PublicSampleAct,
  registerCandidateViaApi,
  resendInvitationViaApi,
  resendVerificationViaApi,
  restoreSessionViaApi,
  revokeInvitationViaApi,
  submitPublicContactViaApi,
  verifyEmailViaApi,
  verifyInvitationTokenViaApi,
  verifyTwoFactorViaApi,
} from './apiClient';
import {
  assignAdmissionRoomApi,
  createAdmissionRoomApi,
  deleteAdmissionApplicationApi,
  deleteAdmissionDraftApi,
  deleteAdmissionRoomApi,
  fetchAllAdmissionData,
  immatriculateFromAdmissionApi,
  publishAdmissionRankingListApi,
  removeAdmissionDocumentApi,
  saveAdmissionDraftApi,
  saveAdmissionResultApi,
  submitAdmissionApplicationApi,
  toggleEntityAdmissionOpenApi,
  updateEntityAdmissionCriteriaApi,
  upsertAdmissionProfileApi,
  validateOrRejectAdmissionApi,
} from './admissionApi';
import {
  addArticleCommentApi,
  addAssignmentCommentApi,
  assignProfessorCourseApi,
  borrowBookApi,
  bulkImportCoursesApi,
  bulkImportGradesApi,
  bulkImportStudentsApi,
  bulkImportTimetablesApi,
  createAcademicArticleApi,
  createAssignmentApi,
  createCourseApi,
  createEntityApi,
  createExamScheduleApi,
  createLibraryResourceApi,
  createMovementApi,
  createPeriodApi,
  createProgramApi,
  createStudentApi,
  createThesisDefenseApi,
  createTimetableEntryApi,
  createUserAccountApi,
  decideMovementApi,
  deleteCurrentProfileApi,
  fetchFullGp7BackendState,
  gradeAssignmentSubmissionApi,
  immatriculateAdmissionImportApi,
  issueAcademicActApi,
  mapDrfEntity,
  markAllNotificationsReadApi,
  processDigitalPaymentApi,
  promoteBulkStudentsApi,
  publishAnnouncementApi,
  publishPeriodGradesApi,
  resetPlatformConfigApi,
  returnAssignmentGradesBulkApi,
  returnBookLoanApi,
  revokeAcademicActApi,
  saveEnrollmentApi,
  saveGradeRecordApi,
  submitAssignmentApi,
  toggleArticleStatusApi,
  toggleAssignmentStatusApi,
  toggleForcePasswordChangeApi,
  toggleUserActiveApi,
  unsubmitAssignmentApi,
  updateAssignmentApi,
  updateCurrentProfileApi,
  updateEntityConfigApi,
  updatePeriodApi,
  updatePlatformConfigApi,
  updateRolePermissionsApi,
  updateStudentStatusApi,
  updateUserEditorialRoleApi,
  validateStudentPaymentApi,
  verifyStudentDossierApi,
} from './gp7Api';

const STORAGE_KEY = 'gp7_ueh_state_v1';
const AUTH_STORAGE_KEY = 'gp7_ueh_auth_v1';
const TAB_SESSION_KEY = 'gp7_ueh_tab_entered_v1';
const ACTIVE_MODULE_KEY = 'gp7_ueh_active_module_v1';
const ACTIVE_SCOPE_KEY = 'gp7_ueh_active_scope_v1';
const LANG_STORAGE_KEY = 'gp7_ueh_lang_v1';

function createEmptyBackendState(): InitialDatabaseState {
  return {
    platformConfig: { ...DEFAULT_PLATFORM_CONFIG },
    entityConfigs: JSON.parse(JSON.stringify(DEFAULT_ENTITY_CONFIGS)),
    programs: [],
    professors: [],
    courses: [],
    periods: [],
    students: [],
    grades: [],
    enrollments: [],
    payments: [],
    theses: [],
    acts: [],
    movements: [],
    exams: [],
    timetables: [],
    auditLogs: [],
    announcements: [],
    notifications: [],
    admissions: [],
    admissionProfiles: [],
    admissionApplications: [],
    admissionDrafts: [],
    admissionRooms: [],
    admissionAuditLogs: [],
    assignments: [],
    assignmentSubmissions: [],
    libraryResources: [],
    bookLoans: [],
    academicArticles: [],
    articleComments: [],
    users: [],
    invitations: [],
    rolePermissions: JSON.parse(JSON.stringify(DEFAULT_ROLE_PERMISSIONS)),
  };
}

function mapApiUserToAccount(u: ApiAuthUser): UserAccount {
  return {
    id: u.id,
    nomComplet: u.nom_complet,
    prenom: u.first_name || undefined,
    nom: u.last_name || undefined,
    email: u.email,
    role: u.role as UserRole,
    entityId: (u.entity_id || (u.role === 'CANDIDAT' ? 'AUCUNE' : 'DREG')) as ScopeEntity,
    admittedEntities: Array.isArray(u.admitted_entities) ? u.admitted_entities : [],
    linkedStudentId: u.linked_student_id || undefined,
    linkedProfessorId: u.linked_professor_id || undefined,
    actif: u.actif,
    emailVerifie: u.email_verifie ?? true,
    doubleFacteurActive: u.double_facteur_active,
    doitChangerMotDePasse: u.doit_changer_mot_de_passe,
    roleEditorial: (u.role_editorial as EditorialRole) || 'LECTEUR',
    dernierAcces: new Date().toISOString().slice(0, 16).replace('T', ' '),
    pinCode: u.pin_code || '2025',
  };
}

function mapApiInvitation(inv: ApiUserInvitation, activationLink?: string): UserInvitation {
  return {
    id: inv.id,
    userId: inv.user_id,
    email: inv.email,
    nomComplet: inv.nom_complet || '',
    role: inv.role as UserRole,
    entityId: (inv.entity_id || 'FAMV') as ScopeEntity,
    titrePoste: inv.titre_poste || '',
    roleEditorial: (inv.role_editorial as EditorialRole) || 'LECTEUR',
    status: inv.status,
    invitedByName: inv.invited_by_name || '',
    expiresAt: inv.expires_at,
    acceptedAt: inv.accepted_at || undefined,
    revokedAt: inv.revoked_at || undefined,
    emailSent: Boolean(inv.email_sent),
    emailError: inv.email_error || undefined,
    createdAt: inv.created_at,
    activationLink,
  };
}

function extractInviteTokenFromLocation(): string | null {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const q = searchParams.get('invite');
    if (q && q.trim().length >= 12) return q.trim();
    if (window.location.hash && window.location.hash.includes('invite=')) {
      const hashQuery = window.location.hash.replace(/^#/, '');
      const hp = new URLSearchParams(hashQuery);
      const h = hp.get('invite');
      if (h && h.trim().length >= 12) return h.trim();
    }
  } catch {
    // Ignorer
  }
  return null;
}

function extractEmailVerifyTokenFromLocation(): string | null {
  try {
    const searchParams = new URLSearchParams(window.location.search);
    const q = searchParams.get('verify_email');
    if (q && q.trim().length >= 12) return q.trim();
    if (window.location.hash && window.location.hash.includes('verify_email=')) {
      const hashQuery = window.location.hash.replace(/^#/, '');
      const hp = new URLSearchParams(hashQuery);
      const h = hp.get('verify_email');
      if (h && h.trim().length >= 12) return h.trim();
    }
  } catch {
    // Ignorer
  }
  return null;
}

function generateSecureInviteToken(): string {
  const bytes = new Uint8Array(24);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export type PublicView = 'landing' | 'login' | 'app';

export interface ToastItem {
  id: string;
  titre: string;
  message?: string;
  type: 'SUCCES' | 'INFO' | 'ALERTE' | 'ERREUR';
}

interface GP7ContextValue {
  db: InitialDatabaseState;
  activeScope: ScopeEntity;
  setActiveScope: (scope: ScopeEntity) => void;
  activePeriodCode: string;
  setActivePeriodCode: (code: string) => void;
  activeModule: ModuleId;
  setActiveModule: (module: ModuleId) => void;
  recentModules: ModuleId[];
  activeRole: UserRole;
  switchRole: (role: UserRole) => void;
  currentUser: UserAccount;
  isSignedOut: boolean;
  isAuthenticated: boolean;
  isAuthBootstrapping: boolean;
  publicView: PublicView;
  publicSampleActs: PublicSampleAct[];
  publicOverviewStats: {
    students: number;
    courses: number;
    acts: number;
    entities: number;
    passRate: number;
  } | null;
  submitPublicContact: (payload: PublicContactPayload) => Promise<{
    ok: boolean;
    reference?: string;
    destinataireLabel?: string;
    emailEnvoye?: boolean;
    message: string;
  }>;
  openPublicLanding: () => void;
  loginInitialMode: 'login' | 'register';
  openLoginScreen: (mode?: 'login' | 'register') => void;
  enterWorkspace: () => void;
  authenticateCredentials: (params: {
    identifier: string;
    password: string;
    remember: boolean;
  }) => Promise<{
    ok: boolean;
    requires2FA?: boolean;
    requiresPasswordChange?: boolean;
    needsEmailVerification?: boolean;
    unverifiedEmail?: string;
    user?: UserAccount;
    message?: string;
  }>;
  completeFirstLoginPasswordChange: (
    userId: string,
    newPassword: string,
    remember: boolean
  ) => Promise<{
    ok: boolean;
    requires2FA?: boolean;
    user?: UserAccount;
    message?: string;
  }>;
  completeTwoFactorLogin: (
    userId: string,
    code: string,
    remember: boolean
  ) => Promise<{ ok: boolean; message?: string }>;
  authenticateWithGoogle: (params: {
    googleEmail: string;
    googleName?: string;
    fallbackRole?: UserRole;
    fallbackEntity?: ScopeEntity;
    remember: boolean;
  }) => Promise<{
    ok: boolean;
    requires2FA?: boolean;
    user?: UserAccount;
    message?: string;
  }>;
  quickDemoLogin: (role: UserRole, remember?: boolean, entityId?: EntityCode) => void;
  activeInviteToken: string | null;
  openInviteActivation: (token: string) => void;
  clearInviteToken: () => void;
  verifyInviteToken: (token: string) => Promise<{
    valid: boolean;
    detail?: string;
    invitation?: {
      id: string;
      email: string;
      nomComplet: string;
      role: UserRole;
      entityId: ScopeEntity;
      titrePoste?: string;
      expiresAt: string;
    };
  }>;
  acceptInviteToken: (params: {
    token: string;
    newPassword: string;
    nomComplet?: string;
    remember?: boolean;
  }) => Promise<{
    ok: boolean;
    requires2FA?: boolean;
    user?: UserAccount;
    message?: string;
  }>;
  activeEmailVerifyToken: string | null;
  openEmailVerification: (token: string) => void;
  clearEmailVerifyToken: () => void;
  registerCandidateAccount: (params: {
    prenom: string;
    nom: string;
    email: string;
    password: string;
    acceptTerms: boolean;
  }) => Promise<{
    ok: boolean;
    email?: string;
    emailSent?: boolean;
    previewVerificationLink?: string;
    previewToken?: string;
    message: string;
  }>;
  verifyCandidateEmailToken: (
    token: string
  ) => Promise<{
    ok: boolean;
    user?: UserAccount;
    message: string;
  }>;
  resendCandidateVerification: (email: string) => Promise<{
    ok: boolean;
    previewVerificationLink?: string;
    previewToken?: string;
    message: string;
  }>;
  signOut: () => void;
  signInAsUser: (userId: string) => void;
  updateCurrentUserProfile: (patch: Partial<UserAccount>) => Promise<void>;
  deleteCurrentUserAccount: () => Promise<void>;
  darkMode: boolean;
  toggleDarkMode: () => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  dict: LocaleDictionary;
  isLocked: boolean;
  setIsLocked: (locked: boolean) => void;
  isCommandOpen: boolean;
  setIsCommandOpen: (open: boolean) => void;
  isTourOpen: boolean;
  setIsTourOpen: (open: boolean) => void;
  selectedStudentIdForDrawer: string | null;
  setSelectedStudentIdForDrawer: (id: string | null) => void;
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
  canAccessModule: (module: ModuleId) => boolean;
  // Moteur de terminologie dynamique et contextuelle
  terminologyContext: TerminologyContext;
  getModuleMeta: (moduleId: ModuleId, overrideRole?: UserRole) => ContextualModuleMeta;
  getGroupLabel: (groupKey: NavGroupKey) => string;
  terms: ContextualVocabulary;
  // Actions métier
  verifyStudentDossier: (studentId: string) => Promise<void>;
  validateStudentPayment: (studentId: string, montantHTG?: number) => Promise<{ ok: boolean; message: string }>;
  saveEnrollment: (params: {
    studentId: string;
    programId: string;
    periodId: string;
    coursObligatoiresIds: string[];
    coursOptionnelsIds: string[];
    creditsInscrits: number;
  }) => Promise<{ ok: boolean; enrollment?: Enrollment; message: string }>;
  updateGradeWithAudit: (params: {
    studentId: string;
    courseId: string;
    periodId: string;
    noteIntra: number;
    noteFinal: number;
    noteReprise?: number | null;
    motif?: string;
  }) => Promise<void>;
  bulkImportGrades: (
    rows: Array<{
      studentId: string;
      courseId: string;
      periodId: string;
      noteIntra: number;
      noteFinal: number;
    }>
  ) => Promise<void>;
  publishPeriodGrades: (periodId: string, statut: 'BROUILLON' | 'VALIDE' | 'PUBLIE') => Promise<void>;
  issueAcademicAct: (params: {
    studentId: string;
    type: ActType;
    periodId: string;
    moyenneGenerale?: number;
    mention?: string;
  }) => Promise<AcademicAct | null>;
  revokeAcademicAct: (actId: string) => Promise<void>;
  updateStudentStatus: (studentId: string, newStatus: StudentStatus, motif: string) => Promise<void>;
  promoteStudentsBulk: (studentIds: string[], newLevel: string) => Promise<void>;
  addMovement: (movement: Omit<AcademicMovement, 'id'>) => Promise<void>;
  processMovement: (movementId: string, statut: 'APPROUVE' | 'REFUSE') => Promise<void>;
  updateEntityConfig: (entityId: EntityCode, patch: Partial<EntityConfig>) => Promise<void>;
  createEntity: (input: {
    code: string;
    sigle: string;
    nomComplet: string;
    systeme: AcademicSystem;
    adresse: string;
    telephone: string;
    email: string;
    doyen: string;
    registraireEntite: string;
    seuilSucces: number;
    seuilRepriseMin: number;
    noteEliminatoire: number;
    creditsRequisNiveau: number;
    maxReprisesParCours: number;
    fraisScolariteAnnuelHTG: number;
    programmeInitialCode?: string;
    programmeInitialNom?: string;
    couleurAccent?: string;
    deviseEntite?: string;
  }) => Promise<{ ok: boolean; entityId?: EntityCode; message: string }>;
  updatePlatformConfig: (patch: Partial<PlatformConfig>) => Promise<boolean>;
  resetPlatformConfig: () => Promise<boolean>;
  togglePeriodFlags: (
    periodId: string,
    patch: Partial<Pick<AcademicPeriod, 'inscriptionOuverte' | 'modificationChoixOuverte' | 'notesPubliees' | 'statut'>>
  ) => Promise<void>;
  addCourse: (course: Omit<Course, 'id'>) => Promise<void>;
  addProgram: (program: Omit<Program, 'id'>) => Promise<void>;
  addExam: (exam: Omit<ExamSchedule, 'id'>) => Promise<void>;
  addTimetableEntry: (entry: Omit<RoomTimetableEntry, 'id'>) => Promise<void>;
  addThesis: (thesis: Omit<ThesisDefense, 'id'>) => Promise<void>;
  assignProfessorToCourse: (courseId: string, professorId: string) => Promise<void>;
  importAdmissionAsStudent: (admissionId: string) => Promise<Student | null>;
  // Module Concours & Admissions UEH (issu d'Admission_UEH)
  upsertAdmissionProfile: (
    profile: AdmissionCandidateProfile
  ) => Promise<{ ok: boolean; profile?: AdmissionCandidateProfile; message: string }>;
  removeAdmissionDocument: (profileId: string, docId: string) => Promise<void>;
  saveAdmissionDraft: (input: {
    candidatId: string;
    entityId: EntityCode;
    optionNom: string;
    anneeAcademique: string;
    horaire: AdmissionShift;
    seq: string;
    till: string;
    dateDepot: string;
  }) => Promise<{ ok: boolean; draft?: AdmissionDraft; message: string }>;
  deleteAdmissionDraft: (draftId: string) => Promise<void>;
  submitAdmissionApplication: (input: {
    candidatId: string;
    entityId: EntityCode;
    optionNom: string;
    anneeAcademique: string;
    horaire: AdmissionShift;
    seq: string;
    till: string;
    dateDepot: string;
    recuPaiementNom?: string;
    recuPaiementDataUrl?: string;
    draftId?: string;
  }) => Promise<{
    ok: boolean;
    application?: AdmissionApplication;
    confirmationEmailSent?: boolean;
    message: string;
  }>;
  deleteAdmissionApplication: (
    applicationId: string
  ) => Promise<{ ok: boolean; message: string }>;
  validateOrRejectAdmission: (
    applicationId: string,
    statut: AdmissionApplicationStatus,
    motifRejet?: string
  ) => Promise<{ ok: boolean; message: string }>;
  assignAdmissionRoom: (
    applicationId: string,
    salleId: string
  ) => Promise<{ ok: boolean; message: string }>;
  createAdmissionRoom: (input: {
    entityId: EntityCode;
    nom: string;
    capacite: number;
    horaire: AdmissionShift;
  }) => Promise<{ ok: boolean; message: string }>;
  deleteAdmissionRoom: (roomId: string) => Promise<{ ok: boolean; message: string }>;
  toggleEntityAdmissionOpen: (
    entityId: EntityCode,
    open: boolean,
    horaires?: AdmissionShift[]
  ) => Promise<{ ok: boolean; message: string }>;
  updateEntityAdmissionOptions: (
    entityId: EntityCode,
    options: string[]
  ) => Promise<{ ok: boolean; message: string }>;
  updateEntityAdmissionCriteria: (
    entityId: EntityCode,
    criteria: {
      quotaPlacesAdmission: number;
      seuilMinimalAdmission: number;
      notePlancherEpreuveAdmission: number;
      quotasOptionsAdmission?: Record<string, number>;
    }
  ) => Promise<{ ok: boolean; message: string }>;
  publishAdmissionRankingList: (
    entityId: EntityCode,
    anneeAcademique: string,
    optionNom?: string
  ) => Promise<{
    ok: boolean;
    message: string;
    publishedCount?: number;
    admittedCount?: number;
    exAequoCount?: number;
    barreAdmission?: number | null;
  }>;
  saveAdmissionResult: (
    applicationId: string,
    epreuves: AdmissionExamSubjectScore[],
    publie: boolean
  ) => Promise<{ ok: boolean; message: string }>;
  immatriculateFromAdmission: (
    applicationId: string
  ) => Promise<{ ok: boolean; student?: Student; message: string }>;
  addManualStudent: (input: {
    nom: string;
    prenom: string;
    sexe: 'M' | 'F';
    nif: string;
    cin: string;
    dateNaissance: string;
    lieuNaissance: string;
    email?: string;
    telephone?: string;
    adresse?: string;
    entityId: EntityCode;
    programId: string;
    niveauActuel: string;
    promotion: string;
    statut: StudentStatus;
    fraisAcquittes: boolean;
    verificationDossierEffectuee: boolean;
    sourceAdmission?: string;
    campagneAdmission?: string;
  }) => Promise<{ ok: boolean; student?: Student; message: string }>;
  addAnnouncement: (ann: Omit<Announcement, 'id' | 'datePublication'>) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  updateUserRolePermissions: (role: UserRole, modules: ModuleId[]) => Promise<void>;
  toggleUserActive: (userId: string) => Promise<void>;
  toggleUserForcePasswordChange: (userId: string) => Promise<void>;
  updateUserEditorialRole: (userId: string, roleEditorial: EditorialRole) => Promise<void>;
  createUser: (user: Omit<UserAccount, 'id' | 'dernierAcces'>) => Promise<void>;
  hydrateInvitationsFromApi: () => Promise<void>;
  inviteUser: (input: {
    email: string;
    role: UserRole;
    entityId?: ScopeEntity;
    nomComplet?: string;
    titrePoste?: string;
    roleEditorial?: EditorialRole;
    expiresInDays?: number;
  }) => Promise<{
    ok: boolean;
    invitation?: UserInvitation;
    activationLink?: string;
    message: string;
  }>;
  bulkInviteUsers: (
    items: Array<{
      email: string;
      role: UserRole;
      entityId?: ScopeEntity;
      nomComplet?: string;
      titrePoste?: string;
      roleEditorial?: EditorialRole;
      expiresInDays?: number;
    }>
  ) => Promise<{
    ok: boolean;
    sentCount: number;
    errorCount: number;
    errors: Array<{ email: string; detail: string }>;
    message: string;
  }>;
  resendUserInvitation: (invitationId: string) => Promise<{
    ok: boolean;
    activationLink?: string;
    message: string;
  }>;
  revokeUserInvitation: (invitationId: string) => Promise<{
    ok: boolean;
    message: string;
  }>;
  // Paiements numériques locaux (MonCash / NatCash)
  processDigitalPayment: (params: {
    studentId: string;
    modePaiement: 'MONCASH' | 'NATCASH';
    numeroTelephone: string;
    montantHTG?: number;
  }) => Promise<{ ok: boolean; referenceBordereau?: string; message: string }>;
  // Devoirs & remises (workflow Google Classroom)
  createAssignment: (input: {
    courseId: string;
    titre: string;
    theme?: string;
    typeTravail?: Assignment['typeTravail'];
    description: string;
    consignes: string;
    dateLimite: string;
    heureLimite?: string;
    baremeMax: number;
    autoriserRemiseTardive?: boolean;
    ressourceNom?: string;
    attachments?: AssignmentFileAttachment[];
    rubric?: AssignmentRubricCriterion[];
  }) => Promise<{ ok: boolean; assignmentId?: string; message: string }>;
  updateAssignment: (input: {
    assignmentId: string;
    titre: string;
    theme?: string;
    typeTravail?: Assignment['typeTravail'];
    description: string;
    consignes: string;
    dateLimite: string;
    heureLimite?: string;
    baremeMax: number;
    autoriserRemiseTardive?: boolean;
    attachments?: AssignmentFileAttachment[];
    rubric?: AssignmentRubricCriterion[];
  }) => Promise<{ ok: boolean; message: string }>;
  submitAssignment: (input: {
    assignmentId: string;
    studentId: string;
    contenuReponse: string;
    fichierNom?: string;
    files?: AssignmentFileAttachment[];
  }) => Promise<{ ok: boolean; message: string }>;
  unsubmitAssignment: (assignmentId: string, studentId: string) => Promise<{ ok: boolean; message: string }>;
  gradeAssignmentSubmission: (input: {
    submissionId: string;
    note: number;
    commentaireProf: string;
    rubricScores?: Record<string, number>;
    returnToStudent?: boolean;
  }) => Promise<{ ok: boolean; message: string }>;
  returnAssignmentGradesBulk: (
    assignmentId: string,
    submissionIds?: string[]
  ) => Promise<{ ok: boolean; count: number; message: string }>;
  addAssignmentComment: (input: {
    assignmentId: string;
    scope: 'CLASSE' | 'PRIVE';
    studentId?: string;
    contenu: string;
  }) => Promise<{ ok: boolean; message: string }>;
  toggleAssignmentStatus: (assignmentId: string) => Promise<void>;
  // Bibliothèque & emprunts
  addLibraryResource: (input: Omit<LibraryResource, 'id' | 'exemplairesDisponibles'>) => Promise<{ ok: boolean; message: string }>;
  borrowLibraryResource: (resourceId: string, studentId: string) => Promise<{ ok: boolean; message: string }>;
  returnBookLoan: (loanId: string) => Promise<void>;
  // Articles & commentaires (système éditorial)
  createAcademicArticle: (input: {
    entityId: EntityCode;
    titre: string;
    categorie: AcademicArticle['categorie'];
    resume: string;
    contenu: string;
    statut: 'BROUILLON' | 'PUBLIE';
  }) => Promise<{ ok: boolean; message: string }>;
  toggleArticleStatus: (articleId: string) => Promise<void>;
  addArticleComment: (articleId: string, contenu: string) => Promise<{ ok: boolean; message: string }>;
  // Imports en masse Excel
  bulkImportStudents: (rows: ParsedStudentImportRow[]) => Promise<{ added: number; skipped: number; message: string }>;
  bulkImportCourses: (rows: ParsedCourseImportRow[]) => Promise<{ added: number; skipped: number; message: string }>;
  bulkImportTimetables: (rows: ParsedTimetableImportRow[]) => Promise<{ added: number; skipped: number; message: string }>;
  logAudit: (entry: Omit<AuditLog, 'id' | 'horodatage'>) => void;
  resetDemoData: () => void;
}

const GP7Context = createContext<GP7ContextValue | null>(null);

function reconcileAdmissionProfilesWithUsers(
  profiles: AdmissionCandidateProfile[],
  users: UserAccount[]
): AdmissionCandidateProfile[] {
  if (!Array.isArray(profiles) || profiles.length === 0) return profiles || [];
  const candidateAndStudentUsers = (users || []).filter(
    (u) => u.role === 'CANDIDAT' || u.role === 'ETUDIANT'
  );
  // Prioriser les comptes CANDIDAT si un même courriel/nom existe en étudiant et candidat
  const orderedUsers = [
    ...candidateAndStudentUsers.filter((u) => u.role === 'CANDIDAT'),
    ...candidateAndStudentUsers.filter((u) => u.role === 'ETUDIANT'),
  ];

  return profiles.map((p) => {
    const cleanEmail = (p.email || '').trim().toLowerCase();
    let changed = cleanEmail !== (p.email || '');
    let nextUserId = p.userId;
    let nextEmail = cleanEmail;

    if (!nextUserId) {
      const matched = orderedUsers.find((u) =>
        doesAdmissionProfileMatchUser({ ...p, email: cleanEmail }, u)
      );
      if (matched) {
        nextUserId = matched.id;
        changed = true;
        if (!nextEmail && matched.email) {
          nextEmail = matched.email.trim().toLowerCase();
        }
      }
    }

    if (!changed) return p;
    return {
      ...p,
      email: nextEmail,
      userId: nextUserId,
    };
  });
}

function stripLargeDataUrl(value?: string): string | undefined {
  if (!value) return value;
  return value.length > 4096 ? undefined : value;
}

function compactDatabaseForStorage(state: InitialDatabaseState): InitialDatabaseState {
  return {
    ...state,
    admissionProfiles: (state.admissionProfiles || []).map((p) => ({
      ...p,
      documents: (p.documents || []).map((d) => ({
        ...d,
        dataUrl: stripLargeDataUrl(d.dataUrl),
      })),
    })),
    admissionApplications: (state.admissionApplications || []).map((a) => ({
      ...a,
      recuPaiementDataUrl: stripLargeDataUrl(a.recuPaiementDataUrl),
    })),
    assignments: (state.assignments || []).map((asg) => ({
      ...asg,
      attachments: asg.attachments?.map((att) => ({
        ...att,
        dataUrl: stripLargeDataUrl(att.dataUrl),
      })),
    })),
    assignmentSubmissions: (state.assignmentSubmissions || []).map((sub) => ({
      ...sub,
      files: sub.files?.map((f) => ({
        ...f,
        dataUrl: stripLargeDataUrl(f.dataUrl),
      })),
    })),
    users: (state.users || []).map((u) => ({
      ...u,
      photoDataUrl: stripLargeDataUrl(u.photoDataUrl),
    })),
  };
}

export const GP7Provider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [db, setDb] = useState<InitialDatabaseState>(() => {
    if (IS_BACKEND_API_MODE) {
      return createEmptyBackendState();
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as InitialDatabaseState;
        const isFirstExpansionMigration = !Array.isArray(parsed.assignments);
        if (parsed.rolePermissions) {
          (Object.keys(parsed.rolePermissions) as UserRole[]).forEach((r) => {
            const list = parsed.rolePermissions[r] || [];
            if (r !== 'CANDIDAT' && !list.includes('profile')) {
              parsed.rolePermissions[r] = [...list, 'profile'];
            }
            if (isFirstExpansionMigration) {
              const defaultsForRole = DEFAULT_ROLE_PERMISSIONS[r] || [];
              (['assignments', 'library', 'articles', 'printable_sheets'] as ModuleId[]).forEach(
                (mod) => {
                  if (
                    defaultsForRole.includes(mod) &&
                    !parsed.rolePermissions[r].includes(mod)
                  ) {
                    parsed.rolePermissions[r] = [...parsed.rolePermissions[r], mod];
                  }
                }
              );
            }
          });
          if (!parsed.rolePermissions.CANDIDAT) {
            parsed.rolePermissions.CANDIDAT = [...DEFAULT_ROLE_PERMISSIONS.CANDIDAT];
          }
          if (
            parsed.rolePermissions.DOYEN &&
            !parsed.rolePermissions.DOYEN.includes('constants')
          ) {
            parsed.rolePermissions.DOYEN = [
              ...parsed.rolePermissions.DOYEN,
              'constants',
            ];
          }
          if (
            parsed.rolePermissions.ADMIN &&
            !parsed.rolePermissions.ADMIN.includes('platform_config')
          ) {
            parsed.rolePermissions.ADMIN = [
              ...parsed.rolePermissions.ADMIN,
              'platform_config',
            ];
          }
          (['REGISTRAIRE_CENTRAL', 'DOYEN', 'SECRETARIAT', 'PROFESSEUR', 'ETUDIANT', 'CANDIDAT', 'AUDITEUR'] as UserRole[]).forEach(
            (r) => {
              if (parsed.rolePermissions[r]?.includes('platform_config')) {
                parsed.rolePermissions[r] = parsed.rolePermissions[r].filter(
                  (m) => m !== 'platform_config'
                );
              }
            }
          );
        }
        if (!parsed.users?.some((u) => u.role === 'CANDIDAT')) {
          const candDemo = createSeedData().users.find((u) => u.role === 'CANDIDAT');
          if (candDemo) parsed.users = [...(parsed.users || []), candDemo];
        }
        if (isFirstExpansionMigration) {
          const fallbackSeed = createSeedData();
          parsed.assignments = fallbackSeed.assignments;
          parsed.assignmentSubmissions = fallbackSeed.assignmentSubmissions;
          parsed.libraryResources = fallbackSeed.libraryResources;
          parsed.bookLoans = fallbackSeed.bookLoans;
          parsed.academicArticles = fallbackSeed.academicArticles;
          parsed.articleComments = fallbackSeed.articleComments;
          if (!parsed.users?.some((u) => u.id === 'USR-INVITE-PROF')) {
            const invite = fallbackSeed.users.find((u) => u.id === 'USR-INVITE-PROF');
            if (invite) parsed.users = [...(parsed.users || []), invite];
          }
        }
        const isFirstAdmissionMigration = !Array.isArray(parsed.admissionApplications);
        if (isFirstAdmissionMigration) {
          const admSeed = createAdmissionSeedData({
            entities: Object.keys(parsed.entityConfigs || DEFAULT_ENTITY_CONFIGS),
            firstFamvStudent: (parsed.students || []).find((s) => s.entityId === 'FAMV'),
            programs: parsed.programs || [],
          });
          parsed.admissionProfiles = admSeed.admissionProfiles;
          parsed.admissionApplications = admSeed.admissionApplications;
          parsed.admissionDrafts = admSeed.admissionDrafts;
          parsed.admissionRooms = admSeed.admissionRooms;
          parsed.admissionAuditLogs = admSeed.admissionAuditLogs;
          if (parsed.rolePermissions) {
            (Object.keys(parsed.rolePermissions) as UserRole[]).forEach((r) => {
              const defaultsForRole = DEFAULT_ROLE_PERMISSIONS[r] || [];
              if (
                defaultsForRole.includes('admissions') &&
                !parsed.rolePermissions[r].includes('admissions')
              ) {
                parsed.rolePermissions[r] = [...parsed.rolePermissions[r], 'admissions'];
              }
            });
          }
        }
        parsed.users = (parsed.users || []).map((u) => ({
          ...u,
          roleEditorial:
            u.roleEditorial ||
            (u.role === 'ADMIN' || u.role === 'REGISTRAIRE_CENTRAL' || u.role === 'DOYEN'
              ? 'EDITEUR'
              : u.role === 'PROFESSEUR'
                ? 'AUTEUR'
                : 'LECTEUR'),
        }));
        parsed.platformConfig = {
          ...DEFAULT_PLATFORM_CONFIG,
          ...(parsed.platformConfig || {}),
        };
        if (parsed.entityConfigs) {
          Object.keys(parsed.entityConfigs).forEach((code) => {
            const baseDefault = DEFAULT_ENTITY_CONFIGS[code] || {};
            parsed.entityConfigs[code] = {
              ...baseDefault,
              ...parsed.entityConfigs[code],
              inscriptionAdmissionOuverte:
                parsed.entityConfigs[code].inscriptionAdmissionOuverte ?? true,
              horairesAdmission: parsed.entityConfigs[code].horairesAdmission || ['AM', 'PM'],
              quotaPlacesAdmission:
                Number(parsed.entityConfigs[code].quotaPlacesAdmission) ||
                baseDefault.quotaPlacesAdmission ||
                60,
              seuilMinimalAdmission:
                parsed.entityConfigs[code].seuilMinimalAdmission ??
                baseDefault.seuilMinimalAdmission ??
                0,
              notePlancherEpreuveAdmission:
                parsed.entityConfigs[code].notePlancherEpreuveAdmission ??
                baseDefault.notePlancherEpreuveAdmission ??
                0,
            };
          });
        }
        parsed.invitations = Array.isArray(parsed.invitations)
          ? parsed.invitations
          : [];
        const entityConfigsForDeans = parsed.entityConfigs || DEFAULT_ENTITY_CONFIGS;
        Object.values(entityConfigsForDeans).forEach((cfg) => {
          if (!cfg || !cfg.id || cfg.id === 'DREG' || cfg.id === 'AUCUNE') return;
          const hasDean = parsed.users.some(
            (u) => u.role === 'DOYEN' && u.entityId === cfg.id
          );
          if (!hasDean) {
            const candidateDean = buildDefaultDeanForEntity(cfg);
            const emailTaken = parsed.users.some(
              (u) => u.email.toLowerCase() === candidateDean.email.toLowerCase()
            );
            if (!emailTaken) {
              parsed.users.push(candidateDean);
            }
          }
        });
        parsed.admissionProfiles = reconcileAdmissionProfilesWithUsers(
          parsed.admissionProfiles || [],
          parsed.users || []
        );
        return parsed;
      }
    } catch {
      // Ignorer erreur stockage et recréer les données de démonstration
    }
    return createSeedData();
  });

  const initialAuth = useMemo(() => {
    if (IS_BACKEND_API_MODE) {
      return {
        authenticated: false,
        userId: '',
        role: 'ETUDIANT' as UserRole,
        remember: false,
      };
    }
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          authenticated?: boolean;
          userId?: string;
          role?: UserRole;
          remember?: boolean;
        };
        if (parsed.authenticated && parsed.userId) {
          return {
            authenticated: true,
            userId: parsed.userId,
            role: parsed.role || ('ADMIN' as UserRole),
            remember: Boolean(parsed.remember),
          };
        }
      }
    } catch {
      // Ignorer erreur stockage auth
    }
    return {
      authenticated: false,
      userId: 'USR-ADMIN',
      role: 'ADMIN' as UserRole,
      remember: false,
    };
  }, []);

  const initialScope = useMemo<ScopeEntity>(() => {
    const matched = db.users.find((u) => u.id === initialAuth.userId);
    if (matched) return matched.entityId;
    if (
      initialAuth.role === 'ADMIN' ||
      initialAuth.role === 'REGISTRAIRE_CENTRAL' ||
      initialAuth.role === 'AUDITEUR'
    ) {
      return 'DREG';
    }
    return 'FAMV';
  }, [db.users, initialAuth.userId, initialAuth.role]);

  const [activeScope, setActiveScopeState] = useState<ScopeEntity>(initialScope);
  const setActiveScope = (scope: ScopeEntity) => {
    setActiveScopeState(scope);
    try {
      sessionStorage.setItem(ACTIVE_SCOPE_KEY, scope);
    } catch {
      // Ignorer
    }
  };
  const [activePeriodCode, setActivePeriodCode] = useState<string>(
    () => db.platformConfig?.anneeAcademiqueActive || '2025-2026'
  );
  const [activeModule, setActiveModuleState] = useState<ModuleId>(() => {
    try {
      const savedMod = sessionStorage.getItem(ACTIVE_MODULE_KEY) as ModuleId | null;
      if (savedMod) return savedMod;
    } catch {
      // Ignorer
    }
    return initialAuth.role === 'CANDIDAT' ? 'candidat_intro' : 'dashboard';
  });
  const [recentModules, setRecentModules] = useState<ModuleId[]>(() => [
    initialAuth.role === 'CANDIDAT' ? 'candidat_intro' : 'dashboard',
  ]);
  const [activeRole, setActiveRole] = useState<UserRole>(initialAuth.role);
  const [activeUserId, setActiveUserId] = useState<string>(initialAuth.userId);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(
    initialAuth.authenticated
  );
  const [isAuthBootstrapping, setIsAuthBootstrapping] = useState<boolean>(
    IS_BACKEND_API_MODE
  );
  const [publicSampleActs, setPublicSampleActs] = useState<PublicSampleAct[]>([]);
  const [publicOverviewStats, setPublicOverviewStats] = useState<{
    students: number;
    courses: number;
    acts: number;
    entities: number;
    passRate: number;
  } | null>(null);
  const [publicView, setPublicView] = useState<PublicView>(() => {
    if (!initialAuth.authenticated) return 'landing';
    try {
      if (sessionStorage.getItem(TAB_SESSION_KEY) === '1') {
        return 'app';
      }
    } catch {
      // Ignorer
    }
    return 'landing';
  });
  const [isSignedOut, setIsSignedOut] = useState<boolean>(
    !initialAuth.authenticated
  );
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'FR' || saved === 'EN' || saved === 'HT' || saved === 'ES') {
        return saved;
      }
    } catch {
      // Ignorer
    }
    return 'FR';
  });
  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // Ignorer
    }
  };
  const dict = useMemo(() => getDictionary(language), [language]);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [isCommandOpen, setIsCommandOpen] = useState<boolean>(false);
  const [isTourOpen, setIsTourOpen] = useState<boolean>(false);
  const [selectedStudentIdForDrawer, setSelectedStudentIdForDrawer] = useState<
    string | null
  >(null);
  const [activeInviteToken, setActiveInviteToken] = useState<string | null>(() =>
    extractInviteTokenFromLocation()
  );
  const [activeEmailVerifyToken, setActiveEmailVerifyToken] = useState<string | null>(() =>
    extractEmailVerifyTokenFromLocation()
  );
  const [loginInitialMode, setLoginInitialMode] = useState<'login' | 'register'>('login');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const onPopState = () => {
      setActiveInviteToken(extractInviteTokenFromLocation());
      setActiveEmailVerifyToken(extractEmailVerifyTokenFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (IS_BACKEND_API_MODE) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Quota localStorage dépassé si des fichiers volumineux sont attachés :
      // sauvegarder une version compactée (sans les aperçus base64 lourds) pour ne jamais perdre les dossiers ni les inscriptions.
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(compactDatabaseForStorage(db))
        );
      } catch {
        setToasts((prev) => {
          if (prev.some((t) => t.titre === 'Espace de stockage saturé')) return prev;
          return [
            ...prev.slice(-2),
            {
              id: `TST-QUOTA-${Date.now()}`,
              titre: 'Espace de stockage saturé',
              message:
                'Certains fichiers volumineux dépassent le quota du navigateur. Privilégiez des fichiers plus légers (< 2 Mo).',
              type: 'ALERTE',
            },
          ];
        });
      }
    }
  }, [db]);

  const hydrateAdmissionsFromApi = async () => {
    if (!IS_BACKEND_API_MODE || !hasAuthToken()) return;
    try {
      const remote = await fetchAllAdmissionData();
      setDb((prev) => {
        const nextConfigs = { ...prev.entityConfigs };
        Object.entries(remote.entityAdmissionSettings || {}).forEach(([code, s]) => {
          if (nextConfigs[code]) {
            nextConfigs[code] = {
              ...nextConfigs[code],
              inscriptionAdmissionOuverte: s.inscriptionAdmissionOuverte,
              horairesAdmission: s.horairesAdmission,
              optionsAdmission: s.optionsAdmission,
              quotaPlacesAdmission: s.quotaPlacesAdmission,
              seuilMinimalAdmission: s.seuilMinimalAdmission,
              notePlancherEpreuveAdmission: s.notePlancherEpreuveAdmission,
              quotasOptionsAdmission: s.quotasOptionsAdmission,
            };
          }
        });
        return {
          ...prev,
          entityConfigs: nextConfigs,
          admissionProfiles: remote.profiles,
          admissionApplications: remote.applications,
          admissionRooms: remote.rooms,
          admissionDrafts: remote.drafts,
          admissionAuditLogs: remote.auditLogs,
        };
      });
    } catch (err) {
      pushToast({
        titre: 'Synchronisation API Admissions',
        message: err instanceof Error ? err.message : 'Erreur de chargement depuis Django.',
        type: 'ALERTE',
      });
    }
  };

  const hydrateInvitationsFromApi = async () => {
    if (!IS_BACKEND_API_MODE || !hasAuthToken()) return;
    try {
      const list = await fetchInvitationsViaApi();
      setDb((prev) => ({
        ...prev,
        invitations: list.map((item) => mapApiInvitation(item)),
      }));
    } catch {
      // Les profils sans droit d'invitation (étudiant, professeur, auditeur) ignorent silencieusement
    }
  };

  const hydrateAllFromApi = async (focusUserId?: string) => {
    if (!IS_BACKEND_API_MODE || !hasAuthToken()) return;
    try {
      const [backend, remoteAdm, rawInvites] = await Promise.all([
        fetchFullGp7BackendState(),
        fetchAllAdmissionData(),
        fetchInvitationsViaApi().catch(() => []),
      ]);
      const targetUid = focusUserId || activeUserId;
      setDb((prev) => {
        const nextEntityConfigs: Record<string, EntityConfig> =
          backend.entities.length > 0 ? {} : { ...prev.entityConfigs };
        backend.entities.forEach((ent) => {
          nextEntityConfigs[ent.id] = {
            ...(prev.entityConfigs[ent.id] || {}),
            ...ent,
          };
        });
        Object.entries(remoteAdm.entityAdmissionSettings || {}).forEach(([code, s]) => {
          if (nextEntityConfigs[code]) {
            nextEntityConfigs[code] = {
              ...nextEntityConfigs[code],
              inscriptionAdmissionOuverte: s.inscriptionAdmissionOuverte,
              horairesAdmission: s.horairesAdmission,
              optionsAdmission: s.optionsAdmission,
              quotaPlacesAdmission: s.quotaPlacesAdmission,
              seuilMinimalAdmission: s.seuilMinimalAdmission,
              notePlancherEpreuveAdmission: s.notePlancherEpreuveAdmission,
              quotasOptionsAdmission: s.quotasOptionsAdmission,
            };
          }
        });
        const existingTarget = prev.users.find((u) => u.id === targetUid);
        const mergedUsers =
          backend.users.length > 0
            ? backend.users.some((u) => u.id === targetUid)
              ? backend.users.map((u) =>
                  u.id === targetUid
                    ? { ...u, pinCode: u.pinCode || existingTarget?.pinCode }
                    : u
                )
              : [
                  ...prev.users.filter((u) => u.id === targetUid),
                  ...backend.users,
                ]
            : prev.users;
        return {
          ...prev,
          platformConfig: backend.platformConfig
            ? { ...prev.platformConfig, ...backend.platformConfig }
            : prev.platformConfig,
          entityConfigs: nextEntityConfigs,
          users: mergedUsers,
          rolePermissions: {
            ...DEFAULT_ROLE_PERMISSIONS,
            ...prev.rolePermissions,
            ...(backend.rolePermissions || {}),
          },
          programs: backend.programs,
          professors: backend.professors,
          periods: backend.periods,
          courses: backend.courses,
          exams: backend.exams,
          timetables: backend.timetables,
          students: backend.students,
          enrollments: backend.enrollments,
          movements: backend.movements,
          admissions: backend.admissions,
          grades: backend.grades,
          theses: backend.theses,
          acts: backend.acts,
          payments: backend.payments,
          assignments: backend.assignments,
          assignmentSubmissions: backend.submissions,
          libraryResources: backend.library,
          bookLoans: backend.loans,
          academicArticles: backend.articles,
          articleComments: backend.articleComments,
          auditLogs: backend.auditLogs,
          announcements: backend.announcements,
          notifications: backend.notifications,
          admissionProfiles: remoteAdm.profiles,
          admissionApplications: remoteAdm.applications,
          admissionRooms: remoteAdm.rooms,
          admissionDrafts: remoteAdm.drafts,
          admissionAuditLogs: remoteAdm.auditLogs,
          invitations: rawInvites.map((item) => mapApiInvitation(item)),
        };
      });
      if (backend.platformConfig?.anneeAcademiqueActive) {
        setActivePeriodCode(backend.platformConfig.anneeAcademiqueActive);
      }
    } catch (err) {
      pushToast({
        titre: 'Synchronisation API GP7',
        message: err instanceof Error ? err.message : 'Erreur de chargement depuis Django.',
        type: 'ALERTE',
      });
    }
  };

  useEffect(() => {
    if (!IS_BACKEND_API_MODE) {
      setIsAuthBootstrapping(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const [overviewRes, sessionRes] = await Promise.all([
          fetchPublicOverviewViaApi().catch(() => null),
          restoreSessionViaApi().catch(() => null),
        ]);

        if (cancelled) return;

        if (overviewRes) {
          setPublicSampleActs(overviewRes.sampleActs || []);
          setPublicOverviewStats(overviewRes.stats || null);
          setDb((prev) => {
            const nextEntities: Record<string, EntityConfig> =
              overviewRes.entities?.length > 0 ? {} : { ...prev.entityConfigs };
            (overviewRes.entities || []).forEach((raw) => {
              const mapped = mapDrfEntity(raw as unknown as Parameters<typeof mapDrfEntity>[0]);
              nextEntities[mapped.id] = {
                ...(prev.entityConfigs[mapped.id] || {}),
                ...mapped,
              };
            });
            return {
              ...prev,
              platformConfig: overviewRes.platformConfig
                ? {
                    ...prev.platformConfig,
                    ...overviewRes.platformConfig,
                    logoPlateformeDataUrl:
                      overviewRes.platformConfig.logoPlateformeDataUrl ||
                      prev.platformConfig.logoPlateformeDataUrl,
                  }
                : prev.platformConfig,
              entityConfigs: nextEntities,
              programs: overviewRes.programs?.length
                ? overviewRes.programs.map((p) => ({
                    id: p.id,
                    entityId: p.entityId as EntityCode,
                    departement: p.departement,
                    code: p.code,
                    nom: p.nom,
                    type: p.type,
                    niveau: p.niveau,
                    dureeAnnees: p.dureeAnnees,
                    creditsTotalRequis: p.creditsTotalRequis,
                    actif: p.actif,
                  }))
                : prev.programs,
              periods: overviewRes.periods?.length
                ? overviewRes.periods.map((per) => ({
                    id: per.id,
                    entityId: per.entityId as EntityCode,
                    anneeAcademique: per.anneeAcademique,
                    code: per.code,
                    nom: per.nom,
                    type: per.type,
                    dateDebut: per.dateDebut,
                    dateFin: per.dateFin,
                    inscriptionOuverte: per.inscriptionOuverte,
                    modificationChoixOuverte: per.modificationChoixOuverte,
                    notesPubliees: per.notesPubliees,
                    statut: per.statut,
                  }))
                : prev.periods,
              announcements: (overviewRes.announcements || []).map((a) => ({
                id: a.id,
                titre: a.titre,
                contenu: a.contenu,
                entityId: a.entityId as ScopeEntity,
                destinataires: a.destinataires as Announcement['destinataires'],
                datePublication: a.datePublication,
                auteur: a.auteur,
                priorite: a.priorite as Announcement['priorite'],
              })),
              academicArticles: (overviewRes.articles || []).map((art) => ({
                id: art.id,
                entityId: art.entityId as EntityCode,
                titre: art.titre,
                categorie: art.categorie as AcademicArticle['categorie'],
                resume: art.resume,
                contenu: art.contenu,
                auteurId: '',
                auteurNom: art.auteurNom,
                datePublication: art.datePublication,
                statut: 'PUBLIE' as const,
                vues: art.vues || 0,
              })),
            };
          });
          if (overviewRes.platformConfig?.anneeAcademiqueActive) {
            setActivePeriodCode(overviewRes.platformConfig.anneeAcademiqueActive);
          }
        }

        if (sessionRes?.access && sessionRes.user) {
          const mappedUser = mapApiUserToAccount(sessionRes.user);
          let savedTab: string | null = null;
          let savedModule: ModuleId | null = null;
          let savedScope: ScopeEntity | null = null;
          try {
            savedTab = sessionStorage.getItem(TAB_SESSION_KEY);
            savedModule = sessionStorage.getItem(ACTIVE_MODULE_KEY) as ModuleId | null;
            savedScope = sessionStorage.getItem(ACTIVE_SCOPE_KEY) as ScopeEntity | null;
            if (savedTab !== 'landing') {
              sessionStorage.setItem(TAB_SESSION_KEY, '1');
            }
          } catch {
            // Ignorer
          }

          const defaultMod: ModuleId =
            mappedUser.role === 'CANDIDAT' ? 'candidat_intro' : 'dashboard';
          const restoredModule: ModuleId = savedModule || defaultMod;
          const defaultScope: ScopeEntity =
            mappedUser.role === 'CANDIDAT'
              ? mappedUser.entityId || 'AUCUNE'
              : mappedUser.entityId !== 'DREG'
                ? mappedUser.entityId
                : 'DREG';
          const restoredScope: ScopeEntity =
            mappedUser.entityId === 'DREG' && savedScope ? savedScope : defaultScope;

          setActiveUserId(mappedUser.id);
          setActiveRole(mappedUser.role);
          setActiveScopeState(restoredScope);
          setActiveModuleState(restoredModule);
          setIsAuthenticated(true);
          setIsSignedOut(false);
          setIsLocked(false);
          setPublicView(savedTab === 'landing' ? 'landing' : 'app');
          setDb((prev) => ({
            ...prev,
            users: [mappedUser, ...prev.users.filter((u) => u.id !== mappedUser.id)],
          }));
          await hydrateAllFromApi(mappedUser.id);
        }
      } finally {
        if (!cancelled) {
          setIsAuthBootstrapping(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const customLogo = db.platformConfig?.logoPlateformeDataUrl?.trim();
    const hasCustomLogo = Boolean(
      customLogo &&
        (customLogo.startsWith('data:image/') ||
          customLogo.startsWith('https://') ||
          customLogo.startsWith('http://') ||
          customLogo.startsWith('/'))
    );
    const nextHref = hasCustomLogo && customLogo ? customLogo : '/favicon.svg';

    let nextType = '';
    if (nextHref.startsWith('data:image/')) {
      const semiIdx = nextHref.indexOf(';');
      if (semiIdx > 5) {
        nextType = nextHref.slice(5, semiIdx).toLowerCase();
      }
    } else if (/\.svg(\?.*)?$/i.test(nextHref)) {
      nextType = 'image/svg+xml';
    } else if (/\.png(\?.*)?$/i.test(nextHref)) {
      nextType = 'image/png';
    } else if (/\.jpe?g(\?.*)?$/i.test(nextHref)) {
      nextType = 'image/jpeg';
    } else if (/\.webp(\?.*)?$/i.test(nextHref)) {
      nextType = 'image/webp';
    } else if (/\.ico(\?.*)?$/i.test(nextHref)) {
      nextType = 'image/x-icon';
    }

    const head = document.head;
    head
      .querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]')
      .forEach((node) => node.parentNode?.removeChild(node));

    (['icon', 'shortcut icon'] as const).forEach((rel) => {
      const link = document.createElement('link');
      link.rel = rel;
      if (nextType) {
        link.type = nextType;
      }
      link.href = nextHref;
      head.appendChild(link);
    });
  }, [db.platformConfig?.logoPlateformeDataUrl]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    const opt = LANGUAGE_OPTIONS.find((l) => l.code === language);
    document.documentElement.lang = opt?.htmlLang || 'fr';
  }, [language]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const currentUser = useMemo<UserAccount>(() => {
    const byId = db.users.find((u) => u.id === activeUserId);
    if (byId) return byId;
    const byRole = db.users.find((u) => u.role === activeRole);
    if (byRole) return byRole;
    if (db.users[0]) return db.users[0];
    return {
      id: 'USR-SESSION-CLOSED',
      nomComplet: 'Session fermée',
      email: 'session@ueh.edu.ht',
      role: activeRole,
      entityId: 'DREG',
      actif: false,
      doubleFacteurActive: false,
      dernierAcces: '—',
      pinCode: '2025',
    };
  }, [db.users, activeUserId, activeRole]);

  const pushToast = (toast: Omit<ToastItem, 'id'>) => {
    const id = `TST-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const setActiveModule = (mod: ModuleId) => {
    setActiveModuleState(mod);
    try {
      sessionStorage.setItem(ACTIVE_MODULE_KEY, mod);
    } catch {
      // Ignorer
    }
    setRecentModules((prev) =>
      [mod, ...prev.filter((m) => m !== mod)].slice(0, 3)
    );
  };

  const canAccessModule = (module: ModuleId): boolean => {
    const allowed = db.rolePermissions[activeRole] || [];
    return allowed.includes(module);
  };

  const switchRole = (role: UserRole) => {
    setActiveRole(role);
    setIsSignedOut(false);
    setIsLocked(false);
    const matchedUser =
      db.users.find((u) => u.role === role && u.actif) ||
      db.users.find((u) => u.role === role);
    if (matchedUser) {
      setActiveUserId(matchedUser.id);
      if (role === 'CANDIDAT') {
        setActiveScope(matchedUser.entityId || 'AUCUNE');
      } else if (matchedUser.entityId !== 'DREG') {
        setActiveScope(matchedUser.entityId);
      } else {
        setActiveScope('DREG');
      }
    } else if (role === 'CANDIDAT') {
      setActiveScope('AUCUNE');
    }
    const allowed =
      db.rolePermissions[role] ||
      (role === 'CANDIDAT' ? ['candidat_intro'] : ['dashboard']);
    if (!allowed.includes(activeModule)) {
      setActiveModule(role === 'CANDIDAT' ? 'candidat_intro' : 'dashboard');
    }
    pushToast({
      titre: `Profil actif : ${matchedUser?.nomComplet || role}`,
      message: 'Les menus, données visibles et droits d’action ont été adaptés.',
      type: 'INFO',
    });
  };

  const persistAuthSession = (
    authenticated: boolean,
    userId: string,
    role: UserRole,
    remember: boolean
  ) => {
    try {
      if (authenticated) {
        sessionStorage.setItem(TAB_SESSION_KEY, '1');
      } else {
        sessionStorage.removeItem(TAB_SESSION_KEY);
        sessionStorage.removeItem(ACTIVE_MODULE_KEY);
        sessionStorage.removeItem(ACTIVE_SCOPE_KEY);
      }
      if (IS_BACKEND_API_MODE) return;
      if (authenticated && remember) {
        localStorage.setItem(
          AUTH_STORAGE_KEY,
          JSON.stringify({ authenticated: true, userId, role, remember: true })
        );
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignorer erreurs de stockage navigateur
    }
  };

  const finalizeSessionForUser = (
    user: UserAccount,
    remember: boolean,
    initialModule: ModuleId = 'dashboard'
  ) => {
    const resolvedModule: ModuleId =
      user.role === 'CANDIDAT' && initialModule === 'dashboard'
        ? 'candidat_intro'
        : initialModule;
    setActiveUserId(user.id);
    setActiveRole(user.role);
    const resolvedScope: ScopeEntity =
      user.role === 'CANDIDAT'
        ? user.entityId || 'AUCUNE'
        : user.entityId !== 'DREG'
          ? user.entityId
          : 'DREG';
    setActiveScope(resolvedScope);
    setActiveModule(resolvedModule);
    setIsAuthenticated(true);
    setIsSignedOut(false);
    setIsLocked(false);
    setPublicView('app');
    persistAuthSession(true, user.id, user.role, remember);
    setDb((prev) => {
      const updatedUsers = prev.users.map((u) =>
        u.id === user.id ? { ...u, dernierAcces: nowStamp().slice(0, 16) } : u
      );
      return {
        ...prev,
        users: updatedUsers,
        admissionProfiles: reconcileAdmissionProfilesWithUsers(
          prev.admissionProfiles,
          updatedUsers
        ),
        auditLogs: IS_BACKEND_API_MODE
          ? prev.auditLogs
          : [
              {
                id: `AUD-${Date.now()}`,
                horodatage: nowStamp(),
                utilisateur: user.nomComplet,
                role: user.role,
                entityId: user.entityId,
                module: 'profile',
                action: 'Ouverture de session GP7 Web',
                cible: user.email,
                niveau: 'INFO',
              },
              ...prev.auditLogs,
            ],
      };
    });
    pushToast({
      titre: `Bienvenue, ${user.nomComplet}`,
      message: 'Session ouverte avec succès.',
      type: 'SUCCES',
    });
  };

  const openPublicLanding = () => {
    try {
      sessionStorage.setItem(TAB_SESSION_KEY, 'landing');
    } catch {
      // Ignorer
    }
    setPublicView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openLoginScreen = (mode: 'login' | 'register' = 'login') => {
    setLoginInitialMode(mode);
    setPublicView('login');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const enterWorkspace = () => {
    if (isAuthenticated) {
      try {
        sessionStorage.setItem(TAB_SESSION_KEY, '1');
      } catch {
        // Ignorer
      }
      setPublicView('app');
    } else {
      setLoginInitialMode('login');
      setPublicView('login');
    }
  };

  const authenticateCredentials: GP7ContextValue['authenticateCredentials'] = async ({
    identifier,
    password,
    remember,
  }) => {
    const cleanId = identifier.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanId) {
      return {
        ok: false,
        message: 'Veuillez saisir votre identifiant (code étudiant, NIF, CIN ou courriel).',
      };
    }
    if (!cleanPass) {
      return {
        ok: false,
        message: 'Veuillez saisir votre mot de passe.',
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const res = await loginViaApi(identifier.trim(), cleanPass, remember);
        if (!res.user) {
          return { ok: false, message: 'Réponse d’authentification invalide.' };
        }
        const mappedUser = mapApiUserToAccount(res.user);
        setDb((prev) => ({
          ...prev,
          users: [mappedUser, ...prev.users.filter((u) => u.id !== mappedUser.id)],
        }));
        if (res.requiresPasswordChange) {
          return { ok: true, requiresPasswordChange: true, user: mappedUser };
        }
        if (res.requires2FA) {
          return { ok: true, requires2FA: true, user: mappedUser };
        }
        finalizeSessionForUser(mappedUser, remember);
        void hydrateAllFromApi(mappedUser.id);
        return { ok: true, requires2FA: false, user: mappedUser };
      } catch (err) {
        if (err instanceof ApiRequestError && err.payload?.needs_email_verification) {
          return {
            ok: false,
            needsEmailVerification: true,
            unverifiedEmail:
              typeof err.payload.email === 'string' ? err.payload.email : identifier.trim(),
            message: err.message,
          };
        }
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Échec de connexion au serveur Django.',
        };
      }
    }

    // Rechercher d'abord dans les comptes utilisateurs directs (courriel ou identifiant)
    let matchedUser = db.users.find(
      (u) =>
        u.email.toLowerCase() === cleanId ||
        u.id.toLowerCase() === cleanId
    );

    // Sinon rechercher via un dossier étudiant (code étudiant, NIF, CIN ou courriel)
    if (!matchedUser) {
      const matchedStudent = db.students.find(
        (s) =>
          s.codeEtudiant.toLowerCase() === cleanId ||
          s.nif.toLowerCase() === cleanId ||
          s.cin.toLowerCase() === cleanId ||
          s.email.toLowerCase() === cleanId
      );
      if (matchedStudent) {
        matchedUser =
          db.users.find((u) => u.linkedStudentId === matchedStudent.id) ||
          db.users.find((u) => u.role === 'ETUDIANT');
      }
    }

    if (!matchedUser) {
      return {
        ok: false,
        message:
          'Aucun compte GP7 Web actif ne correspond à cet identifiant. Vérifiez votre saisie ou créez un compte candidat.',
      };
    }

    const expectedPin = matchedUser.pinCode || '2025';
    const validPasswords = matchedUser.motDePassePerso
      ? [matchedUser.motDePassePerso]
      : [expectedPin, 'GP7@2025', 'UEH2025', 'gp7web2025'];
    if (!validPasswords.includes(cleanPass)) {
      return {
        ok: false,
        message: matchedUser.motDePassePerso
          ? 'Mot de passe incorrect. Veuillez saisir votre mot de passe personnalisé.'
          : 'Mot de passe incorrect. Pour la démonstration, utilisez « GP7@2025 » ou le code PIN « 2025 ».',
      };
    }

    if (matchedUser.emailVerifie === false) {
      return {
        ok: false,
        needsEmailVerification: true,
        unverifiedEmail: matchedUser.email,
        message:
          "Votre adresse e-mail n'a pas encore été vérifiée. Cliquez sur le lien reçu par courriel avant de vous connecter.",
      };
    }

    if (!matchedUser.actif) {
      return {
        ok: false,
        message:
          'Ce compte est actuellement désactivé. Contactez la Direction du Bureau du Registraire.',
      };
    }

    if (
      matchedUser.doitChangerMotDePasse &&
      db.platformConfig.exigerChangementMdpPremiereConnexion
    ) {
      return {
        ok: true,
        requiresPasswordChange: true,
        user: matchedUser,
      };
    }

    const isSensitiveRole =
      matchedUser.role === 'ADMIN' ||
      matchedUser.role === 'REGISTRAIRE_CENTRAL' ||
      matchedUser.role === 'DOYEN' ||
      matchedUser.role === 'AUDITEUR';

    if (
      (matchedUser.doubleFacteurActive || isSensitiveRole) &&
      db.platformConfig.exiger2FAPourPersonnel
    ) {
      return {
        ok: true,
        requires2FA: true,
        user: matchedUser,
      };
    }

    finalizeSessionForUser(matchedUser, remember);
    return { ok: true, requires2FA: false, user: matchedUser };
  };

  const completeFirstLoginPasswordChange: GP7ContextValue['completeFirstLoginPasswordChange'] = async (
    userId,
    newPassword,
    remember
  ) => {
    const clean = newPassword.trim();
    if (clean.length < 8 || !/[A-Za-z]/.test(clean) || !/\d/.test(clean)) {
      return {
        ok: false,
        message:
          'Le nouveau mot de passe doit contenir au moins 8 caractères, dont une lettre et un chiffre.',
      };
    }
    if (IS_BACKEND_API_MODE) {
      try {
        const res = await firstLoginPasswordViaApi(userId, clean, remember);
        if (!res.user) return { ok: false, message: 'Réponse serveur invalide.' };
        const mapped = mapApiUserToAccount(res.user);
        setDb((prev) => ({
          ...prev,
          users: [mapped, ...prev.users.filter((u) => u.id !== mapped.id)],
        }));
        if (res.requires2FA) return { ok: true, requires2FA: true, user: mapped };
        finalizeSessionForUser(mapped, remember);
        void hydrateAllFromApi(mapped.id);
        return { ok: true, requires2FA: false, user: mapped };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }
    if (['GP7@2025', 'UEH2025', 'gp7web2025', '2025'].includes(clean)) {
      return {
        ok: false,
        message:
          'Veuillez choisir un mot de passe personnel différent du mot de passe temporaire.',
      };
    }
    const target = db.users.find((u) => u.id === userId && u.actif);
    if (!target) {
      return { ok: false, message: 'Compte introuvable ou suspendu.' };
    }

    const updatedUser: UserAccount = {
      ...target,
      motDePassePerso: clean,
      doitChangerMotDePasse: false,
    };

    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? updatedUser : u)),
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: target.nomComplet,
          role: target.role,
          entityId: target.entityId,
          module: 'profile',
          action: 'Changement obligatoire de mot de passe (1re connexion)',
          cible: target.email,
          niveau: 'SENSIBLE',
        },
        ...prev.auditLogs,
      ],
    }));

    const isSensitiveRole =
      updatedUser.role === 'ADMIN' ||
      updatedUser.role === 'REGISTRAIRE_CENTRAL' ||
      updatedUser.role === 'DOYEN' ||
      updatedUser.role === 'AUDITEUR';

    if (
      (updatedUser.doubleFacteurActive || isSensitiveRole) &&
      db.platformConfig.exiger2FAPourPersonnel
    ) {
      return {
        ok: true,
        requires2FA: true,
        user: updatedUser,
      };
    }

    finalizeSessionForUser(updatedUser, remember);
    return { ok: true, requires2FA: false, user: updatedUser };
  };

  const completeTwoFactorLogin: GP7ContextValue['completeTwoFactorLogin'] = async (
    userId,
    code,
    remember
  ) => {
    const cleanCode = code.trim();
    if (!/^\d{4,8}$/.test(cleanCode)) {
      return {
        ok: false,
        message: 'Veuillez saisir votre code PIN de session / 2FA (4 à 8 chiffres).',
      };
    }
    if (IS_BACKEND_API_MODE) {
      try {
        const res = await verifyTwoFactorViaApi(userId, cleanCode, remember);
        if (!res.user) return { ok: false, message: 'Session expirée.' };
        const mapped = mapApiUserToAccount(res.user);
        setDb((prev) => ({
          ...prev,
          users: [mapped, ...prev.users.filter((u) => u.id !== mapped.id)],
        }));
        finalizeSessionForUser(mapped, remember);
        void hydrateAllFromApi(mapped.id);
        return { ok: true };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Code invalide.' };
      }
    }
    const user = db.users.find((u) => u.id === userId && u.actif);
    if (!user) {
      return { ok: false, message: 'Session de connexion expirée.' };
    }
    const expectedPin = (user.pinCode || '2025').trim();
    if (cleanCode !== expectedPin) {
      return {
        ok: false,
        message: 'Code PIN / 2FA incorrect. Saisissez le code configuré dans votre profil (Sécurité & Session).',
      };
    }
    finalizeSessionForUser(user, remember);
    return { ok: true };
  };

  const authenticateWithGoogle: GP7ContextValue['authenticateWithGoogle'] = async ({
    googleEmail,
    googleName,
    fallbackRole = 'ETUDIANT',
    fallbackEntity,
    remember,
  }) => {
    const cleanEmail = googleEmail.trim().toLowerCase();
    if (!cleanEmail || !/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      return {
        ok: false,
        message: 'Veuillez saisir une adresse courriel Google valide (ex. nom@gmail.com).',
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const res = await googleAuthViaApi({
          googleEmail: cleanEmail,
          googleName,
          fallbackRole,
          fallbackEntity,
          remember,
        });
        if (!res.user) return { ok: false, message: 'Réponse Google OAuth invalide.' };
        const mapped = mapApiUserToAccount(res.user);
        setDb((prev) => ({
          ...prev,
          users: [mapped, ...prev.users.filter((u) => u.id !== mapped.id)],
        }));
        if (res.requires2FA) return { ok: true, requires2FA: true, user: mapped };
        finalizeSessionForUser(mapped, remember);
        void hydrateAllFromApi(mapped.id);
        return { ok: true, requires2FA: false, user: mapped };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur Google OAuth API.' };
      }
    }

    let matchedUser = db.users.find(
      (u) => u.email.toLowerCase() === cleanEmail
    );

    if (!matchedUser) {
      const matchedStudent = db.students.find(
        (s) => s.email.toLowerCase() === cleanEmail
      );
      if (matchedStudent) {
        matchedUser = db.users.find(
          (u) => u.linkedStudentId === matchedStudent.id
        );
        if (!matchedUser) {
          const studentGoogleUser: UserAccount = {
            id: `USR-GOOGLE-${Date.now().toString().slice(-5)}`,
            nomComplet:
              googleName?.trim() ||
              `${matchedStudent.prenom} ${matchedStudent.nom}`,
            email: cleanEmail,
            role: 'ETUDIANT',
            entityId: matchedStudent.entityId,
            linkedStudentId: matchedStudent.id,
            telephone: matchedStudent.telephone,
            titrePoste: `Étudiant(e) · ${matchedStudent.niveauActuel}`,
            departement: `${matchedStudent.entityId} — Compte Google lié`,
            pinCode: '2025',
            actif: true,
            doubleFacteurActive: false,
            doitChangerMotDePasse: false,
            roleEditorial: 'LECTEUR',
            dernierAcces: nowStamp().slice(0, 16),
          };
          setDb((prev) => ({
            ...prev,
            users: [studentGoogleUser, ...prev.users],
          }));
          matchedUser = studentGoogleUser;
        }
      }
    }

    if (!matchedUser) {
      const targetEntity: ScopeEntity =
        fallbackRole === 'ADMIN' ||
        fallbackRole === 'REGISTRAIRE_CENTRAL' ||
        fallbackRole === 'AUDITEUR'
          ? 'DREG'
          : fallbackEntity && fallbackEntity !== 'DREG'
            ? fallbackEntity
            : Object.keys(db.entityConfigs)[0] || 'FAMV';

      const defaultName =
        googleName?.trim() ||
        cleanEmail
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());

      const linkedStudent =
        fallbackRole === 'ETUDIANT'
          ? db.students.find((s) => s.entityId === targetEntity) || db.students[0]
          : undefined;
      const linkedProfessor =
        fallbackRole === 'PROFESSEUR'
          ? db.professors.find((p) => p.entityId === targetEntity) || db.professors[0]
          : undefined;

      const createdGoogleUser: UserAccount = {
        id: `USR-GOOGLE-${Date.now().toString().slice(-5)}`,
        nomComplet: `${defaultName} (Google)`,
        email: cleanEmail,
        role: fallbackRole,
        entityId: targetEntity,
        linkedStudentId: linkedStudent?.id,
        linkedProfessorId: linkedProfessor?.id,
        telephone: '+509 3700-0000',
        titrePoste: `${FR.roles[fallbackRole]} · Connexion Google`,
        departement:
          targetEntity === 'DREG'
            ? 'Direction du Bureau du Registraire (DReg)'
            : `Entité ${targetEntity} — Session Google`,
        pinCode: '2025',
        actif: true,
        doubleFacteurActive: false,
        doitChangerMotDePasse: false,
        roleEditorial:
          fallbackRole === 'ADMIN' ||
          fallbackRole === 'REGISTRAIRE_CENTRAL' ||
          fallbackRole === 'DOYEN'
            ? 'EDITEUR'
            : fallbackRole === 'PROFESSEUR'
              ? 'AUTEUR'
              : 'LECTEUR',
        dernierAcces: nowStamp().slice(0, 16),
      };

      setDb((prev) => ({
        ...prev,
        users: [createdGoogleUser, ...prev.users],
      }));
      matchedUser = createdGoogleUser;
    }

    if (!matchedUser.actif) {
      return {
        ok: false,
        message:
          'Ce compte est actuellement désactivé. Contactez la Direction du Bureau du Registraire.',
      };
    }

    setDb((prev) => ({
      ...prev,
      auditLogs: [
        {
          id: `AUD-${Date.now()}-G`,
          horodatage: nowStamp(),
          utilisateur: matchedUser!.nomComplet,
          role: matchedUser!.role,
          entityId: matchedUser!.entityId,
          module: 'profile',
          action: 'Authentification Google OAuth (simulée)',
          cible: `${cleanEmail} → ${matchedUser!.email}`,
          niveau: 'INFO',
        },
        ...prev.auditLogs,
      ],
    }));

    const isSensitiveRole =
      matchedUser.role === 'ADMIN' ||
      matchedUser.role === 'REGISTRAIRE_CENTRAL' ||
      matchedUser.role === 'DOYEN' ||
      matchedUser.role === 'AUDITEUR';

    if (
      (matchedUser.doubleFacteurActive || isSensitiveRole) &&
      db.platformConfig.exiger2FAPourPersonnel
    ) {
      return {
        ok: true,
        requires2FA: true,
        user: matchedUser,
      };
    }

    finalizeSessionForUser(matchedUser, remember);
    return { ok: true, requires2FA: false, user: matchedUser };
  };

  const quickDemoLogin = (role: UserRole, remember = true, entityId?: EntityCode) => {
    const user =
      (entityId
        ? db.users.find((u) => u.role === role && u.entityId === entityId && u.actif) ||
          db.users.find((u) => u.role === role && u.entityId === entityId)
        : undefined) ||
      db.users.find((u) => u.role === role && u.actif) ||
      db.users.find((u) => u.role === role);
    if (!user) return;
    finalizeSessionForUser(user, remember);
  };

  const signOut = () => {
    const userLabel = currentUser.nomComplet;
    const entity = currentUser.entityId;
    if (IS_BACKEND_API_MODE) {
      void logoutViaApi();
    } else {
      setDb((prev) => ({
        ...prev,
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: userLabel,
            role: activeRole,
            entityId: entity,
            module: 'profile',
            action: 'Fermeture de session utilisateur',
            cible: currentUser.email,
            niveau: 'INFO',
          },
          ...prev.auditLogs,
        ],
      }));
    }
    clearAuthTokens();
    setIsLocked(false);
    setIsSignedOut(true);
    setIsAuthenticated(false);
    setPublicView('landing');
    persistAuthSession(false, '', activeRole, false);
    pushToast({
      titre: 'Session fermée',
      message: 'Vous avez été déconnecté en toute sécurité.',
      type: 'INFO',
    });
  };

  const signInAsUser = (userId: string) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return;
    if (!user.actif) {
      pushToast({
        titre: 'Compte suspendu',
        message: 'Ce compte est actuellement désactivé par l’administration.',
        type: 'ALERTE',
      });
      return;
    }
    finalizeSessionForUser(user, true);
  };

  const updateCurrentUserProfile = async (patch: Partial<UserAccount>) => {
    const targetId = currentUser.id;
    const nextPhone = patch.telephone;
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await updateCurrentProfileApi(patch);
        setDb((prev) => ({
          ...prev,
          users: prev.users.map((u) => (u.id === targetId ? updated : u)),
          students:
            nextPhone !== undefined
              ? prev.students.map((s) =>
                  s.id === currentUser.linkedStudentId ||
                  s.email.toLowerCase() === currentUser.email.toLowerCase()
                    ? { ...s, telephone: nextPhone }
                    : s
                )
              : prev.students,
          admissionProfiles:
            nextPhone !== undefined
              ? prev.admissionProfiles.map((p) =>
                  p.userId === targetId ||
                  p.email.toLowerCase() === currentUser.email.toLowerCase()
                    ? { ...p, telephone: nextPhone }
                    : p
                )
              : prev.admissionProfiles,
        }));
        pushToast({
          titre: 'Profil mis à jour',
          message: 'Vos informations personnelles ont été enregistrées.',
          type: 'SUCCES',
        });
      } catch (err) {
        pushToast({
          titre: 'Erreur lors de la mise à jour',
          message: err instanceof Error ? err.message : 'Enregistrement impossible.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === targetId ? { ...u, ...patch } : u
      ),
      students:
        nextPhone !== undefined
          ? prev.students.map((s) =>
              s.id === currentUser.linkedStudentId ||
              s.email.toLowerCase() === currentUser.email.toLowerCase()
                ? { ...s, telephone: nextPhone }
                : s
            )
          : prev.students,
      admissionProfiles:
        nextPhone !== undefined
          ? prev.admissionProfiles.map((p) =>
              p.userId === targetId ||
              p.email.toLowerCase() === currentUser.email.toLowerCase()
                ? { ...p, telephone: nextPhone }
                : p
            )
          : prev.admissionProfiles,
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: patch.nomComplet || currentUser.nomComplet,
          role: activeRole,
          entityId: currentUser.entityId,
          module: 'profile',
          action: 'Mise à jour du profil personnel',
          cible: patch.email || currentUser.email,
          apres: Object.keys(patch)
            .map((k) => (k === 'photoDataUrl' ? 'photo' : k === 'pinCode' ? 'code PIN' : k))
            .join(', '),
          niveau: 'INFO',
        },
        ...prev.auditLogs,
      ],
    }));
    pushToast({
      titre: 'Profil mis à jour',
      message: 'Vos informations personnelles ont été enregistrées.',
      type: 'SUCCES',
    });
  };

  const deleteCurrentUserAccount = async () => {
    const deleted = currentUser;
    if (IS_BACKEND_API_MODE) {
      try {
        await deleteCurrentProfileApi();
        clearAuthTokens();
      } catch (err) {
        pushToast({
          titre: 'Suppression impossible',
          message: err instanceof Error ? err.message : 'Erreur serveur.',
          type: 'ERREUR',
        });
        return;
      }
    }
    setDb((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== deleted.id),
      ...(IS_BACKEND_API_MODE
        ? {}
        : {
            auditLogs: [
              {
                id: `AUD-${Date.now()}`,
                horodatage: nowStamp(),
                utilisateur: deleted.nomComplet,
                role: deleted.role,
                entityId: deleted.entityId,
                module: 'profile' as const,
                action: 'Suppression définitive du compte utilisateur',
                cible: `${deleted.nomComplet} (${deleted.email})`,
                avant: 'ACTIF',
                apres: 'SUPPRIME',
                niveau: 'CRITIQUE' as const,
              },
              ...prev.auditLogs,
            ],
          }),
    }));
    setIsLocked(false);
    setIsSignedOut(true);
    setIsAuthenticated(false);
    setPublicView('landing');
    persistAuthSession(false, '', activeRole, false);
    setActiveModuleState('dashboard');
    pushToast({
      titre: 'Compte supprimé',
      message: `Le compte « ${deleted.nomComplet} » a été supprimé et la session est fermée.`,
      type: 'ALERTE',
    });
  };

  const toggleDarkMode = () => setDarkMode((d) => !d);

  const nowStamp = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(
      d.getMinutes()
    ).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
  };

  const logAudit = (entry: Omit<AuditLog, 'id' | 'horodatage'>) => {
    setDb((prev) => ({
      ...prev,
      auditLogs: [
        {
          ...entry,
          id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          horodatage: nowStamp(),
        },
        ...prev.auditLogs,
      ],
    }));
  };

  const verifyStudentDossier = async (studentId: string) => {
    if (
      activeRole === 'ETUDIANT' ||
      activeRole === 'PROFESSEUR' ||
      activeRole === 'AUDITEUR'
    ) {
      pushToast({
        titre: 'Action non autorisée',
        message: 'Votre rôle ne permet pas de valider la vérification administrative d’un dossier.',
        type: 'ERREUR',
      });
      return;
    }
    const existingTarget = db.students.find((s) => s.id === studentId);
    if (!existingTarget) return;
    if (activeScope !== 'DREG' && existingTarget.entityId !== activeScope) {
      pushToast({
        titre: 'Isolation par entité',
        message: 'Vous ne pouvez pas vérifier un dossier hors de votre entité active.',
        type: 'ERREUR',
      });
      return;
    }
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await verifyStudentDossierApi(studentId);
        setDb((prev) => ({
          ...prev,
          students: prev.students.map((s) => (s.id === studentId ? updated : s)),
        }));
        pushToast({
          titre: 'Dossier vérifié',
          message: 'La vérification réglementaire (Note 3) a été enregistrée.',
          type: 'SUCCES',
        });
      } catch (err) {
        pushToast({
          titre: 'Erreur lors de la vérification',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => {
      const target = prev.students.find((s) => s.id === studentId);
      if (!target) return prev;
      return {
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId ? { ...s, verificationDossierEffectuee: true } : s
        ),
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: target.entityId,
            module: 'verification',
            action: 'Vérification réglementaire du dossier (Note 3)',
            cible: target.codeEtudiant,
            avant: target.verificationDossierEffectuee ? 'Vérifié' : 'Non vérifié',
            apres: 'Vérifié',
            niveau: 'INFO',
          },
          ...prev.auditLogs,
        ],
      };
    });
    pushToast({
      titre: 'Dossier vérifié',
      message: 'La vérification réglementaire (Note 3) a été enregistrée.',
      type: 'SUCCES',
    });
  };

  const validateStudentPayment = async (studentId: string, montantHTG?: number) => {
    if (
      activeRole === 'ETUDIANT' ||
      activeRole === 'PROFESSEUR' ||
      activeRole === 'AUDITEUR'
    ) {
      return {
        ok: false,
        message: 'Action refusée : votre profil ne permet pas de valider un paiement de scolarité.',
      };
    }
    const target = db.students.find((s) => s.id === studentId);
    if (!target) {
      return { ok: false, message: 'Étudiant introuvable.' };
    }
    if (activeScope !== 'DREG' && target.entityId !== activeScope) {
      return {
        ok: false,
        message: 'Action refusée : cet étudiant appartient à une autre entité académique.',
      };
    }
    if (
      montantHTG !== undefined &&
      (!Number.isFinite(montantHTG) || montantHTG < 0)
    ) {
      return {
        ok: false,
        message: 'Le montant des frais de scolarité doit être un nombre positif.',
      };
    }
    // Note 5 : impossible de valider l'acquittement avant d'avoir vérifié le dossier et les conditions de passage
    if (
      db.platformConfig.validationDossierNote3Obligatoire &&
      !target.verificationDossierEffectuee
    ) {
      return {
        ok: false,
        message:
          "Validation refusée (Note 5) : vous devez d'abord vérifier le dossier de l'étudiant (Note 3).",
      };
    }
    if (!target.conditionsPassageRemplies) {
      return {
        ok: false,
        message:
          "Validation refusée (Note 5) : les conditions de passage de l'étudiant ne sont pas remplies.",
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const pay = await validateStudentPaymentApi(studentId, montantHTG);
        setDb((prev) => ({
          ...prev,
          students: prev.students.map((s) =>
            s.id === studentId ? { ...s, fraisAcquittes: true } : s
          ),
          payments: prev.payments.some((p) => p.id === pay.id)
            ? prev.payments.map((p) => (p.id === pay.id ? pay : p))
            : [pay, ...prev.payments],
        }));
        pushToast({
          titre: 'Paiement validé',
          message: `Frais de scolarité acquittés pour ${target.prenom} ${target.nom}.`,
          type: 'SUCCES',
        });
        return { ok: true, message: 'Acquittement des frais validé.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const cfg = db.entityConfigs[target.entityId];
    const amount = montantHTG ?? cfg.fraisScolariteAnnuelHTG;
    const currPer =
      db.periods.find((p) => p.entityId === target.entityId && p.statut === 'EN_COURS') ||
      db.periods.find((p) => p.entityId === target.entityId)!;

    setDb((prev) => {
      const existingPay = prev.payments.find((p) => p.studentId === studentId);
      const updatedPayments = existingPay
        ? prev.payments.map((p) =>
            p.studentId === studentId
              ? {
                  ...p,
                  statut: 'ACQUITTE' as const,
                  montantHTG: amount,
                  validePar: currentUser.nomComplet,
                  dateValidation: nowStamp().slice(0, 10),
                }
              : p
          )
        : [
            {
              id: `PAY-${Date.now()}`,
              studentId,
              entityId: target.entityId,
              periodId: currPer.id,
              montantHTG: amount,
              modePaiement: 'BANQUE_BNC' as const,
              referenceBordereau: `BNC-${target.entityId}-${Date.now().toString().slice(-6)}`,
              datePaiement: nowStamp().slice(0, 10),
              statut: 'ACQUITTE' as const,
              validePar: currentUser.nomComplet,
              dateValidation: nowStamp().slice(0, 10),
            },
            ...prev.payments,
          ];

      return {
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId ? { ...s, fraisAcquittes: true } : s
        ),
        payments: updatedPayments,
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: target.entityId,
            module: 'payments',
            action: 'Validation acquittement frais de scolarité',
            cible: target.codeEtudiant,
            avant: 'EN_ATTENTE',
            apres: `ACQUITTE (${amount} HTG)`,
            niveau: 'SENSIBLE',
          },
          ...prev.auditLogs,
        ],
      };
    });

    pushToast({
      titre: 'Paiement validé',
      message: `Frais de scolarité acquittés pour ${target.prenom} ${target.nom}.`,
      type: 'SUCCES',
    });
    return { ok: true, message: 'Acquittement des frais validé.' };
  };

  const saveEnrollment: GP7ContextValue['saveEnrollment'] = async ({
    studentId,
    programId,
    periodId,
    coursObligatoiresIds,
    coursOptionnelsIds,
    creditsInscrits,
  }) => {
    if (activeRole === 'AUDITEUR' || activeRole === 'PROFESSEUR') {
      return {
        ok: false,
        message: 'Votre rôle ne permet pas d’enregistrer une inscription pédagogique.',
      };
    }
    const student = db.students.find((s) => s.id === studentId);
    if (!student) return { ok: false, message: 'Étudiant introuvable.' };
    if (activeRole === 'ETUDIANT') {
      const me = resolveStudentForUser(db.students, currentUser);
      if (!me || me.id !== student.id) {
        return {
          ok: false,
          message: 'Isolation des données (Note 8) : vous ne pouvez modifier que votre propre fiche.',
        };
      }
    } else if (activeScope !== 'DREG' && student.entityId !== activeScope) {
      return {
        ok: false,
        message: 'Isolation par entité : cet étudiant relève d’une autre entité.',
      };
    }
    if (
      db.platformConfig.validationDossierNote3Obligatoire &&
      !student.verificationDossierEffectuee
    ) {
      return {
        ok: false,
        message: 'Inscription bloquée (Note 3) : le dossier physique n’a pas encore été vérifié.',
      };
    }
    if (
      (db.platformConfig.controlePaiementNote5Obligatoire && !student.fraisAcquittes) ||
      !student.conditionsPassageRemplies
    ) {
      return {
        ok: false,
        message:
          'Inscription pédagogique bloquée (Note 1) : conditions de passage ou paiement des frais manquants.',
      };
    }

    const cfg = db.entityConfigs[student.entityId];
    const optCredits = coursOptionnelsIds.reduce((sum, cid) => {
      const crs = db.courses.find((c) => c.id === cid);
      return sum + (crs ? crs.credits : 0);
    }, 0);
    if (optCredits > cfg.creditsOptionnelsMaxParPeriode) {
      return {
        ok: false,
        message: `Plafond dépassé : maximum ${cfg.creditsOptionnelsMaxParPeriode} crédits optionnels autorisés pour ${cfg.sigle}.`,
      };
    }

    const period = db.periods.find((p) => p.id === periodId);
    const existing = db.enrollments.find(
      (e) => e.studentId === studentId && e.periodId === periodId
    );
    if (existing && period && !period.modificationChoixOuverte) {
      return {
        ok: false,
        message:
          'Modification refusée (Note 2) : la période de modification des choix de cours est clôturée.',
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const saved = await saveEnrollmentApi(
          studentId,
          periodId,
          coursObligatoiresIds,
          coursOptionnelsIds,
          { ...student, programId },
          creditsInscrits
        );
        setDb((prev) => ({
          ...prev,
          students: prev.students.map((s) =>
            s.id === studentId ? { ...s, programId, statut: 'EN_COURS' } : s
          ),
          enrollments: prev.enrollments.some((e) => e.id === saved.id)
            ? prev.enrollments.map((e) => (e.id === saved.id ? saved : e))
            : [saved, ...prev.enrollments],
        }));
        pushToast({
          titre: existing ? 'Choix de cours mis à jour' : 'Inscription pédagogique validée',
          message: `Fiche ${saved.numeroFiche} enregistrée pour ${student.prenom} ${student.nom}.`,
          type: 'SUCCES',
        });
        return { ok: true, enrollment: saved, message: 'Inscription enregistrée.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const newEnrollment: Enrollment = {
      id: existing ? existing.id : `ENR-${Date.now()}`,
      studentId,
      entityId: student.entityId,
      programId,
      periodId,
      dateInscription: nowStamp().slice(0, 10),
      coursObligatoiresIds,
      coursOptionnelsIds,
      creditsInscrits,
      statut: existing ? 'MODIFIEE' : 'VALIDEE',
      numeroFiche: existing
        ? existing.numeroFiche
        : `FICHE-${student.entityId}-${Date.now().toString().slice(-5)}`,
    };

    setDb((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        s.id === studentId ? { ...s, programId, statut: 'EN_COURS' } : s
      ),
      enrollments: existing
        ? prev.enrollments.map((e) => (e.id === existing.id ? newEnrollment : e))
        : [newEnrollment, ...prev.enrollments],
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: student.entityId,
          module: 'enrollment',
          action: existing
            ? 'Modification inscription pédagogique (Note 2)'
            : 'Validation inscription pédagogique',
          cible: `${student.codeEtudiant} · ${newEnrollment.numeroFiche}`,
          apres: `${coursObligatoiresIds.length + coursOptionnelsIds.length} cours (${creditsInscrits} crédits)`,
          niveau: 'SENSIBLE',
        },
        ...prev.auditLogs,
      ],
    }));

    pushToast({
      titre: existing ? 'Choix de cours mis à jour' : 'Inscription pédagogique validée',
      message: `Fiche ${newEnrollment.numeroFiche} enregistrée pour ${student.prenom} ${student.nom}.`,
      type: 'SUCCES',
    });

    return {
      ok: true,
      enrollment: newEnrollment,
      message: 'Inscription enregistrée.',
    };
  };

  const updateGradeWithAudit: GP7ContextValue['updateGradeWithAudit'] = async ({
    studentId,
    courseId,
    periodId,
    noteIntra,
    noteFinal,
    noteReprise,
    motif,
  }) => {
    if (activeRole === 'ETUDIANT' || activeRole === 'AUDITEUR') {
      pushToast({
        titre: 'Accès refusé',
        message: 'Votre rôle ne permet pas de saisir ou modifier des notes.',
        type: 'ERREUR',
      });
      return;
    }
    if (
      !Number.isFinite(noteIntra) ||
      !Number.isFinite(noteFinal) ||
      noteIntra < 0 ||
      noteIntra > 100 ||
      noteFinal < 0 ||
      noteFinal > 100 ||
      (noteReprise !== undefined &&
        noteReprise !== null &&
        (!Number.isFinite(noteReprise) || noteReprise < 0 || noteReprise > 100))
    ) {
      pushToast({
        titre: 'Notes invalides',
        message: 'Les notes doivent être des valeurs numériques comprises strictement entre 0 et 100.',
        type: 'ERREUR',
      });
      return;
    }

    const student = db.students.find((s) => s.id === studentId);
    const course = db.courses.find((c) => c.id === courseId);
    if (!student || !course) return;

    if (
      activeRole === 'PROFESSEUR' &&
      course.professeurId !== currentUser.linkedProfessorId
    ) {
      pushToast({
        titre: 'Accès refusé (Note 6)',
        message: 'Vous ne pouvez saisir des notes que pour vos propres cours.',
        type: 'ERREUR',
      });
      return;
    }
    if (activeScope !== 'DREG' && student.entityId !== activeScope) {
      pushToast({
        titre: 'Isolation par entité',
        message: 'Impossible de modifier une note hors de votre entité active.',
        type: 'ERREUR',
      });
      return;
    }

    const moyenne = Math.round((noteIntra * 0.4 + noteFinal * 0.6) * 100) / 100;
    const existing = db.grades.find(
      (g) => g.studentId === studentId && g.courseId === courseId && g.periodId === periodId
    );
    if (
      activeRole === 'PROFESSEUR' &&
      existing?.statutPublication === 'PUBLIE'
    ) {
      pushToast({
        titre: 'Note publiée verrouillée',
        message: 'Une note publiée ne peut être rectifiée que par le Décanat ou le Registraire avec motif.',
        type: 'ERREUR',
      });
      return;
    }
    if (
      existing &&
      db.platformConfig.exigerMotifModificationNote &&
      !motif?.trim()
    ) {
      pushToast({
        titre: 'Motif obligatoire (Note 7)',
        message: 'La plateforme exige un motif écrit pour toute modification d’une note existante.',
        type: 'ALERTE',
      });
      return;
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const saved = await saveGradeRecordApi({
          studentId,
          courseId,
          entityId: student.entityId,
          programId: student.programId,
          periodId,
          noteIntra,
          noteFinal,
          noteReprise: noteReprise ?? null,
          motif: motif?.trim() || 'Mise à jour de note',
          tentatives: existing
            ? noteReprise !== undefined && noteReprise !== null
              ? existing.tentatives + 1
              : existing.tentatives
            : 1,
          statutPublication: existing?.statutPublication || 'BROUILLON',
        });
        setDb((prev) => ({
          ...prev,
          grades: prev.grades.some((g) => g.id === saved.id)
            ? prev.grades.map((g) => (g.id === saved.id ? saved : g))
            : [saved, ...prev.grades],
        }));
        pushToast({
          titre: existing ? 'Note modifiée et tracée' : 'Note enregistrée',
          message: `${course.code} — Moyenne : ${saved.moyenneCours.toFixed(2)}/100`,
          type: 'SUCCES',
        });
      } catch (err) {
        pushToast({
          titre: 'Erreur lors de l’enregistrement',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }

    setDb((prev) => {
      let updatedGrades: GradeRecord[];
      if (existing) {
        const auditEntry = {
          id: `HIST-${Date.now()}`,
          date: nowStamp(),
          auteur: currentUser.nomComplet,
          role: activeRole,
          ancienneNote: existing.moyenneCours,
          nouvelleNote: moyenne,
          motif: motif?.trim() || 'Mise à jour de note',
        };
        updatedGrades = prev.grades.map((g) =>
          g.id === existing.id
            ? {
                ...g,
                noteIntra,
                noteFinal,
                noteReprise: noteReprise ?? g.noteReprise,
                moyenneCours: moyenne,
                tentatives:
                  noteReprise !== undefined && noteReprise !== null
                    ? g.tentatives + 1
                    : g.tentatives,
                historiqueModifications: [auditEntry, ...g.historiqueModifications],
              }
            : g
        );
      } else {
        updatedGrades = [
          {
            id: `GRD-${Date.now()}-${studentId}`,
            studentId,
            courseId,
            entityId: student.entityId,
            programId: student.programId,
            periodId,
            noteIntra,
            noteFinal,
            noteReprise: noteReprise ?? null,
            moyenneCours: moyenne,
            tentatives: 1,
            statutPublication: 'BROUILLON',
            dateSaisie: nowStamp().slice(0, 10),
            saisiPar: currentUser.nomComplet,
            historiqueModifications: [],
          },
          ...prev.grades,
        ];
      }

      return {
        ...prev,
        grades: updatedGrades,
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: student.entityId,
            module: 'grades',
            action: existing
              ? 'Modification de note (Note 7)'
              : 'Saisie nouvelle note d’examen',
            cible: `${student.codeEtudiant} · ${course.code}`,
            avant: existing ? String(existing.moyenneCours) : 'Aucune',
            apres: `${moyenne.toFixed(2)}${motif ? ` (Motif : ${motif})` : ''}`,
            niveau: existing ? 'CRITIQUE' : 'INFO',
          },
          ...prev.auditLogs,
        ],
      };
    });

    pushToast({
      titre: existing ? 'Note modifiée et tracée' : 'Note enregistrée',
      message: `${course.code} — Moyenne : ${moyenne.toFixed(2)}/100`,
      type: 'SUCCES',
    });
  };

  const bulkImportGrades: GP7ContextValue['bulkImportGrades'] = async (rows) => {
    if (activeRole === 'ETUDIANT' || activeRole === 'AUDITEUR') {
      pushToast({
        titre: 'Importation refusée',
        message: 'Votre rôle ne permet pas d’importer des notes.',
        type: 'ERREUR',
      });
      return;
    }

    const validRows = rows.filter((r) => {
      if (
        !Number.isFinite(r.noteIntra) ||
        !Number.isFinite(r.noteFinal) ||
        r.noteIntra < 0 ||
        r.noteIntra > 100 ||
        r.noteFinal < 0 ||
        r.noteFinal > 100
      ) {
        return false;
      }
      const stu = db.students.find((s) => s.id === r.studentId);
      const crs = db.courses.find((c) => c.id === r.courseId);
      if (!stu || !crs || stu.entityId !== crs.entityId) return false;
      if (activeScope !== 'DREG' && stu.entityId !== activeScope) return false;
      if (activeRole === 'PROFESSEUR') {
        if (crs.professeurId !== currentUser.linkedProfessorId) return false;
        const existing = db.grades.find(
          (g) =>
            g.studentId === r.studentId &&
            g.courseId === r.courseId &&
            g.periodId === r.periodId
        );
        if (existing?.statutPublication === 'PUBLIE') return false;
      }
      return true;
    });

    if (validRows.length === 0) {
      pushToast({
        titre: 'Aucune ligne autorisée à importer',
        message: 'Vérifiez vos droits sur les cours concernés, les bornes [0–100] et l’entité active.',
        type: 'ALERTE',
      });
      return;
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const payload = validRows.map((r) => {
          const stu = db.students.find((s) => s.id === r.studentId)!;
          return {
            studentId: r.studentId,
            courseId: r.courseId,
            entityId: stu.entityId,
            programId: stu.programId,
            periodId: r.periodId,
            noteIntra: r.noteIntra,
            noteFinal: r.noteFinal,
            motif: 'Importation batch Excel',
          };
        });
        const res = await bulkImportGradesApi(payload);
        await hydrateAllFromApi();
        const totalSkipped = rows.length - validRows.length + res.skipped;
        pushToast({
          titre: 'Importation Excel réussie',
          message:
            totalSkipped > 0
              ? `${res.added} note(s) intégrée(s), ${totalSkipped} ligne(s) ignorée(s) (hors périmètre ou publiées).`
              : `${res.added} note(s) intégrée(s) dans le registre.`,
          type: 'SUCCES',
        });
      } catch (err) {
        pushToast({
          titre: 'Erreur lors de l’importation',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }

    setDb((prev) => {
      const nextGrades = [...prev.grades];
      validRows.forEach((r) => {
        const stu = prev.students.find((s) => s.id === r.studentId);
        if (!stu) return;
        const moyenne = Math.round((r.noteIntra * 0.4 + r.noteFinal * 0.6) * 100) / 100;
        const idx = nextGrades.findIndex(
          (g) =>
            g.studentId === r.studentId &&
            g.courseId === r.courseId &&
            g.periodId === r.periodId
        );
        if (idx >= 0) {
          nextGrades[idx] = {
            ...nextGrades[idx],
            noteIntra: r.noteIntra,
            noteFinal: r.noteFinal,
            moyenneCours: moyenne,
            historiqueModifications: [
              {
                id: `HIST-${Date.now()}-${idx}`,
                date: nowStamp(),
                auteur: currentUser.nomComplet,
                role: activeRole,
                ancienneNote: nextGrades[idx].moyenneCours,
                nouvelleNote: moyenne,
                motif: 'Importation batch Excel',
              },
              ...nextGrades[idx].historiqueModifications,
            ],
          };
        } else {
          nextGrades.unshift({
            id: `GRD-${Date.now()}-${r.studentId}-${r.courseId}`,
            studentId: r.studentId,
            courseId: r.courseId,
            entityId: stu.entityId,
            programId: stu.programId,
            periodId: r.periodId,
            noteIntra: r.noteIntra,
            noteFinal: r.noteFinal,
            noteReprise: null,
            moyenneCours: moyenne,
            tentatives: 1,
            statutPublication: 'BROUILLON',
            dateSaisie: nowStamp().slice(0, 10),
            saisiPar: currentUser.nomComplet,
            historiqueModifications: [],
          });
        }
      });

      return {
        ...prev,
        grades: nextGrades,
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: activeScope,
            module: 'grades',
            action: 'Importation Excel des notes',
            cible: `${validRows.length} ligne(s) importée(s)`,
            niveau: 'SENSIBLE',
          },
          ...prev.auditLogs,
        ],
      };
    });
    const skipped = rows.length - validRows.length;
    pushToast({
      titre: 'Importation Excel réussie',
      message:
        skipped > 0
          ? `${validRows.length} note(s) intégrée(s), ${skipped} ligne(s) ignorée(s) (hors périmètre ou publiées).`
          : `${validRows.length} note(s) intégrée(s) dans le registre.`,
      type: 'SUCCES',
    });
  };

  const publishPeriodGrades: GP7ContextValue['publishPeriodGrades'] = async (
    periodId,
    statut
  ) => {
    if (
      activeRole === 'ETUDIANT' ||
      activeRole === 'PROFESSEUR' ||
      activeRole === 'AUDITEUR'
    ) {
      pushToast({
        titre: 'Action non autorisée',
        message: 'Votre rôle ne permet pas de valider ou publier les résultats.',
        type: 'ERREUR',
      });
      return;
    }
    if (
      statut === 'PUBLIE' &&
      db.platformConfig.verrouillagePublicationNotesParDoyen &&
      activeRole === 'SECRETARIAT'
    ) {
      pushToast({
        titre: 'Approbation du Doyen requise',
        message:
          'La gouvernance globale impose la validation du Doyen, du Registraire central ou du Superuser pour publier les notes.',
        type: 'ALERTE',
      });
      return;
    }
    const targetPeriod = db.periods.find((p) => p.id === periodId);
    if (
      targetPeriod &&
      activeScope !== 'DREG' &&
      targetPeriod.entityId !== activeScope
    ) {
      pushToast({
        titre: 'Isolation par entité',
        message: 'Vous ne pouvez pas publier les notes d’une autre entité.',
        type: 'ERREUR',
      });
      return;
    }
    if (IS_BACKEND_API_MODE) {
      try {
        await publishPeriodGradesApi(periodId, statut);
        setDb((prev) => ({
          ...prev,
          grades: prev.grades.map((g) =>
            g.periodId === periodId ? { ...g, statutPublication: statut } : g
          ),
          periods: prev.periods.map((p) =>
            p.id === periodId ? { ...p, notesPubliees: statut === 'PUBLIE' } : p
          ),
        }));
        pushToast({
          titre: `Résultats passés au statut « ${statut} »`,
          type: 'SUCCES',
        });
      } catch (err) {
        pushToast({
          titre: 'Erreur lors de la publication',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      grades: prev.grades.map((g) =>
        g.periodId === periodId ? { ...g, statutPublication: statut } : g
      ),
      periods: prev.periods.map((p) =>
        p.id === periodId ? { ...p, notesPubliees: statut === 'PUBLIE' } : p
      ),
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: activeScope,
          module: 'grades',
          action: `Changement statut diffusion des résultats (${statut})`,
          cible: periodId,
          niveau: 'CRITIQUE',
        },
        ...prev.auditLogs,
      ],
    }));
    pushToast({
      titre: `Résultats passés au statut « ${statut} »`,
      type: 'SUCCES',
    });
  };

  const issueAcademicAct: GP7ContextValue['issueAcademicAct'] = async ({
    studentId,
    type,
    periodId,
    moyenneGenerale,
    mention,
  }) => {
    if (
      activeRole === 'ETUDIANT' ||
      activeRole === 'PROFESSEUR' ||
      activeRole === 'AUDITEUR'
    ) {
      pushToast({
        titre: 'Émission non autorisée',
        message: 'Votre rôle ne permet pas d’émettre un acte académique officiel.',
        type: 'ERREUR',
      });
      return null;
    }
    const stu = db.students.find((s) => s.id === studentId);
    if (!stu) {
      pushToast({
        titre: 'Étudiant introuvable',
        message: 'Impossible d’émettre un acte pour un dossier inexistant.',
        type: 'ERREUR',
      });
      return null;
    }
    if (activeScope !== 'DREG' && stu.entityId !== activeScope) {
      pushToast({
        titre: 'Isolation par entité',
        message: 'Impossible d’émettre un acte pour une autre entité.',
        type: 'ERREUR',
      });
      return null;
    }
    if (IS_BACKEND_API_MODE) {
      try {
        const created = await issueAcademicActApi(
          stu,
          type,
          `Direction du Bureau du Registraire & Décanat ${stu.entityId}`,
          periodId,
          { moyenneGenerale, mention }
        );
        setDb((prev) => ({ ...prev, acts: [created, ...prev.acts] }));
        pushToast({
          titre: 'Acte officiel émis et enregistré',
          message: `Numéro de série : ${created.numeroSerie}`,
          type: 'SUCCES',
        });
        return created;
      } catch (err) {
        pushToast({
          titre: 'Émission impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
        return null;
      }
    }
    const seq = db.acts.length + 101;
    const numeroSerie = `UEH-DREG-${stu.entityId}-2025-${String(seq).padStart(5, '0')}`;
    const newAct: AcademicAct = {
      id: `ACT-${Date.now()}`,
      numeroSerie,
      codeVerificationQR: `VERIF-${stu.entityId}-${String(seq).padStart(5, '0')}-UEH`,
      type,
      studentId,
      entityId: stu.entityId,
      programId: stu.programId,
      periodId,
      dateEmission: nowStamp().slice(0, 10),
      emisPar: currentUser.nomComplet,
      signataire: `Direction du Bureau du Registraire & Décanat ${stu.entityId}`,
      mention,
      moyenneGenerale,
      statut: 'VALIDE',
    };

    setDb((prev) => ({
      ...prev,
      acts: [newAct, ...prev.acts],
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: stu.entityId,
          module: 'acts_generator',
          action: `Émission acte académique (${type})`,
          cible: `${stu.codeEtudiant} · ${numeroSerie}`,
          apres: 'VALIDE · QR généré',
          niveau: 'SENSIBLE',
        },
        ...prev.auditLogs,
      ],
    }));

    pushToast({
      titre: 'Acte officiel émis et enregistré',
      message: `Numéro de série : ${numeroSerie}`,
      type: 'SUCCES',
    });
    return newAct;
  };

  const revokeAcademicAct = async (actId: string) => {
    if (activeRole !== 'ADMIN' && activeRole !== 'REGISTRAIRE_CENTRAL') {
      pushToast({
        titre: 'Révocation refusée',
        message: 'Seuls le Registraire central et le Superuser peuvent révoquer un acte officiel.',
        type: 'ERREUR',
      });
      return;
    }
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await revokeAcademicActApi(actId, 'Révocation administrative par le Registraire');
        setDb((prev) => ({
          ...prev,
          acts: prev.acts.map((a) => (a.id === actId ? updated : a)),
        }));
        pushToast({
          titre: 'Acte révoqué',
          message: 'Le QR code de vérification signalera désormais cet acte comme révoqué.',
          type: 'ALERTE',
        });
      } catch (err) {
        pushToast({
          titre: 'Révocation impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      acts: prev.acts.map((a) =>
        a.id === actId ? { ...a, statut: 'REVOQUE' } : a
      ),
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: activeScope,
          module: 'acts_registry',
          action: 'Révocation d’acte académique',
          cible: actId,
          avant: 'VALIDE',
          apres: 'REVOQUE',
          niveau: 'CRITIQUE',
        },
        ...prev.auditLogs,
      ],
    }));
    pushToast({
      titre: 'Acte révoqué',
      message: 'Le QR code de vérification signalera désormais cet acte comme révoqué.',
      type: 'ALERTE',
    });
  };

  const updateStudentStatus = async (
    studentId: string,
    newStatus: StudentStatus,
    motif: string
  ) => {
    if (
      activeRole === 'ETUDIANT' ||
      activeRole === 'PROFESSEUR' ||
      activeRole === 'AUDITEUR'
    ) {
      pushToast({
        titre: 'Action non autorisée',
        message: 'Votre rôle ne permet pas de modifier le statut académique d’un étudiant.',
        type: 'ERREUR',
      });
      return;
    }
    if (!motif.trim()) {
      pushToast({
        titre: 'Motif obligatoire',
        message: 'Veuillez saisir le motif réglementaire du changement de statut.',
        type: 'ALERTE',
      });
      return;
    }
    const existingTarget = db.students.find((s) => s.id === studentId);
    if (!existingTarget) return;
    if (activeScope !== 'DREG' && existingTarget.entityId !== activeScope) {
      pushToast({
        titre: 'Isolation par entité',
        message: 'Impossible de modifier le statut d’un étudiant hors de votre entité.',
        type: 'ERREUR',
      });
      return;
    }
    if (!CLOSED_STUDENT_STATUSES.has(newStatus)) {
      const { blockingTracks } = findCampaignAdmissionConflicts(db.students, {
        nif: existingTarget.nif,
        cin: existingTarget.cin,
        email: existingTarget.email,
        excludeStudentId: existingTarget.id,
        targetEntityId: existingTarget.entityId,
        targetCampaign: resolveStudentCampaign(existingTarget),
      });
      if (blockingTracks.length > 0) {
        pushToast({
          titre: 'Réouverture bloquée — Parcours actif',
          message: `Impossible de réactiver ce dossier tant qu’un parcours universitaire incompatible est actif pour cette identité (${formatStudentTracksSummary(blockingTracks)}).`,
          type: 'ERREUR',
        });
        return;
      }
    }
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await updateStudentStatusApi(studentId, newStatus, motif.trim());
        setDb((prev) => ({
          ...prev,
          students: prev.students.map((s) => (s.id === studentId ? updated : s)),
        }));
        pushToast({
          titre: 'Statut mis à jour',
          message: 'Nouveau statut appliqué avec traçabilité.',
          type: 'SUCCES',
        });
      } catch (err) {
        pushToast({
          titre: 'Mise à jour impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => {
      const stu = prev.students.find((s) => s.id === studentId);
      if (!stu) return prev;
      return {
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId
            ? {
                ...s,
                statut: newStatus,
                conditionsPassageRemplies:
                  newStatus === 'EN_COURS' ||
                  newStatus === 'DOSSIER_OUVERT' ||
                  newStatus === 'DIPLOME',
              }
            : s
        ),
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: stu.entityId,
            module: 'statuses',
            action: 'Changement de statut étudiant',
            cible: stu.codeEtudiant,
            avant: stu.statut,
            apres: `${newStatus} (${motif.trim()})`,
            niveau: 'SENSIBLE',
          },
          ...prev.auditLogs,
        ],
      };
    });
    pushToast({
      titre: 'Statut mis à jour',
      message: `Nouveau statut appliqué avec traçabilité.`,
      type: 'SUCCES',
    });
  };

  const promoteStudentsBulk = async (studentIds: string[], newLevel: string) => {
    if (
      activeRole === 'ETUDIANT' ||
      activeRole === 'PROFESSEUR' ||
      activeRole === 'AUDITEUR'
    ) {
      pushToast({
        titre: 'Promotion refusée',
        message: 'Votre rôle ne permet pas d’effectuer une promotion collective.',
        type: 'ERREUR',
      });
      return;
    }
    const allowedIds = studentIds.filter((id) => {
      const stu = db.students.find((s) => s.id === id);
      if (!stu) return false;
      if (activeScope !== 'DREG' && stu.entityId !== activeScope) return false;
      return true;
    });
    if (allowedIds.length === 0) return;

    if (IS_BACKEND_API_MODE) {
      try {
        const res = await promoteBulkStudentsApi(allowedIds, newLevel);
        await hydrateAllFromApi();
        pushToast({
          titre: 'Promotion en masse effectuée',
          message: `${res.promoted_count} étudiant(s) promu(s) vers « ${newLevel} ».`,
          type: 'SUCCES',
        });
      } catch (err) {
        pushToast({
          titre: 'Promotion impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }

    setDb((prev) => ({
      ...prev,
      students: prev.students.map((s) =>
        allowedIds.includes(s.id)
          ? {
              ...s,
              niveauActuel: newLevel,
              statut: 'EN_COURS',
              conditionsPassageRemplies: true,
            }
          : s
      ),
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: activeScope,
          module: 'deliberations',
          action: 'Passage en masse au niveau supérieur',
          cible: `${allowedIds.length} étudiant(s) -> ${newLevel}`,
          niveau: 'CRITIQUE',
        },
        ...prev.auditLogs,
      ],
    }));
    pushToast({
      titre: 'Promotion en masse effectuée',
      message: `${allowedIds.length} étudiant(s) promu(s) vers « ${newLevel} ».`,
      type: 'SUCCES',
    });
  };

  const addMovement = async (movement: Omit<AcademicMovement, 'id'>) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const created = await createMovementApi(movement);
        setDb((prev) => ({
          ...prev,
          movements: [created, ...prev.movements],
        }));
        pushToast({ titre: 'Mouvement académique enregistré', type: 'SUCCES' });
      } catch (err) {
        pushToast({
          titre: 'Erreur lors de l’enregistrement',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      movements: [
        { ...movement, id: `MOV-${Date.now()}` },
        ...prev.movements,
      ],
    }));
    pushToast({ titre: 'Mouvement académique enregistré', type: 'SUCCES' });
  };

  const processMovement = async (
    movementId: string,
    statut: 'APPROUVE' | 'REFUSE'
  ) => {
    if (IS_BACKEND_API_MODE) {
      try {
        await decideMovementApi(movementId, statut);
        await hydrateAllFromApi();
        pushToast({
          titre: `Demande ${statut === 'APPROUVE' ? 'approuvée' : 'refusée'}`,
          type: 'SUCCES',
        });
      } catch (err) {
        pushToast({
          titre: 'Traitement impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => {
      const mov = prev.movements.find((m) => m.id === movementId);
      if (!mov) return prev;
      let nextStudents = prev.students;
      if (statut === 'APPROUVE') {
        nextStudents = prev.students.map((s) => {
          if (s.id !== mov.studentId) return s;
          if (mov.type === 'CONGE') return { ...s, statut: 'CONGE' };
          if (mov.type === 'ABANDON') return { ...s, statut: 'ABANDON' };
          if (mov.type === 'REPRISE_DOSSIER')
            return { ...s, statut: 'DOSSIER_OUVERT', conditionsPassageRemplies: true };
          if (mov.type === 'TRANSFERT' && mov.entiteCible)
            return { ...s, entityId: mov.entiteCible };
          return s;
        });
      }
      return {
        ...prev,
        students: nextStudents,
        movements: prev.movements.map((m) =>
          m.id === movementId
            ? { ...m, statut, traitePar: currentUser.nomComplet }
            : m
        ),
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: mov.entityId,
            module: 'movements',
            action: `Décision mouvement (${mov.type})`,
            cible: mov.studentId,
            apres: statut,
            niveau: 'SENSIBLE',
          },
          ...prev.auditLogs,
        ],
      };
    });
    pushToast({ titre: `Demande ${statut === 'APPROUVE' ? 'approuvée' : 'refusée'}`, type: 'SUCCES' });
  };

  const updateEntityConfig = async (
    entityId: EntityCode,
    patch: Partial<EntityConfig>
  ) => {
    if (
      activeRole === 'AUDITEUR' ||
      activeRole === 'PROFESSEUR' ||
      activeRole === 'ETUDIANT'
    ) {
      pushToast({
        titre: 'Accès refusé',
        message: 'Votre rôle ne permet pas de modifier la configuration d’une entité.',
        type: 'ERREUR',
      });
      return;
    }
    if (
      (activeRole === 'DOYEN' || activeRole === 'SECRETARIAT') &&
      currentUser.entityId !== 'DREG' &&
      currentUser.entityId !== entityId
    ) {
      pushToast({
        titre: 'Isolation par entité',
        message: 'Vous ne pouvez modifier que les paramètres de votre propre entité.',
        type: 'ERREUR',
      });
      return;
    }
    const merged: EntityConfig = {
      ...db.entityConfigs[entityId],
      ...patch,
    };
    if (patch.seuilSucces !== undefined && patch.seuilRepriseMax === undefined) {
      merged.seuilRepriseMax = merged.seuilSucces;
    }
    if (patch.seuilRepriseMin !== undefined && patch.seuilEchec === undefined) {
      merged.seuilEchec = merged.seuilRepriseMin;
    }
    const validationErr = validateEntityConfig(merged);
    if (validationErr) {
      pushToast({
        titre: 'Configuration invalide',
        message: validationErr,
        type: 'ERREUR',
      });
      return;
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await updateEntityConfigApi(entityId, merged);
        setDb((prev) => ({
          ...prev,
          entityConfigs: {
            ...prev.entityConfigs,
            [entityId]: updated,
          },
        }));
        pushToast({
          titre: `Règlement ${entityId} mis à jour`,
          message: 'Le moteur de règles applique immédiatement les nouveaux seuils.',
          type: 'SUCCES',
        });
      } catch (err) {
        pushToast({
          titre: 'Enregistrement impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }

    setDb((prev) => ({
      ...prev,
      entityConfigs: {
        ...prev.entityConfigs,
        [entityId]: merged,
      },
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId,
          module: 'constants',
          action: 'Mise à jour des constantes réglementaires',
          cible: entityId,
          apres: Object.keys(patch).join(', '),
          niveau: 'CRITIQUE',
        },
        ...prev.auditLogs,
      ],
    }));
    pushToast({
      titre: `Règlement ${entityId} mis à jour`,
      message: 'Le moteur de règles applique immédiatement les nouveaux seuils.',
      type: 'SUCCES',
    });
  };

  const createEntity: GP7ContextValue['createEntity'] = async (input) => {
    if (activeRole !== 'ADMIN' && activeRole !== 'REGISTRAIRE_CENTRAL') {
      return {
        ok: false,
        message:
          'Seul l’Administrateur ou le Registraire central peut créer une nouvelle entité UEH.',
      };
    }

    const code = input.code
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '');
    if (code.length < 2 || code.length > 12) {
      return {
        ok: false,
        message:
          'Le code d’entité doit comporter entre 2 et 12 caractères alphanumériques (ex. FDSE, FMP, INAGHEI).',
      };
    }
    if (code === 'DREG') {
      return {
        ok: false,
        message: 'Le code DREG est réservé à la Direction centrale du Registraire.',
      };
    }
    if (db.entityConfigs[code]) {
      return {
        ok: false,
        message: `Une entité portant le code « ${code} » existe déjà.`,
      };
    }

    const sigle = input.sigle.trim() || code;
    const isCohorte = input.systeme === 'COHORTE';
    const seuilSucces = Number(input.seuilSucces);
    const seuilRepriseMin = Number(input.seuilRepriseMin);
    const noteEliminatoire = Number(input.noteEliminatoire);
    const passableMax = Math.max(seuilSucces, 67.99);

    const newConfig: EntityConfig = {
      id: code,
      sigle,
      nomComplet: input.nomComplet.trim(),
      systeme: input.systeme,
      adresse: input.adresse.trim() || 'Port-au-Prince, Haïti',
      telephone: input.telephone.trim() || '+509 2222-4000',
      email:
        input.email.trim() || `registrariat.${code.toLowerCase()}@ueh.edu.ht`,
      doyen: input.doyen.trim(),
      registraireEntite: input.registraireEntite.trim(),
      propedeutiqueDuree: isCohorte ? '2 ans' : '1 an',
      specialiteOptionsCount: 2,
      specialiteDuree: isCohorte ? '2 ans' : '3 ans',
      periodesDescription: isCohorte
        ? '2 quadrimestres (Octobre – Juin)'
        : '2 sessions (Octobre – Juillet)',
      periodeRepriseDescription: 'Session de reprise (Juillet – Septembre)',
      seuilSucces,
      seuilRepriseMin,
      seuilRepriseMax: seuilSucces,
      seuilEchec: seuilRepriseMin,
      noteEliminatoire,
      creditsRequisNiveau: Number(input.creditsRequisNiveau) || 30,
      coursMinSpecialite: 5,
      coursMaxSpecialite: 8,
      coursReussisNiveau1: 8,
      maxReprisesParCours: Number(input.maxReprisesParCours) || 2,
      tauxReussiteApresRepriseMin: 50,
      creditsOptionnelsMaxParPeriode: 6,
      formatCodeEtudiant:
        db.platformConfig.formatMatriculeGlobal || 'UEH-AAAA-ENT-NNNNN',
      fraisScolariteAnnuelHTG: Number(input.fraisScolariteAnnuelHTG) || 1250,
      couleurAccent: input.couleurAccent || '#14307A',
      siteWeb: `https://${code.toLowerCase()}.ueh.edu.ht`,
      deviseEntite:
        input.deviseEntite?.trim() ||
        'Excellence académique et service à la nation',
      boitePostale: 'Port-au-Prince, Haïti',
      piedPageActes: `Acte officiel visé par le Décanat de ${sigle} et la Direction du Bureau du Registraire (UEH).`,
      inscriptionAdmissionOuverte: true,
      horairesAdmission: ['AM', 'PM'],
      reglementResume: isCohorte
        ? `Cohorte · Succès M ≥ ${seuilSucces} · Reprise ${seuilRepriseMin} ≤ M < ${seuilSucces} · Échec M < ${seuilRepriseMin}`
        : `Crédit · Succès M ≥ ${seuilSucces} · Reprise ${seuilRepriseMin} ≤ M < ${seuilSucces} · ≥ ${Number(input.creditsRequisNiveau) || 30} crédits`,
      mentions: [
        { code: 'TRES_BIEN', label: 'Très Bien', minScore: 85, maxScore: 100 },
        { code: 'BIEN', label: 'Bien', minScore: 75, maxScore: 84.99 },
        {
          code: 'ASSEZ_BIEN',
          label: 'Assez Bien',
          minScore: Math.min(74.99, passableMax + 0.01),
          maxScore: 74.99,
        },
        {
          code: 'PASSABLE',
          label: 'Passable',
          minScore: seuilSucces,
          maxScore: Math.min(74.98, passableMax),
        },
        {
          code: 'AJOURNE',
          label: 'Ajourné',
          minScore: 0,
          maxScore: Math.max(0, seuilSucces - 0.01),
        },
      ],
    };

    const validationErr = validateEntityConfig(newConfig);
    if (validationErr) {
      return { ok: false, message: validationErr };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const created = await createEntityApi({
          ...input,
          code,
          sigle,
          seuilSucces,
          seuilRepriseMin,
          noteEliminatoire,
          creditsRequisNiveau: newConfig.creditsRequisNiveau,
          maxReprisesParCours: newConfig.maxReprisesParCours,
          fraisScolariteAnnuelHTG: newConfig.fraisScolariteAnnuelHTG,
          programmeInitialCode: input.programmeInitialCode?.trim().toUpperCase() || `${code}-PROP`,
          programmeInitialNom:
            input.programmeInitialNom?.trim() || `Tronc commun / Programme initial (${sigle})`,
          couleurAccent: newConfig.couleurAccent,
        });
        await hydrateAllFromApi();
        pushToast({
          titre: `Entité ${created.sigle} créée`,
          message: 'Calendrier, programme initial et direction enregistrés.',
          type: 'SUCCES',
        });
        return {
          ok: true,
          entityId: created.id,
          message: `Entité ${created.sigle} ajoutée au système.`,
        };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const activeYear = db.platformConfig.anneeAcademiqueActive || '2025-2026';
    const initialPeriod: AcademicPeriod = {
      id: `PER-${code}-${Date.now().toString().slice(-4)}`,
      entityId: code,
      anneeAcademique: activeYear,
      code: `${code}-${activeYear}-1`,
      nom: isCohorte
        ? `Quadrimestre 1 (${activeYear})`
        : `Session 1 (${activeYear})`,
      type: isCohorte ? 'QUADRIMESTRE' : 'SESSION',
      dateDebut: `${activeYear.slice(0, 4)}-10-01`,
      dateFin: `${Number(activeYear.slice(0, 4)) + 1}-03-15`,
      inscriptionOuverte: true,
      modificationChoixOuverte: true,
      notesPubliees: false,
      statut: 'EN_COURS',
    };

    const prgCode =
      input.programmeInitialCode?.trim().toUpperCase() || `${code}-PROP`;
    const prgNom =
      input.programmeInitialNom?.trim() ||
      `Tronc commun / Programme initial (${sigle})`;
    const initialProgram: Program = {
      id: `PRG-${code}-${Date.now().toString().slice(-4)}`,
      entityId: code,
      departement: `Décanat — ${sigle}`,
      code: prgCode,
      nom: prgNom,
      type: 'PROPEDEUTIQUE',
      niveau: 'Niveau 1',
      dureeAnnees: isCohorte ? 2 : 1,
      creditsTotalRequis: newConfig.creditsRequisNiveau,
      actif: true,
    };

    const cleanDeanName = newConfig.doyen
      .replace(/^Prof\.\s*/i, '')
      .replace(/,.*$/, '')
      .trim();
    const parts = cleanDeanName.split(/\s+/);
    const deanPrenom = parts[0] || 'Direction';
    const deanNom = parts.slice(1).join(' ') || sigle;
    const initialProfessor: Professor = {
      id: `PRF-${code}-${Date.now().toString().slice(-4)}`,
      entityId: code,
      matricule: `PROF-${code}-001`,
      nom: deanNom,
      prenom: deanPrenom,
      sexe: 'M',
      grade: 'Prof.',
      specialite: prgNom,
      email: newConfig.email,
      telephone: newConfig.telephone,
      statut: 'TITULAIRE',
    };

    const defaultRooms: AdmissionRoom[] = [
      {
        id: `SAL-ADM-${code}-AM1`,
        entityId: code,
        nom: `Salle Concours ${sigle}-A (Matin)`,
        capacite: 45,
        horaire: 'AM',
      },
      {
        id: `SAL-ADM-${code}-PM1`,
        entityId: code,
        nom: `Salle Concours ${sigle}-B (Après-midi)`,
        capacite: 40,
        horaire: 'PM',
      },
    ];

    const newDeanUser = buildDefaultDeanForEntity(newConfig);

    setDb((prev) => {
      const hasDeanForEntity = prev.users.some(
        (u) => u.role === 'DOYEN' && u.entityId === code
      );
      return {
        ...prev,
        entityConfigs: {
          ...prev.entityConfigs,
          [code]: newConfig,
        },
        users: hasDeanForEntity ? prev.users : [...prev.users, newDeanUser],
        periods: [initialPeriod, ...prev.periods],
        programs: [initialProgram, ...prev.programs],
        professors: [initialProfessor, ...prev.professors],
        admissionRooms: [...prev.admissionRooms, ...defaultRooms],
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: code,
            module: 'constants',
            action: 'Création d’une nouvelle entité universitaire UEH',
            cible: `${code} — ${newConfig.nomComplet}`,
            apres: `Régime ${newConfig.systeme} · Programme ${prgCode}`,
            niveau: 'CRITIQUE',
          },
          ...prev.auditLogs,
        ],
      };
    });

    pushToast({
      titre: `Entité ${sigle} créée`,
      message: `Calendrier, programme initial (${prgCode}) et direction enregistrés.`,
      type: 'SUCCES',
    });

    return {
      ok: true,
      entityId: code,
      message: `Entité ${sigle} ajoutée au système.`,
    };
  };

  const updatePlatformConfig = async (patch: Partial<PlatformConfig>): Promise<boolean> => {
    if (activeRole !== 'ADMIN') {
      pushToast({
        titre: 'Accès refusé — Superuser requis',
        message: 'Seul le profil Superuser (ADMIN) peut modifier la configuration générale de la plateforme.',
        type: 'ERREUR',
      });
      return false;
    }
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await updatePlatformConfigApi(patch);
        setDb((prev) => ({
          ...prev,
          platformConfig: updated,
        }));
        if (patch.anneeAcademiqueActive) {
          setActivePeriodCode(patch.anneeAcademiqueActive);
        }
        pushToast({
          titre: 'Configuration générale enregistrée',
          message: 'Les paramètres globaux de la plateforme GP7 Web ont été appliqués.',
          type: 'SUCCES',
        });
        return true;
      } catch (err) {
        pushToast({
          titre: 'Erreur lors de l’enregistrement',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
        return false;
      }
    }
    setDb((prev) => {
      const nextConfig: PlatformConfig = {
        ...prev.platformConfig,
        ...patch,
      };
      return {
        ...prev,
        platformConfig: nextConfig,
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: 'DREG',
            module: 'platform_config',
            action: 'Mise à jour de la configuration générale de la plateforme',
            cible: Object.keys(patch).join(', '),
            niveau: patch.modeMaintenance !== undefined ? 'CRITIQUE' : 'SENSIBLE',
          },
          ...prev.auditLogs,
        ],
      };
    });
    if (patch.anneeAcademiqueActive) {
      setActivePeriodCode(patch.anneeAcademiqueActive);
    }
    pushToast({
      titre: 'Configuration générale enregistrée',
      message: 'Les paramètres globaux de la plateforme GP7 Web ont été appliqués.',
      type: 'SUCCES',
    });
    return true;
  };

  const resetPlatformConfig = async (): Promise<boolean> => {
    if (activeRole !== 'ADMIN') {
      pushToast({
        titre: 'Accès refusé — Superuser requis',
        message: 'Seul le profil Superuser (ADMIN) peut réinitialiser la configuration générale.',
        type: 'ERREUR',
      });
      return false;
    }
    if (IS_BACKEND_API_MODE) {
      try {
        const resetCfg = await resetPlatformConfigApi();
        setDb((prev) => ({
          ...prev,
          platformConfig: resetCfg,
        }));
        setActivePeriodCode(resetCfg.anneeAcademiqueActive);
        pushToast({
          titre: 'Configuration générale restaurée',
          message: 'Les paramètres globaux UEH par défaut ont été rétablis.',
          type: 'INFO',
        });
        return true;
      } catch (err) {
        pushToast({
          titre: 'Réinitialisation impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
        return false;
      }
    }
    setDb((prev) => ({
      ...prev,
      platformConfig: { ...DEFAULT_PLATFORM_CONFIG },
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: 'DREG',
          module: 'platform_config',
          action: 'Réinitialisation de la configuration générale de la plateforme',
          cible: 'Paramètres globaux UEH',
          niveau: 'CRITIQUE',
        },
        ...prev.auditLogs,
      ],
    }));
    setActivePeriodCode(DEFAULT_PLATFORM_CONFIG.anneeAcademiqueActive);
    pushToast({
      titre: 'Configuration générale restaurée',
      message: 'Les paramètres globaux UEH par défaut ont été rétablis.',
      type: 'INFO',
    });
    return true;
  };

  const togglePeriodFlags: GP7ContextValue['togglePeriodFlags'] = async (
    periodId,
    patch
  ) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await updatePeriodApi(periodId, patch);
        setDb((prev) => ({
          ...prev,
          periods: prev.periods.map((p) => (p.id === periodId ? updated : p)),
        }));
        pushToast({ titre: 'Période académique mise à jour', type: 'SUCCES' });
      } catch (err) {
        pushToast({
          titre: 'Mise à jour impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      periods: prev.periods.map((p) =>
        p.id === periodId ? { ...p, ...patch } : p
      ),
    }));
    pushToast({ titre: 'Période académique mise à jour', type: 'SUCCES' });
  };

  const addCourse = async (course: Omit<Course, 'id'>) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const created = await createCourseApi(course);
        setDb((prev) => ({ ...prev, courses: [created, ...prev.courses] }));
        pushToast({ titre: `Cours ${created.code} ajouté`, type: 'SUCCES' });
      } catch (err) {
        pushToast({
          titre: 'Ajout de cours impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      courses: [{ ...course, id: `CRS-${course.entityId}-${course.code}` }, ...prev.courses],
    }));
    pushToast({ titre: `Cours ${course.code} ajouté`, type: 'SUCCES' });
  };

  const addProgram = async (program: Omit<Program, 'id'>) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const created = await createProgramApi(program);
        setDb((prev) => ({ ...prev, programs: [created, ...prev.programs] }));
        pushToast({ titre: `Programme « ${created.nom} » créé`, type: 'SUCCES' });
      } catch (err) {
        pushToast({
          titre: 'Création de programme impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      programs: [{ ...program, id: `PRG-${program.entityId}-${Date.now().toString().slice(-4)}` }, ...prev.programs],
    }));
    pushToast({ titre: `Programme « ${program.nom} » créé`, type: 'SUCCES' });
  };

  const addExam = async (exam: Omit<ExamSchedule, 'id'>) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const created = await createExamScheduleApi(exam);
        setDb((prev) => ({ ...prev, exams: [created, ...prev.exams] }));
        pushToast({ titre: 'Épreuve programmée', type: 'SUCCES' });
      } catch (err) {
        pushToast({
          titre: 'Programmation impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      exams: [{ ...exam, id: `EXM-${Date.now()}` }, ...prev.exams],
    }));
    pushToast({ titre: 'Épreuve programmée', type: 'SUCCES' });
  };

  const addTimetableEntry = async (entry: Omit<RoomTimetableEntry, 'id'>) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const created = await createTimetableEntryApi(entry);
        setDb((prev) => ({ ...prev, timetables: [created, ...prev.timetables] }));
        pushToast({ titre: 'Séance ajoutée à l’emploi du temps', type: 'SUCCES' });
      } catch (err) {
        pushToast({
          titre: 'Ajout de séance impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      timetables: [{ ...entry, id: `TT-${Date.now()}` }, ...prev.timetables],
    }));
    pushToast({ titre: 'Séance ajoutée à l’emploi du temps', type: 'SUCCES' });
  };

  const addThesis = async (thesis: Omit<ThesisDefense, 'id'>) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const created = await createThesisDefenseApi(thesis);
        setDb((prev) => ({ ...prev, theses: [created, ...prev.theses] }));
        pushToast({ titre: `Procès-verbal ${created.numeroPV} enregistré`, type: 'SUCCES' });
      } catch (err) {
        pushToast({
          titre: 'Enregistrement impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      theses: [{ ...thesis, id: `THS-${Date.now()}` }, ...prev.theses],
    }));
    pushToast({ titre: `Procès-verbal ${thesis.numeroPV} enregistré`, type: 'SUCCES' });
  };

  const assignProfessorToCourse = async (courseId: string, professorId: string) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await assignProfessorCourseApi(courseId, professorId);
        setDb((prev) => ({
          ...prev,
          courses: prev.courses.map((c) => (c.id === courseId ? updated : c)),
        }));
        pushToast({ titre: 'Affectation professorale enregistrée', type: 'SUCCES' });
      } catch (err) {
        pushToast({
          titre: 'Affectation impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      courses: prev.courses.map((c) =>
        c.id === courseId ? { ...c, professeurId: professorId } : c
      ),
    }));
    pushToast({ titre: 'Affectation professorale enregistrée', type: 'SUCCES' });
  };

  const importAdmissionAsStudent = async (admissionId: string): Promise<Student | null> => {
    const adm = db.admissions.find((a) => a.id === admissionId);
    if (!adm || adm.statutImport === 'IMMATRICULE') return null;

    const admNifDigits = normalizeNifDigits(adm.nif || '');
    const admCinDigits = normalizeCinDigits(adm.cin || '');
    const matchedProfile = db.admissionProfiles.find(
      (p) =>
        (admNifDigits && normalizeNifDigits(p.nif || '') === admNifDigits) ||
        (admCinDigits && normalizeCinDigits(p.ninu || '') === admCinDigits)
    );
    const linkedStudentIds = matchedProfile
      ? db.admissionApplications
          .filter((a) => a.candidatId === matchedProfile.id && a.studentIdGP7)
          .map((a) => a.studentIdGP7!)
      : [];
    const refYearMatch = adm.referenceAdmission.match(/-(20\d{2})-/);
    const matchedBridgeApp = db.admissionApplications.find(
      (a) =>
        a.entityId === adm.entityId &&
        adm.referenceAdmission.includes(a.numeroDossier)
    );
    const admCampaign = normalizeCampaignYear(
      matchedBridgeApp?.anneeAcademique ||
        refYearMatch?.[1] ||
        db.platformConfig.anneeAcademiqueActive ||
        '2025-2026'
    );

    const { blockingTracks } = findCampaignAdmissionConflicts(db.students, {
      nif: adm.nif,
      cin: adm.cin,
      email: matchedProfile?.email,
      linkedStudentIds,
      targetEntityId: adm.entityId,
      targetCampaign: admCampaign,
    });

    if (blockingTracks.length > 0) {
      const activeSummary = formatStudentTracksSummary(blockingTracks);
      if (!IS_BACKEND_API_MODE) {
        setDb((prev) => ({
          ...prev,
          auditLogs: [
            {
              id: `AUD-${Date.now()}`,
              horodatage: nowStamp(),
              utilisateur: currentUser.nomComplet,
              role: activeRole,
              entityId: adm.entityId,
              module: 'imports_exports',
              action: 'Immatriculation bloquée — Parcours universitaire actif détecté',
              cible: `${adm.referenceAdmission} (${activeSummary})`,
              niveau: 'CRITIQUE',
            },
            ...prev.auditLogs,
          ],
        }));
      }
      pushToast({
        titre: 'Immatriculation bloquée — Parcours actif',
        message: `Ce candidat possède déjà un parcours universitaire actif incompatible (${activeSummary}). Clôturez d’abord ce parcours (Dossier fermé, Abandon ou Diplômé).`,
        type: 'ERREUR',
      });
      return null;
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const res = await immatriculateAdmissionImportApi(admissionId);
        await hydrateAllFromApi();
        pushToast({
          titre: 'Étudiant immatriculé',
          message: `Code attribué : ${res.student.codeEtudiant}`,
          type: 'SUCCES',
        });
        return res.student;
      } catch (err) {
        pushToast({
          titre: 'Immatriculation impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
        return null;
      }
    }

    const entStudents = db.students.filter((s) => s.entityId === adm.entityId);
    const maxSeq = entStudents.reduce((acc, s) => {
      const m = s.codeEtudiant.match(/(\d+)$/);
      const n = m ? Number(m[1]) : 0;
      return n > acc ? n : acc;
    }, 100);
    const seq = Math.max(101, maxSeq + 1);
    const yearPrefix = admCampaign.slice(0, 4) || '2025';
    const codeEtudiant = `UEH-${yearPrefix}-${adm.entityId}-${String(seq).padStart(5, '0')}`;
    const prg = db.programs.find((p) => p.id === adm.programId);

    const newStudent: Student = {
      id: `STU-${adm.entityId}-${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      codeEtudiant,
      nif: adm.nif,
      cin: adm.cin,
      nom: adm.nom,
      prenom: adm.prenom,
      sexe: adm.sexe,
      dateNaissance: adm.dateNaissance,
      lieuNaissance: adm.lieuNaissance,
      email: matchedProfile?.email || `${adm.prenom.toLowerCase()}.${adm.nom.toLowerCase()}@etu.ueh.edu.ht`,
      telephone: matchedProfile?.telephone || '+509 4800-0000',
      adresse: matchedProfile ? `${matchedProfile.adresse}, ${matchedProfile.ville}` : 'Port-au-Prince, Haïti',
      entityId: adm.entityId,
      programId: adm.programId,
      niveauActuel: prg?.niveau || 'Niveau 1',
      promotion: `Promo ${yearPrefix}`,
      statut: 'DOSSIER_OUVERT',
      fraisAcquittes: adm.fraisAdmissionPayes,
      conditionsPassageRemplies: true,
      verificationDossierEffectuee: true,
      sourceAdmission: 'admission.ueh.edu.ht',
      campagneAdmission: admCampaign,
      avatarCouleur: '#14307A',
      dateEntree: nowStamp().slice(0, 10),
    };

    const targetPeriod =
      db.periods.find(
        (p) =>
          p.entityId === adm.entityId &&
          p.statut === 'EN_COURS' &&
          normalizeCampaignYear(p.anneeAcademique) === admCampaign
      ) ||
      db.periods.find((p) => p.entityId === adm.entityId && p.statut === 'EN_COURS') ||
      db.periods.find((p) => p.entityId === adm.entityId);

    const carryoverItems = findEligiblePreparatoryCarryoverGrades({
      students: db.students,
      grades: db.grades,
      courses: db.courses,
      programs: db.programs,
      identity: {
        nif: adm.nif,
        cin: adm.cin,
        email: matchedProfile?.email,
        linkedStudentIds,
        excludeStudentId: newStudent.id,
        entityId: adm.entityId,
        targetCampaign: admCampaign,
        seuilSucces: db.entityConfigs[adm.entityId]?.seuilSucces,
      },
    });
    const carriedOverGrades = buildCarriedOverGradeRecords({
      items: carryoverItems,
      newStudent,
      targetPeriodId: targetPeriod?.id,
      dateSaisie: nowStamp().slice(0, 10),
      timestamp: nowStamp(),
      saisiPar: currentUser.nomComplet,
      actorRole: activeRole,
    });

    setDb((prev) => ({
      ...prev,
      students: [newStudent, ...prev.students],
      grades: [...carriedOverGrades, ...prev.grades],
      admissions: prev.admissions.map((a) =>
        a.id === admissionId ? { ...a, statutImport: 'IMMATRICULE' } : a
      ),
      auditLogs: [
        ...(carriedOverGrades.length > 0
          ? [
              {
                id: `AUD-REP-${Date.now()}`,
                horodatage: nowStamp(),
                utilisateur: currentUser.nomComplet,
                role: activeRole,
                entityId: adm.entityId,
                module: 'imports_exports' as const,
                action: 'Report automatique des notes propédeutiques (UEH)',
                cible: `${codeEtudiant} · ${carriedOverGrades.length} matière(s) conservée(s)`,
                apres: carryoverItems
                  .map((x) => `${x.course.code} (${x.sourceGrade.moyenneCours.toFixed(2)})`)
                  .join(', '),
                niveau: 'SENSIBLE' as const,
              },
            ]
          : []),
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: adm.entityId,
          module: 'imports_exports',
          action: 'Immatriculation depuis admission.ueh.edu.ht',
          cible: `${adm.referenceAdmission} -> ${codeEtudiant}`,
          niveau: 'SENSIBLE',
        },
        ...prev.auditLogs,
      ],
    }));

    pushToast({
      titre: 'Étudiant immatriculé',
      message:
        carriedOverGrades.length > 0
          ? `Code attribué : ${codeEtudiant} · ${carriedOverGrades.length} note(s) propédeutique(s) réussie(s) reportée(s) automatiquement.`
          : `Code attribué : ${codeEtudiant}`,
      type: 'SUCCES',
    });
    return newStudent;
  };

  // ==================== ACTIONS MODULE ADMISSION UEH ====================
  const canManageAdmissionForEntity = (entityId: EntityCode): boolean => {
    if (activeRole === 'ADMIN' || activeRole === 'REGISTRAIRE_CENTRAL') {
      return activeScope === 'DREG' || activeScope === entityId;
    }
    if (activeRole === 'DOYEN' || activeRole === 'SECRETARIAT') {
      return (
        (currentUser.entityId === 'DREG' || currentUser.entityId === entityId) &&
        (activeScope === 'DREG' || activeScope === entityId)
      );
    }
    return false;
  };

  const upsertAdmissionProfile: GP7ContextValue['upsertAdmissionProfile'] = async (
    profile
  ) => {
    if (activeRole === 'AUDITEUR' || activeRole === 'PROFESSEUR') {
      return {
        ok: false,
        message: 'Votre rôle est en lecture seule pour les dossiers candidats.',
      };
    }
    if (!profile.nom.trim() || !profile.prenom.trim()) {
      return { ok: false, message: 'Le nom et le prénom du candidat sont requis.' };
    }
    const normalizedPhone =
      buildHaitiFullPhone(profile.telephone) || profile.telephone.trim();
    if (!normalizedPhone) {
      return {
        ok: false,
        message: 'Le numéro de téléphone (+509) est obligatoire dans votre profil candidat.',
      };
    }
    if (!isValidPhone(normalizedPhone)) {
      return {
        ok: false,
        message: 'Numéro de téléphone haïtien invalide (8 chiffres requis après +509).',
      };
    }
    const cleanNif = profile.nif?.trim() || '';
    const cleanNinu = profile.ninu?.trim() || '';
    if (cleanNif && cleanNinu) {
      return {
        ok: false,
        message: 'Veuillez renseigner soit le NIF, soit le CIN / NINU, pas les deux.',
      };
    }
    if (cleanNif && !isValidHaitiNif(cleanNif)) {
      return {
        ok: false,
        message: 'Le NIF doit contenir exactement 10 chiffres (ex. 123-456-789-0).',
      };
    }
    if (cleanNinu && !isValidHaitiCin(cleanNinu)) {
      return {
        ok: false,
        message: 'Le CIN / NINU doit contenir uniquement des chiffres et tirets (10 à 17 chiffres).',
      };
    }

    const cleanEmail = (profile.email || '').trim().toLowerCase();
    const trimmedSchoolName = (profile.etablissementScolaire || '').trim();
    const trimmedSchoolYear = (profile.anneeObtention || '').trim() || '2025';
    let syncedEcoles: AdmissionPriorSchool[] = [...profile.ecoles];
    if (trimmedSchoolName) {
      const existingIdx = syncedEcoles.findIndex(
        (s) => s.nom.trim().toLowerCase() === trimmedSchoolName.toLowerCase()
      );
      if (existingIdx === -1) {
        const entry: AdmissionPriorSchool = {
          id: `ECO-${Date.now()}`,
          nom: trimmedSchoolName,
          zone: profile.ville?.trim() || 'Port-au-Prince',
          anneeObtention: trimmedSchoolYear,
        };
        syncedEcoles =
          syncedEcoles.length <= 1 ? [entry] : [entry, ...syncedEcoles];
      } else {
        const matched = syncedEcoles[existingIdx];
        const yearChanged =
          Boolean(trimmedSchoolYear) &&
          matched.anneeObtention !== trimmedSchoolYear;
        const updatedMatched: AdmissionPriorSchool = {
          ...matched,
          id: yearChanged ? `ECO-${Date.now()}` : matched.id,
          anneeObtention: trimmedSchoolYear || matched.anneeObtention,
        };
        syncedEcoles = [
          updatedMatched,
          ...syncedEcoles.filter((_, idx) => idx !== existingIdx),
        ];
      }
    }

    const normalizedProfile: AdmissionCandidateProfile = {
      ...profile,
      etablissementScolaire:
        trimmedSchoolName || syncedEcoles[0]?.nom || '',
      anneeObtention:
        trimmedSchoolYear || syncedEcoles[0]?.anneeObtention || '2025',
      ecoles: syncedEcoles,
      email: cleanEmail,
      telephone: normalizedPhone,
      nif: cleanNif ? formatHaitiNif(cleanNif) : '',
      ninu: cleanNinu,
    };

    if (IS_BACKEND_API_MODE) {
      try {
        const savedProfile = await upsertAdmissionProfileApi(normalizedProfile);
        setDb((prev) => ({
          ...prev,
          admissionProfiles: prev.admissionProfiles.some((p) => p.id === savedProfile.id)
            ? prev.admissionProfiles.map((p) => (p.id === savedProfile.id ? savedProfile : p))
            : [savedProfile, ...prev.admissionProfiles],
        }));
        pushToast({
          titre: 'Dossier candidat enregistré (API)',
          message: `${savedProfile.prenom} ${savedProfile.nom}`,
          type: 'SUCCES',
        });
        return { ok: true, profile: savedProfile, message: 'Profil candidat enregistré.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const existingById = db.admissionProfiles.find((p) => p.id === normalizedProfile.id);
    const matchingCandidates = !existingById
      ? db.admissionProfiles
          .filter(
            (p) =>
              (normalizedProfile.userId && p.userId === normalizedProfile.userId) ||
              (cleanEmail && (p.email || '').trim().toLowerCase() === cleanEmail)
          )
          .sort((a, b) => {
            const countA = db.admissionApplications.filter((app) => app.candidatId === a.id).length;
            const countB = db.admissionApplications.filter((app) => app.candidatId === b.id).length;
            return countB - countA;
          })
      : [];
    const existingRecord = existingById || matchingCandidates[0];
    const autoLinkedUser = !normalizedProfile.userId
      ? db.users.find(
          (u) =>
            (u.role === 'CANDIDAT' || u.role === 'ETUDIANT') &&
            doesAdmissionProfileMatchUser(normalizedProfile, u)
        )
      : undefined;

    const savedProfile: AdmissionCandidateProfile = {
      ...normalizedProfile,
      id: existingRecord?.id || normalizedProfile.id || `CAND-${Date.now()}`,
      userId: normalizedProfile.userId || existingRecord?.userId || autoLinkedUser?.id,
      dossierBase: normalizedProfile.dossierBase ?? existingRecord?.dossierBase,
    };

    const exists = Boolean(existingRecord);
    const auditEntry: AdmissionAuditEntry = {
      id: `ADMAUD-${Date.now()}`,
      horodatage: nowStamp(),
      utilisateur: currentUser.nomComplet,
      entityId: activeScope,
      action: 'MODIFICATION_DOSSIER',
      details: `${exists ? 'Mise à jour' : 'Création'} du profil candidat ${savedProfile.prenom} ${savedProfile.nom}.`,
    };

    setDb((prev) => ({
      ...prev,
      admissionProfiles: exists
        ? prev.admissionProfiles.map((p) =>
            p.id === savedProfile.id ? savedProfile : p
          )
        : [savedProfile, ...prev.admissionProfiles],
      admissionAuditLogs: [auditEntry, ...prev.admissionAuditLogs],
    }));

    pushToast({
      titre: 'Dossier candidat enregistré',
      message: `${savedProfile.prenom} ${savedProfile.nom}`,
      type: 'SUCCES',
    });
    return { ok: true, profile: savedProfile, message: 'Profil candidat enregistré.' };
  };

  const removeAdmissionDocument: GP7ContextValue['removeAdmissionDocument'] = async (
    profileId,
    docId
  ) => {
    const isTempProfile =
      !profileId ||
      profileId.startsWith('CAND-TMP') ||
      /^CAND-\d{10,}$/.test(profileId);
    const isTempDoc = !docId || /^DOC-\d{10,}$/.test(docId);

    if (IS_BACKEND_API_MODE && !isTempProfile && !isTempDoc) {
      try {
        await removeAdmissionDocumentApi(profileId, docId);
      } catch (err) {
        if (!(err instanceof ApiRequestError && err.status === 404)) {
          throw err;
        }
      }
    }

    setDb((prev) => ({
      ...prev,
      admissionProfiles: prev.admissionProfiles.map((p) =>
        p.id === profileId
          ? { ...p, documents: p.documents.filter((d) => d.id !== docId) }
          : p
      ),
    }));
  };

  const saveAdmissionDraft: GP7ContextValue['saveAdmissionDraft'] = async (input) => {
    if (activeRole === 'AUDITEUR' || activeRole === 'PROFESSEUR') {
      return { ok: false, message: 'Accès non autorisé.' };
    }
    const entityCfg = db.entityConfigs[input.entityId];
    if (!entityCfg) {
      return { ok: false, message: 'Entité UEH introuvable.' };
    }
    if (
      db.admissionApplications.some(
        (a) =>
          a.candidatId === input.candidatId &&
          a.entityId === input.entityId &&
          a.anneeAcademique === input.anneeAcademique
      )
    ) {
      return {
        ok: false,
        message: `Vous êtes déjà inscrit(e) dans l'entité ${entityCfg.sigle} pour la campagne ${input.anneeAcademique}.`,
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const draft = await saveAdmissionDraftApi(input);
        setDb((prev) => ({
          ...prev,
          admissionDrafts: prev.admissionDrafts.some((d) => d.id === draft.id)
            ? prev.admissionDrafts.map((d) => (d.id === draft.id ? draft : d))
            : [draft, ...prev.admissionDrafts],
        }));
        pushToast({
          titre: 'Brouillon sauvegardé (API)',
          message: `Candidature ${input.entityId} (${input.optionNom}) mise en attente.`,
          type: 'INFO',
        });
        return { ok: true, draft, message: 'Brouillon enregistré.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const existing = db.admissionDrafts.find(
      (d) =>
        d.candidatId === input.candidatId &&
        d.entityId === input.entityId &&
        d.anneeAcademique === input.anneeAcademique
    );
    const draft: AdmissionDraft = {
      id: existing?.id || `DRF-${Date.now()}`,
      candidatId: input.candidatId,
      entityId: input.entityId,
      optionNom: input.optionNom,
      anneeAcademique: input.anneeAcademique,
      horaire: input.horaire,
      seq: input.seq.replace(/\D/g, ''),
      till: input.till.replace(/\D/g, ''),
      dateDepot: input.dateDepot,
      dateModification: nowStamp(),
    };
    setDb((prev) => ({
      ...prev,
      admissionDrafts: existing
        ? prev.admissionDrafts.map((d) => (d.id === existing.id ? draft : d))
        : [draft, ...prev.admissionDrafts],
    }));
    pushToast({
      titre: 'Brouillon sauvegardé',
      message: `Candidature ${input.entityId} (${input.optionNom}) mise en attente.`,
      type: 'INFO',
    });
    return { ok: true, draft, message: 'Brouillon enregistré.' };
  };

  const deleteAdmissionDraft: GP7ContextValue['deleteAdmissionDraft'] = async (draftId) => {
    if (IS_BACKEND_API_MODE) {
      await deleteAdmissionDraftApi(draftId).catch(() => undefined);
    }
    setDb((prev) => ({
      ...prev,
      admissionDrafts: prev.admissionDrafts.filter((d) => d.id !== draftId),
    }));
    pushToast({ titre: 'Brouillon supprimé', type: 'INFO' });
  };

  const submitAdmissionApplication: GP7ContextValue['submitAdmissionApplication'] = async (
    input
  ) => {
    if (activeRole === 'AUDITEUR' || activeRole === 'PROFESSEUR') {
      return { ok: false, message: 'Votre rôle ne permet pas de soumettre une candidature.' };
    }
    const entityCfg = db.entityConfigs[input.entityId];
    if (!entityCfg) {
      return { ok: false, message: 'Entité UEH invalide.' };
    }
    if (entityCfg.inscriptionAdmissionOuverte === false) {
      return {
        ok: false,
        message: `Les inscriptions au concours pour ${entityCfg.sigle} sont actuellement fermées.`,
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const { confirmationEmailSent, ...app } = await submitAdmissionApplicationApi(input);
        setDb((prev) => ({
          ...prev,
          admissionApplications: [app, ...prev.admissionApplications],
          admissionDrafts: input.draftId
            ? prev.admissionDrafts.filter((d) => d.id !== input.draftId)
            : prev.admissionDrafts,
          notifications: [
            {
              id: `NTF-ADM-${Date.now()}`,
              titre: `Candidature enregistrée (#${app.numeroDossier})`,
              message: confirmationEmailSent
                ? `Courriel de confirmation envoyé avec votre numéro de dossier #${app.numeroDossier}. Imprimez et conservez votre fiche de préinscription.`
                : `Dossier #${app.numeroDossier} enregistré. Imprimez et conservez votre fiche de préinscription.`,
              date: nowStamp().slice(0, 10),
              lue: false,
              entityId: input.entityId,
              moduleCible: 'admissions',
              type: 'SUCCES',
            },
            ...prev.notifications,
          ],
        }));
        pushToast({
          titre: `Dossier #${app.numeroDossier} soumis`,
          message: confirmationEmailSent
            ? `Confirmation envoyée par e-mail · ${entityCfg.sigle}`
            : `${entityCfg.sigle} · ${input.optionNom} (${input.horaire})`,
          type: 'SUCCES',
        });
        return {
          ok: true,
          application: app,
          confirmationEmailSent: Boolean(confirmationEmailSent),
          message: 'Candidature soumise avec succès.',
        };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const campaignYear =
      input.anneeAcademique.trim() ||
      db.platformConfig.anneeAcademiqueActive ||
      '2025-2026';
    const cand = db.admissionProfiles.find((c) => c.id === input.candidatId);
    const candCampaignApps = db.admissionApplications.filter(
      (a) =>
        a.candidatId === input.candidatId &&
        a.anneeAcademique === campaignYear
    );
    if (candCampaignApps.some((a) => a.entityId === input.entityId)) {
      return {
        ok: false,
        message: `Inscription refusée : ce candidat possède déjà une inscription dans l'entité ${entityCfg.sigle} pour ${campaignYear}.`,
      };
    }
    const existingStudentCollision = findCampaignAdmissionConflicts(db.students, {
      nif: cand?.nif,
      ninu: cand?.ninu,
      email: cand?.email,
      linkedStudentIds: db.admissionApplications
        .filter((a) => a.candidatId === input.candidatId && a.studentIdGP7)
        .map((a) => a.studentIdGP7!),
      targetEntityId: input.entityId,
      targetCampaign: campaignYear,
    });
    if (existingStudentCollision.sameEntitySameCampaignTracks.length > 0) {
      return {
        ok: false,
        message: `Inscription refusée : ce candidat possède déjà une immatriculation dans l'entité ${entityCfg.sigle} pour la campagne ${campaignYear} (${formatStudentTracksSummary(existingStudentCollision.sameEntitySameCampaignTracks)}).`,
      };
    }
    if (candCampaignApps.length >= ADMISSION_MAX_CANDIDATURES) {
      return {
        ok: false,
        message: `Limite réglementaire atteinte : un candidat ne peut soumettre au maximum que ${ADMISSION_MAX_CANDIDATURES} candidatures pour la campagne ${campaignYear}.`,
      };
    }

    const seqDigits = input.seq.replace(/\D/g, '');
    const tillDigits = input.till.replace(/\D/g, '');
    if (!seqDigits || seqDigits.length < 4) {
      return {
        ok: false,
        message: 'Le numéro SEQ du reçu bancaire doit contenir uniquement des chiffres (min. 4).',
      };
    }
    if (!tillDigits || tillDigits.length < 2) {
      return {
        ok: false,
        message: 'Le numéro TILL doit contenir uniquement des chiffres (min. 2).',
      };
    }
    if (!input.optionNom.trim()) {
      return { ok: false, message: 'Veuillez sélectionner une option ou filière.' };
    }

    const campaignDossierNums = candCampaignApps
      .map((a) => a.numeroDossier)
      .filter((n) => /^\d{5}$/.test(n));
    const campaignPreferredBase =
      campaignDossierNums.length > 0
        ? Math.floor(Number(campaignDossierNums[0]) / 100)
        : db.admissionApplications.some((a) => a.candidatId === input.candidatId)
          ? undefined
          : cand?.dossierBase;

    // Réservation atomique côté serveur (plage de 3 numéros consécutifs par candidat et campagne, ex: 31501, 31502, 31503)
    let numeroDossier = '';
    let allocatedBase = campaignPreferredBase;
    let rang = candCampaignApps.length;

    try {
      const reserveRes = await fetch('/api/local-admissions/reserve-dossier', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidatId: input.candidatId,
          entityId: input.entityId,
          anneeAcademique: campaignYear,
          existingEntities: candCampaignApps.map((a) => a.entityId),
          existingDossiers: db.admissionApplications.map((a) => a.numeroDossier),
          preferredBase: campaignPreferredBase,
        }),
      });
      if (reserveRes.ok) {
        const reserved = (await reserveRes.json()) as {
          ok: boolean;
          numeroDossier?: string;
          dossierBase?: number;
          rang?: number;
          message?: string;
        };
        if (reserved.ok && reserved.numeroDossier) {
          numeroDossier = reserved.numeroDossier;
          allocatedBase = reserved.dossierBase ?? allocatedBase;
          rang = typeof reserved.rang === 'number' ? reserved.rang : rang;
        }
      } else if (reserveRes.status === 400 || reserveRes.status === 409) {
        const errBody = (await reserveRes.json().catch(() => null)) as { message?: string } | null;
        return {
          ok: false,
          message:
            errBody?.message ||
            `Inscription refusée pour l'entité ${entityCfg.sigle}.`,
        };
      }
    } catch {
      // Fallback hors-ligne si aucun serveur local Express n'est joignable
    }

    if (!numeroDossier) {
      const usedBases = new Set<number>();
      db.admissionProfiles.forEach((p) => {
        if (typeof p.dossierBase === 'number' && p.dossierBase >= 315) {
          usedBases.add(p.dossierBase);
        }
      });
      db.admissionApplications.forEach((a) => {
        if (/^\d{5}$/.test(a.numeroDossier)) {
          const b = Math.floor(Number(a.numeroDossier) / 100);
          if (b >= 315) usedBases.add(b);
        }
      });

      if (allocatedBase === undefined) {
        let candidateBase = 315;
        while (usedBases.has(candidateBase)) {
          candidateBase += 1;
        }
        allocatedBase = candidateBase;
      }

      const reservedSlots = [1, 2, 3].map((slot) => String(allocatedBase! * 100 + slot));
      const existingNums = new Set(candCampaignApps.map((a) => a.numeroDossier));
      const nextIdx = reservedSlots.findIndex((num) => !existingNums.has(num));
      if (nextIdx === -1) {
        return {
          ok: false,
          message: `Limite réglementaire atteinte : plage de ${ADMISSION_MAX_CANDIDATURES} dossiers déjà utilisée pour ${campaignYear}.`,
        };
      }
      rang = nextIdx;
      numeroDossier = reservedSlots[nextIdx];
    }

    const app: AdmissionApplication = {
      id: `APP-${Date.now()}`,
      numeroDossier,
      rang,
      candidatId: input.candidatId,
      entityId: input.entityId,
      optionNom: input.optionNom,
      anneeAcademique: campaignYear,
      horaire: input.horaire,
      seq: seqDigits,
      till: tillDigits,
      dateDepot: input.dateDepot,
      recuPaiementNom:
        input.recuPaiementNom?.trim() || `Recu_Paiement_${numeroDossier}.pdf`,
      recuPaiementDataUrl: input.recuPaiementDataUrl,
      statut: 'EN_ATTENTE',
      dateInscription: nowStamp(),
      importeDansGP7: false,
    };

    const auditEntry: AdmissionAuditEntry = {
      id: `ADMAUD-${Date.now()}`,
      horodatage: nowStamp(),
      utilisateur: currentUser.nomComplet,
      entityId: input.entityId,
      numeroDossier,
      action: 'SOUMISSION',
      details: `Soumission dossier #${numeroDossier} — ${cand ? `${cand.prenom} ${cand.nom}` : input.candidatId} (${input.optionNom} · ${input.horaire}).`,
    };

    setDb((prev) => ({
      ...prev,
      admissionProfiles:
        allocatedBase !== undefined
          ? prev.admissionProfiles.map((p) =>
              p.id === input.candidatId && p.dossierBase === undefined
                ? { ...p, dossierBase: allocatedBase }
                : p
            )
          : prev.admissionProfiles,
      admissionApplications: [app, ...prev.admissionApplications],
      admissionDrafts: input.draftId
        ? prev.admissionDrafts.filter((d) => d.id !== input.draftId)
        : prev.admissionDrafts,
      admissionAuditLogs: [auditEntry, ...prev.admissionAuditLogs],
      notifications: [
        {
          id: `NTF-ADM-${Date.now()}`,
          titre: `Confirmation envoyée — Dossier #${numeroDossier}`,
          message: `Un courriel récapitulatif pour ${entityCfg.sigle} (${input.optionNom}) a été émis à ${cand?.email || currentUser.email}. Conservez le numéro #${numeroDossier}.`,
          date: nowStamp().slice(0, 10),
          lue: false,
          entityId: input.entityId,
          moduleCible: 'admissions',
          type: 'SUCCES',
        },
        ...prev.notifications,
      ],
    }));

    pushToast({
      titre: `Dossier #${numeroDossier} soumis`,
      message: `E-mail de confirmation émis pour ${cand?.email || currentUser.email} · ${entityCfg.sigle}`,
      type: 'SUCCES',
    });
    return {
      ok: true,
      application: app,
      confirmationEmailSent: true,
      message: 'Candidature soumise avec succès.',
    };
  };

  const validateOrRejectAdmission: GP7ContextValue['validateOrRejectAdmission'] = async (
    applicationId,
    statut,
    motifRejet
  ) => {
    const app = db.admissionApplications.find((a) => a.id === applicationId);
    if (!app) return { ok: false, message: 'Dossier introuvable.' };
    if (!canManageAdmissionForEntity(app.entityId)) {
      return {
        ok: false,
        message: `Action non autorisée pour le périmètre ${app.entityId}.`,
      };
    }
    if (statut === 'REJETE' && (!motifRejet || !motifRejet.trim())) {
      return {
        ok: false,
        message: 'Un motif explicite est obligatoire pour rejeter un dossier.',
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await validateOrRejectAdmissionApi(applicationId, statut, motifRejet);
        setDb((prev) => ({
          ...prev,
          admissionApplications: prev.admissionApplications.map((a) =>
            a.id === applicationId ? updated : a
          ),
        }));
        pushToast({
          titre: statut === 'VALIDE' ? 'Dossier validé (API)' : 'Dossier rejeté (API)',
          message: `Dossier #${updated.numeroDossier} mis à jour.`,
          type: statut === 'VALIDE' ? 'SUCCES' : 'ALERTE',
        });
        return { ok: true, message: 'Statut mis à jour.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const cand = db.admissionProfiles.find((c) => c.id === app.candidatId);

    if (statut === 'VALIDE' && cand) {
      const linkedStudentIds = db.admissionApplications
        .filter((a) => a.candidatId === app.candidatId && a.studentIdGP7)
        .map((a) => a.studentIdGP7!);
      const { blockingTracks, sameEntitySameCampaignTracks } = findCampaignAdmissionConflicts(db.students, {
        nif: cand.nif,
        ninu: cand.ninu,
        email: cand.email,
        linkedStudentIds,
        excludeStudentId: app.studentIdGP7,
        targetEntityId: app.entityId,
        targetCampaign: app.anneeAcademique,
      });
      if (blockingTracks.length > 0) {
        const activeSummary = formatStudentTracksSummary(blockingTracks);
        const blockedMsg =
          sameEntitySameCampaignTracks.length > 0
            ? `Examen / validation impossible : un candidat ne peut pas avoir deux immatriculations dans la même entité (${app.entityId}) pour la même campagne (${app.anneeAcademique}) — dossier existant : ${formatStudentTracksSummary(sameEntitySameCampaignTracks)}.`
            : `Examen / validation impossible : ce candidat possède déjà un parcours universitaire actif incompatible (${activeSummary}). Une nouvelle admission pour ${app.anneeAcademique} ne peut être examinée qu'après clôture du parcours précédent (Dossier fermé, Abandon ou Diplômé).`;
        setDb((prev) => ({
          ...prev,
          admissionAuditLogs: [
            {
              id: `ADMAUD-${Date.now()}`,
              horodatage: nowStamp(),
              utilisateur: currentUser.nomComplet,
              entityId: app.entityId,
              numeroDossier: app.numeroDossier,
              action: 'VALIDATION_BLOQUEE',
              details: `Validation bloquée pour parcours actif incompatible (${app.anneeAcademique}) : ${activeSummary}.`,
            },
            ...prev.admissionAuditLogs,
          ],
          auditLogs: [
            {
              id: `AUD-${Date.now()}`,
              horodatage: nowStamp(),
              utilisateur: currentUser.nomComplet,
              role: activeRole,
              entityId: app.entityId,
              module: 'admissions',
              action: 'Validation admission bloquée — Parcours actif UEH',
              cible: `#${app.numeroDossier} (${activeSummary})`,
              niveau: 'SENSIBLE',
            },
            ...prev.auditLogs,
          ],
        }));
        return { ok: false, message: blockedMsg };
      }
    }

    const entPrograms = db.programs.filter((p) => p.entityId === app.entityId);
    const matchedProgram =
      entPrograms.find((p) =>
        p.nom.toLowerCase().includes(app.optionNom.toLowerCase())
      ) || entPrograms[0];

    const bridgeRef = `ADM-${app.anneeAcademique.slice(0, 4)}-${app.entityId}-${app.numeroDossier}`;
    const alreadyInImport = db.admissions.some(
      (adm) => adm.referenceAdmission === bridgeRef
    );

    const hasValidNif = Boolean(cand?.nif?.trim() && isValidHaitiNif(cand.nif));
    const hasValidCin = Boolean(cand?.ninu?.trim() && isValidHaitiCin(cand.ninu.trim()));

    const newImportRecord =
      statut === 'VALIDE' && !alreadyInImport && cand && matchedProgram && (hasValidNif || hasValidCin)
        ? {
            id: `ADM-BRIDGE-${app.id}`,
            referenceAdmission: bridgeRef,
            nom: cand.nom,
            prenom: cand.prenom,
            sexe: (cand.sexe === 'FEMININ' ? 'F' : 'M') as 'M' | 'F',
            dateNaissance: cand.dateNaissance,
            lieuNaissance: cand.lieuNaissance || cand.ville || 'Port-au-Prince',
            nif: hasValidNif ? formatHaitiNif(cand.nif!) : '',
            cin: hasValidCin ? cand.ninu!.trim() : '',
            entityId: app.entityId,
            programId: matchedProgram.id,
            fraisAdmissionPayes: true,
            dateImport: nowStamp().slice(0, 10),
            statutImport: 'PRET_IMMATRICULATION' as const,
          }
        : null;

    const actionType = statut === 'VALIDE' ? 'VALIDATION' : 'REJET';
    const admAudit: AdmissionAuditEntry = {
      id: `ADMAUD-${Date.now()}`,
      horodatage: nowStamp(),
      utilisateur: currentUser.nomComplet,
      entityId: app.entityId,
      numeroDossier: app.numeroDossier,
      action: actionType,
      details:
        statut === 'VALIDE'
          ? `Dossier #${app.numeroDossier} validé pour le concours (${app.optionNom}).`
          : `Dossier #${app.numeroDossier} rejeté — Motif : ${motifRejet?.trim()}`,
    };

    setDb((prev) => {
      const updatedApps = prev.admissionApplications.map((a) =>
        a.id === applicationId
          ? {
              ...a,
              statut,
              motifRejet: statut === 'REJETE' ? motifRejet?.trim() : undefined,
            }
          : a
      );
      const rankedApps = computeCohortAdmissionRanking({
        applications: updatedApps,
        entityConfigs: prev.entityConfigs,
        targetEntityId: app.entityId,
        targetCampaign: app.anneeAcademique,
      }).applications;
      return {
        ...prev,
        admissionApplications: rankedApps,
        admissions: newImportRecord
          ? [newImportRecord, ...prev.admissions]
          : prev.admissions,
        admissionAuditLogs: [admAudit, ...prev.admissionAuditLogs],
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: app.entityId,
          module: 'admissions',
          action:
            statut === 'VALIDE'
              ? 'Validation dossier concours admission'
              : 'Rejet dossier concours admission',
          cible: `#${app.numeroDossier}`,
          apres: statut === 'VALIDE' ? 'VALIDE' : `REJETE (${motifRejet?.trim()})`,
          niveau: 'SENSIBLE',
        },
        ...prev.auditLogs,
      ],
      };
    });

    pushToast({
      titre: statut === 'VALIDE' ? 'Dossier validé' : 'Dossier rejeté',
      message: `Dossier #${app.numeroDossier} mis à jour.`,
      type: statut === 'VALIDE' ? 'SUCCES' : 'ALERTE',
    });
    return { ok: true, message: 'Statut mis à jour.' };
  };

  const assignAdmissionRoom: GP7ContextValue['assignAdmissionRoom'] = async (
    applicationId,
    salleId
  ) => {
    const app = db.admissionApplications.find((a) => a.id === applicationId);
    if (!app) return { ok: false, message: 'Dossier introuvable.' };
    if (!canManageAdmissionForEntity(app.entityId)) {
      return { ok: false, message: 'Isolation par entité : action non autorisée.' };
    }
    const room = db.admissionRooms.find((r) => r.id === salleId);
    if (!room || room.entityId !== app.entityId) {
      return { ok: false, message: 'Salle invalide pour cette entité.' };
    }
    if (room.horaire !== app.horaire) {
      return {
        ok: false,
        message: `Incompatibilité d'horaire : le candidat est en vacation ${app.horaire}, la salle est prévue pour ${room.horaire}.`,
      };
    }
    const occupiedCount = db.admissionApplications.filter(
      (a) => a.salleId === room.id && a.id !== app.id
    ).length;
    if (occupiedCount >= room.capacite) {
      return {
        ok: false,
        message: `Capacité atteinte pour ${room.nom} (${occupiedCount}/${room.capacite} places).`,
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await assignAdmissionRoomApi(applicationId, salleId);
        setDb((prev) => ({
          ...prev,
          admissionApplications: prev.admissionApplications.map((a) =>
            a.id === applicationId ? updated : a
          ),
        }));
        pushToast({
          titre: 'Salle d’examen affectée',
          message: `#${app.numeroDossier} -> ${room.nom}`,
          type: 'SUCCES',
        });
        return { ok: true, message: 'Salle affectée.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const admAudit: AdmissionAuditEntry = {
      id: `ADMAUD-${Date.now()}`,
      horodatage: nowStamp(),
      utilisateur: currentUser.nomComplet,
      entityId: app.entityId,
      numeroDossier: app.numeroDossier,
      action: 'AFFECTATION_SALLE',
      details: `Dossier #${app.numeroDossier} affecté à ${room.nom} (${room.horaire}).`,
    };

    setDb((prev) => ({
      ...prev,
      admissionApplications: prev.admissionApplications.map((a) =>
        a.id === applicationId ? { ...a, salleId: room.id, salleNom: room.nom } : a
      ),
      admissionAuditLogs: [admAudit, ...prev.admissionAuditLogs],
    }));

    pushToast({
      titre: 'Salle d’examen affectée',
      message: `#${app.numeroDossier} -> ${room.nom}`,
      type: 'SUCCES',
    });
    return { ok: true, message: 'Salle affectée.' };
  };

  const createAdmissionRoom: GP7ContextValue['createAdmissionRoom'] = async (input) => {
    if (!canManageAdmissionForEntity(input.entityId)) {
      return { ok: false, message: 'Isolation par entité : action non autorisée.' };
    }
    if (!input.nom.trim()) {
      return { ok: false, message: 'Le nom de la salle est requis.' };
    }
    if (!Number.isFinite(input.capacite) || input.capacite < 5 || input.capacite > 1000) {
      return { ok: false, message: 'La capacité doit être comprise entre 5 et 1000 places.' };
    }
    if (IS_BACKEND_API_MODE) {
      try {
        const newRoom = await createAdmissionRoomApi(input);
        setDb((prev) => ({
          ...prev,
          admissionRooms: [newRoom, ...prev.admissionRooms],
        }));
        pushToast({
          titre: 'Salle concours ajoutée (API)',
          message: `${newRoom.nom} (${newRoom.capacite} places · ${newRoom.horaire})`,
          type: 'SUCCES',
        });
        return { ok: true, message: 'Salle créée.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }
    const newRoom: AdmissionRoom = {
      id: `SAL-ADM-${input.entityId}-${Date.now().toString().slice(-5)}`,
      entityId: input.entityId,
      nom: input.nom.trim(),
      capacite: Math.round(input.capacite),
      horaire: input.horaire,
    };
    setDb((prev) => ({
      ...prev,
      admissionRooms: [newRoom, ...prev.admissionRooms],
    }));
    pushToast({
      titre: 'Salle concours ajoutée',
      message: `${newRoom.nom} (${newRoom.capacite} places · ${newRoom.horaire})`,
      type: 'SUCCES',
    });
    return { ok: true, message: 'Salle créée.' };
  };

  const deleteAdmissionRoom: GP7ContextValue['deleteAdmissionRoom'] = async (roomId) => {
    const room = db.admissionRooms.find((r) => r.id === roomId);
    if (!room) return { ok: false, message: 'Salle introuvable.' };
    if (!canManageAdmissionForEntity(room.entityId)) {
      return { ok: false, message: 'Action non autorisée.' };
    }
    const used = db.admissionApplications.some((a) => a.salleId === roomId);
    if (used) {
      return {
        ok: false,
        message: 'Impossible de supprimer une salle déjà affectée à des candidats.',
      };
    }
    if (IS_BACKEND_API_MODE) {
      try {
        await deleteAdmissionRoomApi(roomId);
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }
    setDb((prev) => ({
      ...prev,
      admissionRooms: prev.admissionRooms.filter((r) => r.id !== roomId),
    }));
    pushToast({ titre: 'Salle supprimée', type: 'INFO' });
    return { ok: true, message: 'Salle supprimée.' };
  };

  const toggleEntityAdmissionOpen: GP7ContextValue['toggleEntityAdmissionOpen'] = async (
    entityId,
    open,
    horaires
  ) => {
    if (!canManageAdmissionForEntity(entityId)) {
      return { ok: false, message: 'Action réservée à l’administration de cette entité.' };
    }
    const cfg = db.entityConfigs[entityId];
    if (!cfg) return { ok: false, message: 'Entité introuvable.' };
    const nextHoraires =
      horaires && horaires.length > 0 ? horaires : cfg.horairesAdmission || ['AM', 'PM'];

    if (IS_BACKEND_API_MODE) {
      try {
        await toggleEntityAdmissionOpenApi(entityId, open, nextHoraires);
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const admAudit: AdmissionAuditEntry = {
      id: `ADMAUD-${Date.now()}`,
      horodatage: nowStamp(),
      utilisateur: currentUser.nomComplet,
      entityId,
      action: 'OUVERTURE_ADMISSION',
      details: `${cfg.sigle} : concours ${open ? 'OUVERT' : 'FERMÉ'} (horaires ${nextHoraires.join('/')}).`,
    };

    setDb((prev) => ({
      ...prev,
      entityConfigs: {
        ...prev.entityConfigs,
        [entityId]: {
          ...prev.entityConfigs[entityId],
          inscriptionAdmissionOuverte: open,
          horairesAdmission: nextHoraires,
        },
      },
      admissionAuditLogs: [admAudit, ...prev.admissionAuditLogs],
    }));
    pushToast({
      titre: open ? `Admissions ouvertes (${cfg.sigle})` : `Admissions fermées (${cfg.sigle})`,
      message: `Horaires actifs : ${nextHoraires.join(' / ')}`,
      type: open ? 'SUCCES' : 'ALERTE',
    });
    return { ok: true, message: 'Paramètre concours mis à jour.' };
  };

  const updateEntityAdmissionOptions: GP7ContextValue['updateEntityAdmissionOptions'] = async (
    entityId,
    options
  ) => {
    if (!canManageAdmissionForEntity(entityId)) {
      return { ok: false, message: 'Action réservée à l’administration de cette entité.' };
    }
    const cfg = db.entityConfigs[entityId];
    if (!cfg) return { ok: false, message: 'Entité introuvable.' };

    const seen = new Set<string>();
    const cleaned: string[] = [];
    for (const raw of options) {
      const label = raw.trim();
      if (label && !seen.has(label.toLowerCase())) {
        seen.add(label.toLowerCase());
        cleaned.push(label);
      }
    }
    if (cleaned.length === 0) {
      return { ok: false, message: 'Au moins une option ou filière doit rester configurée.' };
    }

    const isOpen = cfg.inscriptionAdmissionOuverte !== false;
    const shifts = cfg.horairesAdmission || ['AM', 'PM'];
    if (IS_BACKEND_API_MODE) {
      try {
        await toggleEntityAdmissionOpenApi(entityId, isOpen, shifts, cleaned);
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const admAudit: AdmissionAuditEntry = {
      id: `ADMAUD-${Date.now()}`,
      horodatage: nowStamp(),
      utilisateur: currentUser.nomComplet,
      entityId,
      action: 'OUVERTURE_ADMISSION',
      details: `${cfg.sigle} : ${cleaned.length} option(s) / filière(s) de concours enregistrée(s).`,
    };

    setDb((prev) => ({
      ...prev,
      entityConfigs: {
        ...prev.entityConfigs,
        [entityId]: {
          ...prev.entityConfigs[entityId],
          optionsAdmission: cleaned,
        },
      },
      admissionAuditLogs: [admAudit, ...prev.admissionAuditLogs],
    }));

    pushToast({
      titre: `Options concours mises à jour (${cfg.sigle})`,
      message: `${cleaned.length} filière(s) active(s) pour l’inscription en ligne.`,
      type: 'SUCCES',
    });
    return { ok: true, message: 'Options concours mises à jour.' };
  };

  const updateEntityAdmissionCriteria: GP7ContextValue['updateEntityAdmissionCriteria'] = async (
    entityId,
    criteria
  ) => {
    if (!canManageAdmissionForEntity(entityId)) {
      return { ok: false, message: 'Action réservée à l’administration de cette entité.' };
    }
    const cfg = db.entityConfigs[entityId];
    if (!cfg) return { ok: false, message: 'Entité introuvable.' };

    const quota = Math.max(1, Math.round(Number(criteria.quotaPlacesAdmission) || 0));
    const seuilMin = Math.round(Math.max(0, Math.min(100, Number(criteria.seuilMinimalAdmission) || 0)) * 100) / 100;
    const plancher = Math.round(Math.max(0, Math.min(100, Number(criteria.notePlancherEpreuveAdmission) || 0)) * 100) / 100;
    const cleanedOptQuotas: Record<string, number> = {};
    Object.entries(criteria.quotasOptionsAdmission || {}).forEach(([k, v]) => {
      const key = k.trim();
      const val = Math.round(Number(v) || 0);
      if (key && val > 0) cleanedOptQuotas[key] = val;
    });

    if (IS_BACKEND_API_MODE) {
      try {
        await updateEntityAdmissionCriteriaApi(entityId, {
          quotaPlacesAdmission: quota,
          seuilMinimalAdmission: seuilMin,
          notePlancherEpreuveAdmission: plancher,
          quotasOptionsAdmission: cleanedOptQuotas,
        });
        await hydrateAdmissionsFromApi();
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const admAudit: AdmissionAuditEntry = {
      id: `ADMAUD-${Date.now()}`,
      horodatage: nowStamp(),
      utilisateur: currentUser.nomComplet,
      entityId,
      action: 'CONFIG_QUOTA_CONCOURS',
      details: `${cfg.sigle} : quota ${quota} places · moyenne min. ${seuilMin.toFixed(2)}/100 · plancher épreuve ${plancher.toFixed(2)}/100.`,
    };

    setDb((prev) => {
      const nextConfigs = {
        ...prev.entityConfigs,
        [entityId]: {
          ...prev.entityConfigs[entityId],
          quotaPlacesAdmission: quota,
          seuilMinimalAdmission: seuilMin,
          notePlancherEpreuveAdmission: plancher,
          quotasOptionsAdmission: cleanedOptQuotas,
        },
      };
      const rankedApps = computeCohortAdmissionRanking({
        applications: prev.admissionApplications,
        entityConfigs: nextConfigs,
        targetEntityId: entityId,
      }).applications;
      return {
        ...prev,
        entityConfigs: nextConfigs,
        admissionApplications: rankedApps,
        admissionAuditLogs: [admAudit, ...prev.admissionAuditLogs],
      };
    });

    pushToast({
      titre: `Critères de sélection enregistrés (${cfg.sigle})`,
      message: `Quota ${quota} places${seuilMin > 0 ? ` · min. ${seuilMin}/100` : ' · classement pur par quota'}.`,
      type: 'SUCCES',
    });
    return { ok: true, message: 'Critères du concours enregistrés.' };
  };

  const publishAdmissionRankingList: GP7ContextValue['publishAdmissionRankingList'] = async (
    entityId,
    anneeAcademique,
    optionNom
  ) => {
    if (!canManageAdmissionForEntity(entityId)) {
      return { ok: false, message: 'Action réservée à l’administration de cette entité.' };
    }
    const cfg = db.entityConfigs[entityId];
    if (!cfg) return { ok: false, message: 'Entité introuvable.' };

    const targetCamp = normalizeCampaignYear(anneeAcademique) || anneeAcademique;
    const eligibleScored = db.admissionApplications.filter(
      (a) =>
        a.entityId === entityId &&
        (normalizeCampaignYear(a.anneeAcademique) || a.anneeAcademique) === targetCamp &&
        a.statut === 'VALIDE' &&
        a.resultat &&
        a.resultat.epreuves.length > 0 &&
        (!optionNom || a.optionNom.trim().toLowerCase() === optionNom.trim().toLowerCase())
    );
    if (eligibleScored.length === 0) {
      return {
        ok: false,
        message: 'Aucun dossier validé avec notes saisies pour cette cohorte.',
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const apiRes = await publishAdmissionRankingListApi(entityId, anneeAcademique, optionNom);
        await hydrateAllFromApi();
        pushToast({
          titre: `Liste officielle publiée (${cfg.sigle})`,
          message: `${apiRes.admitted_count} candidat(s) admis sur ${apiRes.published_count} dossier(s) publié(s).`,
          type: 'SUCCES',
        });
        return {
          ok: true,
          message: 'Liste officielle arrêtée et publiée.',
          publishedCount: apiRes.published_count,
          admittedCount: apiRes.admitted_count,
        };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const stamped = nowStamp();
    const stampedApps = db.admissionApplications.map((a) => {
      const sameCohort =
        a.entityId === entityId &&
        (normalizeCampaignYear(a.anneeAcademique) || a.anneeAcademique) === targetCamp &&
        a.statut === 'VALIDE' &&
        a.resultat &&
        a.resultat.epreuves.length > 0 &&
        (!optionNom || a.optionNom.trim().toLowerCase() === optionNom.trim().toLowerCase());
      if (!sameCohort || !a.resultat) return a;
      return {
        ...a,
        resultat: {
          ...a.resultat,
          publie: true,
          statutClassement: 'OFFICIEL' as const,
          datePublication: a.resultat.datePublication || stamped,
        },
      };
    });

    const { applications: rankedApps, summaries } = computeCohortAdmissionRanking({
      applications: stampedApps,
      entityConfigs: db.entityConfigs,
      targetEntityId: entityId,
      targetCampaign: targetCamp,
    });

    const cohortApps = rankedApps.filter(
      (a) =>
        a.entityId === entityId &&
        (normalizeCampaignYear(a.anneeAcademique) || a.anneeAcademique) === targetCamp &&
        a.statut === 'VALIDE' &&
        a.resultat?.publie &&
        (!optionNom || a.optionNom.trim().toLowerCase() === optionNom.trim().toLowerCase())
    );
    const admittedCohortApps = cohortApps.filter((a) => a.resultat?.admis);
    const exAequoCount = admittedCohortApps.filter((a) => a.resultat?.retenuParExAequo).length;
    const summaryArr = Object.values(summaries);
    const barreAdmission = summaryArr[0]?.barreAdmission ?? null;

    const admAudit: AdmissionAuditEntry = {
      id: `ADMAUD-${Date.now()}`,
      horodatage: stamped,
      utilisateur: currentUser.nomComplet,
      entityId,
      action: 'PUBLICATION_CLASSEMENT',
      details: `${cfg.sigle} (${targetCamp}) : liste officielle arrêtée et publiée (${admittedCohortApps.length} admis sur ${cohortApps.length} classés${exAequoCount > 0 ? `, dont ${exAequoCount} ex æquo` : ''}${barreAdmission !== null ? `, barre ${barreAdmission.toFixed(2)}/100` : ''}).`,
    };

    const promotedProfileById = new Map<string, AdmissionCandidateProfile>();
    db.admissionProfiles.forEach((p) => promotedProfileById.set(p.id, p));
    const admittedCandIds = new Set(admittedCohortApps.map((a) => a.candidatId));

    setDb((prev) => {
      let nextUsers = prev.users;
      const nextAuditLogs = [...prev.auditLogs];
      const nextNotifications = [...prev.notifications];

      for (const candId of admittedCandIds) {
        const prof = promotedProfileById.get(candId);
        const appRef = admittedCohortApps.find((a) => a.candidatId === candId);
        if (!prof || !appRef) continue;
        const matched = nextUsers.find(
          (u) =>
            (u.role === 'CANDIDAT' || u.role === 'ETUDIANT') &&
            ((prof.userId && u.id === prof.userId) ||
              (prof.email && u.email.toLowerCase() === prof.email.toLowerCase()))
        );
        if (!matched) continue;
        const nextAdmitted = Array.from(new Set([...(matched.admittedEntities || []), entityId]));
        const wasCandidate = matched.role === 'CANDIDAT';
        nextUsers = nextUsers.map((u) =>
          u.id === matched.id
            ? {
                ...u,
                role: 'ETUDIANT',
                entityId: !u.entityId || u.entityId === 'AUCUNE' ? entityId : u.entityId,
                admittedEntities: nextAdmitted,
                telephone: u.telephone || prof.telephone || '',
                titrePoste: wasCandidate ? 'Étudiant admis' : u.titrePoste,
                departement: wasCandidate ? appRef.optionNom || entityId : u.departement,
              }
            : u
        );
        if (wasCandidate) {
          nextAuditLogs.unshift({
            id: `AUD-PROMO-${Date.now()}-${candId}`,
            horodatage: stamped,
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId,
            module: 'admissions',
            action: 'Promotion automatique Candidat -> Étudiant après publication classement',
            cible: `${matched.nomComplet} (#${appRef.numeroDossier})`,
            niveau: 'SENSIBLE',
          });
          nextNotifications.unshift({
            id: `NTF-PROMO-${Date.now()}-${candId}`,
            titre: `Admission confirmée — ${cfg.sigle}`,
            message: `Félicitations ! Vous êtes retenu(e) au classement officiel du concours ${cfg.sigle} (${appRef.resultat?.rang || '—'}e sur ${appRef.resultat?.totalClasses || '—'}).`,
            date: stamped.slice(0, 10),
            lue: false,
            entityId,
            moduleCible: 'dashboard',
            type: 'SUCCES',
          });
        }
      }

      return {
        ...prev,
        users: nextUsers,
        auditLogs: nextAuditLogs,
        notifications: nextNotifications,
        admissionApplications: rankedApps,
        admissionAuditLogs: [admAudit, ...prev.admissionAuditLogs],
      };
    });

    pushToast({
      titre: `Liste officielle publiée (${cfg.sigle})`,
      message: `${admittedCohortApps.length} admis sur ${cohortApps.length} classés${exAequoCount > 0 ? ` (dont ${exAequoCount} ex æquo)` : ''}.`,
      type: 'SUCCES',
    });

    return {
      ok: true,
      message: 'Liste officielle publiée.',
      publishedCount: cohortApps.length,
      admittedCount: admittedCohortApps.length,
      exAequoCount,
      barreAdmission,
    };
  };

  const deleteAdmissionApplication: GP7ContextValue['deleteAdmissionApplication'] = async (
    applicationId
  ) => {
    const app = db.admissionApplications.find((a) => a.id === applicationId);
    if (!app) return { ok: false, message: 'Dossier introuvable.' };
    if (!canManageAdmissionForEntity(app.entityId)) {
      return { ok: false, message: `Action non autorisée pour le périmètre ${app.entityId}.` };
    }
    if (app.importeDansGP7 || app.studentIdGP7) {
      return {
        ok: false,
        message: 'Impossible de supprimer un dossier déjà immatriculé dans GP7 Web.',
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        await deleteAdmissionApplicationApi(applicationId);
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    } else {
      void fetch('/api/local-admissions/release-entity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          candidatId: app.candidatId,
          entityId: app.entityId,
          anneeAcademique: app.anneeAcademique,
          numeroDossier: app.numeroDossier,
        }),
      }).catch(() => undefined);
    }

    const admAudit: AdmissionAuditEntry = {
      id: `ADMAUD-${Date.now()}`,
      horodatage: nowStamp(),
      utilisateur: currentUser.nomComplet,
      entityId: app.entityId,
      numeroDossier: app.numeroDossier,
      action: 'SUPPRESSION',
      details: `Suppression du dossier #${app.numeroDossier} (${app.optionNom}).`,
    };

    setDb((prev) => {
      const remaining = prev.admissionApplications.filter((a) => a.id !== applicationId);
      const ranked = computeCohortAdmissionRanking({
        applications: remaining,
        entityConfigs: prev.entityConfigs,
        targetEntityId: app.entityId,
        targetCampaign: app.anneeAcademique,
      }).applications;
      return {
        ...prev,
        admissionApplications: ranked,
        admissionAuditLogs: [admAudit, ...prev.admissionAuditLogs],
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: app.entityId,
            module: 'admissions',
            action: 'Suppression dossier concours admission',
            cible: `#${app.numeroDossier}`,
            niveau: 'CRITIQUE',
          },
          ...prev.auditLogs,
        ],
      };
    });

    pushToast({
      titre: `Dossier #${app.numeroDossier} supprimé`,
      message: 'Le dossier a été retiré de la liste du concours et consigné au journal.',
      type: 'INFO',
    });
    return { ok: true, message: 'Dossier supprimé.' };
  };

  const saveAdmissionResult: GP7ContextValue['saveAdmissionResult'] = async (
    applicationId,
    epreuves,
    publie
  ) => {
    const app = db.admissionApplications.find((a) => a.id === applicationId);
    if (!app) return { ok: false, message: 'Dossier introuvable.' };
    if (!canManageAdmissionForEntity(app.entityId)) {
      return { ok: false, message: 'Action non autorisée pour cette entité.' };
    }
    if (epreuves.length === 0) {
      return { ok: false, message: 'Ajoutez au moins une épreuve avec une note.' };
    }
    for (const e of epreuves) {
      if (!Number.isFinite(e.note) || e.note < 0 || e.note > e.bareme || e.bareme <= 0 || e.coefficient <= 0) {
        return {
          ok: false,
          message: `Note ou barème invalide pour l’épreuve « ${e.matiere} ».`,
        };
      }
    }

    if (IS_BACKEND_API_MODE) {
      try {
        await saveAdmissionResultApi(applicationId, epreuves, publie);
        await hydrateAllFromApi();
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const moyenne = computeExamWeightedAverage(epreuves);
    const stamped = nowStamp();
    const tempApps = db.admissionApplications.map((a) =>
      a.id === applicationId
        ? {
            ...a,
            resultat: {
              moyenne,
              admis: false,
              publie,
              datePublication: publie ? a.resultat?.datePublication || stamped : undefined,
              statutClassement: (publie && a.resultat?.statutClassement === 'OFFICIEL'
                ? 'OFFICIEL'
                : 'PROVISOIRE') as 'PROVISOIRE' | 'OFFICIEL',
              epreuves,
            },
          }
        : a
    );
    const rankedApps = computeCohortAdmissionRanking({
      applications: tempApps,
      entityConfigs: db.entityConfigs,
      targetEntityId: app.entityId,
      targetCampaign: app.anneeAcademique,
    }).applications;

    const updatedApp = rankedApps.find((a) => a.id === applicationId);
    const admis = Boolean(updatedApp?.resultat?.admis);
    const rang = updatedApp?.resultat?.rang;
    const totalClasses = updatedApp?.resultat?.totalClasses;
    const barreAdmission = updatedApp?.resultat?.barreAdmission;
    const retenuParExAequo = Boolean(updatedApp?.resultat?.retenuParExAequo);
    const isUpdate = Boolean(app.resultat);

    const admAudit: AdmissionAuditEntry = {
      id: `ADMAUD-${Date.now()}`,
      horodatage: stamped,
      utilisateur: currentUser.nomComplet,
      entityId: app.entityId,
      numeroDossier: app.numeroDossier,
      action: isUpdate ? 'MODIF_RESULTAT' : 'CREATION_RESULTAT',
      details: `Moyenne ${moyenne.toFixed(2)}/100${rang ? ` · Rang ${rang}/${totalClasses}` : ''}${barreAdmission !== undefined ? ` · Barre ${barreAdmission.toFixed(2)}/100` : ''}${retenuParExAequo ? ' · Ex æquo' : ''} · ${admis ? 'ADMIS' : 'ÉCHOUÉ'} · ${publie ? 'Publié' : 'Brouillon'}.`,
    };

    const shouldPromote = Boolean(publie && admis);
    const candProfile = db.admissionProfiles.find((p) => p.id === app.candidatId);
    const matchedCandUser = shouldPromote
      ? db.users.find(
          (u) =>
            (u.role === 'CANDIDAT' || u.role === 'ETUDIANT') &&
            ((candProfile?.userId && u.id === candProfile.userId) ||
              (candProfile?.email &&
                u.email.toLowerCase() === candProfile.email.toLowerCase()))
        )
      : undefined;

    if (!IS_BACKEND_API_MODE) {
      setDb((prev) => {
        let nextUsers = prev.users;
        let nextAuditLogs = prev.auditLogs;
        let nextNotifications = prev.notifications;

        if (shouldPromote && matchedCandUser) {
          const nextAdmitted = Array.from(
            new Set([...(matchedCandUser.admittedEntities || []), app.entityId])
          );
          const wasCandidate = matchedCandUser.role === 'CANDIDAT';
          const nextEntityId =
            !matchedCandUser.entityId || matchedCandUser.entityId === 'AUCUNE'
              ? app.entityId
              : matchedCandUser.entityId;

          nextUsers = prev.users.map((u) =>
            u.id === matchedCandUser.id
              ? {
                  ...u,
                  role: 'ETUDIANT',
                  entityId: nextEntityId,
                  admittedEntities: nextAdmitted,
                  telephone: u.telephone || candProfile?.telephone || '',
                  titrePoste: wasCandidate ? 'Étudiant admis' : u.titrePoste,
                  departement: wasCandidate ? app.optionNom || app.entityId : u.departement,
                }
              : u
          );

          if (wasCandidate) {
            nextAuditLogs = [
              {
                id: `AUD-PROMO-${Date.now()}`,
                horodatage: stamped,
                utilisateur: currentUser.nomComplet,
                role: currentUser.role,
                entityId: app.entityId,
                module: 'admissions',
                action: 'Promotion automatique Candidat -> Étudiant après réussite concours',
                cible: `${matchedCandUser.nomComplet} (#${app.numeroDossier})`,
                niveau: 'SENSIBLE',
              },
              ...prev.auditLogs,
            ];
            nextNotifications = [
              {
                id: `NTF-PROMO-${Date.now()}`,
                titre: `Admission confirmée — ${app.entityId}`,
                message: `Félicitations ! Suite à votre classement au concours (${moyenne.toFixed(2)}/100${rang ? `, ${rang}e/${totalClasses}` : ''}), votre compte est rattaché à ${app.entityId} avec accès étudiant.`,
                date: stamped.slice(0, 10),
                lue: false,
                entityId: app.entityId,
                moduleCible: 'dashboard',
                type: 'SUCCES',
              },
              ...prev.notifications,
            ];
          }
        }

        const recomputedPrev = computeCohortAdmissionRanking({
          applications: prev.admissionApplications.map((a) =>
            a.id === applicationId
              ? {
                  ...a,
                  resultat: {
                    moyenne,
                    admis: false,
                    publie,
                    datePublication: publie ? a.resultat?.datePublication || stamped : undefined,
                    statutClassement: publie && a.resultat?.statutClassement === 'OFFICIEL' ? 'OFFICIEL' : 'PROVISOIRE',
                    epreuves,
                  },
                }
              : a
          ),
          entityConfigs: prev.entityConfigs,
          targetEntityId: app.entityId,
          targetCampaign: app.anneeAcademique,
        }).applications;

        return {
          ...prev,
          users: nextUsers,
          auditLogs: nextAuditLogs,
          notifications: nextNotifications,
          admissionApplications: recomputedPrev,
          admissionAuditLogs: [admAudit, ...prev.admissionAuditLogs],
        };
      });
    }

    if (shouldPromote && matchedCandUser && matchedCandUser.id === activeUserId) {
      setActiveRole('ETUDIANT');
      if (!matchedCandUser.entityId || matchedCandUser.entityId === 'AUCUNE') {
        setActiveScope(app.entityId);
      }
    }

    pushToast({
      titre: publie ? 'Résultat de concours publié' : 'Notes concours enregistrées',
      message: `#${app.numeroDossier} — ${moyenne.toFixed(2)}/100${rang ? ` (${rang}e/${totalClasses})` : ''} · ${admis ? (retenuParExAequo ? 'Admis (ex æquo)' : 'Admis') : 'Échoué'}`,
      type: admis ? 'SUCCES' : 'INFO',
    });
    return { ok: true, message: 'Résultat enregistré.' };
  };

  const immatriculateFromAdmission: GP7ContextValue['immatriculateFromAdmission'] = async (
    applicationId
  ) => {
    const app = db.admissionApplications.find((a) => a.id === applicationId);
    if (!app) return { ok: false, message: 'Dossier introuvable.' };
    if (!canManageAdmissionForEntity(app.entityId)) {
      return { ok: false, message: 'Action non autorisée pour cette entité.' };
    }
    if (app.importeDansGP7) {
      return { ok: false, message: 'Ce candidat a déjà été immatriculé dans GP7.' };
    }
    if (app.statut !== 'VALIDE') {
      return {
        ok: false,
        message: 'Le dossier doit d’abord être validé avant immatriculation.',
      };
    }

    const cand = db.admissionProfiles.find((c) => c.id === app.candidatId);
    if (!cand) return { ok: false, message: 'Profil candidat introuvable.' };

    const hasValidNif = Boolean(cand.nif?.trim() && isValidHaitiNif(cand.nif));
    const hasValidCin = Boolean(cand.ninu?.trim() && isValidHaitiCin(cand.ninu.trim()));
    if (!hasValidNif && !hasValidCin) {
      return {
        ok: false,
        message:
          'Immatriculation impossible : un NIF (10 chiffres) ou un CIN / NINU valide doit être renseigné sur le profil candidat.',
      };
    }

    const linkedStudentIds = db.admissionApplications
      .filter((a) => a.candidatId === app.candidatId && a.studentIdGP7)
      .map((a) => a.studentIdGP7!);
    const { blockingTracks, sameEntitySameCampaignTracks } = findCampaignAdmissionConflicts(db.students, {
      nif: cand.nif,
      ninu: cand.ninu,
      email: cand.email,
      linkedStudentIds,
      excludeStudentId: app.studentIdGP7,
      targetEntityId: app.entityId,
      targetCampaign: app.anneeAcademique,
    });
    if (blockingTracks.length > 0) {
      const activeSummary = formatStudentTracksSummary(blockingTracks);
      const blockedMsg =
        sameEntitySameCampaignTracks.length > 0
          ? `Immatriculation bloquée : un candidat ne peut pas posséder deux immatriculations dans la même entité (${app.entityId}) pour une même campagne (${app.anneeAcademique}) — dossier existant : ${formatStudentTracksSummary(sameEntitySameCampaignTracks)}.`
          : `Immatriculation bloquée : ce candidat possède déjà un parcours universitaire actif incompatible (${activeSummary}). Tant que ses dossiers d'une campagne antérieure ne sont pas clôturés (Dossier fermé, Abandon ou Diplômé), une nouvelle immatriculation à ${app.entityId} (${app.anneeAcademique}) est interdite.`;
      setDb((prev) => ({
        ...prev,
        admissionAuditLogs: [
          {
            id: `ADMAUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            entityId: app.entityId,
            numeroDossier: app.numeroDossier,
            action: 'IMMATRICULATION_BLOQUEE',
            details: `Tentative d'immatriculation bloquée (${app.anneeAcademique}) : parcours actif incompatible (${activeSummary}).`,
          },
          ...prev.admissionAuditLogs,
        ],
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: app.entityId,
            module: 'admissions',
            action: 'Immatriculation bloquée — Parcours actif UEH',
            cible: `#${app.numeroDossier} (${activeSummary})`,
            niveau: 'CRITIQUE',
          },
          ...prev.auditLogs,
        ],
      }));
      return { ok: false, message: blockedMsg };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const res = await immatriculateFromAdmissionApi(applicationId);
        await hydrateAllFromApi();
        pushToast({
          titre: 'Candidat immatriculé dans GP7 (API)',
          message:
            res.carried_over_count && res.carried_over_count > 0
              ? `Code attribué : ${res.code_etudiant} · ${res.carried_over_count} matière(s) propédeutique(s) reportée(s).`
              : `Code attribué : ${res.code_etudiant}`,
          type: 'SUCCES',
        });
        return { ok: true, message: `Immatriculé : ${res.code_etudiant}` };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const entPrograms = db.programs.filter((p) => p.entityId === app.entityId);
    const matchedProgram =
      entPrograms.find((p) =>
        p.nom.toLowerCase().includes(app.optionNom.toLowerCase())
      ) || entPrograms[0];
    if (!matchedProgram) {
      return { ok: false, message: 'Aucun programme actif trouvé dans cette entité.' };
    }

    const entStudents = db.students.filter((s) => s.entityId === app.entityId);
    const maxSeq = entStudents.reduce((acc, s) => {
      const m = s.codeEtudiant.match(/(\d+)$/);
      const n = m ? Number(m[1]) : 0;
      return n > acc ? n : acc;
    }, 100);
    const seqNum = Math.max(101, maxSeq + 1);
    const yearPrefix = app.anneeAcademique.slice(0, 4) || '2025';
    let codeEtudiant = `UEH-${yearPrefix}-${app.entityId}-${String(seqNum).padStart(5, '0')}`;
    let candidateSeq = seqNum;
    while (db.students.some((s) => s.codeEtudiant === codeEtudiant)) {
      candidateSeq += 1;
      codeEtudiant = `UEH-${yearPrefix}-${app.entityId}-${String(candidateSeq).padStart(5, '0')}`;
    }
    const newStudent: Student = {
      id: `STU-${app.entityId}-${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
      codeEtudiant,
      nif: hasValidNif ? formatHaitiNif(cand.nif!) : '',
      cin: hasValidCin ? cand.ninu!.trim() : '',
      nom: cand.nom,
      prenom: cand.prenom,
      sexe: cand.sexe === 'FEMININ' ? 'F' : 'M',
      dateNaissance: cand.dateNaissance,
      lieuNaissance: cand.lieuNaissance || cand.ville || 'Port-au-Prince',
      email: cand.email,
      telephone: cand.telephone,
      adresse: `${cand.adresse}, ${cand.ville}`,
      entityId: app.entityId,
      programId: matchedProgram.id,
      niveauActuel: matchedProgram.niveau || 'Niveau 1',
      promotion: `Promo ${yearPrefix}`,
      statut: 'DOSSIER_OUVERT',
      fraisAcquittes: true,
      conditionsPassageRemplies: true,
      verificationDossierEffectuee: true,
      sourceAdmission: 'admission.ueh.edu.ht',
      campagneAdmission: normalizeCampaignYear(app.anneeAcademique),
      avatarCouleur: '#14307A',
      dateEntree: nowStamp().slice(0, 10),
    };

    const targetCampaignNorm = normalizeCampaignYear(app.anneeAcademique);
    const targetPeriod =
      db.periods.find(
        (p) =>
          p.entityId === app.entityId &&
          p.statut === 'EN_COURS' &&
          normalizeCampaignYear(p.anneeAcademique) === targetCampaignNorm
      ) ||
      db.periods.find((p) => p.entityId === app.entityId && p.statut === 'EN_COURS') ||
      db.periods.find((p) => p.entityId === app.entityId);

    const carryoverItems = findEligiblePreparatoryCarryoverGrades({
      students: db.students,
      grades: db.grades,
      courses: db.courses,
      programs: db.programs,
      identity: {
        nif: cand.nif,
        ninu: cand.ninu,
        email: cand.email,
        linkedStudentIds,
        excludeStudentId: newStudent.id,
        entityId: app.entityId,
        targetCampaign: app.anneeAcademique,
        seuilSucces: db.entityConfigs[app.entityId]?.seuilSucces,
      },
    });
    const carriedOverGrades = buildCarriedOverGradeRecords({
      items: carryoverItems,
      newStudent,
      targetPeriodId: targetPeriod?.id,
      dateSaisie: nowStamp().slice(0, 10),
      timestamp: nowStamp(),
      saisiPar: currentUser.nomComplet,
      actorRole: activeRole,
    });

    const bridgeRef = `ADM-${yearPrefix}-${app.entityId}-${app.numeroDossier}`;
    const admAudit: AdmissionAuditEntry = {
      id: `ADMAUD-${Date.now()}`,
      horodatage: nowStamp(),
      utilisateur: currentUser.nomComplet,
      entityId: app.entityId,
      numeroDossier: app.numeroDossier,
      action: 'IMMATRICULATION',
      details:
        carriedOverGrades.length > 0
          ? `Immatriculé dans GP7 sous le code ${codeEtudiant} (${matchedProgram.nom}) · Report propédeutique UEH : ${carriedOverGrades.length} matière(s) conservée(s) (${carryoverItems.map((x) => `${x.course.code} ${x.sourceGrade.moyenneCours.toFixed(1)}`).join(', ')}).`
          : `Immatriculé dans GP7 sous le code ${codeEtudiant} (${matchedProgram.nom}).`,
    };

    const matchedCandUser = db.users.find(
      (u) =>
        (u.role === 'CANDIDAT' || u.role === 'ETUDIANT') &&
        ((cand.userId && u.id === cand.userId) ||
          u.email.toLowerCase() === cand.email.toLowerCase())
    );

    setDb((prev) => ({
      ...prev,
      students: [newStudent, ...prev.students],
      grades: [...carriedOverGrades, ...prev.grades],
      users: matchedCandUser
        ? prev.users.map((u) =>
            u.id === matchedCandUser.id
              ? {
                  ...u,
                  role: 'ETUDIANT',
                  entityId:
                    !u.entityId || u.entityId === 'AUCUNE'
                      ? app.entityId
                      : u.entityId,
                  admittedEntities: Array.from(
                    new Set([...(u.admittedEntities || []), app.entityId])
                  ),
                  linkedStudentId: newStudent.id,
                }
              : u
          )
        : prev.users,
      admissionApplications: prev.admissionApplications.map((a) =>
        a.id === applicationId
          ? { ...a, importeDansGP7: true, studentIdGP7: newStudent.id }
          : a
      ),
      admissions: prev.admissions.some((x) => x.referenceAdmission === bridgeRef)
        ? prev.admissions.map((x) =>
            x.referenceAdmission === bridgeRef
              ? { ...x, statutImport: 'IMMATRICULE' }
              : x
          )
        : [
            {
              id: `ADM-BRIDGE-${app.id}`,
              referenceAdmission: bridgeRef,
              nom: cand.nom,
              prenom: cand.prenom,
              sexe: newStudent.sexe,
              dateNaissance: newStudent.dateNaissance,
              lieuNaissance: newStudent.lieuNaissance,
              nif: newStudent.nif,
              cin: newStudent.cin,
              entityId: app.entityId,
              programId: matchedProgram.id,
              fraisAdmissionPayes: true,
              dateImport: nowStamp().slice(0, 10),
              statutImport: 'IMMATRICULE',
            },
            ...prev.admissions,
          ],
      admissionAuditLogs: [admAudit, ...prev.admissionAuditLogs],
      auditLogs: [
        ...(carriedOverGrades.length > 0
          ? [
              {
                id: `AUD-REP-${Date.now()}`,
                horodatage: nowStamp(),
                utilisateur: currentUser.nomComplet,
                role: activeRole,
                entityId: app.entityId,
                module: 'admissions' as const,
                action: 'Report propédeutique UEH lors de la réimmatriculation',
                cible: `#${app.numeroDossier} -> ${codeEtudiant} (${carriedOverGrades.length} matière(s))`,
                apres: carryoverItems
                  .map((x) => `${x.course.code} (${x.sourceGrade.moyenneCours.toFixed(2)})`)
                  .join(', '),
                niveau: 'SENSIBLE' as const,
              },
            ]
          : []),
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: app.entityId,
          module: 'admissions',
          action: 'Immatriculation officielle depuis le module Admission',
          cible: `#${app.numeroDossier} -> ${codeEtudiant}`,
          niveau: 'SENSIBLE',
        },
        ...prev.auditLogs,
      ],
    }));

    pushToast({
      titre: 'Candidat immatriculé dans GP7',
      message:
        carriedOverGrades.length > 0
          ? `Code attribué : ${codeEtudiant} · ${carriedOverGrades.length} note(s) propédeutique(s) réussie(s) reportée(s) automatiquement.`
          : `Code attribué : ${codeEtudiant}`,
      type: 'SUCCES',
    });
    return { ok: true, student: newStudent, message: `Immatriculé : ${codeEtudiant}` };
  };

  const addManualStudent: GP7ContextValue['addManualStudent'] = async (input) => {
    if (
      activeRole !== 'ADMIN' &&
      activeRole !== 'REGISTRAIRE_CENTRAL' &&
      activeRole !== 'DOYEN' &&
      activeRole !== 'SECRETARIAT'
    ) {
      return {
        ok: false,
        message: 'Votre rôle ne permet pas d’ajouter manuellement un étudiant.',
      };
    }
    if (activeScope !== 'DREG' && input.entityId !== activeScope) {
      return {
        ok: false,
        message: `Isolation par entité : vous ne pouvez immatriculer un étudiant que dans ${activeScope}.`,
      };
    }

    const nom = input.nom.trim();
    const prenom = input.prenom.trim();
    const nifRaw = input.nif.trim();
    const cin = input.cin.trim();
    const lieuNaissance = input.lieuNaissance.trim();

    if (!nom || !prenom || !nifRaw || !cin) {
      return {
        ok: false,
        message: 'Le nom, le prénom, le NIF et le CIN sont obligatoires.',
      };
    }
    if (!isValidPersonName(prenom) || !isValidPersonName(nom)) {
      return {
        ok: false,
        message: 'Le nom et le prénom ne doivent contenir que des lettres (sans chiffres ni caractères spéciaux).',
      };
    }
    if (!isValidHaitiNif(nifRaw)) {
      return {
        ok: false,
        message: 'Le NIF doit contenir exactement 10 chiffres (format attendu : XXX-XXX-XXX-X).',
      };
    }
    if (!isValidHaitiCin(cin)) {
      return {
        ok: false,
        message: 'Le CIN / NINU doit contenir uniquement des chiffres et tirets (10 à 17 chiffres).',
      };
    }
    const birthCheck = isValidBirthDate(input.dateNaissance);
    if (!birthCheck.ok) {
      return {
        ok: false,
        message: birthCheck.message || 'Date de naissance invalide.',
      };
    }
    if (!isValidPersonName(lieuNaissance, true)) {
      return {
        ok: false,
        message: 'Le lieu de naissance doit être un nom de localité valide (sans chiffres).',
      };
    }

    const nif = formatHaitiNif(nifRaw);
    const rawEmail = input.email?.trim() || '';
    if (rawEmail && !isValidEmail(rawEmail)) {
      return {
        ok: false,
        message: 'L’adresse courriel saisie n’est pas dans un format valide.',
      };
    }

    const targetCampaign = normalizeCampaignYear(
      input.campagneAdmission ||
        input.promotion ||
        db.platformConfig.anneeAcademiqueActive ||
        '2025-2026'
    );
    const identityTracks = findCampaignAdmissionConflicts(db.students, {
      nif,
      cin,
      email: rawEmail,
      targetEntityId: input.entityId,
      targetCampaign,
    });
    if (identityTracks.blockingTracks.length > 0) {
      return {
        ok: false,
        message: `Immatriculation bloquée : un parcours universitaire actif incompatible existe déjà pour cette identité (${formatStudentTracksSummary(identityTracks.blockingTracks)}). Clôturez d’abord ce parcours (Dossier fermé, Abandon ou Diplômé).`,
      };
    }

    const rawPhone = input.telephone?.trim() || '';
    if (rawPhone && rawPhone !== '+509' && !isValidPhone(rawPhone)) {
      return {
        ok: false,
        message: 'Le numéro de téléphone saisi est invalide (au moins 8 chiffres attendus).',
      };
    }

    const selectedProgram = db.programs.find(
      (p) => p.id === input.programId && p.entityId === input.entityId
    );
    if (!selectedProgram) {
      return {
        ok: false,
        message: 'Le programme sélectionné n’appartient pas à l’entité choisie.',
      };
    }

    const entStudents = db.students.filter((s) => s.entityId === input.entityId);
    const maxSeq = entStudents.reduce((acc, s) => {
      const m = s.codeEtudiant.match(/(\d+)$/);
      const n = m ? Number(m[1]) : 0;
      return n > acc ? n : acc;
    }, 100);
    const seq = Math.max(101, maxSeq + 1);
    const yearPrefix = targetCampaign.slice(0, 4) || '2025';
    const codeEtudiant = `UEH-${yearPrefix}-${input.entityId}-${String(seq).padStart(5, '0')}`;

    const slug = `${prenom}.${nom}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9.]/g, '');
    const email = rawEmail || `${slug || 'etudiant'}.${seq}@etu.ueh.edu.ht`;

    const emailConflicts = findCampaignAdmissionConflicts(db.students, {
      email,
      targetEntityId: input.entityId,
      targetCampaign,
    });
    if (emailConflicts.blockingTracks.length > 0) {
      return {
        ok: false,
        message: `Un parcours étudiant actif incompatible utilise déjà le courriel ${email} (${formatStudentTracksSummary(emailConflicts.blockingTracks)}).`,
      };
    }

    const palette = ['#14307A', '#0E9F6E', '#926B0B', '#1D4ED8', '#0F766E'];
    const avatarCouleur = palette[db.students.length % palette.length];
    const studentId = `STU-${input.entityId}-${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const today = nowStamp().slice(0, 10);

    if (IS_BACKEND_API_MODE) {
      try {
        const created = await createStudentApi({
          nif,
          cin,
          nom: nom.toUpperCase(),
          prenom,
          sexe: input.sexe,
          dateNaissance: input.dateNaissance,
          lieuNaissance,
          email,
          telephone: rawPhone && rawPhone !== '+509' ? rawPhone : '+509 4000-0000',
          adresse: input.adresse?.trim() || 'Port-au-Prince, Haïti',
          entityId: input.entityId,
          programId: input.programId,
          niveauActuel: input.niveauActuel.trim() || selectedProgram.niveau || 'Niveau 1',
          promotion: input.promotion.trim() || `Promo ${yearPrefix}`,
          campagneAdmission: targetCampaign,
          statut: input.statut,
          fraisAcquittes: input.fraisAcquittes,
          conditionsPassageRemplies: true,
          verificationDossierEffectuee: input.verificationDossierEffectuee,
          sourceAdmission: input.sourceAdmission?.trim() || 'Saisie manuelle DReg',
          avatarCouleur,
          dateEntree: today,
        });
        await hydrateAllFromApi();
        pushToast({
          titre: 'Dossier étudiant créé',
          message: `${created.prenom} ${created.nom} immatriculé sous ${created.codeEtudiant}`,
          type: 'SUCCES',
        });
        return {
          ok: true,
          student: created,
          message: `Étudiant créé avec le code ${created.codeEtudiant}.`,
        };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const newStudent: Student = {
      id: studentId,
      codeEtudiant,
      nif,
      cin,
      nom: nom.toUpperCase(),
      prenom,
      sexe: input.sexe,
      dateNaissance: input.dateNaissance,
      lieuNaissance,
      email,
      telephone: rawPhone && rawPhone !== '+509' ? rawPhone : '+509 4000-0000',
      adresse: input.adresse?.trim() || 'Port-au-Prince, Haïti',
      entityId: input.entityId,
      programId: input.programId,
      niveauActuel: input.niveauActuel.trim() || selectedProgram.niveau || 'Niveau 1',
      promotion: input.promotion.trim() || `Promo ${yearPrefix}`,
      statut: input.statut,
      fraisAcquittes: input.fraisAcquittes,
      conditionsPassageRemplies: true,
      verificationDossierEffectuee: input.verificationDossierEffectuee,
      sourceAdmission: input.sourceAdmission?.trim() || 'Saisie manuelle DReg',
      campagneAdmission: targetCampaign,
      avatarCouleur,
      dateEntree: today,
    };

    const cfg = db.entityConfigs[input.entityId];
    const activePer =
      db.periods.find((p) => p.entityId === input.entityId && p.statut === 'EN_COURS') ||
      db.periods.find((p) => p.entityId === input.entityId);

    const initialPayment: PaymentRecord | null = input.fraisAcquittes
      ? {
          id: `PAY-${Date.now()}`,
          studentId,
          entityId: input.entityId,
          periodId: activePer?.id || 'PER-2025',
          montantHTG: cfg.fraisScolariteAnnuelHTG,
          modePaiement: 'BANQUE_BNC',
          statut: 'ACQUITTE',
          datePaiement: today,
          dateValidation: today,
          referenceBordereau: `BNC-${input.entityId}-${Date.now().toString().slice(-5)}`,
          validePar: currentUser.nomComplet,
        }
      : null;

    setDb((prev) => ({
      ...prev,
      students: [newStudent, ...prev.students],
      payments: initialPayment ? [initialPayment, ...prev.payments] : prev.payments,
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: input.entityId,
          module: 'students',
          action: 'Création manuelle d’un dossier étudiant',
          cible: `${codeEtudiant} — ${prenom} ${nom.toUpperCase()}`,
          niveau: 'SENSIBLE',
        },
        ...prev.auditLogs,
      ],
    }));

    pushToast({
      titre: 'Dossier étudiant créé',
      message: `${prenom} ${nom.toUpperCase()} immatriculé sous ${codeEtudiant}`,
      type: 'SUCCES',
    });

    return {
      ok: true,
      student: newStudent,
      message: `Étudiant créé avec le code ${codeEtudiant}.`,
    };
  };

  const addAnnouncement = async (
    ann: Omit<Announcement, 'id' | 'datePublication'>
  ) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const created = await publishAnnouncementApi(ann);
        setDb((prev) => ({
          ...prev,
          announcements: [created, ...prev.announcements],
        }));
        pushToast({ titre: 'Annonce publiée', type: 'SUCCES' });
      } catch (err) {
        pushToast({
          titre: 'Publication impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      announcements: [
        {
          ...ann,
          id: `ANN-${Date.now()}`,
          datePublication: nowStamp().slice(0, 10),
        },
        ...prev.announcements,
      ],
    }));
    pushToast({ titre: 'Annonce publiée', type: 'SUCCES' });
  };

  const markAllNotificationsRead = async () => {
    if (IS_BACKEND_API_MODE) {
      try {
        await markAllNotificationsReadApi();
      } catch {
        // Optimistic fallback below
      }
    }
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, lue: true })),
    }));
  };

  const updateUserRolePermissions = async (role: UserRole, modules: ModuleId[]) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const updatedModules = await updateRolePermissionsApi(role, modules);
        setDb((prev) => ({
          ...prev,
          rolePermissions: {
            ...prev.rolePermissions,
            [role]: updatedModules,
          },
        }));
        pushToast({ titre: `Permissions mises à jour pour ${role}`, type: 'SUCCES' });
      } catch (err) {
        pushToast({
          titre: 'Mise à jour impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      rolePermissions: {
        ...prev.rolePermissions,
        [role]: modules,
      },
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: 'DREG',
          module: 'users',
          action: `Mise à jour matrice de permissions (${role})`,
          cible: `${modules.length} module(s) autorisé(s)`,
          niveau: 'CRITIQUE',
        },
        ...prev.auditLogs,
      ],
    }));
    pushToast({ titre: `Permissions mises à jour pour ${role}`, type: 'SUCCES' });
  };

  const toggleUserActive = async (userId: string) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await toggleUserActiveApi(userId);
        setDb((prev) => ({
          ...prev,
          users: prev.users.map((u) => (u.id === userId ? updated : u)),
        }));
        pushToast({ titre: 'Statut du compte modifié', type: 'INFO' });
      } catch (err) {
        pushToast({
          titre: 'Modification impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, actif: !u.actif } : u
      ),
    }));
    pushToast({ titre: 'Statut du compte modifié', type: 'INFO' });
  };

  const toggleUserForcePasswordChange = async (userId: string) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await toggleForcePasswordChangeApi(userId);
        setDb((prev) => ({
          ...prev,
          users: prev.users.map((u) => (u.id === userId ? updated : u)),
        }));
        pushToast({
          titre: 'Politique de première connexion mise à jour',
          type: 'INFO',
        });
      } catch (err) {
        pushToast({
          titre: 'Modification impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId
          ? { ...u, doitChangerMotDePasse: !u.doitChangerMotDePasse }
          : u
      ),
    }));
    pushToast({
      titre: 'Politique de première connexion mise à jour',
      type: 'INFO',
    });
  };

  const updateUserEditorialRole = async (
    userId: string,
    roleEditorial: EditorialRole
  ) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await updateUserEditorialRoleApi(userId, roleEditorial);
        setDb((prev) => ({
          ...prev,
          users: prev.users.map((u) => (u.id === userId ? updated : u)),
        }));
        pushToast({
          titre: `Rôle éditorial défini sur ${roleEditorial}`,
          type: 'SUCCES',
        });
      } catch (err) {
        pushToast({
          titre: 'Modification impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, roleEditorial } : u
      ),
    }));
    pushToast({
      titre: `Rôle éditorial défini sur ${roleEditorial}`,
      type: 'SUCCES',
    });
  };

  const createUser = async (user: Omit<UserAccount, 'id' | 'dernierAcces'>) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const created = await createUserAccountApi(user);
        setDb((prev) => ({
          ...prev,
          users: [created, ...prev.users],
        }));
        pushToast({ titre: `Compte créé pour ${created.nomComplet}`, type: 'SUCCES' });
      } catch (err) {
        pushToast({
          titre: 'Création de compte impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      users: [
        {
          ...user,
          id: `USR-${Date.now()}`,
          dernierAcces: 'Jamais connecté',
        },
        ...prev.users,
      ],
    }));
    pushToast({ titre: `Compte créé pour ${user.nomComplet}`, type: 'SUCCES' });
  };

  const openInviteActivation = (token: string) => {
    const clean = token.trim();
    if (!clean) return;
    setActiveInviteToken(clean);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('invite', clean);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignorer
    }
    setIsAuthenticated(false);
    setPublicView('login');
  };

  const clearInviteToken = () => {
    setActiveInviteToken(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('invite');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignorer
    }
  };

  const openEmailVerification = (token: string) => {
    const clean = token.trim();
    if (!clean) return;
    setActiveEmailVerifyToken(clean);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('verify_email', clean);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignorer
    }
    setIsAuthenticated(false);
    setPublicView('login');
  };

  const clearEmailVerifyToken = () => {
    setActiveEmailVerifyToken(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('verify_email');
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignorer
    }
  };

  const registerCandidateAccount: GP7ContextValue['registerCandidateAccount'] = async ({
    prenom,
    nom,
    email,
    password,
    acceptTerms,
  }) => {
    const cleanPrenom = prenom.trim();
    const cleanNom = nom.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();
    const targetEntity: ScopeEntity = 'AUCUNE';

    if (!isValidPersonName(cleanPrenom, false) || !isValidPersonName(cleanNom, false)) {
      return {
        ok: false,
        message: 'Veuillez saisir un prénom et un nom valides (lettres uniquement).',
      };
    }
    if (!isValidEmail(cleanEmail)) {
      return {
        ok: false,
        message: 'Format requis: exemple@domaine.com',
      };
    }
    if (
      cleanPass.length < 8 ||
      !/[A-Z]/.test(cleanPass) ||
      !/[a-z]/.test(cleanPass) ||
      !/\d/.test(cleanPass) ||
      !/[^A-Za-z0-9\s]/.test(cleanPass)
    ) {
      return {
        ok: false,
        message:
          'Le mot de passe doit contenir au moins 8 caractères, une lettre majuscule, une lettre minuscule, un chiffre et un caractère spécial.',
      };
    }
    if (!acceptTerms) {
      return {
        ok: false,
        message: 'Vous devez accepter les termes et conditions pour créer votre compte.',
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const res = await registerCandidateViaApi({
          prenom: cleanPrenom,
          nom: cleanNom,
          email: cleanEmail,
          password: cleanPass,
          acceptTerms,
        });
        pushToast({
          titre: 'Compte créé — Vérification requise',
          message: `Un lien de confirmation vient d’être envoyé à ${res.email}.`,
          type: 'SUCCES',
        });
        return {
          ok: true,
          email: res.email,
          emailSent: res.email_sent,
          previewVerificationLink: res.verification_link,
          message: res.detail,
        };
      } catch (err) {
        return {
          ok: false,
          message:
            err instanceof Error ? err.message : 'Erreur lors de la création du compte.',
        };
      }
    }

    const existing = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      if (existing.emailVerifie !== false) {
        return {
          ok: false,
          message:
            'Un compte vérifié utilise déjà cette adresse e-mail. Connectez-vous avec vos identifiants.',
        };
      }
      if (existing.role !== 'CANDIDAT' && existing.role !== 'ETUDIANT') {
        return {
          ok: false,
          message: 'Cette adresse courriel est réservée à un compte institutionnel.',
        };
      }
    }

    const rawToken = generateSecureInviteToken();
    const expiresAt = new Date(Date.now() + 48 * 3600_000).toISOString();
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const previewVerificationLink = `${origin}/?verify_email=${rawToken}`;
    const fullName = `${cleanPrenom} ${cleanNom}`;

    const candidateUser: UserAccount = existing
      ? {
          ...existing,
          nomComplet: fullName,
          prenom: cleanPrenom,
          nom: cleanNom,
          telephone: '',
          entityId: targetEntity,
          admittedEntities: [],
          role: 'CANDIDAT',
          actif: false,
          emailVerifie: false,
          emailVerificationToken: rawToken,
          emailVerificationExpiresAt: expiresAt,
          motDePassePerso: cleanPass,
          doitChangerMotDePasse: false,
        }
      : {
          id: `USR-CAND-${Date.now().toString().slice(-6)}`,
          nomComplet: fullName,
          prenom: cleanPrenom,
          nom: cleanNom,
          email: cleanEmail,
          role: 'CANDIDAT',
          entityId: targetEntity,
          admittedEntities: [],
          telephone: '',
          titrePoste: 'Candidat au concours d’admission UEH',
          departement: 'Aucune entité rattachée',
          actif: false,
          emailVerifie: false,
          emailVerificationToken: rawToken,
          emailVerificationExpiresAt: expiresAt,
          doubleFacteurActive: false,
          doitChangerMotDePasse: false,
          roleEditorial: 'LECTEUR',
          motDePassePerso: cleanPass,
          dernierAcces: 'En attente vérification e-mail',
        };

    setDb((prev) => ({
      ...prev,
      users: existing
        ? prev.users.map((u) => (u.id === candidateUser.id ? candidateUser : u))
        : [candidateUser, ...prev.users],
      auditLogs: [
        {
          id: `AUD-REG-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: fullName,
          role: 'CANDIDAT',
          entityId: targetEntity,
          module: 'users',
          action: 'Création compte candidat (attente vérification e-mail)',
          cible: cleanEmail,
          niveau: 'INFO',
        },
        ...prev.auditLogs,
      ],
    }));

    pushToast({
      titre: 'Lien de confirmation envoyé',
      message: `Vérifiez ${cleanEmail} avant de vous connecter.`,
      type: 'SUCCES',
    });

    return {
      ok: true,
      email: cleanEmail,
      emailSent: true,
      previewVerificationLink,
      previewToken: rawToken,
      message: `Votre compte a été enregistré. Un lien de confirmation automatique vient d’être envoyé à ${cleanEmail}.`,
    };
  };

  const resendCandidateVerification: GP7ContextValue['resendCandidateVerification'] = async (
    email
  ) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      return { ok: false, message: 'Veuillez saisir une adresse courriel valide.' };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const res = await resendVerificationViaApi(cleanEmail);
        pushToast({
          titre: 'Lien renvoyé',
          message: res.detail,
          type: 'SUCCES',
        });
        return {
          ok: true,
          previewVerificationLink: res.verification_link,
          message: res.detail,
        };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Erreur lors du renvoi.',
        };
      }
    }

    const user = db.users.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.emailVerifie === false
    );
    if (!user) {
      return {
        ok: true,
        message:
          'Si un compte candidat en attente correspond à cette adresse, un nouveau lien vient d’être envoyé.',
      };
    }

    const rawToken = generateSecureInviteToken();
    const expiresAt = new Date(Date.now() + 48 * 3600_000).toISOString();
    const origin =
      typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const previewVerificationLink = `${origin}/?verify_email=${rawToken}`;

    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === user.id
          ? {
              ...u,
              emailVerificationToken: rawToken,
              emailVerificationExpiresAt: expiresAt,
            }
          : u
      ),
    }));

    pushToast({
      titre: 'Nouveau lien envoyé',
      message: `Un nouveau lien de confirmation a été transmis à ${cleanEmail}.`,
      type: 'SUCCES',
    });

    return {
      ok: true,
      previewVerificationLink,
      previewToken: rawToken,
      message: `Un nouveau lien de confirmation vient d’être envoyé à ${cleanEmail}.`,
    };
  };

  const verifyCandidateEmailToken: GP7ContextValue['verifyCandidateEmailToken'] = async (
    token
  ) => {
    const clean = token.trim();
    if (clean.length < 12) {
      return { ok: false, message: 'Lien de vérification invalide ou incomplet.' };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const res = await verifyEmailViaApi(clean);
        if (!res.user) {
          return { ok: false, message: 'Réponse serveur invalide.' };
        }
        const mapped = mapApiUserToAccount(res.user);
        setDb((prev) => ({
          ...prev,
          users: [mapped, ...prev.users.filter((u) => u.id !== mapped.id)],
        }));
        clearEmailVerifyToken();
        finalizeSessionForUser(
          mapped,
          true,
          mapped.role === 'CANDIDAT' ? 'candidat_intro' : 'admissions'
        );
        void hydrateAllFromApi(mapped.id);
        return {
          ok: true,
          user: mapped,
          message: 'Adresse e-mail confirmée ! Votre espace candidat est maintenant actif.',
        };
      } catch (err) {
        return {
          ok: false,
          message:
            err instanceof Error
              ? err.message
              : 'Ce lien de confirmation est invalide ou a expiré.',
        };
      }
    }

    const target = db.users.find((u) => u.emailVerificationToken === clean);
    if (!target) {
      return {
        ok: false,
        message: 'Lien de confirmation introuvable, expiré ou déjà utilisé.',
      };
    }
    if (
      target.emailVerificationExpiresAt &&
      new Date(target.emailVerificationExpiresAt).getTime() <= Date.now()
    ) {
      return {
        ok: false,
        message: 'Ce lien de confirmation a expiré. Demandez un nouvel envoi.',
      };
    }

    const verifiedUser: UserAccount = {
      ...target,
      actif: true,
      emailVerifie: true,
      emailVerificationToken: undefined,
      emailVerificationExpiresAt: undefined,
    };

    setDb((prev) => {
      const updatedUsers = prev.users.map((u) =>
        u.id === verifiedUser.id ? verifiedUser : u
      );
      return {
        ...prev,
        users: updatedUsers,
        admissionProfiles: reconcileAdmissionProfilesWithUsers(
          prev.admissionProfiles,
          updatedUsers
        ),
        auditLogs: [
          {
            id: `AUD-VER-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: verifiedUser.nomComplet,
            role: verifiedUser.role,
            entityId: verifiedUser.entityId,
            module: 'users',
            action: 'Confirmation adresse e-mail candidat',
            cible: verifiedUser.email,
            niveau: 'INFO',
          },
          ...prev.auditLogs,
        ],
      };
    });

    clearEmailVerifyToken();
    finalizeSessionForUser(
      verifiedUser,
      true,
      verifiedUser.role === 'CANDIDAT' ? 'candidat_intro' : 'admissions'
    );
    return {
      ok: true,
      user: verifiedUser,
      message: 'Adresse e-mail confirmée avec succès ! Redirection vers votre espace candidat.',
    };
  };

  const validateLocalInviteAuthority = (
    targetRole: UserRole,
    requestedEntity?: ScopeEntity
  ): { ok: true; entityId: ScopeEntity } | { ok: false; message: string } => {
    const centralRoles: UserRole[] = ['ADMIN', 'REGISTRAIRE_CENTRAL', 'AUDITEUR'];
    let targetEntity: ScopeEntity = requestedEntity || currentUser.entityId || 'FAMV';
    if (centralRoles.includes(targetRole)) {
      targetEntity = 'DREG';
    } else if (targetEntity === 'DREG') {
      return {
        ok: false,
        message: 'Une fonction facultaire doit être rattachée à une entité spécifique.',
      };
    }

    if (activeRole === 'ADMIN') return { ok: true, entityId: targetEntity };
    if (activeRole === 'REGISTRAIRE_CENTRAL') {
      if (targetRole === 'ADMIN') {
        return {
          ok: false,
          message: 'Seul un administrateur système peut inviter un Administrateur.',
        };
      }
      return { ok: true, entityId: targetEntity };
    }
    if (activeRole === 'DOYEN') {
      if (!['SECRETARIAT', 'PROFESSEUR', 'ETUDIANT'].includes(targetRole)) {
        return {
          ok: false,
          message: 'Un Doyen ne peut inviter que des secrétaires, professeurs ou étudiants.',
        };
      }
      if (currentUser.entityId !== 'DREG' && targetEntity !== currentUser.entityId) {
        return {
          ok: false,
          message: `Isolation par entité : vous ne pouvez inviter que pour ${currentUser.entityId}.`,
        };
      }
      return { ok: true, entityId: targetEntity };
    }
    if (activeRole === 'SECRETARIAT') {
      if (!['PROFESSEUR', 'ETUDIANT'].includes(targetRole)) {
        return {
          ok: false,
          message: 'Le Secrétariat ne peut inviter que des professeurs ou des étudiants.',
        };
      }
      if (currentUser.entityId !== 'DREG' && targetEntity !== currentUser.entityId) {
        return {
          ok: false,
          message: `Isolation par entité : vous ne pouvez inviter que pour ${currentUser.entityId}.`,
        };
      }
      return { ok: true, entityId: targetEntity };
    }
    return {
      ok: false,
      message: 'Votre profil ne permet pas d’envoyer des invitations.',
    };
  };

  const createLocalInvitationRecord = (input: {
    email: string;
    role: UserRole;
    entityId?: ScopeEntity;
    nomComplet?: string;
    titrePoste?: string;
    roleEditorial?: EditorialRole;
    expiresInDays?: number;
  }): {
    ok: boolean;
    invitation?: UserInvitation;
    user?: UserAccount;
    activationLink?: string;
    message: string;
  } => {
    const cleanEmail = input.email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      return { ok: false, message: `Courriel invalide : ${input.email}` };
    }
    const authCheck = validateLocalInviteAuthority(input.role, input.entityId);
    if (!authCheck.ok) {
      return { ok: false, message: authCheck.message };
    }
    const cleanName = (input.nomComplet || '').trim();
    if (cleanName && !isValidPersonName(cleanName, true)) {
      return { ok: false, message: `Nom complet invalide pour ${cleanEmail}.` };
    }

    const existingUser = db.users.find(
      (u) => u.email.trim().toLowerCase() === cleanEmail
    );
    const hasPendingInvite = db.invitations.some(
      (inv) => inv.email.toLowerCase() === cleanEmail && inv.status === 'EN_ATTENTE'
    );
    if (existingUser && !existingUser.doitChangerMotDePasse && !hasPendingInvite) {
      return {
        ok: false,
        message: `Un compte utilisateur actif existe déjà pour ${cleanEmail}.`,
      };
    }

    const derivedName =
      cleanName ||
      cleanEmail
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    const editorial: EditorialRole =
      input.roleEditorial ||
      (input.role === 'ADMIN' ||
      input.role === 'REGISTRAIRE_CENTRAL' ||
      input.role === 'DOYEN'
        ? 'EDITEUR'
        : input.role === 'PROFESSEUR'
          ? 'AUTEUR'
          : 'LECTEUR');

    const userId = existingUser?.id || `USR-INV-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const newUser: UserAccount = {
      ...(existingUser || {}),
      id: userId,
      nomComplet: derivedName,
      email: cleanEmail,
      role: input.role,
      entityId: authCheck.entityId,
      titrePoste: (input.titrePoste || '').trim() || existingUser?.titrePoste || FR.roles[input.role],
      actif: true,
      doubleFacteurActive:
        input.role === 'ADMIN' ||
        input.role === 'REGISTRAIRE_CENTRAL' ||
        input.role === 'DOYEN' ||
        input.role === 'AUDITEUR',
      dernierAcces: existingUser?.dernierAcces || 'En attente d’activation',
      pinCode: `INV-${generateSecureInviteToken().slice(0, 8)}`,
      motDePassePerso: undefined,
      doitChangerMotDePasse: true,
      roleEditorial: editorial,
    };

    const rawToken = generateSecureInviteToken();
    const expiryDays = Math.max(1, Math.min(90, input.expiresInDays || 14));
    const expiresAt = new Date(Date.now() + expiryDays * 86400_000).toISOString();
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const activationLink = `${origin}/?invite=${rawToken}`;

    const invitation: UserInvitation = {
      id: `INV-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      userId,
      email: cleanEmail,
      nomComplet: derivedName,
      role: input.role,
      entityId: authCheck.entityId,
      titrePoste: (input.titrePoste || '').trim(),
      roleEditorial: editorial,
      status: 'EN_ATTENTE',
      invitedByName: currentUser.nomComplet,
      expiresAt,
      emailSent: true,
      createdAt: new Date().toISOString(),
      previewToken: rawToken,
      activationLink,
    };

    return {
      ok: true,
      invitation,
      user: newUser,
      activationLink,
      message: `Invitation préparée et notifiée par courriel à ${cleanEmail}.`,
    };
  };

  const inviteUser: GP7ContextValue['inviteUser'] = async (input) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const payload: ApiInvitePayload = {
          email: input.email.trim().toLowerCase(),
          role: input.role,
          entity_id: input.entityId,
          nom_complet: input.nomComplet?.trim() || '',
          titre_poste: input.titrePoste?.trim() || '',
          role_editorial: input.roleEditorial || '',
          expires_in_days: input.expiresInDays || 14,
        };
        const res = await inviteUserViaApi(payload);
        const mapped = mapApiInvitation(res.invitation, res.activation_link);
        setDb((prev) => ({
          ...prev,
          invitations: [
            mapped,
            ...prev.invitations.map((i) =>
              i.email.toLowerCase() === mapped.email.toLowerCase() && i.status === 'EN_ATTENTE'
                ? { ...i, status: 'REVOQUEE' as const }
                : i
            ),
          ],
        }));
        pushToast({
          titre: mapped.emailSent ? 'Invitation envoyée par courriel' : 'Invitation créée (SMTP non configuré)',
          message: mapped.emailSent
            ? `Un lien d’activation a été transmis à ${mapped.email}.`
            : 'Lien d’activation généré ; utilisez « Copier le lien » pour le transmettre.',
          type: mapped.emailSent ? 'SUCCES' : 'ALERTE',
        });
        return {
          ok: true,
          invitation: mapped,
          activationLink: res.activation_link,
          message: mapped.emailSent
            ? `Invitation envoyée par courriel à ${mapped.email}.`
            : 'Invitation créée avec lien copiable.',
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erreur lors de l’envoi de l’invitation.';
        pushToast({ titre: 'Invitation refusée', message: msg, type: 'ERREUR' });
        return { ok: false, message: msg };
      }
    }

    const res = createLocalInvitationRecord(input);
    if (!res.ok || !res.invitation || !res.user) {
      pushToast({ titre: 'Invitation impossible', message: res.message, type: 'ERREUR' });
      return { ok: false, message: res.message };
    }

    const inv = res.invitation;
    const usr = res.user;
    setDb((prev) => ({
      ...prev,
      users: [usr, ...prev.users.filter((u) => u.id !== usr.id)],
      invitations: [
        inv,
        ...prev.invitations.map((existing) =>
          existing.email.toLowerCase() === inv.email.toLowerCase() &&
          existing.status === 'EN_ATTENTE'
            ? { ...existing, status: 'REVOQUEE' as const, revokedAt: nowStamp() }
            : existing
        ),
      ],
      notifications: [
        {
          id: `NOTIF-INV-${Date.now()}`,
          titre: `Courriel d’invitation envoyé à ${inv.email}`,
          message: `Fonction : ${FR.roles[inv.role]} (${inv.entityId}). Lien de création de mot de passe généré.`,
          date: nowStamp(),
          lue: false,
          entityId: inv.entityId,
          moduleCible: 'users',
          type: 'SUCCES',
        },
        ...prev.notifications,
      ],
      auditLogs: [
        {
          id: `AUD-INV-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: inv.entityId,
          module: 'users',
          action: `Invitation individuelle envoyée (${FR.roles[inv.role]})`,
          cible: inv.email,
          niveau: 'SENSIBLE',
        },
        ...prev.auditLogs,
      ],
    }));
    pushToast({
      titre: 'Invitation envoyée par courriel',
      message: `Notification préparée pour ${inv.email} (${FR.roles[inv.role]}).`,
      type: 'SUCCES',
    });
    return {
      ok: true,
      invitation: inv,
      activationLink: res.activationLink,
      message: res.message,
    };
  };

  const bulkInviteUsers: GP7ContextValue['bulkInviteUsers'] = async (items) => {
    if (items.length === 0) {
      return {
        ok: false,
        sentCount: 0,
        errorCount: 0,
        errors: [],
        message: 'Aucun destinataire valide à inviter.',
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const payload: ApiInvitePayload[] = items.map((it) => ({
          email: it.email.trim().toLowerCase(),
          role: it.role,
          entity_id: it.entityId,
          nom_complet: it.nomComplet?.trim() || '',
          titre_poste: it.titrePoste?.trim() || '',
          role_editorial: it.roleEditorial || '',
          expires_in_days: it.expiresInDays || 14,
        }));
        const res = await bulkInviteUsersViaApi(payload);
        const mappedList = res.created.map((c) =>
          mapApiInvitation(c.invitation, c.activation_link)
        );
        const createdEmails = new Set(mappedList.map((m) => m.email.toLowerCase()));
        setDb((prev) => ({
          ...prev,
          invitations: [
            ...mappedList,
            ...prev.invitations.map((existing) =>
              createdEmails.has(existing.email.toLowerCase()) &&
              existing.status === 'EN_ATTENTE'
                ? { ...existing, status: 'REVOQUEE' as const }
                : existing
            ),
          ],
        }));
        const msg = `${res.sent_count} invitation(s) envoyée(s), ${res.error_count} ignorée(s).`;
        pushToast({
          titre: 'Envoi groupé d’invitations',
          message: msg,
          type: res.error_count > 0 ? 'ALERTE' : 'SUCCES',
        });
        return {
          ok: res.sent_count > 0,
          sentCount: res.sent_count,
          errorCount: res.error_count,
          errors: res.errors.map((e) => ({ email: e.email, detail: e.detail })),
          message: msg,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erreur lors de l’envoi groupé.';
        pushToast({ titre: 'Échec envoi groupé', message: msg, type: 'ERREUR' });
        return {
          ok: false,
          sentCount: 0,
          errorCount: items.length,
          errors: items.map((i) => ({ email: i.email, detail: msg })),
          message: msg,
        };
      }
    }

    const createdInvitations: UserInvitation[] = [];
    const createdUsers: UserAccount[] = [];
    const errors: Array<{ email: string; detail: string }> = [];
    const seenEmails = new Set<string>();

    for (const item of items) {
      const cleanEmail = item.email.trim().toLowerCase();
      if (seenEmails.has(cleanEmail)) {
        errors.push({ email: cleanEmail, detail: 'Doublon dans la liste.' });
        continue;
      }
      seenEmails.add(cleanEmail);
      const res = createLocalInvitationRecord(item);
      if (res.ok && res.invitation && res.user) {
        createdInvitations.push(res.invitation);
        createdUsers.push(res.user);
      } else {
        errors.push({ email: cleanEmail || item.email, detail: res.message });
      }
    }

    if (createdInvitations.length > 0) {
      const createdUserIds = new Set(createdUsers.map((u) => u.id));
      const createdEmails = new Set(createdInvitations.map((i) => i.email.toLowerCase()));
      setDb((prev) => ({
        ...prev,
        users: [
          ...createdUsers,
          ...prev.users.filter((u) => !createdUserIds.has(u.id)),
        ],
        invitations: [
          ...createdInvitations,
          ...prev.invitations.map((existing) =>
            createdEmails.has(existing.email.toLowerCase()) &&
            existing.status === 'EN_ATTENTE'
              ? { ...existing, status: 'REVOQUEE' as const, revokedAt: nowStamp() }
              : existing
          ),
        ],
        auditLogs: [
          {
            id: `AUD-BINV-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: activeScope,
            module: 'users',
            action: 'Envoi groupé d’invitations utilisateurs',
            cible: `${createdInvitations.length} envoyée(s), ${errors.length} erreur(s)`,
            niveau: 'SENSIBLE',
          },
          ...prev.auditLogs,
        ],
      }));
    }

    const msg = `${createdInvitations.length} invitation(s) envoyée(s), ${errors.length} erreur(s).`;
    pushToast({
      titre: 'Envoi groupé d’invitations',
      message: msg,
      type: errors.length > 0 ? 'ALERTE' : 'SUCCES',
    });
    return {
      ok: createdInvitations.length > 0,
      sentCount: createdInvitations.length,
      errorCount: errors.length,
      errors,
      message: msg,
    };
  };

  const resendUserInvitation: GP7ContextValue['resendUserInvitation'] = async (
    invitationId
  ) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const res = await resendInvitationViaApi(invitationId);
        const mapped = mapApiInvitation(res.invitation, res.activation_link);
        setDb((prev) => ({
          ...prev,
          invitations: prev.invitations.map((i) => (i.id === invitationId ? mapped : i)),
        }));
        pushToast({
          titre: 'Invitation renvoyée',
          message: `Nouveau lien généré pour ${mapped.email}.`,
          type: 'SUCCES',
        });
        return {
          ok: true,
          activationLink: res.activation_link,
          message: `Nouveau lien envoyé à ${mapped.email}.`,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erreur lors du renvoi.';
        pushToast({ titre: 'Renvoi refusé', message: msg, type: 'ERREUR' });
        return { ok: false, message: msg };
      }
    }

    const target = db.invitations.find((i) => i.id === invitationId);
    if (!target) return { ok: false, message: 'Invitation introuvable.' };
    if (target.status === 'ACCEPTEE') {
      return { ok: false, message: 'Ce compte a déjà été activé.' };
    }

    const rawToken = generateSecureInviteToken();
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const activationLink = `${origin}/?invite=${rawToken}`;
    const expiresAt = new Date(Date.now() + 14 * 86400_000).toISOString();

    setDb((prev) => ({
      ...prev,
      invitations: prev.invitations.map((i) =>
        i.id === invitationId
          ? {
              ...i,
              status: 'EN_ATTENTE',
              revokedAt: undefined,
              expiresAt,
              emailSent: true,
              previewToken: rawToken,
              activationLink,
            }
          : i
      ),
    }));
    pushToast({
      titre: 'Nouveau lien envoyé',
      message: `Notification renouvelée pour ${target.email}.`,
      type: 'SUCCES',
    });
    return {
      ok: true,
      activationLink,
      message: `Nouveau lien envoyé à ${target.email}.`,
    };
  };

  const revokeUserInvitation: GP7ContextValue['revokeUserInvitation'] = async (
    invitationId
  ) => {
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await revokeInvitationViaApi(invitationId);
        const mapped = mapApiInvitation(updated);
        setDb((prev) => ({
          ...prev,
          invitations: prev.invitations.map((i) => (i.id === invitationId ? mapped : i)),
        }));
        pushToast({
          titre: 'Invitation révoquée',
          message: `Le lien envoyé à ${mapped.email} a été invalidé.`,
          type: 'INFO',
        });
        return { ok: true, message: 'Invitation révoquée.' };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erreur lors de la révocation.';
        pushToast({ titre: 'Révocation impossible', message: msg, type: 'ERREUR' });
        return { ok: false, message: msg };
      }
    }

    const target = db.invitations.find((i) => i.id === invitationId);
    if (!target) return { ok: false, message: 'Invitation introuvable.' };
    if (target.status === 'ACCEPTEE') {
      return { ok: false, message: 'Impossible de révoquer une invitation déjà acceptée.' };
    }
    setDb((prev) => ({
      ...prev,
      invitations: prev.invitations.map((i) =>
        i.id === invitationId
          ? { ...i, status: 'REVOQUEE', revokedAt: new Date().toISOString() }
          : i
      ),
    }));
    pushToast({
      titre: 'Invitation révoquée',
      message: `Le lien pour ${target.email} n’est plus valide.`,
      type: 'INFO',
    });
    return { ok: true, message: 'Invitation révoquée.' };
  };

  const verifyInviteToken: GP7ContextValue['verifyInviteToken'] = async (token) => {
    const clean = token.trim();
    if (clean.length < 12) {
      return { valid: false, detail: 'Lien d’invitation invalide ou incomplet.' };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const res = await verifyInvitationTokenViaApi(clean);
        if (!res.valid || !res.invitation) {
          return { valid: false, detail: res.detail || 'Invitation non valide.' };
        }
        return {
          valid: true,
          invitation: {
            id: res.invitation.id,
            email: res.invitation.email,
            nomComplet: res.invitation.nom_complet,
            role: res.invitation.role as UserRole,
            entityId: res.invitation.entity_id as ScopeEntity,
            titrePoste: res.invitation.titre_poste,
            expiresAt: res.invitation.expires_at,
          },
        };
      } catch (err) {
        return {
          valid: false,
          detail: err instanceof Error ? err.message : 'Lien d’invitation expiré ou introuvable.',
        };
      }
    }

    const match = db.invitations.find((i) => i.previewToken === clean);
    if (!match) {
      return {
        valid: false,
        detail: 'Ce lien d’invitation est introuvable ou invalide dans cet espace.',
      };
    }
    if (match.status === 'ACCEPTEE') {
      return {
        valid: false,
        detail: 'Ce lien a déjà été utilisé pour créer votre mot de passe. Connectez-vous normalement.',
      };
    }
    if (match.status === 'REVOQUEE') {
      return {
        valid: false,
        detail: 'Cette invitation a été révoquée par l’administration.',
      };
    }
    if (match.status === 'EXPIREE' || new Date(match.expiresAt).getTime() <= Date.now()) {
      return {
        valid: false,
        detail: 'Ce lien d’invitation a expiré. Demandez un nouvel envoi à votre secrétariat.',
      };
    }
    return {
      valid: true,
      invitation: {
        id: match.id,
        email: match.email,
        nomComplet: match.nomComplet || match.email.split('@')[0],
        role: match.role,
        entityId: match.entityId,
        titrePoste: match.titrePoste,
        expiresAt: match.expiresAt,
      },
    };
  };

  const acceptInviteToken: GP7ContextValue['acceptInviteToken'] = async ({
    token,
    newPassword,
    nomComplet,
    remember = true,
  }) => {
    const cleanPass = newPassword.trim();
    if (cleanPass.length < 8 || !/[A-Za-z]/.test(cleanPass) || !/\d/.test(cleanPass)) {
      return {
        ok: false,
        message:
          'Le mot de passe doit contenir au moins 8 caractères, dont une lettre et un chiffre.',
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const res = await acceptInvitationViaApi({
          token: token.trim(),
          newPassword: cleanPass,
          nomComplet: nomComplet?.trim(),
        });
        if (!res.user) {
          return { ok: false, message: 'Réponse serveur invalide.' };
        }
        const mapped = mapApiUserToAccount(res.user);
        setDb((prev) => ({
          ...prev,
          users: [mapped, ...prev.users.filter((u) => u.id !== mapped.id)],
        }));
        clearInviteToken();
        if (res.requires2FA) {
          return { ok: true, requires2FA: true, user: mapped };
        }
        finalizeSessionForUser(mapped, remember);
        void hydrateAllFromApi(mapped.id);
        return { ok: true, requires2FA: false, user: mapped };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Activation impossible.',
        };
      }
    }

    const match = db.invitations.find((i) => i.previewToken === token.trim());
    if (!match || match.status !== 'EN_ATTENTE' || new Date(match.expiresAt).getTime() <= Date.now()) {
      return {
        ok: false,
        message: 'Ce lien d’invitation n’est plus valide ou a expiré.',
      };
    }

    const cleanName = (nomComplet || '').trim();
    if (cleanName && !isValidPersonName(cleanName, true)) {
      return {
        ok: false,
        message: 'Nom complet invalide (lettres uniquement, 2 à 80 caractères).',
      };
    }

    const targetUser = db.users.find(
      (u) => u.id === match.userId || u.email.toLowerCase() === match.email.toLowerCase()
    );
    if (!targetUser) {
      return { ok: false, message: 'Compte associé introuvable.' };
    }

    const activatedUser: UserAccount = {
      ...targetUser,
      nomComplet: cleanName || targetUser.nomComplet,
      motDePassePerso: cleanPass,
      doitChangerMotDePasse: false,
      actif: true,
    };

    const nowIso = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === activatedUser.id ? activatedUser : u)),
      invitations: prev.invitations.map((i) =>
        i.id === match.id
          ? {
              ...i,
              nomComplet: activatedUser.nomComplet,
              status: 'ACCEPTEE',
              acceptedAt: nowIso,
            }
          : i
      ),
      auditLogs: [
        {
          id: `AUD-ACT-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: activatedUser.nomComplet,
          role: activatedUser.role,
          entityId: activatedUser.entityId,
          module: 'users',
          action: 'Activation de compte par lien d’invitation',
          cible: activatedUser.email,
          niveau: 'SENSIBLE',
        },
        ...prev.auditLogs,
      ],
    }));

    clearInviteToken();

    const isSensitiveRole =
      activatedUser.role === 'ADMIN' ||
      activatedUser.role === 'REGISTRAIRE_CENTRAL' ||
      activatedUser.role === 'DOYEN' ||
      activatedUser.role === 'AUDITEUR';

    if (
      (activatedUser.doubleFacteurActive || isSensitiveRole) &&
      db.platformConfig.exiger2FAPourPersonnel
    ) {
      return { ok: true, requires2FA: true, user: activatedUser };
    }

    finalizeSessionForUser(activatedUser, remember);
    return { ok: true, requires2FA: false, user: activatedUser };
  };

  const processDigitalPayment: GP7ContextValue['processDigitalPayment'] = async ({
    studentId,
    modePaiement,
    numeroTelephone,
    montantHTG,
  }) => {
    if (activeRole === 'PROFESSEUR' || activeRole === 'AUDITEUR') {
      return {
        ok: false,
        message: 'Votre profil ne permet pas d’initier un paiement de scolarité.',
      };
    }
    const target = db.students.find((s) => s.id === studentId);
    if (!target) {
      return { ok: false, message: 'Dossier étudiant introuvable.' };
    }
    if (activeRole === 'ETUDIANT') {
      const me = resolveStudentForUser(db.students, currentUser);
      if (!me || me.id !== target.id) {
        return {
          ok: false,
          message: 'Isolation des données (Note 8) : vous ne pouvez régler que vos propres frais.',
        };
      }
    } else if (activeScope !== 'DREG' && target.entityId !== activeScope) {
      return {
        ok: false,
        message: 'Isolation par entité : étudiant hors de votre entité active.',
      };
    }

    if (
      db.platformConfig.validationDossierNote3Obligatoire &&
      !target.verificationDossierEffectuee
    ) {
      return {
        ok: false,
        message:
          "Paiement bloqué (Note 5) : votre dossier doit d'abord être vérifié par le registrariat (Note 3).",
      };
    }
    if (!target.conditionsPassageRemplies) {
      return {
        ok: false,
        message:
          'Paiement bloqué (Note 5) : les conditions de passage ne sont pas encore remplies.',
      };
    }
    if (!isValidPhone(numeroTelephone)) {
      return {
        ok: false,
        message:
          'Veuillez saisir un numéro haïtien valide (ex. +509 3710-0000).',
      };
    }

    const cfg = db.entityConfigs[target.entityId];
    const amount = montantHTG ?? cfg.fraisScolariteAnnuelHTG;

    if (IS_BACKEND_API_MODE) {
      try {
        const pay = await processDigitalPaymentApi(
          studentId,
          modePaiement,
          numeroTelephone.trim(),
          amount
        );
        setDb((prev) => ({
          ...prev,
          students: prev.students.map((s) =>
            s.id === studentId ? { ...s, fraisAcquittes: true } : s
          ),
          payments: prev.payments.some((p) => p.id === pay.id)
            ? prev.payments.map((p) => (p.id === pay.id ? pay : p))
            : [pay, ...prev.payments],
        }));
        pushToast({
          titre: `Paiement ${modePaiement === 'MONCASH' ? 'MonCash' : 'NatCash'} confirmé`,
          message: `Reçu ${pay.referenceBordereau} enregistré (${pay.montantHTG.toLocaleString('fr-FR')} HTG).`,
          type: 'SUCCES',
        });
        return {
          ok: true,
          referenceBordereau: pay.referenceBordereau,
          message: `Transaction confirmée sous la référence ${pay.referenceBordereau}.`,
        };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const prefix = modePaiement === 'MONCASH' ? 'MNC' : 'NAT';
    const ref = `${prefix}-${target.entityId}-${Date.now().toString().slice(-6)}`;
    const today = nowStamp().slice(0, 10);
    const currPer =
      db.periods.find((p) => p.entityId === target.entityId && p.statut === 'EN_COURS') ||
      db.periods.find((p) => p.entityId === target.entityId)!;

    setDb((prev) => {
      const existingPay = prev.payments.find((p) => p.studentId === studentId);
      const updatedPayments = existingPay
        ? prev.payments.map((p) =>
            p.studentId === studentId
              ? {
                  ...p,
                  modePaiement,
                  referenceBordereau: ref,
                  montantHTG: amount,
                  datePaiement: today,
                  statut: 'ACQUITTE' as const,
                  validePar: `${modePaiement === 'MONCASH' ? 'MonCash' : 'NatCash'} (${numeroTelephone.trim()})`,
                  dateValidation: today,
                }
              : p
          )
        : [
            {
              id: `PAY-${Date.now()}`,
              studentId,
              entityId: target.entityId,
              periodId: currPer.id,
              montantHTG: amount,
              modePaiement,
              referenceBordereau: ref,
              datePaiement: today,
              statut: 'ACQUITTE' as const,
              validePar: `${modePaiement === 'MONCASH' ? 'MonCash' : 'NatCash'} (${numeroTelephone.trim()})`,
              dateValidation: today,
            },
            ...prev.payments,
          ];

      return {
        ...prev,
        students: prev.students.map((s) =>
          s.id === studentId ? { ...s, fraisAcquittes: true } : s
        ),
        payments: updatedPayments,
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: target.entityId,
            module: 'payments',
            action: `Paiement numérique ${modePaiement} confirmé`,
            cible: `${target.codeEtudiant} · Réf ${ref}`,
            apres: `ACQUITTE (${amount} HTG)`,
            niveau: 'SENSIBLE',
          },
          ...prev.auditLogs,
        ],
      };
    });

    pushToast({
      titre: `Paiement ${modePaiement === 'MONCASH' ? 'MonCash' : 'NatCash'} confirmé`,
      message: `Reçu ${ref} enregistré (${amount.toLocaleString('fr-FR')} HTG).`,
      type: 'SUCCES',
    });
    return {
      ok: true,
      referenceBordereau: ref,
      message: `Transaction confirmée sous la référence ${ref}.`,
    };
  };

  const createAssignment: GP7ContextValue['createAssignment'] = async ({
    courseId,
    titre,
    theme,
    typeTravail,
    description,
    consignes,
    dateLimite,
    heureLimite,
    baremeMax,
    autoriserRemiseTardive,
    ressourceNom,
    attachments,
    rubric,
  }) => {
    if (activeRole === 'ETUDIANT' || activeRole === 'AUDITEUR') {
      return { ok: false, message: 'Votre rôle ne permet pas de créer un devoir.' };
    }
    const course = db.courses.find((c) => c.id === courseId);
    if (!course) return { ok: false, message: 'Cours introuvable.' };
    if (
      activeRole === 'PROFESSEUR' &&
      currentUser.linkedProfessorId &&
      course.professeurId !== currentUser.linkedProfessorId
    ) {
      return {
        ok: false,
        message: 'Note 6 : vous ne pouvez créer un devoir que pour vos cours attribués.',
      };
    }
    if (titre.trim().length < 4 || consignes.trim().length < 5) {
      return {
        ok: false,
        message: 'Le titre et les consignes du devoir doivent être renseignés.',
      };
    }
    const per =
      db.periods.find((p) => p.entityId === course.entityId && p.statut === 'EN_COURS') ||
      db.periods.find((p) => p.entityId === course.entityId)!;

    const cleanAttachments = (attachments || []).filter((f) => f.nom.trim().length > 0);
    const cleanRubric = (rubric || []).filter((r) => r.titre.trim().length > 0 && r.pointsMax > 0);

    if (IS_BACKEND_API_MODE) {
      try {
        const created = await createAssignmentApi({
          entityId: course.entityId,
          programId: course.programId,
          courseId: course.id,
          periodId: per.id,
          professeurId: course.professeurId || currentUser.linkedProfessorId || '',
          titre: titre.trim(),
          theme: theme?.trim() || 'Travaux généraux',
          typeTravail: typeTravail || 'DEVOIR',
          description: description.trim() || titre.trim(),
          consignes: consignes.trim(),
          dateLimite,
          heureLimite: heureLimite || '23:59',
          baremeMax: Math.max(10, Math.min(100, baremeMax || 100)),
          autoriserRemiseTardive: autoriserRemiseTardive ?? true,
          ressourceNom: cleanAttachments[0]?.nom || ressourceNom?.trim() || '',
          attachments: cleanAttachments,
          rubric: cleanRubric,
        });
        setDb((prev) => ({ ...prev, assignments: [created, ...prev.assignments] }));
        pushToast({ titre: 'Devoir publié aux étudiants', type: 'SUCCES' });
        return {
          ok: true,
          assignmentId: created.id,
          message: 'Devoir créé avec succès.',
        };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const newAssignment: Assignment = {
      id: `DEV-${course.entityId}-${Date.now().toString().slice(-4)}`,
      entityId: course.entityId,
      programId: course.programId,
      courseId: course.id,
      periodId: per.id,
      professeurId: course.professeurId,
      titre: titre.trim(),
      theme: theme?.trim() || 'Travaux généraux',
      typeTravail: typeTravail || 'DEVOIR',
      description: description.trim() || titre.trim(),
      consignes: consignes.trim(),
      datePublication: nowStamp().slice(0, 10),
      dateLimite,
      heureLimite: heureLimite || '23:59',
      baremeMax: Math.max(10, Math.min(100, baremeMax || 100)),
      statut: 'OUVERT',
      autoriserRemiseTardive: autoriserRemiseTardive ?? true,
      ressourceNom:
        cleanAttachments[0]?.nom || ressourceNom?.trim() || undefined,
      attachments: cleanAttachments,
      rubric: cleanRubric,
      classComments: [],
    };

    setDb((prev) => ({
      ...prev,
      assignments: [newAssignment, ...prev.assignments],
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: course.entityId,
          module: 'assignments',
          action: `Publication devoir (${course.code})`,
          cible: newAssignment.titre,
          apres: `${cleanAttachments.length} pièce(s) jointe(s)`,
          niveau: 'INFO',
        },
        ...prev.auditLogs,
      ],
    }));
    pushToast({ titre: 'Devoir publié aux étudiants', type: 'SUCCES' });
    return {
      ok: true,
      assignmentId: newAssignment.id,
      message: 'Devoir créé avec succès.',
    };
  };

  const updateAssignment: GP7ContextValue['updateAssignment'] = async ({
    assignmentId,
    titre,
    theme,
    typeTravail,
    description,
    consignes,
    dateLimite,
    heureLimite,
    baremeMax,
    autoriserRemiseTardive,
    attachments,
    rubric,
  }) => {
    if (activeRole === 'ETUDIANT' || activeRole === 'AUDITEUR') {
      return { ok: false, message: 'Action non autorisée pour votre profil.' };
    }
    const existing = db.assignments.find((a) => a.id === assignmentId);
    if (!existing) return { ok: false, message: 'Devoir introuvable.' };
    if (
      activeRole === 'PROFESSEUR' &&
      currentUser.linkedProfessorId &&
      existing.professeurId !== currentUser.linkedProfessorId
    ) {
      return {
        ok: false,
        message: 'Note 6 : vous ne pouvez modifier que les devoirs de vos cours.',
      };
    }
    if (titre.trim().length < 4 || consignes.trim().length < 5) {
      return {
        ok: false,
        message: 'Le titre et les consignes doivent être renseignés.',
      };
    }
    const cleanAttachments = attachments
      ? attachments.filter((f) => f.nom.trim().length > 0)
      : existing.attachments;
    const cleanRubric = rubric
      ? rubric.filter((r) => r.titre.trim().length > 0 && r.pointsMax > 0)
      : existing.rubric;

    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await updateAssignmentApi(assignmentId, {
          titre: titre.trim(),
          theme: theme?.trim() || existing.theme,
          typeTravail: typeTravail || existing.typeTravail,
          description: description.trim() || titre.trim(),
          consignes: consignes.trim(),
          dateLimite,
          heureLimite: heureLimite || existing.heureLimite || '23:59',
          baremeMax: Math.max(10, Math.min(100, baremeMax || existing.baremeMax)),
          autoriserRemiseTardive:
            autoriserRemiseTardive !== undefined
              ? autoriserRemiseTardive
              : existing.autoriserRemiseTardive,
          attachments: cleanAttachments,
          ressourceNom: cleanAttachments?.[0]?.nom || existing.ressourceNom,
          rubric: cleanRubric,
        });
        setDb((prev) => ({
          ...prev,
          assignments: prev.assignments.map((a) => (a.id === assignmentId ? updated : a)),
        }));
        pushToast({ titre: 'Devoir mis à jour', type: 'SUCCES' });
        return { ok: true, message: 'Modifications enregistrées.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    setDb((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === assignmentId
          ? {
              ...a,
              titre: titre.trim(),
              theme: theme?.trim() || a.theme,
              typeTravail: typeTravail || a.typeTravail,
              description: description.trim() || titre.trim(),
              consignes: consignes.trim(),
              dateLimite,
              heureLimite: heureLimite || a.heureLimite || '23:59',
              baremeMax: Math.max(10, Math.min(100, baremeMax || a.baremeMax)),
              autoriserRemiseTardive:
                autoriserRemiseTardive !== undefined
                  ? autoriserRemiseTardive
                  : a.autoriserRemiseTardive,
              attachments: cleanAttachments,
              ressourceNom: cleanAttachments?.[0]?.nom || a.ressourceNom,
              rubric: cleanRubric,
            }
          : a
      ),
    }));
    pushToast({ titre: 'Devoir mis à jour', type: 'SUCCES' });
    return { ok: true, message: 'Modifications enregistrées.' };
  };

  const submitAssignment: GP7ContextValue['submitAssignment'] = async ({
    assignmentId,
    studentId,
    contenuReponse,
    fichierNom,
    files,
  }) => {
    if (activeRole === 'AUDITEUR') {
      return { ok: false, message: 'Profil auditeur en lecture seule.' };
    }
    const assignment = db.assignments.find((a) => a.id === assignmentId);
    if (!assignment) return { ok: false, message: 'Devoir introuvable.' };
    if (assignment.statut === 'CLOTURE') {
      return { ok: false, message: 'Ce devoir est clôturé par l’enseignant.' };
    }

    const cleanFiles = (files || []).filter((f) => f.nom.trim().length > 0);
    const hasText = contenuReponse.trim().length >= 5;
    if (cleanFiles.length === 0 && !hasText) {
      return {
        ok: false,
        message:
          'Téléversez au moins un fichier (ou lien) ou rédigez une réponse d’au moins 5 caractères.',
      };
    }

    const existing = db.assignmentSubmissions.find(
      (s) => s.assignmentId === assignmentId && s.studentId === studentId
    );
    if (existing?.statut === 'RENDU_ETUDIANT') {
      return {
        ok: false,
        message: 'Ce devoir a déjà reçu une note finale rendue par l’enseignant.',
      };
    }

    const stamp = nowStamp().slice(0, 16);
    const deadlineIso = `${assignment.dateLimite} ${assignment.heureLimite || '23:59'}`;
    const isLate = stamp > deadlineIso;
    if (isLate && assignment.autoriserRemiseTardive === false) {
      return {
        ok: false,
        message: 'La date limite est dépassée et les remises tardives ne sont pas autorisées pour ce devoir.',
      };
    }

    const primaryFileName = cleanFiles[0]?.nom || fichierNom?.trim() || undefined;

    if (IS_BACKEND_API_MODE) {
      try {
        const saved = await submitAssignmentApi(
          assignmentId,
          studentId,
          contenuReponse.trim(),
          primaryFileName,
          cleanFiles
        );
        setDb((prev) => ({
          ...prev,
          assignmentSubmissions: prev.assignmentSubmissions.some((s) => s.id === saved.id)
            ? prev.assignmentSubmissions.map((s) => (s.id === saved.id ? saved : s))
            : [saved, ...prev.assignmentSubmissions],
        }));
        pushToast({
          titre: saved.enRetard ? 'Devoir remis (en retard)' : 'Devoir remis avec succès',
          message:
            cleanFiles.length > 0
              ? `${cleanFiles.length} pièce(s) jointe(s) transmise(s) à l’enseignant.`
              : 'Votre réponse écrite a été transmise.',
          type: 'SUCCES',
        });
        return { ok: true, message: 'Votre remise a bien été enregistrée.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const sub: AssignmentSubmission = {
      id: existing?.id || `REM-${Date.now()}`,
      assignmentId,
      studentId,
      entityId: assignment.entityId,
      contenuReponse: contenuReponse.trim(),
      fichierNom: primaryFileName,
      files: cleanFiles,
      dateRemise: stamp,
      enRetard: isLate,
      note: existing?.note ?? null,
      rubricScores: existing?.rubricScores,
      commentaireProf: existing?.commentaireProf,
      statut: 'SOUMIS',
      privateComments: existing?.privateComments,
    };

    setDb((prev) => {
      const nextSubs = existing
        ? prev.assignmentSubmissions.map((s) =>
            s.id === existing.id ? sub : s
          )
        : [sub, ...prev.assignmentSubmissions];
      return {
        ...prev,
        assignmentSubmissions: nextSubs,
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: assignment.entityId,
            module: 'assignments',
            action: existing ? 'Nouvelle remise de devoir' : 'Remise de devoir',
            cible: `${assignment.titre} (${cleanFiles.length} fichier(s))`,
            apres: isLate ? 'REMIS EN RETARD' : 'REMIS',
            niveau: 'INFO',
          },
          ...prev.auditLogs,
        ],
      };
    });
    pushToast({
      titre: isLate ? 'Devoir remis (en retard)' : 'Devoir remis avec succès',
      message:
        cleanFiles.length > 0
          ? `${cleanFiles.length} pièce(s) jointe(s) transmise(s) à l’enseignant.`
          : 'Votre réponse écrite a été transmise.',
      type: 'SUCCES',
    });
    return { ok: true, message: 'Votre remise a bien été enregistrée.' };
  };

  const unsubmitAssignment: GP7ContextValue['unsubmitAssignment'] = async (
    assignmentId,
    studentId
  ) => {
    if (activeRole === 'AUDITEUR') {
      return { ok: false, message: 'Profil auditeur en lecture seule.' };
    }
    const assignment = db.assignments.find((a) => a.id === assignmentId);
    if (!assignment) return { ok: false, message: 'Devoir introuvable.' };
    if (assignment.statut === 'CLOTURE') {
      return {
        ok: false,
        message: 'Impossible d’annuler la remise : ce devoir est clôturé.',
      };
    }
    const existing = db.assignmentSubmissions.find(
      (s) => s.assignmentId === assignmentId && s.studentId === studentId
    );
    if (!existing) {
      return { ok: false, message: 'Aucune remise enregistrée à annuler.' };
    }
    if (existing.statut === 'RENDU_ETUDIANT' || existing.statut === 'CORRIGE') {
      return {
        ok: false,
        message: 'La copie est déjà en cours de correction ou notée par l’enseignant.',
      };
    }
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await unsubmitAssignmentApi(existing.id);
        setDb((prev) => ({
          ...prev,
          assignmentSubmissions: prev.assignmentSubmissions.map((s) =>
            s.id === existing.id ? updated : s
          ),
        }));
        pushToast({
          titre: 'Remise annulée',
          message: 'Vous pouvez modifier ou remplacer vos fichiers avant de remettre à nouveau.',
          type: 'INFO',
        });
        return { ok: true, message: 'Remise annulée.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }
    setDb((prev) => ({
      ...prev,
      assignmentSubmissions: prev.assignmentSubmissions.map((s) =>
        s.id === existing.id ? { ...s, statut: 'ATTRIBUE' } : s
      ),
    }));
    pushToast({
      titre: 'Remise annulée',
      message: 'Vous pouvez modifier ou remplacer vos fichiers avant de remettre à nouveau.',
      type: 'INFO',
    });
    return { ok: true, message: 'Remise annulée.' };
  };

  const gradeAssignmentSubmission: GP7ContextValue['gradeAssignmentSubmission'] = async ({
    submissionId,
    note,
    commentaireProf,
    rubricScores,
    returnToStudent = true,
  }) => {
    if (activeRole === 'ETUDIANT' || activeRole === 'AUDITEUR') {
      return { ok: false, message: 'Action réservée aux enseignants et à l’administration.' };
    }
    const existing = db.assignmentSubmissions.find((s) => s.id === submissionId);
    if (!existing) return { ok: false, message: 'Copie introuvable.' };
    const assignment = db.assignments.find((a) => a.id === existing.assignmentId);
    const maxBareme = assignment?.baremeMax || 100;
    if (!Number.isFinite(note) || note < 0 || note > maxBareme) {
      return {
        ok: false,
        message: `La note doit être comprise entre 0 et ${maxBareme}.`,
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await gradeAssignmentSubmissionApi(
          submissionId,
          note,
          commentaireProf.trim(),
          rubricScores,
          returnToStudent
        );
        setDb((prev) => ({
          ...prev,
          assignmentSubmissions: prev.assignmentSubmissions.map((s) =>
            s.id === submissionId ? updated : s
          ),
        }));
        pushToast({
          titre: returnToStudent
            ? `Copie rendue : ${note}/${maxBareme}`
            : `Note enregistrée (brouillon) : ${note}/${maxBareme}`,
          type: 'SUCCES',
        });
        return { ok: true, message: 'Correction enregistrée.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const stamp = nowStamp();
    const nextStatus: AssignmentSubmission['statut'] = returnToStudent
      ? 'RENDU_ETUDIANT'
      : 'CORRIGE';

    setDb((prev) => ({
      ...prev,
      assignmentSubmissions: prev.assignmentSubmissions.map((s) =>
        s.id === submissionId
          ? {
              ...s,
              note,
              rubricScores: rubricScores ?? s.rubricScores,
              commentaireProf: commentaireProf.trim(),
              statut: nextStatus,
              corrigePar: currentUser.nomComplet,
              dateCorrection: stamp.slice(0, 10),
              renduLe: returnToStudent ? stamp.slice(0, 16) : s.renduLe,
            }
          : s
      ),
      notifications: returnToStudent
        ? [
            {
              id: `NTF-DEV-${Date.now()}`,
              entityId: existing.entityId,
              moduleCible: 'assignments',
              titre: `Note rendue : ${assignment?.titre || 'Devoir'}`,
              message: `Votre copie a été évaluée : ${note}/${maxBareme}.`,
              date: stamp.slice(0, 10),
              lue: false,
              type: 'SUCCES',
            },
            ...prev.notifications,
          ]
        : prev.notifications,
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: stamp,
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId: existing.entityId,
          module: 'assignments',
          action: returnToStudent
            ? 'Correction et restitution de copie à l’étudiant'
            : 'Notation enregistrée (brouillon enseignant)',
          cible: `${submissionId} · ${assignment?.titre || ''}`,
          apres: `${note}/${maxBareme}`,
          niveau: 'INFO',
        },
        ...prev.auditLogs,
      ],
    }));
    pushToast({
      titre: returnToStudent
        ? `Copie rendue : ${note}/${maxBareme}`
        : `Note enregistrée (brouillon) : ${note}/${maxBareme}`,
      type: 'SUCCES',
    });
    return { ok: true, message: 'Correction enregistrée.' };
  };

  const returnAssignmentGradesBulk: GP7ContextValue['returnAssignmentGradesBulk'] = async (
    assignmentId,
    submissionIds
  ) => {
    if (activeRole === 'ETUDIANT' || activeRole === 'AUDITEUR') {
      return { ok: false, count: 0, message: 'Action non autorisée.' };
    }
    const assignment = db.assignments.find((a) => a.id === assignmentId);
    if (!assignment) return { ok: false, count: 0, message: 'Devoir introuvable.' };

    const targets = db.assignmentSubmissions.filter((s) => {
      if (s.assignmentId !== assignmentId) return false;
      if (submissionIds && !submissionIds.includes(s.id)) return false;
      return s.note !== null && s.note !== undefined && s.statut !== 'RENDU_ETUDIANT';
    });

    if (targets.length === 0) {
      return {
        ok: false,
        count: 0,
        message: 'Aucune copie notée en attente de restitution aux étudiants.',
      };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const res = await returnAssignmentGradesBulkApi(assignmentId, submissionIds);
        await hydrateAllFromApi();
        pushToast({
          titre: `${res.returned_count} copie(s) rendue(s) aux étudiants`,
          type: 'SUCCES',
        });
        return {
          ok: true,
          count: res.returned_count,
          message: `${res.returned_count} copie(s) rendue(s).`,
        };
      } catch (err) {
        return {
          ok: false,
          count: 0,
          message: err instanceof Error ? err.message : 'Erreur API.',
        };
      }
    }

    const targetIds = new Set(targets.map((t) => t.id));
    const stamp = nowStamp();

    setDb((prev) => ({
      ...prev,
      assignmentSubmissions: prev.assignmentSubmissions.map((s) =>
        targetIds.has(s.id)
          ? {
              ...s,
              statut: 'RENDU_ETUDIANT',
              renduLe: stamp.slice(0, 16),
              corrigePar: s.corrigePar || currentUser.nomComplet,
              dateCorrection: s.dateCorrection || stamp.slice(0, 10),
            }
          : s
      ),
      notifications: [
        {
          id: `NTF-BULK-${Date.now()}`,
          entityId: assignment.entityId,
          moduleCible: 'assignments',
          titre: `Notes publiées — ${assignment.titre}`,
          message: `${targets.length} copie(s) corrigée(s) ont été rendues aux étudiants.`,
          date: stamp.slice(0, 10),
          lue: false,
          type: 'SUCCES',
        },
        ...prev.notifications,
      ],
    }));

    pushToast({
      titre: `${targets.length} copie(s) rendue(s) aux étudiants`,
      type: 'SUCCES',
    });
    return {
      ok: true,
      count: targets.length,
      message: `${targets.length} copie(s) rendue(s).`,
    };
  };

  const addAssignmentComment: GP7ContextValue['addAssignmentComment'] = async ({
    assignmentId,
    scope,
    studentId,
    contenu,
  }) => {
    if (activeRole === 'AUDITEUR') {
      return { ok: false, message: 'Profil auditeur en lecture seule.' };
    }
    const cleanText = contenu.trim();
    if (cleanText.length < 2) {
      return { ok: false, message: 'Le commentaire ne peut pas être vide.' };
    }
    const assignment = db.assignments.find((a) => a.id === assignmentId);
    if (!assignment) return { ok: false, message: 'Devoir introuvable.' };
    if (scope === 'PRIVE' && !studentId) {
      return { ok: false, message: 'Étudiant cible requis pour un commentaire privé.' };
    }

    if (IS_BACKEND_API_MODE) {
      try {
        const created = await addAssignmentCommentApi(assignmentId, cleanText, scope, studentId);
        if (scope === 'CLASSE') {
          setDb((prev) => ({
            ...prev,
            assignments: prev.assignments.map((a) =>
              a.id === assignmentId
                ? { ...a, classComments: [...(a.classComments || []), created] }
                : a
            ),
          }));
          return { ok: true, message: 'Commentaire publié dans le flux du devoir.' };
        }
        const existingSub = db.assignmentSubmissions.find(
          (s) => s.assignmentId === assignmentId && s.studentId === studentId
        );
        if (existingSub) {
          setDb((prev) => ({
            ...prev,
            assignmentSubmissions: prev.assignmentSubmissions.map((s) =>
              s.id === existingSub.id
                ? { ...s, privateComments: [...(s.privateComments || []), created] }
                : s
            ),
          }));
        } else {
          await hydrateAllFromApi();
        }
        return { ok: true, message: 'Commentaire privé envoyé.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const newComment: AssignmentComment = {
      id: `CMT-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      assignmentId,
      studentId: scope === 'PRIVE' ? studentId : undefined,
      scope,
      auteurId: currentUser.id,
      auteurNom: currentUser.nomComplet,
      auteurRole: activeRole,
      contenu: cleanText,
      horodatage: nowStamp().slice(0, 16),
    };

    if (scope === 'CLASSE') {
      setDb((prev) => ({
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.id === assignmentId
            ? { ...a, classComments: [...(a.classComments || []), newComment] }
            : a
        ),
      }));
      return { ok: true, message: 'Commentaire publié dans le flux du devoir.' };
    }

    if (!studentId) {
      return { ok: false, message: 'Étudiant cible requis pour un commentaire privé.' };
    }

    setDb((prev) => {
      const existing = prev.assignmentSubmissions.find(
        (s) => s.assignmentId === assignmentId && s.studentId === studentId
      );
      if (existing) {
        return {
          ...prev,
          assignmentSubmissions: prev.assignmentSubmissions.map((s) =>
            s.id === existing.id
              ? {
                  ...s,
                  privateComments: [...(s.privateComments || []), newComment],
                }
              : s
          ),
        };
      }
      const placeholderSub: AssignmentSubmission = {
        id: `REM-${Date.now()}`,
        assignmentId,
        studentId,
        entityId: assignment.entityId,
        contenuReponse: '',
        files: [],
        dateRemise: '',
        note: null,
        statut: 'ATTRIBUE',
        privateComments: [newComment],
      };
      return {
        ...prev,
        assignmentSubmissions: [placeholderSub, ...prev.assignmentSubmissions],
      };
    });

    return { ok: true, message: 'Commentaire privé envoyé.' };
  };

  const toggleAssignmentStatus = async (assignmentId: string) => {
    if (activeRole === 'ETUDIANT' || activeRole === 'AUDITEUR') return;
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await toggleAssignmentStatusApi(assignmentId);
        setDb((prev) => ({
          ...prev,
          assignments: prev.assignments.map((a) => (a.id === assignmentId ? updated : a)),
        }));
        pushToast({ titre: 'Statut du devoir mis à jour', type: 'INFO' });
      } catch (err) {
        pushToast({
          titre: 'Modification impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.id === assignmentId
          ? { ...a, statut: a.statut === 'OUVERT' ? 'CLOTURE' : 'OUVERT' }
          : a
      ),
    }));
    pushToast({ titre: 'Statut du devoir mis à jour', type: 'INFO' });
  };

  const addLibraryResource: GP7ContextValue['addLibraryResource'] = async (input) => {
    if (activeRole === 'ETUDIANT' || activeRole === 'AUDITEUR') {
      return { ok: false, message: 'Ajout réservé au personnel et aux enseignants.' };
    }
    if (!input.titre.trim() || !input.auteur.trim()) {
      return { ok: false, message: 'Le titre et l’auteur sont obligatoires.' };
    }
    if (IS_BACKEND_API_MODE) {
      try {
        const created = await createLibraryResourceApi(input);
        setDb((prev) => ({
          ...prev,
          libraryResources: [created, ...prev.libraryResources],
        }));
        pushToast({ titre: 'Ressource ajoutée au catalogue', type: 'SUCCES' });
        return { ok: true, message: 'Ressource cataloguée.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }
    const newRes: LibraryResource = {
      ...input,
      id: `BIB-${input.entityId}-${Date.now().toString().slice(-4)}`,
      exemplairesDisponibles: Math.max(1, input.exemplairesTotal || 1),
    };
    setDb((prev) => ({
      ...prev,
      libraryResources: [newRes, ...prev.libraryResources],
    }));
    pushToast({ titre: 'Ressource ajoutée au catalogue', type: 'SUCCES' });
    return { ok: true, message: 'Ressource cataloguée.' };
  };

  const borrowLibraryResource: GP7ContextValue['borrowLibraryResource'] = async (
    resourceId,
    studentId
  ) => {
    if (activeRole === 'AUDITEUR') {
      return { ok: false, message: 'Profil auditeur en lecture seule.' };
    }
    const res = db.libraryResources.find((r) => r.id === resourceId);
    if (!res) return { ok: false, message: 'Ouvrage introuvable.' };
    if (res.exemplairesDisponibles <= 0) {
      return { ok: false, message: 'Aucun exemplaire disponible actuellement.' };
    }
    const alreadyActive = db.bookLoans.some(
      (l) =>
        l.resourceId === resourceId &&
        l.studentId === studentId &&
        l.statut === 'EMPRUNTE'
    );
    if (alreadyActive) {
      return { ok: false, message: 'Cet ouvrage est déjà emprunté par cet étudiant.' };
    }

    const today = new Date();
    const due = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
    const dueIso = due.toISOString().slice(0, 10);

    if (IS_BACKEND_API_MODE) {
      try {
        const createdLoan = await borrowBookApi(resourceId, studentId, dueIso);
        setDb((prev) => ({
          ...prev,
          bookLoans: [createdLoan, ...prev.bookLoans],
          libraryResources: prev.libraryResources.map((r) =>
            r.id === resourceId
              ? { ...r, exemplairesDisponibles: Math.max(0, r.exemplairesDisponibles - 1) }
              : r
          ),
        }));
        pushToast({
          titre: 'Emprunt enregistré',
          message: `Retour prévu le ${createdLoan.dateRetourPrevue}.`,
          type: 'SUCCES',
        });
        return { ok: true, message: 'Emprunt validé.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const loan: BookLoan = {
      id: `EMP-${Date.now()}`,
      resourceId,
      studentId,
      entityId: res.entityId,
      dateEmprunt: today.toISOString().slice(0, 10),
      dateRetourPrevue: dueIso,
      statut: 'EMPRUNTE',
    };

    setDb((prev) => ({
      ...prev,
      bookLoans: [loan, ...prev.bookLoans],
      libraryResources: prev.libraryResources.map((r) =>
        r.id === resourceId
          ? { ...r, exemplairesDisponibles: Math.max(0, r.exemplairesDisponibles - 1) }
          : r
      ),
    }));
    pushToast({
      titre: 'Emprunt enregistré',
      message: `Retour prévu le ${loan.dateRetourPrevue}.`,
      type: 'SUCCES',
    });
    return { ok: true, message: 'Emprunt validé.' };
  };

  const returnBookLoan = async (loanId: string) => {
    const loan = db.bookLoans.find((l) => l.id === loanId);
    if (!loan || loan.statut === 'RENDU') return;
    if (IS_BACKEND_API_MODE) {
      try {
        const updatedLoan = await returnBookLoanApi(loanId);
        setDb((prev) => ({
          ...prev,
          bookLoans: prev.bookLoans.map((l) => (l.id === loanId ? updatedLoan : l)),
          libraryResources: prev.libraryResources.map((r) =>
            r.id === loan.resourceId
              ? {
                  ...r,
                  exemplairesDisponibles: Math.min(
                    r.exemplairesTotal,
                    r.exemplairesDisponibles + 1
                  ),
                }
              : r
          ),
        }));
        pushToast({ titre: 'Retour enregistré', type: 'SUCCES' });
      } catch (err) {
        pushToast({
          titre: 'Retour impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      bookLoans: prev.bookLoans.map((l) =>
        l.id === loanId
          ? { ...l, statut: 'RENDU', dateRetourEffectif: nowStamp().slice(0, 10) }
          : l
      ),
      libraryResources: prev.libraryResources.map((r) =>
        r.id === loan.resourceId
          ? {
              ...r,
              exemplairesDisponibles: Math.min(
                r.exemplairesTotal,
                r.exemplairesDisponibles + 1
              ),
            }
          : r
      ),
    }));
    pushToast({ titre: 'Retour enregistré', type: 'SUCCES' });
  };

  const createAcademicArticle: GP7ContextValue['createAcademicArticle'] = async ({
    entityId,
    titre,
    categorie,
    resume,
    contenu,
    statut,
  }) => {
    const edRole = currentUser.roleEditorial || 'LECTEUR';
    if (
      activeRole !== 'ADMIN' &&
      activeRole !== 'REGISTRAIRE_CENTRAL' &&
      activeRole !== 'DOYEN' &&
      edRole === 'LECTEUR'
    ) {
      return {
        ok: false,
        message: 'Votre rôle éditorial (Lecteur) ne permet pas de rédiger un article.',
      };
    }
    if (titre.trim().length < 6 || contenu.trim().length < 20) {
      return {
        ok: false,
        message: 'Le titre et le corps de l’article sont trop courts.',
      };
    }
    const finalStatus =
      statut === 'PUBLIE' && edRole === 'AUTEUR' && activeRole === 'PROFESSEUR'
        ? 'BROUILLON'
        : statut;

    if (IS_BACKEND_API_MODE) {
      try {
        const created = await createAcademicArticleApi({
          entityId,
          titre: titre.trim(),
          categorie,
          resume: resume.trim() || contenu.trim().slice(0, 140),
          contenu: contenu.trim(),
          statut: finalStatus,
        });
        setDb((prev) => ({
          ...prev,
          academicArticles: [created, ...prev.academicArticles],
        }));
        pushToast({
          titre:
            created.statut === 'PUBLIE'
              ? 'Article publié dans la revue'
              : 'Brouillon soumis pour relecture éditoriale',
          type: 'SUCCES',
        });
        return { ok: true, message: 'Article enregistré.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }

    const art: AcademicArticle = {
      id: `ART-${Date.now()}`,
      entityId,
      titre: titre.trim(),
      categorie,
      resume: resume.trim() || contenu.trim().slice(0, 140),
      contenu: contenu.trim(),
      auteurId: currentUser.id,
      auteurNom: currentUser.nomComplet,
      datePublication: nowStamp().slice(0, 10),
      statut: finalStatus,
      vues: 1,
    };

    setDb((prev) => ({
      ...prev,
      academicArticles: [art, ...prev.academicArticles],
      auditLogs: [
        {
          id: `AUD-${Date.now()}`,
          horodatage: nowStamp(),
          utilisateur: currentUser.nomComplet,
          role: activeRole,
          entityId,
          module: 'articles',
          action:
            finalStatus === 'PUBLIE'
              ? 'Publication article revue académique'
              : 'Soumission brouillon revue académique',
          cible: art.titre,
          niveau: 'INFO',
        },
        ...prev.auditLogs,
      ],
    }));

    pushToast({
      titre:
        finalStatus === 'PUBLIE'
          ? 'Article publié dans la revue'
          : 'Brouillon soumis pour relecture éditoriale',
      type: 'SUCCES',
    });
    return { ok: true, message: 'Article enregistré.' };
  };

  const toggleArticleStatus = async (articleId: string) => {
    const edRole = currentUser.roleEditorial || 'LECTEUR';
    if (
      activeRole !== 'ADMIN' &&
      activeRole !== 'REGISTRAIRE_CENTRAL' &&
      activeRole !== 'DOYEN' &&
      edRole !== 'EDITEUR'
    ) {
      pushToast({
        titre: 'Rôle Éditeur requis',
        message: 'Seul un Éditeur ou Doyen peut publier ou dépublier un article.',
        type: 'ALERTE',
      });
      return;
    }
    if (IS_BACKEND_API_MODE) {
      try {
        const updated = await toggleArticleStatusApi(articleId);
        setDb((prev) => ({
          ...prev,
          academicArticles: prev.academicArticles.map((a) =>
            a.id === articleId ? updated : a
          ),
        }));
        pushToast({ titre: 'Statut éditorial modifié', type: 'SUCCES' });
      } catch (err) {
        pushToast({
          titre: 'Modification impossible',
          message: err instanceof Error ? err.message : 'Erreur API.',
          type: 'ERREUR',
        });
      }
      return;
    }
    setDb((prev) => ({
      ...prev,
      academicArticles: prev.academicArticles.map((a) =>
        a.id === articleId
          ? { ...a, statut: a.statut === 'PUBLIE' ? 'BROUILLON' : 'PUBLIE' }
          : a
      ),
    }));
    pushToast({ titre: 'Statut éditorial modifié', type: 'SUCCES' });
  };

  const addArticleComment: GP7ContextValue['addArticleComment'] = async (
    articleId,
    contenu
  ) => {
    if (activeRole === 'AUDITEUR') {
      return { ok: false, message: 'Profil auditeur en lecture seule.' };
    }
    if (contenu.trim().length < 3) {
      return { ok: false, message: 'Le commentaire est trop court.' };
    }
    if (IS_BACKEND_API_MODE) {
      try {
        const created = await addArticleCommentApi(articleId, contenu.trim());
        setDb((prev) => ({
          ...prev,
          articleComments: [created, ...prev.articleComments],
        }));
        pushToast({ titre: 'Commentaire publié', type: 'SUCCES' });
        return { ok: true, message: 'Commentaire ajouté.' };
      } catch (err) {
        return { ok: false, message: err instanceof Error ? err.message : 'Erreur API.' };
      }
    }
    const comment: ArticleComment = {
      id: `COM-${Date.now()}`,
      articleId,
      auteurId: currentUser.id,
      auteurNom: currentUser.nomComplet,
      auteurRole: activeRole,
      contenu: contenu.trim(),
      dateCreation: nowStamp().slice(0, 16),
    };
    setDb((prev) => ({
      ...prev,
      articleComments: [comment, ...prev.articleComments],
    }));
    pushToast({ titre: 'Commentaire publié', type: 'SUCCES' });
    return { ok: true, message: 'Commentaire ajouté.' };
  };

  const bulkImportStudents: GP7ContextValue['bulkImportStudents'] = async (rows) => {
    if (
      activeRole !== 'ADMIN' &&
      activeRole !== 'REGISTRAIRE_CENTRAL' &&
      activeRole !== 'DOYEN' &&
      activeRole !== 'SECRETARIAT'
    ) {
      return { added: 0, skipped: rows.length, message: 'Rôle non autorisé.' };
    }
    const validRows = rows.filter((r) => r.valide);
    const activeCampaign = normalizeCampaignYear(
      db.platformConfig.anneeAcademiqueActive || '2025-2026'
    );
    const yearPrefix = activeCampaign.slice(0, 4) || '2025';
    const newStudents: Student[] = [];
    let skipped = rows.length - validRows.length;
    const today = nowStamp().slice(0, 10);

    if (IS_BACKEND_API_MODE) {
      const apiRows: Array<Record<string, unknown>> = [];
      validRows.forEach((r) => {
        if (activeScope !== 'DREG' && r.entityId !== activeScope) {
          skipped += 1;
          return;
        }
        const prg =
          db.programs.find(
            (p) => p.entityId === r.entityId && p.code.toUpperCase() === r.programCode
          ) || db.programs.find((p) => p.entityId === r.entityId);
        if (!prg) {
          skipped += 1;
          return;
        }
        apiRows.push({
          nif: r.nif,
          cin: r.cin,
          nom: r.nom,
          prenom: r.prenom,
          sexe: r.sexe,
          date_naissance: r.dateNaissance,
          lieu_naissance: r.lieuNaissance,
          entity: r.entityId,
          program: prg.id,
          niveau_actuel: r.niveauActuel,
          promotion: `Promo ${yearPrefix}`,
          campagne_admission: activeCampaign,
          statut: 'DOSSIER_OUVERT',
          frais_acquittes: false,
          conditions_passage_remplies: true,
          verification_dossier_effectuee: true,
          source_admission: 'Import Excel GP7',
        });
      });
      if (apiRows.length === 0) {
        const msg = `0 étudiant(s) importé(s), ${skipped} ligne(s) ignorée(s).`;
        pushToast({ titre: 'Import Excel étudiants terminé', message: msg, type: 'ALERTE' });
        return { added: 0, skipped, message: msg };
      }
      try {
        const res = await bulkImportStudentsApi(apiRows);
        await hydrateAllFromApi();
        const totalSkipped = skipped + res.skipped;
        const msg = `${res.added} étudiant(s) importé(s), ${totalSkipped} ligne(s) ignorée(s) (erreurs ou doublons NIF/CIN).`;
        pushToast({
          titre: 'Import Excel étudiants terminé',
          message: msg,
          type: res.added > 0 ? 'SUCCES' : 'ALERTE',
        });
        return { added: res.added, skipped: totalSkipped, message: msg };
      } catch (err) {
        return {
          added: 0,
          skipped: rows.length,
          message: err instanceof Error ? err.message : 'Erreur API.',
        };
      }
    }

    validRows.forEach((r, idx) => {
      if (activeScope !== 'DREG' && r.entityId !== activeScope) {
        skipped += 1;
        return;
      }
      const { blockingTracks } = findCampaignAdmissionConflicts(
        [...db.students, ...newStudents],
        {
          nif: r.nif,
          cin: r.cin,
          targetEntityId: r.entityId,
          targetCampaign: activeCampaign,
        }
      );
      if (blockingTracks.length > 0) {
        skipped += 1;
        return;
      }
      const prg =
        db.programs.find(
          (p) => p.entityId === r.entityId && p.code.toUpperCase() === r.programCode
        ) || db.programs.find((p) => p.entityId === r.entityId);
      if (!prg) {
        skipped += 1;
        return;
      }
      const seq = 200 + db.students.length + newStudents.length + idx;
      const codeEtudiant = `UEH-${yearPrefix}-${r.entityId}-${String(seq).padStart(5, '0')}`;
      const slug = `${r.prenom}.${r.nom}`
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9.]/g, '');

      newStudents.push({
        id: `STU-IMP-${Date.now()}-${idx}`,
        codeEtudiant,
        nif: r.nif,
        cin: r.cin,
        nom: r.nom,
        prenom: r.prenom,
        sexe: r.sexe,
        dateNaissance: r.dateNaissance,
        lieuNaissance: r.lieuNaissance,
        email: `${slug}.${seq}@etu.ueh.edu.ht`,
        telephone: '+509 4000-0000',
        adresse: 'Port-au-Prince, Haïti',
        entityId: r.entityId,
        programId: prg.id,
        niveauActuel: r.niveauActuel,
        promotion: `Promo ${yearPrefix}`,
        statut: 'DOSSIER_OUVERT',
        fraisAcquittes: false,
        conditionsPassageRemplies: true,
        verificationDossierEffectuee: true,
        sourceAdmission: 'Import Excel GP7',
        campagneAdmission: activeCampaign,
        avatarCouleur: '#14307A',
        dateEntree: today,
      });
    });

    if (newStudents.length > 0) {
      setDb((prev) => ({
        ...prev,
        students: [...newStudents, ...prev.students],
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: activeScope,
            module: 'imports_exports',
            action: 'Import en masse Excel — Étudiants',
            cible: `${newStudents.length} immatriculé(s) · ${skipped} ignoré(s)`,
            niveau: 'SENSIBLE',
          },
          ...prev.auditLogs,
        ],
      }));
    }

    const message = `${newStudents.length} étudiant(s) importé(s), ${skipped} ligne(s) ignorée(s) (erreurs ou doublons NIF/CIN).`;
    pushToast({
      titre: 'Import Excel étudiants terminé',
      message,
      type: newStudents.length > 0 ? 'SUCCES' : 'ALERTE',
    });
    return { added: newStudents.length, skipped, message };
  };

  const bulkImportCourses: GP7ContextValue['bulkImportCourses'] = async (rows) => {
    if (
      activeRole !== 'ADMIN' &&
      activeRole !== 'REGISTRAIRE_CENTRAL' &&
      activeRole !== 'DOYEN' &&
      activeRole !== 'SECRETARIAT'
    ) {
      return { added: 0, skipped: rows.length, message: 'Rôle non autorisé.' };
    }
    const existingCodes = new Set(db.courses.map((c) => `${c.entityId}:${c.code.toUpperCase()}`));
    const newCourses: Course[] = [];
    let skipped = 0;

    if (IS_BACKEND_API_MODE) {
      const apiRows: Array<Record<string, unknown>> = [];
      rows.forEach((r) => {
        if (!r.valide || (activeScope !== 'DREG' && r.entityId !== activeScope)) {
          skipped += 1;
          return;
        }
        const prg =
          db.programs.find(
            (p) => p.entityId === r.entityId && p.code.toUpperCase() === r.programCode
          ) || db.programs.find((p) => p.entityId === r.entityId);
        const prof = db.professors.find((p) => p.entityId === r.entityId) || db.professors[0];
        if (!prg) {
          skipped += 1;
          return;
        }
        apiRows.push({
          entity: r.entityId,
          program: prg.id,
          code: r.code,
          titre: r.titre,
          type: r.type,
          credits: r.credits,
          coefficient: r.coefficient,
          niveau: r.niveau,
          periode_type: db.entityConfigs[r.entityId]?.periodesDescription
            ?.toLowerCase()
            .includes('quadrimestre')
            ? 'QUADRIMESTRE'
            : 'SESSION',
          prerequis_codes: [],
          professeur: prof?.id || null,
          heures_total: r.heuresTotal,
          actif: true,
        });
      });
      if (apiRows.length === 0) {
        const msg = `0 cours importé(s), ${skipped} ligne(s) ignorée(s).`;
        pushToast({ titre: 'Import Excel cours terminé', message: msg, type: 'ALERTE' });
        return { added: 0, skipped, message: msg };
      }
      try {
        const res = await bulkImportCoursesApi(apiRows);
        await hydrateAllFromApi();
        const totalSkipped = skipped + res.skipped;
        const msg = `${res.added} cours importé(s), ${totalSkipped} ligne(s) ignorée(s).`;
        pushToast({
          titre: 'Import Excel cours terminé',
          message: msg,
          type: res.added > 0 ? 'SUCCES' : 'ALERTE',
        });
        return { added: res.added, skipped: totalSkipped, message: msg };
      } catch (err) {
        return {
          added: 0,
          skipped: rows.length,
          message: err instanceof Error ? err.message : 'Erreur API.',
        };
      }
    }

    rows.forEach((r, idx) => {
      if (!r.valide || (activeScope !== 'DREG' && r.entityId !== activeScope)) {
        skipped += 1;
        return;
      }
      const key = `${r.entityId}:${r.code}`;
      if (existingCodes.has(key)) {
        skipped += 1;
        return;
      }
      const prg =
        db.programs.find(
          (p) => p.entityId === r.entityId && p.code.toUpperCase() === r.programCode
        ) || db.programs.find((p) => p.entityId === r.entityId);
      const prof =
        db.professors.find((p) => p.entityId === r.entityId) || db.professors[0];
      if (!prg || !prof) {
        skipped += 1;
        return;
      }
      existingCodes.add(key);
      newCourses.push({
        id: `CRS-${r.entityId}-${r.code}-${idx}`,
        entityId: r.entityId,
        programId: prg.id,
        code: r.code,
        titre: r.titre,
        type: r.type,
        credits: r.credits,
        coefficient: r.coefficient,
        niveau: r.niveau,
        periodeType: db.entityConfigs[r.entityId]?.periodesDescription
          ?.toLowerCase()
          .includes('quadrimestre')
          ? 'QUADRIMESTRE'
          : 'SESSION',
        prerequisCodes: [],
        professeurId: prof.id,
        heuresTotal: r.heuresTotal,
        actif: true,
      });
    });

    if (newCourses.length > 0) {
      setDb((prev) => ({
        ...prev,
        courses: [...newCourses, ...prev.courses],
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: activeScope,
            module: 'imports_exports',
            action: 'Import en masse Excel — Cours',
            cible: `${newCourses.length} cours ajouté(s)`,
            niveau: 'SENSIBLE',
          },
          ...prev.auditLogs,
        ],
      }));
    }

    const message = `${newCourses.length} cours importé(s), ${skipped} ligne(s) ignorée(s).`;
    pushToast({
      titre: 'Import Excel cours terminé',
      message,
      type: newCourses.length > 0 ? 'SUCCES' : 'ALERTE',
    });
    return { added: newCourses.length, skipped, message };
  };

  const bulkImportTimetables: GP7ContextValue['bulkImportTimetables'] = async (rows) => {
    if (
      activeRole !== 'ADMIN' &&
      activeRole !== 'REGISTRAIRE_CENTRAL' &&
      activeRole !== 'DOYEN' &&
      activeRole !== 'SECRETARIAT'
    ) {
      return { added: 0, skipped: rows.length, message: 'Rôle non autorisé.' };
    }
    const entries: RoomTimetableEntry[] = [];
    let skipped = 0;

    if (IS_BACKEND_API_MODE) {
      const apiRows: Array<Record<string, unknown>> = [];
      rows.forEach((r) => {
        if (!r.valide || (activeScope !== 'DREG' && r.entityId !== activeScope)) {
          skipped += 1;
          return;
        }
        const course = db.courses.find(
          (c) => c.entityId === r.entityId && c.code.toUpperCase() === r.courseCode
        );
        if (!course) {
          skipped += 1;
          return;
        }
        apiRows.push({
          entity: r.entityId,
          program: course.programId,
          course: course.id,
          jour: r.jour,
          heure_debut: r.heureDebut,
          heure_fin: r.heureFin,
          salle: r.salle,
          capacite: r.capacite,
        });
      });
      if (apiRows.length === 0) {
        const msg = `0 créneau(x) importé(s), ${skipped} ligne(s) ignorée(s).`;
        pushToast({ titre: 'Import Excel emplois du temps terminé', message: msg, type: 'ALERTE' });
        return { added: 0, skipped, message: msg };
      }
      try {
        const res = await bulkImportTimetablesApi(apiRows);
        await hydrateAllFromApi();
        const totalSkipped = skipped + res.skipped;
        const msg = `${res.added} créneau(x) importé(s), ${totalSkipped} ligne(s) ignorée(s).`;
        pushToast({
          titre: 'Import Excel emplois du temps terminé',
          message: msg,
          type: res.added > 0 ? 'SUCCES' : 'ALERTE',
        });
        return { added: res.added, skipped: totalSkipped, message: msg };
      } catch (err) {
        return {
          added: 0,
          skipped: rows.length,
          message: err instanceof Error ? err.message : 'Erreur API.',
        };
      }
    }

    rows.forEach((r, idx) => {
      if (!r.valide || (activeScope !== 'DREG' && r.entityId !== activeScope)) {
        skipped += 1;
        return;
      }
      const course = db.courses.find(
        (c) => c.entityId === r.entityId && c.code.toUpperCase() === r.courseCode
      );
      if (!course) {
        skipped += 1;
        return;
      }
      entries.push({
        id: `TT-IMP-${Date.now()}-${idx}`,
        entityId: r.entityId,
        programId: course.programId,
        courseId: course.id,
        jour: r.jour,
        heureDebut: r.heureDebut,
        heureFin: r.heureFin,
        salle: r.salle,
        capacite: r.capacite,
      });
    });

    if (entries.length > 0) {
      setDb((prev) => ({
        ...prev,
        timetables: [...entries, ...prev.timetables],
        auditLogs: [
          {
            id: `AUD-${Date.now()}`,
            horodatage: nowStamp(),
            utilisateur: currentUser.nomComplet,
            role: activeRole,
            entityId: activeScope,
            module: 'imports_exports',
            action: 'Import en masse Excel — Emplois du temps',
            cible: `${entries.length} créneau(x) ajouté(s)`,
            niveau: 'INFO',
          },
          ...prev.auditLogs,
        ],
      }));
    }

    const message = `${entries.length} créneau(x) importé(s), ${skipped} ligne(s) ignorée(s).`;
    pushToast({
      titre: 'Import Excel emplois du temps terminé',
      message,
      type: entries.length > 0 ? 'SUCCES' : 'ALERTE',
    });
    return { added: entries.length, skipped, message };
  };

  const resetDemoData = () => {
    if (IS_BACKEND_API_MODE) {
      void hydrateAllFromApi();
      return;
    }
    void fetch('/api/local-admissions/reset-registry', { method: 'POST' }).catch(
      () => undefined
    );
    const fresh = createSeedData();
    setDb(fresh);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    setActiveRole('ADMIN');
    setActiveUserId('USR-ADMIN');
    setActiveScope('FAMV');
    setActiveModuleState('dashboard');
    setIsSignedOut(false);
    setIsLocked(false);
    pushToast({
      titre: 'Base de démonstration réinitialisée',
      message: 'Toutes les données pilotes UEH ont été restaurées.',
      type: 'INFO',
    });
  };

  const terminologyContext = useMemo<TerminologyContext>(() => {
    const entityCfg =
      activeScope !== 'DREG'
        ? db.entityConfigs[activeScope as EntityCode]
        : undefined;
    return {
      role: activeRole,
      scope: activeScope,
      entitySystem: entityCfg?.systeme,
      entitySigle: entityCfg?.sigle,
      entityCount: Object.keys(db.entityConfigs).length,
      language,
    };
  }, [activeRole, activeScope, db.entityConfigs, language]);

  const getModuleMeta = (
    moduleId: ModuleId,
    overrideRole?: UserRole
  ): ContextualModuleMeta =>
    getContextualModuleMeta(
      moduleId,
      overrideRole
        ? { ...terminologyContext, role: overrideRole }
        : terminologyContext
    );

  const getGroupLabel = (groupKey: NavGroupKey): string =>
    getContextualGroupLabel(groupKey, terminologyContext);

  const terms = useMemo(
    () => getContextualVocabulary(terminologyContext),
    [terminologyContext]
  );

  const submitPublicContact: GP7ContextValue['submitPublicContact'] = async (
    payload
  ) => {
    const cleanPayload: PublicContactPayload = {
      nom: payload.nom.trim(),
      email: payload.email.trim().toLowerCase(),
      destinataire: payload.destinataire || 'DREG',
      sujet: payload.sujet.trim(),
      message: payload.message.trim(),
    };
    if (IS_BACKEND_API_MODE) {
      try {
        const res = await submitPublicContactViaApi(cleanPayload);
        return {
          ok: true,
          reference: res.reference,
          destinataireLabel: res.destinataireLabel,
          emailEnvoye: res.emailEnvoye,
          message: res.detail,
        };
      } catch (err) {
        return {
          ok: false,
          message:
            err instanceof Error
              ? err.message
              : 'Impossible d’enregistrer le message pour le moment.',
        };
      }
    }

    const refId = `MSG-${Date.now().toString().slice(-6)}`;
    const destLabel =
      cleanPayload.destinataire === 'SUPPORT_GP7'
        ? 'Support technique GP7 Web'
        : cleanPayload.destinataire === 'DREG'
          ? 'Direction du Bureau du Registraire (DReg)'
          : `Entité ${cleanPayload.destinataire}`;

    setDb((prev) => ({
      ...prev,
      notifications: [
        {
          id: `NOTIF-${Date.now()}`,
          titre: `Contact ${destLabel} : ${cleanPayload.sujet}`,
          message: `De ${cleanPayload.nom} (${cleanPayload.email}) — Réf. ${refId}`,
          date: nowStamp(),
          lue: false,
          entityId:
            cleanPayload.destinataire === 'SUPPORT_GP7' ||
            cleanPayload.destinataire === 'DREG'
              ? 'DREG'
              : (cleanPayload.destinataire as EntityCode),
          moduleCible: 'communication',
          type: 'INFO',
        },
        ...prev.notifications,
      ],
    }));

    return {
      ok: true,
      reference: refId,
      destinataireLabel: destLabel,
      emailEnvoye: true,
      message: 'Votre message a été enregistré et transmis avec succès.',
    };
  };

  return (
    <GP7Context.Provider
      value={{
        db,
        activeScope,
        setActiveScope,
        activePeriodCode,
        setActivePeriodCode,
        activeModule,
        setActiveModule,
        recentModules,
        activeRole,
        switchRole,
        currentUser,
        isSignedOut,
        isAuthenticated,
        isAuthBootstrapping,
        publicView,
        publicSampleActs,
        publicOverviewStats,
        submitPublicContact,
        openPublicLanding,
        loginInitialMode,
        openLoginScreen,
        enterWorkspace,
        authenticateCredentials,
        completeFirstLoginPasswordChange,
        completeTwoFactorLogin,
        authenticateWithGoogle,
        quickDemoLogin,
        activeInviteToken,
        openInviteActivation,
        clearInviteToken,
        verifyInviteToken,
        acceptInviteToken,
        activeEmailVerifyToken,
        openEmailVerification,
        clearEmailVerifyToken,
        registerCandidateAccount,
        verifyCandidateEmailToken,
        resendCandidateVerification,
        signOut,
        signInAsUser,
        updateCurrentUserProfile,
        deleteCurrentUserAccount,
        darkMode,
        toggleDarkMode,
        language,
        setLanguage,
        dict,
        isLocked,
        setIsLocked,
        isCommandOpen,
        setIsCommandOpen,
        isTourOpen,
        setIsTourOpen,
        selectedStudentIdForDrawer,
        setSelectedStudentIdForDrawer,
        toasts,
        pushToast,
        dismissToast,
        canAccessModule,
        terminologyContext,
        getModuleMeta,
        getGroupLabel,
        terms,
        verifyStudentDossier,
        validateStudentPayment,
        saveEnrollment,
        updateGradeWithAudit,
        bulkImportGrades,
        publishPeriodGrades,
        issueAcademicAct,
        revokeAcademicAct,
        updateStudentStatus,
        promoteStudentsBulk,
        addMovement,
        processMovement,
        updateEntityConfig,
        createEntity,
        updatePlatformConfig,
        resetPlatformConfig,
        togglePeriodFlags,
        addCourse,
        addProgram,
        addExam,
        addTimetableEntry,
        addThesis,
        assignProfessorToCourse,
        importAdmissionAsStudent,
        upsertAdmissionProfile,
        removeAdmissionDocument,
        saveAdmissionDraft,
        deleteAdmissionDraft,
        submitAdmissionApplication,
        deleteAdmissionApplication,
        validateOrRejectAdmission,
        assignAdmissionRoom,
        createAdmissionRoom,
        deleteAdmissionRoom,
        toggleEntityAdmissionOpen,
        updateEntityAdmissionOptions,
        updateEntityAdmissionCriteria,
        publishAdmissionRankingList,
        saveAdmissionResult,
        immatriculateFromAdmission,
        addManualStudent,
        addAnnouncement,
        markAllNotificationsRead,
        updateUserRolePermissions,
        toggleUserActive,
        toggleUserForcePasswordChange,
        updateUserEditorialRole,
        createUser,
        hydrateInvitationsFromApi,
        inviteUser,
        bulkInviteUsers,
        resendUserInvitation,
        revokeUserInvitation,
        processDigitalPayment,
        createAssignment,
        updateAssignment,
        submitAssignment,
        unsubmitAssignment,
        gradeAssignmentSubmission,
        returnAssignmentGradesBulk,
        addAssignmentComment,
        toggleAssignmentStatus,
        addLibraryResource,
        borrowLibraryResource,
        returnBookLoan,
        createAcademicArticle,
        toggleArticleStatus,
        addArticleComment,
        bulkImportStudents,
        bulkImportCourses,
        bulkImportTimetables,
        logAudit,
        resetDemoData,
      }}
    >
      {children}
    </GP7Context.Provider>
  );
};

export function useGP7(): GP7ContextValue {
  const ctx = useContext(GP7Context);
  if (!ctx) throw new Error('useGP7 doit être utilisé dans GP7Provider');
  return ctx;
}
