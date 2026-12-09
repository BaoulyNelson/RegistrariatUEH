// Modèle de données typé pour le système de gestion académique GP7 Web (DReg - UEH)

export type AppLanguage = 'FR' | 'EN' | 'HT' | 'ES';
export type EntityCode = string;
export type ScopeEntity = EntityCode | 'DREG';
export type AcademicSystem = 'COHORTE' | 'CREDIT';

export type UserRole =
  | 'ADMIN'
  | 'REGISTRAIRE_CENTRAL'
  | 'DOYEN'
  | 'SECRETARIAT'
  | 'PROFESSEUR'
  | 'ETUDIANT'
  | 'CANDIDAT'
  | 'AUDITEUR';

export type ModuleId =
  | 'dashboard'
  | 'statistics'
  | 'admissions'
  | 'students'
  | 'enrollment'
  | 'verification'
  | 'statuses'
  | 'movements'
  | 'structure'
  | 'courses'
  | 'calendar'
  | 'timetable'
  | 'professors'
  | 'exams'
  | 'grades'
  | 'assignments'
  | 'deliberations'
  | 'theses'
  | 'acts_generator'
  | 'acts_registry'
  | 'printable_sheets'
  | 'payments'
  | 'library'
  | 'articles'
  | 'users'
  | 'constants'
  | 'platform_config'
  | 'audit'
  | 'communication'
  | 'imports_exports'
  | 'settings_help'
  | 'profile'
  | 'candidat_intro'
  | 'candidat_profil'
  | 'candidat_inscriptions'
  | 'candidat_resultats';

export type EditorialRole = 'LECTEUR' | 'AUTEUR' | 'EDITEUR';

export type StudentStatus =
  | 'EN_COURS'
  | 'DOSSIER_OUVERT'
  | 'REPRISE'
  | 'ECHEC'
  | 'DOSSIER_FERME'
  | 'ABANDON'
  | 'CONGE'
  | 'DIPLOME';

export type AcademicDecision =
  | 'SUCCES'
  | 'REPRISE'
  | 'ECHEC'
  | 'MEMOIRE_ELIGIBLE'
  | 'DOSSIER_FERME'
  | 'EN_ATTENTE';

export type MentionGrade =
  | 'TRES_BIEN'
  | 'BIEN'
  | 'ASSEZ_BIEN'
  | 'PASSABLE'
  | 'AJOURNE';

export interface MentionRule {
  label: string;
  minScore: number;
  maxScore: number;
  code: MentionGrade;
}

export interface EntityConfig {
  id: EntityCode;
  sigle: string;
  nomComplet: string;
  systeme: AcademicSystem;
  adresse: string;
  telephone: string;
  email: string;
  doyen: string;
  registraireEntite: string;
  propedeutiqueDuree: string;
  specialiteOptionsCount: number;
  specialiteDuree: string;
  periodesDescription: string;
  periodeRepriseDescription: string;
  seuilSucces: number;
  seuilRepriseMin: number;
  seuilRepriseMax: number;
  seuilEchec: number;
  noteEliminatoire: number;
  creditsRequisNiveau: number;
  coursMinSpecialite: number;
  coursMaxSpecialite: number;
  coursReussisNiveau1: number;
  maxReprisesParCours: number;
  tauxReussiteApresRepriseMin: number;
  creditsOptionnelsMaxParPeriode: number;
  formatCodeEtudiant: string;
  fraisScolariteAnnuelHTG: number;
  mentions: MentionRule[];
  couleurAccent: string;
  reglementResume: string;
  logoDataUrl?: string;
  siteWeb?: string;
  deviseEntite?: string;
  boitePostale?: string;
  piedPageActes?: string;
  inscriptionAdmissionOuverte?: boolean;
  horairesAdmission?: Array<'AM' | 'PM'>;
  optionsAdmission?: string[];
  quotaPlacesAdmission?: number;
  seuilMinimalAdmission?: number;
  notePlancherEpreuveAdmission?: number;
  quotasOptionsAdmission?: Record<string, number>;
}

export interface PlatformConfig {
  nomApplication: string;
  sousTitrePlateforme: string;
  nomInstitution: string;
  directionCentrale: string;
  republiqueIntitule: string;
  deviseNationale: string;
  logoPlateformeDataUrl?: string;
  couleurPrimaire: string;
  portailAdmissionUrl: string;
  emailSupportDReg: string;
  telephoneSupportDReg: string;
  adresseRecteur: string;
  anneeAcademiqueActive: string;
  formatMatriculeGlobal: string;
  prefixeActesOfficiels: string;
  validationDossierNote3Obligatoire: boolean;
  controlePaiementNote5Obligatoire: boolean;
  verrouillagePublicationNotesParDoyen: boolean;
  exigerMotifModificationNote: boolean;
  exiger2FAPourPersonnel: boolean;
  exigerChangementMdpPremiereConnexion: boolean;
  dureeExpirationSessionMin: number;
  tailleMaxImportMo: number;
  modeMaintenance: boolean;
  messageMaintenance: string;
  banniereGlobaleActive: boolean;
  banniereGlobaleTexte: string;
}

export interface Program {
  id: string;
  entityId: EntityCode;
  departement: string;
  code: string;
  nom: string;
  type: 'PROPEDEUTIQUE' | 'SPECIALITE';
  niveau: string;
  dureeAnnees: number;
  creditsTotalRequis: number;
  actif: boolean;
}

export interface Course {
  id: string;
  entityId: EntityCode;
  programId: string;
  code: string;
  titre: string;
  type: 'OBLIGATOIRE' | 'OPTIONNEL';
  credits: number;
  coefficient: number;
  niveau: string;
  periodeType: string;
  prerequisCodes: string[];
  professeurId: string;
  heuresTotal: number;
  actif: boolean;
}

export interface Professor {
  id: string;
  entityId: EntityCode;
  matricule: string;
  nom: string;
  prenom: string;
  sexe: 'M' | 'F';
  grade: string;
  specialite: string;
  email: string;
  telephone: string;
  statut: 'TITULAIRE' | 'VACATAIRE' | 'ASSOCIE';
}

export interface AcademicPeriod {
  id: string;
  entityId: EntityCode;
  anneeAcademique: string;
  code: string;
  nom: string;
  type: 'QUADRIMESTRE' | 'SESSION' | 'REPRISE';
  dateDebut: string;
  dateFin: string;
  inscriptionOuverte: boolean;
  modificationChoixOuverte: boolean;
  notesPubliees: boolean;
  statut: 'CLOTUREE' | 'EN_COURS' | 'A_VENIR';
}

export interface Student {
  id: string;
  codeEtudiant: string;
  nif: string;
  cin: string;
  nom: string;
  prenom: string;
  sexe: 'M' | 'F';
  dateNaissance: string;
  lieuNaissance: string;
  email: string;
  telephone: string;
  adresse: string;
  entityId: EntityCode;
  programId: string;
  niveauActuel: string;
  promotion: string;
  statut: StudentStatus;
  fraisAcquittes: boolean;
  conditionsPassageRemplies: boolean;
  verificationDossierEffectuee: boolean;
  sourceAdmission: string;
  campagneAdmission?: string;
  avatarCouleur: string;
  dateEntree: string;
  casLimiteTag?: string;
}

export interface GradeAuditEntry {
  id: string;
  date: string;
  auteur: string;
  role: UserRole;
  ancienneNote: number | null;
  nouvelleNote: number;
  motif: string;
}

export interface GradeRecord {
  id: string;
  studentId: string;
  courseId: string;
  entityId: EntityCode;
  programId: string;
  periodId: string;
  noteIntra: number;
  noteFinal: number;
  noteReprise?: number | null;
  moyenneCours: number;
  tentatives: number;
  statutPublication: 'BROUILLON' | 'VALIDE' | 'PUBLIE';
  dateSaisie: string;
  saisiPar: string;
  noteReportee?: boolean;
  reporteDepuisCode?: string;
  reporteDepuisCampagne?: string;
  historiqueModifications: GradeAuditEntry[];
}

export interface Enrollment {
  id: string;
  studentId: string;
  entityId: EntityCode;
  programId: string;
  periodId: string;
  dateInscription: string;
  coursObligatoiresIds: string[];
  coursOptionnelsIds: string[];
  creditsInscrits: number;
  statut: 'VALIDEE' | 'EN_ATTENTE' | 'MODIFIEE';
  numeroFiche: string;
}

export interface PaymentRecord {
  id: string;
  studentId: string;
  entityId: EntityCode;
  periodId: string;
  montantHTG: number;
  modePaiement:
    | 'BANQUE_BNC'
    | 'SOGEBANK'
    | 'CAISSE_UEH'
    | 'VIREMENT'
    | 'MONCASH'
    | 'NATCASH';
  referenceBordereau: string;
  datePaiement: string;
  statut: 'ACQUITTE' | 'EN_ATTENTE' | 'EXONERE';
  validePar?: string;
  dateValidation?: string;
}

export interface ThesisDefense {
  id: string;
  studentId: string;
  entityId: EntityCode;
  programId: string;
  periodId: string;
  titreMemoire: string;
  encadreurId: string;
  presidentJury: string;
  lecteurCritique: string;
  dateSoutenance: string;
  salle: string;
  noteSoutenance: number;
  mention: string;
  numeroPV: string;
  statut: 'SOUTENU' | 'PROGRAMME' | 'AJOURNE';
}

export type ActType =
  | 'RELEVE_NOTES'
  | 'DIPLOME'
  | 'ATTESTATION_REUSSITE'
  | 'ATTESTATION_FREQUENTATION'
  | 'CERTIFICAT_ETUDES';

export interface AcademicAct {
  id: string;
  numeroSerie: string;
  codeVerificationQR: string;
  type: ActType;
  studentId: string;
  entityId: EntityCode;
  programId: string;
  periodId: string;
  dateEmission: string;
  emisPar: string;
  signataire: string;
  mention?: string;
  moyenneGenerale?: number;
  statut: 'VALIDE' | 'REVOQUE';
}

export interface AcademicMovement {
  id: string;
  studentId: string;
  entityId: EntityCode;
  type: 'TRANSFERT' | 'EQUIVALENCE' | 'CONGE' | 'REPRISE_DOSSIER' | 'ABANDON';
  dateDemande: string;
  motif: string;
  entiteCible?: EntityCode;
  creditsEquivalents?: number;
  statut: 'APPROUVE' | 'EN_ETUDE' | 'REFUSE';
  traitePar: string;
}

export interface ExamSchedule {
  id: string;
  entityId: EntityCode;
  programId: string;
  courseId: string;
  periodId: string;
  typeSession: 'ORDINAIRE' | 'REPRISE';
  dateExamen: string;
  heureDebut: string;
  heureFin: string;
  salle: string;
  surveillant: string;
}

export interface RoomTimetableEntry {
  id: string;
  entityId: EntityCode;
  programId: string;
  courseId: string;
  jour: 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi' | 'Samedi';
  heureDebut: string;
  heureFin: string;
  salle: string;
  capacite: number;
}

export interface AuditLog {
  id: string;
  horodatage: string;
  utilisateur: string;
  role: UserRole;
  entityId: ScopeEntity;
  module: ModuleId;
  action: string;
  cible: string;
  avant?: string;
  apres?: string;
  niveau: 'INFO' | 'SENSIBLE' | 'CRITIQUE';
}

export interface Announcement {
  id: string;
  titre: string;
  contenu: string;
  entityId: ScopeEntity;
  destinataires: 'TOUS' | 'ETUDIANTS' | 'PROFESSEURS' | 'ADMINISTRATION';
  datePublication: string;
  auteur: string;
  priorite: 'NORMALE' | 'IMPORTANTE' | 'URGENTE';
}

export interface AppNotification {
  id: string;
  titre: string;
  message: string;
  date: string;
  lue: boolean;
  entityId: ScopeEntity;
  moduleCible?: ModuleId;
  type: 'ALERTE' | 'INFO' | 'SUCCES';
}

export interface AdmissionImportRecord {
  id: string;
  referenceAdmission: string;
  nom: string;
  prenom: string;
  sexe: 'M' | 'F';
  dateNaissance: string;
  lieuNaissance: string;
  nif: string;
  cin: string;
  entityId: EntityCode;
  programId: string;
  fraisAdmissionPayes: boolean;
  dateImport: string;
  statutImport: 'PRET_IMMATRICULATION' | 'IMMATRICULE' | 'DOUBLON_DETECTE';
}

export interface UserAccount {
  id: string;
  nomComplet: string;
  prenom?: string;
  nom?: string;
  email: string;
  role: UserRole;
  entityId: ScopeEntity;
  admittedEntities?: EntityCode[];
  linkedStudentId?: string;
  linkedProfessorId?: string;
  actif: boolean;
  emailVerifie?: boolean;
  emailVerificationToken?: string;
  emailVerificationExpiresAt?: string;
  doubleFacteurActive: boolean;
  dernierAcces: string;
  photoDataUrl?: string;
  telephone?: string;
  titrePoste?: string;
  departement?: string;
  bio?: string;
  pinCode?: string;
  motDePassePerso?: string;
  doitChangerMotDePasse?: boolean;
  roleEditorial?: EditorialRole;
}

export type UserInvitationStatus =
  | 'EN_ATTENTE'
  | 'ACCEPTEE'
  | 'REVOQUEE'
  | 'EXPIREE';

export interface UserInvitation {
  id: string;
  userId?: string;
  email: string;
  nomComplet?: string;
  role: UserRole;
  entityId: ScopeEntity;
  titrePoste?: string;
  roleEditorial?: EditorialRole;
  status: UserInvitationStatus;
  invitedByName?: string;
  expiresAt: string;
  acceptedAt?: string;
  revokedAt?: string;
  emailSent: boolean;
  emailError?: string;
  createdAt: string;
  previewToken?: string;
  activationLink?: string;
}

export type RolePermissionsMap = Record<UserRole, ModuleId[]>;

export interface DecisionEvaluation {
  decision: AcademicDecision;
  moyenneGenerale: number;
  gpa: number;
  creditsValides: number;
  creditsInscrits: number;
  coursReussis: number;
  coursTotaux: number;
  coursEnReprise: Course[];
  coursEnEchec: Course[];
  eligibleNiveauSuivant: boolean;
  eligibleMemoire: boolean;
  mention: string;
  explicationDetaillee: string;
  reglesAppliquees: string[];
}

export interface AssignmentFileAttachment {
  id: string;
  nom: string;
  tailleOctets: number;
  typeMime: string;
  dataUrl?: string;
  lienExterne?: string;
  ajouteLe: string;
}

export interface AssignmentRubricCriterion {
  id: string;
  titre: string;
  description?: string;
  pointsMax: number;
}

export interface AssignmentComment {
  id: string;
  assignmentId: string;
  studentId?: string;
  scope: 'CLASSE' | 'PRIVE';
  auteurId: string;
  auteurNom: string;
  auteurRole: UserRole;
  contenu: string;
  horodatage: string;
}

export interface Assignment {
  id: string;
  entityId: EntityCode;
  programId: string;
  courseId: string;
  periodId: string;
  professeurId: string;
  titre: string;
  theme?: string;
  typeTravail?: 'DEVOIR' | 'TP' | 'QUESTIONNAIRE' | 'DOCUMENTATION';
  description: string;
  consignes: string;
  datePublication: string;
  dateLimite: string;
  heureLimite?: string;
  baremeMax: number;
  statut: 'OUVERT' | 'CLOTURE';
  autoriserRemiseTardive?: boolean;
  ressourceNom?: string;
  attachments?: AssignmentFileAttachment[];
  rubric?: AssignmentRubricCriterion[];
  classComments?: AssignmentComment[];
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  entityId: EntityCode;
  contenuReponse: string;
  fichierNom?: string;
  files?: AssignmentFileAttachment[];
  dateRemise: string;
  enRetard?: boolean;
  note?: number | null;
  rubricScores?: Record<string, number>;
  commentaireProf?: string;
  statut: 'ATTRIBUE' | 'SOUMIS' | 'CORRIGE' | 'RENDU_ETUDIANT';
  corrigePar?: string;
  dateCorrection?: string;
  renduLe?: string;
  privateComments?: AssignmentComment[];
}

export interface LibraryResource {
  id: string;
  entityId: EntityCode;
  courseId?: string;
  type: 'LIVRE' | 'SUPPORT_COURS' | 'MEMOIRE' | 'ARTICLE_REF';
  titre: string;
  auteur: string;
  isbnOuCode: string;
  annee: number;
  departement: string;
  resume: string;
  exemplairesTotal: number;
  exemplairesDisponibles: number;
  emplacement: string;
  lienNumerique?: string;
}

export interface BookLoan {
  id: string;
  resourceId: string;
  studentId: string;
  entityId: EntityCode;
  dateEmprunt: string;
  dateRetourPrevue: string;
  dateRetourEffectif?: string;
  statut: 'EMPRUNTE' | 'RENDU' | 'EN_RETARD';
}

export interface AcademicArticle {
  id: string;
  entityId: EntityCode;
  titre: string;
  categorie: 'RECHERCHE' | 'COLLOQUE' | 'NOTE_PEDAGOGIQUE' | 'TRIBUNE';
  resume: string;
  contenu: string;
  auteurId: string;
  auteurNom: string;
  datePublication: string;
  statut: 'BROUILLON' | 'PUBLIE';
  vues: number;
}

export interface ArticleComment {
  id: string;
  articleId: string;
  auteurId: string;
  auteurNom: string;
  auteurRole: UserRole;
  contenu: string;
  dateCreation: string;
}

export type AdmissionShift = 'AM' | 'PM';

export type AdmissionDocumentType =
  | 'NAISSANCE'
  | 'PHOTO'
  | 'DIPLOME'
  | 'PAIEMENT'
  | 'NIF'
  | 'NINU'
  | 'AUTRE';

export interface AdmissionDocument {
  id: string;
  typeDocument: AdmissionDocumentType;
  nomFichier: string;
  dateTeleversement: string;
  dataUrl?: string;
}

export interface AdmissionPriorSchool {
  id: string;
  nom: string;
  zone: string;
  anneeObtention: string;
  certificatNom?: string;
}

export interface AdmissionHigherTrack {
  id: string;
  etablissement: string;
  niveau: 'LICENCE' | 'MASTER' | 'DOCTORAT' | 'AUTRE';
  programme: string;
  anneeObtention: string;
  typeDocument: string;
}

export interface AdmissionCandidateProfile {
  id: string;
  userId?: string;
  nom: string;
  prenom: string;
  email: string;
  sexe: 'FEMININ' | 'MASCULIN' | 'AUTRE';
  nationalite: string;
  telephone: string;
  dateNaissance: string;
  lieuNaissance: string;
  nomParentResponsable?: string;
  nif?: string;
  ninu?: string;
  adresse: string;
  departementGeographique: string;
  ville: string;
  etablissementScolaire: string;
  anneeObtention: string;
  ecoles: AdmissionPriorSchool[];
  parcours: AdmissionHigherTrack[];
  documents: AdmissionDocument[];
  dossierBase?: number;
}

export interface AdmissionRoom {
  id: string;
  entityId: EntityCode;
  nom: string;
  capacite: number;
  horaire: AdmissionShift;
}

export interface AdmissionExamSubjectScore {
  id: string;
  matiere: string;
  note: number;
  bareme: number;
  coefficient: number;
}

export interface AdmissionExamResult {
  moyenne: number;
  admis: boolean;
  publie: boolean;
  datePublication?: string;
  epreuves: AdmissionExamSubjectScore[];
  rang?: number;
  totalClasses?: number;
  quotaApplique?: number;
  barreAdmission?: number;
  retenuParExAequo?: boolean;
  motifNonAdmission?: string;
  statutClassement?: 'PROVISOIRE' | 'OFFICIEL';
}

export type AdmissionApplicationStatus = 'EN_ATTENTE' | 'VALIDE' | 'REJETE';

export interface AdmissionApplication {
  id: string;
  numeroDossier: string;
  rang: number;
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
  salleId?: string;
  salleNom?: string;
  statut: AdmissionApplicationStatus;
  motifRejet?: string;
  dateInscription: string;
  resultat?: AdmissionExamResult;
  importeDansGP7?: boolean;
  studentIdGP7?: string;
}

export interface AdmissionDraft {
  id: string;
  candidatId: string;
  entityId: EntityCode;
  optionNom: string;
  anneeAcademique: string;
  horaire: AdmissionShift;
  seq: string;
  till: string;
  dateDepot: string;
  dateModification: string;
}

export interface AdmissionAuditEntry {
  id: string;
  horodatage: string;
  utilisateur: string;
  entityId: ScopeEntity;
  numeroDossier?: string;
  action:
    | 'SOUMISSION'
    | 'VALIDATION'
    | 'VALIDATION_BLOQUEE'
    | 'REJET'
    | 'AFFECTATION_SALLE'
    | 'MODIFICATION_DOSSIER'
    | 'CREATION_RESULTAT'
    | 'MODIF_RESULTAT'
    | 'PUBLICATION_CLASSEMENT'
    | 'CONFIG_QUOTA_CONCOURS'
    | 'OUVERTURE_ADMISSION'
    | 'IMMATRICULATION'
    | 'IMMATRICULATION_BLOQUEE'
    | 'SUPPRESSION';
  details: string;
}

