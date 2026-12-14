// Connecteur API REST centralisé pour l'ensemble des modules GP7 Web -> Django DRF + MySQL
import {
  AcademicAct,
  AcademicArticle,
  AcademicMovement,
  AcademicPeriod,
  AdmissionImportRecord,
  Announcement,
  AppNotification,
  ArticleComment,
  Assignment,
  AssignmentComment,
  AssignmentFileAttachment,
  AssignmentSubmission,
  AuditLog,
  BookLoan,
  Course,
  EditorialRole,
  Enrollment,
  EntityCode,
  EntityConfig,
  ExamSchedule,
  GradeAuditEntry,
  GradeRecord,
  LibraryResource,
  MentionRule,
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
  UserRole,
} from '../types/academic';
import { apiRequest, fetchAllPages } from './apiClient';

// -------------------- Raw DRF Shapes --------------------

interface DrfEntityConfig {
  id: string;
  sigle: string;
  nom_complet: string;
  systeme: 'COHORTE' | 'CREDIT';
  adresse: string;
  telephone: string;
  email: string;
  doyen: string;
  registraire_entite: string;
  propedeutique_duree: string;
  specialite_options_count: number;
  specialite_duree: string;
  periodes_description: string;
  periode_reprise_description: string;
  seuil_succes: number;
  seuil_reprise_min: number;
  seuil_reprise_max: number;
  seuil_echec: number;
  note_eliminatoire: number;
  credits_requis_niveau: number;
  cours_min_specialite: number;
  cours_max_specialite: number;
  cours_reussis_niveau_1: number;
  max_reprises_par_cours: number;
  taux_reussite_apres_reprise_min: number;
  credits_optionnels_max_par_periode: number;
  format_code_etudiant: string;
  frais_scolarite_annuel_htg: number;
  mentions: MentionRule[];
  couleur_accent: string;
  reglement_resume: string;
  logo_data_url?: string | null;
  site_web?: string | null;
  devise_entite?: string | null;
  boite_postale?: string | null;
  pied_page_actes?: string | null;
  inscription_admission_ouverte?: boolean;
  horaires_admission?: Array<'AM' | 'PM'>;
  options_admission?: string[];
  quota_places_admission?: number;
  seuil_minimal_admission?: number;
  note_plancher_epreuve_admission?: number;
  quotas_options_admission?: Record<string, number>;
}

interface DrfPlatformConfig {
  id?: number;
  nom_application: string;
  sous_titre_plateforme: string;
  nom_institution: string;
  direction_centrale: string;
  republique_intitule: string;
  devise_nationale: string;
  logo_plateforme_data_url?: string | null;
  couleur_primaire: string;
  portail_admission_url: string;
  email_support_dreg: string;
  telephone_support_dreg: string;
  adresse_recteur: string;
  annee_academique_active: string;
  format_matricule_global: string;
  prefixe_actes_officiels: string;
  validation_dossier_note3_obligatoire: boolean;
  controle_paiement_note5_obligatoire: boolean;
  verrouillage_publication_notes_par_doyen: boolean;
  exiger_motif_modification_note: boolean;
  exiger_2fa_pour_personnel: boolean;
  exiger_changement_mdp_premiere_connexion: boolean;
  duree_expiration_session_min: number;
  taille_max_import_mo: number;
  mode_maintenance: boolean;
  message_maintenance: string;
  banniere_globale_active: boolean;
  banniere_globale_texte: string;
}

interface DrfProgram {
  id: string;
  entity: string;
  departement: string;
  code: string;
  nom: string;
  type: 'PROPEDEUTIQUE' | 'SPECIALITE';
  niveau: string;
  duree_annees: number;
  credits_total_requis: number;
  actif: boolean;
}

interface DrfProfessor {
  id: string;
  entity: string;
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

interface DrfAcademicPeriod {
  id: string;
  entity: string;
  annee_academique: string;
  code: string;
  nom: string;
  type: 'QUADRIMESTRE' | 'SESSION' | 'REPRISE';
  date_debut: string;
  date_fin: string;
  inscription_ouverte: boolean;
  modification_choix_ouverte: boolean;
  notes_publiees: boolean;
  statut: 'CLOTUREE' | 'EN_COURS' | 'A_VENIR';
}

interface DrfCourse {
  id: string;
  entity: string;
  program: string;
  code: string;
  titre: string;
  type: 'OBLIGATOIRE' | 'OPTIONNEL';
  credits: number;
  coefficient: number;
  niveau: string;
  periode_type: string;
  prerequis_codes: string[];
  professeur: string | null;
  heures_total: number;
  actif: boolean;
}

interface DrfExamSchedule {
  id: string;
  entity: string;
  program: string;
  course: string;
  period: string;
  type_session: 'ORDINAIRE' | 'REPRISE';
  date_examen: string;
  heure_debut: string;
  heure_fin: string;
  salle: string;
  surveillant: string;
}

interface DrfTimetable {
  id: string;
  entity: string;
  program: string;
  course: string;
  jour: RoomTimetableEntry['jour'];
  heure_debut: string;
  heure_fin: string;
  salle: string;
  capacite: number;
}

interface DrfStudent {
  id: string;
  code_etudiant: string;
  nif: string;
  cin: string;
  nom: string;
  prenom: string;
  sexe: 'M' | 'F';
  date_naissance: string;
  lieu_naissance: string;
  email: string;
  telephone: string;
  adresse: string;
  entity: string;
  program: string;
  niveau_actuel: string;
  promotion: string;
  statut: StudentStatus;
  frais_acquittes: boolean;
  conditions_passage_remplies: boolean;
  verification_dossier_effectuee: boolean;
  source_admission: string;
  campagne_admission?: string;
  avatar_couleur: string;
  date_entree: string;
  cas_limite_tag?: string | null;
}

interface DrfEnrollment {
  id: string;
  student: string;
  entity: string;
  program: string;
  period: string;
  date_inscription: string;
  cours_obligatoires_ids: string[];
  cours_optionnels_ids: string[];
  credits_inscrits: number;
  statut: 'VALIDEE' | 'EN_ATTENTE' | 'MODIFIEE';
  numero_fiche: string;
}

interface DrfMovement {
  id: string;
  student: string;
  entity: string;
  type: AcademicMovement['type'];
  date_demande: string;
  motif: string;
  entite_cible?: string | null;
  credits_equivalents?: number | null;
  statut: AcademicMovement['statut'];
  traite_par: string;
}

interface DrfAdmissionImport {
  id: string;
  reference_admission: string;
  nom: string;
  prenom: string;
  sexe: 'M' | 'F';
  date_naissance: string;
  lieu_naissance: string;
  nif: string;
  cin: string;
  entity: string;
  program: string;
  frais_admission_payes: boolean;
  date_import: string;
  statut_import: AdmissionImportRecord['statutImport'];
}

interface DrfGradeAuditEntry {
  id: string;
  grade?: string;
  date: string;
  auteur: string;
  role: UserRole;
  ancienne_note: number | null;
  nouvelle_note: number;
  motif: string;
}

interface DrfGradeRecord {
  id: string;
  student: string;
  course: string;
  entity: string;
  program: string;
  period: string;
  note_intra: number;
  note_final: number;
  note_reprise?: number | null;
  moyenne_cours: number;
  tentatives: number;
  statut_publication: GradeRecord['statutPublication'];
  date_saisie: string;
  saisi_par: string;
  note_reportee?: boolean;
  reporte_depuis_code?: string;
  reporte_depuis_campagne?: string;
  historique_modifications?: DrfGradeAuditEntry[];
}

interface DrfThesisDefense {
  id: string;
  student: string;
  entity: string;
  program: string;
  period: string;
  titre_memoire: string;
  encadreur: string | null;
  president_jury: string;
  lecteur_critique: string;
  date_soutenance: string;
  salle: string;
  note_soutenance: number;
  mention: string;
  numero_pv: string;
  statut: ThesisDefense['statut'];
}

interface DrfAcademicAct {
  id: string;
  numero_serie: string;
  code_verification_qr: string;
  type: AcademicAct['type'];
  student: string;
  entity: string;
  program: string;
  period: string;
  date_emission: string;
  emis_par: string;
  signataire: string;
  mention?: string;
  moyenne_generale?: number | null;
  statut: AcademicAct['statut'];
}

interface DrfPaymentRecord {
  id: string;
  student: string;
  entity: string;
  period: string;
  montant_htg: number;
  mode_paiement: PaymentRecord['modePaiement'];
  reference_bordereau: string;
  date_paiement: string;
  statut: PaymentRecord['statut'];
  valide_par?: string;
  date_validation?: string | null;
}

interface DrfAttachment {
  id: string;
  nom: string;
  taille_octets: number;
  type_mime: string;
  fichier?: string | null;
  fichier_url?: string;
  data_url?: string;
  lien_externe?: string;
  ajoute_le: string;
}

interface DrfAssignmentComment {
  id: string;
  assignment: string;
  student?: string | null;
  scope: 'CLASSE' | 'PRIVE';
  auteur_id: string;
  auteur_nom: string;
  auteur_role: UserRole;
  contenu: string;
  horodatage: string;
}

interface DrfAssignment {
  id: string;
  entity: string;
  program: string;
  course: string;
  period: string;
  professeur: string;
  titre: string;
  theme?: string;
  type_travail?: Assignment['typeTravail'];
  description: string;
  consignes: string;
  date_publication: string;
  date_limite: string;
  heure_limite?: string;
  bareme_max: number;
  statut: Assignment['statut'];
  autoriser_remise_tardive?: boolean;
  ressource_nom?: string;
  attachments?: DrfAttachment[];
  rubric?: Array<{
    id: string;
    titre: string;
    description?: string;
    points_max: number;
    ordre?: number;
  }>;
  class_comments?: DrfAssignmentComment[];
}

interface DrfAssignmentSubmission {
  id: string;
  assignment: string;
  student: string;
  entity: string;
  contenu_reponse: string;
  fichier_nom?: string;
  files?: DrfAttachment[];
  date_remise?: string | null;
  en_retard?: boolean;
  note?: number | null;
  rubric_scores?: Record<string, number>;
  commentaire_prof?: string;
  statut: AssignmentSubmission['statut'];
  corrige_par?: string;
  date_correction?: string | null;
  rendu_le?: string | null;
  private_comments?: DrfAssignmentComment[];
}

interface DrfLibraryResource {
  id: string;
  entity: string;
  course?: string | null;
  type: LibraryResource['type'];
  titre: string;
  auteur: string;
  isbn_ou_code: string;
  annee: number;
  departement: string;
  resume: string;
  exemplaires_total: number;
  exemplaires_disponibles: number;
  emplacement: string;
  lien_numerique?: string;
}

interface DrfBookLoan {
  id: string;
  resource: string;
  student: string;
  entity: string;
  date_emprunt: string;
  date_retour_prevue: string;
  date_retour_effectif?: string | null;
  statut: BookLoan['statut'];
}

interface DrfArticleComment {
  id: string;
  article: string;
  auteur_id: string;
  auteur_nom: string;
  auteur_role: UserRole;
  contenu: string;
  date_creation: string;
}

interface DrfAcademicArticle {
  id: string;
  entity: string;
  titre: string;
  categorie: AcademicArticle['categorie'];
  resume: string;
  contenu: string;
  auteur_id: string;
  auteur_nom: string;
  date_publication: string;
  statut: AcademicArticle['statut'];
  vues: number;
}

interface DrfAuditLog {
  id: string;
  horodatage: string;
  utilisateur: string;
  role: UserRole;
  entity_id: string;
  module: ModuleId;
  action: string;
  cible: string;
  avant?: string | null;
  apres?: string | null;
  niveau: AuditLog['niveau'];
}

interface DrfAnnouncement {
  id: string;
  titre: string;
  contenu: string;
  entity_id: string;
  destinataires: Announcement['destinataires'];
  date_publication: string;
  auteur: string;
  priorite: Announcement['priorite'];
}

interface DrfNotification {
  id: string;
  user_id?: string;
  titre: string;
  message: string;
  date: string;
  lue: boolean;
  entity_id: string;
  module_cible?: ModuleId | '';
  type: AppNotification['type'];
}

interface DrfUserAccount {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  nom_complet: string;
  role: UserRole;
  entity_id: string;
  admitted_entities?: string[];
  linked_student_id?: string | null;
  linked_professor_id?: string | null;
  actif: boolean;
  email_verifie?: boolean;
  double_facteur_active: boolean;
  dernier_acces?: string | null;
  photo_data_url?: string | null;
  telephone?: string;
  titre_poste?: string;
  departement?: string;
  bio?: string;
  doit_changer_mot_de_passe?: boolean;
  role_editorial?: EditorialRole;
  pin_code?: string;
}

interface DrfRolePermission {
  role: UserRole;
  modules: ModuleId[];
}

// -------------------- Mappers (DRF -> App Types) --------------------

function trimTime(value?: string | null): string {
  if (!value) return '08:00';
  return value.length >= 5 ? value.slice(0, 5) : value;
}

export function mapDrfEntity(raw: DrfEntityConfig): EntityConfig {
  return {
    id: raw.id as EntityCode,
    sigle: raw.sigle,
    nomComplet: raw.nom_complet,
    systeme: raw.systeme,
    adresse: raw.adresse,
    telephone: raw.telephone,
    email: raw.email,
    doyen: raw.doyen,
    registraireEntite: raw.registraire_entite,
    propedeutiqueDuree: raw.propedeutique_duree,
    specialiteOptionsCount: raw.specialite_options_count,
    specialiteDuree: raw.specialite_duree,
    periodesDescription: raw.periodes_description,
    periodeRepriseDescription: raw.periode_reprise_description,
    seuilSucces: raw.seuil_succes,
    seuilRepriseMin: raw.seuil_reprise_min,
    seuilRepriseMax: raw.seuil_reprise_max,
    seuilEchec: raw.seuil_echec,
    noteEliminatoire: raw.note_eliminatoire,
    creditsRequisNiveau: raw.credits_requis_niveau,
    coursMinSpecialite: raw.cours_min_specialite,
    coursMaxSpecialite: raw.cours_max_specialite,
    coursReussisNiveau1: raw.cours_reussis_niveau_1,
    maxReprisesParCours: raw.max_reprises_par_cours,
    tauxReussiteApresRepriseMin: raw.taux_reussite_apres_reprise_min,
    creditsOptionnelsMaxParPeriode: raw.credits_optionnels_max_par_periode,
    formatCodeEtudiant: raw.format_code_etudiant,
    fraisScolariteAnnuelHTG: raw.frais_scolarite_annuel_htg,
    mentions: Array.isArray(raw.mentions) ? raw.mentions : [],
    couleurAccent: raw.couleur_accent,
    reglementResume: raw.reglement_resume,
    logoDataUrl: raw.logo_data_url || undefined,
    siteWeb: raw.site_web || undefined,
    deviseEntite: raw.devise_entite || undefined,
    boitePostale: raw.boite_postale || undefined,
    piedPageActes: raw.pied_page_actes || undefined,
    inscriptionAdmissionOuverte: raw.inscription_admission_ouverte ?? true,
    horairesAdmission:
      raw.horaires_admission && raw.horaires_admission.length > 0 ? raw.horaires_admission : ['AM', 'PM'],
    optionsAdmission: Array.isArray(raw.options_admission) ? raw.options_admission : [],
    quotaPlacesAdmission: Number(raw.quota_places_admission) || 60,
    seuilMinimalAdmission: Number(raw.seuil_minimal_admission) || 0,
    notePlancherEpreuveAdmission: Number(raw.note_plancher_epreuve_admission) || 0,
    quotasOptionsAdmission:
      raw.quotas_options_admission && typeof raw.quotas_options_admission === 'object'
        ? raw.quotas_options_admission
        : {},
  };
}

export function mapDrfPlatformConfig(raw: DrfPlatformConfig): PlatformConfig {
  return {
    nomApplication: raw.nom_application,
    sousTitrePlateforme: raw.sous_titre_plateforme,
    nomInstitution: raw.nom_institution,
    directionCentrale: raw.direction_centrale,
    republiqueIntitule: raw.republique_intitule,
    deviseNationale: raw.devise_nationale,
    logoPlateformeDataUrl: raw.logo_plateforme_data_url || undefined,
    couleurPrimaire: raw.couleur_primaire,
    portailAdmissionUrl: raw.portail_admission_url,
    emailSupportDReg: raw.email_support_dreg,
    telephoneSupportDReg: raw.telephone_support_dreg,
    adresseRecteur: raw.adresse_recteur,
    anneeAcademiqueActive: raw.annee_academique_active,
    formatMatriculeGlobal: raw.format_matricule_global,
    prefixeActesOfficiels: raw.prefixe_actes_officiels,
    validationDossierNote3Obligatoire: raw.validation_dossier_note3_obligatoire,
    controlePaiementNote5Obligatoire: raw.controle_paiement_note5_obligatoire,
    verrouillagePublicationNotesParDoyen: raw.verrouillage_publication_notes_par_doyen,
    exigerMotifModificationNote: raw.exiger_motif_modification_note,
    exiger2FAPourPersonnel: raw.exiger_2fa_pour_personnel,
    exigerChangementMdpPremiereConnexion: raw.exiger_changement_mdp_premiere_connexion,
    dureeExpirationSessionMin: raw.duree_expiration_session_min,
    tailleMaxImportMo: raw.taille_max_import_mo,
    modeMaintenance: raw.mode_maintenance,
    messageMaintenance: raw.message_maintenance,
    banniereGlobaleActive: raw.banniere_globale_active,
    banniereGlobaleTexte: raw.banniere_globale_texte,
  };
}

export function mapDrfProgram(raw: DrfProgram): Program {
  return {
    id: raw.id,
    entityId: raw.entity as EntityCode,
    departement: raw.departement,
    code: raw.code,
    nom: raw.nom,
    type: raw.type,
    niveau: raw.niveau,
    dureeAnnees: raw.duree_annees,
    creditsTotalRequis: raw.credits_total_requis,
    actif: raw.actif,
  };
}

export function mapDrfProfessor(raw: DrfProfessor): Professor {
  return {
    id: raw.id,
    entityId: raw.entity as EntityCode,
    matricule: raw.matricule,
    nom: raw.nom,
    prenom: raw.prenom,
    sexe: raw.sexe,
    grade: raw.grade,
    specialite: raw.specialite,
    email: raw.email,
    telephone: raw.telephone,
    statut: raw.statut,
  };
}

export function mapDrfPeriod(raw: DrfAcademicPeriod): AcademicPeriod {
  return {
    id: raw.id,
    entityId: raw.entity as EntityCode,
    anneeAcademique: raw.annee_academique,
    code: raw.code,
    nom: raw.nom,
    type: raw.type,
    dateDebut: raw.date_debut,
    dateFin: raw.date_fin,
    inscriptionOuverte: raw.inscription_ouverte,
    modificationChoixOuverte: raw.modification_choix_ouverte,
    notesPubliees: raw.notes_publiees,
    statut: raw.statut,
  };
}

export function mapDrfCourse(raw: DrfCourse): Course {
  return {
    id: raw.id,
    entityId: raw.entity as EntityCode,
    programId: raw.program,
    code: raw.code,
    titre: raw.titre,
    type: raw.type,
    credits: raw.credits,
    coefficient: raw.coefficient,
    niveau: raw.niveau,
    periodeType: raw.periode_type,
    prerequisCodes: Array.isArray(raw.prerequis_codes) ? raw.prerequis_codes : [],
    professeurId: raw.professeur || '',
    heuresTotal: raw.heures_total,
    actif: raw.actif,
  };
}

export function mapDrfExam(raw: DrfExamSchedule): ExamSchedule {
  return {
    id: raw.id,
    entityId: raw.entity as EntityCode,
    programId: raw.program,
    courseId: raw.course,
    periodId: raw.period,
    typeSession: raw.type_session,
    dateExamen: raw.date_examen,
    heureDebut: trimTime(raw.heure_debut),
    heureFin: trimTime(raw.heure_fin),
    salle: raw.salle,
    surveillant: raw.surveillant,
  };
}

export function mapDrfTimetable(raw: DrfTimetable): RoomTimetableEntry {
  return {
    id: raw.id,
    entityId: raw.entity as EntityCode,
    programId: raw.program,
    courseId: raw.course,
    jour: raw.jour,
    heureDebut: trimTime(raw.heure_debut),
    heureFin: trimTime(raw.heure_fin),
    salle: raw.salle,
    capacite: raw.capacite,
  };
}

export function mapDrfStudent(raw: DrfStudent): Student {
  return {
    id: raw.id,
    codeEtudiant: raw.code_etudiant,
    nif: raw.nif || '',
    cin: raw.cin || '',
    nom: raw.nom,
    prenom: raw.prenom,
    sexe: raw.sexe,
    dateNaissance: raw.date_naissance,
    lieuNaissance: raw.lieu_naissance,
    email: raw.email,
    telephone: raw.telephone,
    adresse: raw.adresse,
    entityId: raw.entity as EntityCode,
    programId: raw.program,
    niveauActuel: raw.niveau_actuel,
    promotion: raw.promotion,
    statut: raw.statut,
    fraisAcquittes: raw.frais_acquittes,
    conditionsPassageRemplies: raw.conditions_passage_remplies,
    verificationDossierEffectuee: raw.verification_dossier_effectuee,
    sourceAdmission: raw.source_admission,
    campagneAdmission: raw.campagne_admission || undefined,
    avatarCouleur: raw.avatar_couleur,
    dateEntree: raw.date_entree,
    casLimiteTag: raw.cas_limite_tag || undefined,
  };
}

export function mapDrfEnrollment(raw: DrfEnrollment): Enrollment {
  return {
    id: raw.id,
    studentId: raw.student,
    entityId: raw.entity as EntityCode,
    programId: raw.program,
    periodId: raw.period,
    dateInscription: raw.date_inscription,
    coursObligatoiresIds: Array.isArray(raw.cours_obligatoires_ids) ? raw.cours_obligatoires_ids : [],
    coursOptionnelsIds: Array.isArray(raw.cours_optionnels_ids) ? raw.cours_optionnels_ids : [],
    creditsInscrits: raw.credits_inscrits,
    statut: raw.statut,
    numeroFiche: raw.numero_fiche,
  };
}

export function mapDrfMovement(raw: DrfMovement): AcademicMovement {
  return {
    id: raw.id,
    studentId: raw.student,
    entityId: raw.entity as EntityCode,
    type: raw.type,
    dateDemande: raw.date_demande,
    motif: raw.motif,
    entiteCible: (raw.entite_cible as EntityCode) || undefined,
    creditsEquivalents: raw.credits_equivalents ?? undefined,
    statut: raw.statut,
    traitePar: raw.traite_par || '',
  };
}

export function mapDrfAdmissionImport(raw: DrfAdmissionImport): AdmissionImportRecord {
  return {
    id: raw.id,
    referenceAdmission: raw.reference_admission,
    nom: raw.nom,
    prenom: raw.prenom,
    sexe: raw.sexe,
    dateNaissance: raw.date_naissance,
    lieuNaissance: raw.lieu_naissance,
    nif: raw.nif || '',
    cin: raw.cin || '',
    entityId: raw.entity as EntityCode,
    programId: raw.program,
    fraisAdmissionPayes: raw.frais_admission_payes,
    dateImport: raw.date_import,
    statutImport: raw.statut_import,
  };
}

export function mapDrfGrade(raw: DrfGradeRecord): GradeRecord {
  return {
    id: raw.id,
    studentId: raw.student,
    courseId: raw.course,
    entityId: raw.entity as EntityCode,
    programId: raw.program,
    periodId: raw.period,
    noteIntra: raw.note_intra,
    noteFinal: raw.note_final,
    noteReprise: raw.note_reprise ?? null,
    moyenneCours: raw.moyenne_cours,
    tentatives: raw.tentatives,
    statutPublication: raw.statut_publication,
    dateSaisie: raw.date_saisie,
    saisiPar: raw.saisi_par,
    noteReportee: Boolean(raw.note_reportee),
    reporteDepuisCode: raw.reporte_depuis_code || undefined,
    reporteDepuisCampagne: raw.reporte_depuis_campagne || undefined,
    historiqueModifications: (raw.historique_modifications || []).map<GradeAuditEntry>((h) => ({
      id: h.id,
      date: h.date,
      auteur: h.auteur,
      role: h.role,
      ancienneNote: h.ancienne_note,
      nouvelleNote: h.nouvelle_note,
      motif: h.motif,
    })),
  };
}

export function mapDrfThesis(raw: DrfThesisDefense): ThesisDefense {
  return {
    id: raw.id,
    studentId: raw.student,
    entityId: raw.entity as EntityCode,
    programId: raw.program,
    periodId: raw.period,
    titreMemoire: raw.titre_memoire,
    encadreurId: raw.encadreur || '',
    presidentJury: raw.president_jury,
    lecteurCritique: raw.lecteur_critique,
    dateSoutenance: raw.date_soutenance,
    salle: raw.salle,
    noteSoutenance: raw.note_soutenance,
    mention: raw.mention,
    numeroPV: raw.numero_pv,
    statut: raw.statut,
  };
}

export function mapDrfAcademicAct(raw: DrfAcademicAct): AcademicAct {
  return {
    id: raw.id,
    numeroSerie: raw.numero_serie,
    codeVerificationQR: raw.code_verification_qr,
    type: raw.type,
    studentId: raw.student,
    entityId: raw.entity as EntityCode,
    programId: raw.program,
    periodId: raw.period,
    dateEmission: raw.date_emission,
    emisPar: raw.emis_par,
    signataire: raw.signataire,
    mention: raw.mention || undefined,
    moyenneGenerale: raw.moyenne_generale ?? undefined,
    statut: raw.statut,
  };
}

export function mapDrfPayment(raw: DrfPaymentRecord): PaymentRecord {
  return {
    id: raw.id,
    studentId: raw.student,
    entityId: raw.entity as EntityCode,
    periodId: raw.period,
    montantHTG: raw.montant_htg,
    modePaiement: raw.mode_paiement,
    referenceBordereau: raw.reference_bordereau,
    datePaiement: raw.date_paiement,
    statut: raw.statut,
    validePar: raw.valide_par || undefined,
    dateValidation: raw.date_validation || undefined,
  };
}

function mapDrfAttachment(raw: DrfAttachment): AssignmentFileAttachment {
  return {
    id: raw.id,
    nom: raw.nom,
    tailleOctets: raw.taille_octets,
    typeMime: raw.type_mime,
    dataUrl: raw.data_url || undefined,
    lienExterne: raw.lien_externe || raw.fichier_url || undefined,
    ajouteLe: raw.ajoute_le,
  };
}

function mapDrfAssignmentComment(raw: DrfAssignmentComment): AssignmentComment {
  return {
    id: raw.id,
    assignmentId: raw.assignment,
    studentId: raw.student || undefined,
    scope: raw.scope,
    auteurId: raw.auteur_id,
    auteurNom: raw.auteur_nom,
    auteurRole: raw.auteur_role,
    contenu: raw.contenu,
    horodatage: raw.horodatage,
  };
}

export function mapDrfAssignment(raw: DrfAssignment): Assignment {
  return {
    id: raw.id,
    entityId: raw.entity as EntityCode,
    programId: raw.program,
    courseId: raw.course,
    periodId: raw.period,
    professeurId: raw.professeur,
    titre: raw.titre,
    theme: raw.theme || undefined,
    typeTravail: raw.type_travail || 'DEVOIR',
    description: raw.description,
    consignes: raw.consignes,
    datePublication: raw.date_publication,
    dateLimite: raw.date_limite,
    heureLimite: raw.heure_limite || '23:59',
    baremeMax: raw.bareme_max,
    statut: raw.statut,
    autoriserRemiseTardive: raw.autoriser_remise_tardive ?? true,
    ressourceNom: raw.ressource_nom || undefined,
    attachments: (raw.attachments || []).map(mapDrfAttachment),
    rubric: (raw.rubric || []).map((r) => ({
      id: r.id,
      titre: r.titre,
      description: r.description || undefined,
      pointsMax: r.points_max,
    })),
    classComments: (raw.class_comments || []).map(mapDrfAssignmentComment),
  };
}

export function mapDrfSubmission(raw: DrfAssignmentSubmission): AssignmentSubmission {
  return {
    id: raw.id,
    assignmentId: raw.assignment,
    studentId: raw.student,
    entityId: raw.entity as EntityCode,
    contenuReponse: raw.contenu_reponse,
    fichierNom: raw.fichier_nom || undefined,
    files: (raw.files || []).map(mapDrfAttachment),
    dateRemise: raw.date_remise || '',
    enRetard: Boolean(raw.en_retard),
    note: raw.note ?? null,
    rubricScores: raw.rubric_scores || undefined,
    commentaireProf: raw.commentaire_prof || undefined,
    statut: raw.statut,
    corrigePar: raw.corrige_par || undefined,
    dateCorrection: raw.date_correction || undefined,
    renduLe: raw.rendu_le || undefined,
    privateComments: (raw.private_comments || []).map(mapDrfAssignmentComment),
  };
}

export function mapDrfLibraryResource(raw: DrfLibraryResource): LibraryResource {
  return {
    id: raw.id,
    entityId: raw.entity as EntityCode,
    courseId: raw.course || undefined,
    type: raw.type,
    titre: raw.titre,
    auteur: raw.auteur,
    isbnOuCode: raw.isbn_ou_code,
    annee: raw.annee,
    departement: raw.departement,
    resume: raw.resume,
    exemplairesTotal: raw.exemplaires_total,
    exemplairesDisponibles: raw.exemplaires_disponibles,
    emplacement: raw.emplacement,
    lienNumerique: raw.lien_numerique || undefined,
  };
}

export function mapDrfBookLoan(raw: DrfBookLoan): BookLoan {
  return {
    id: raw.id,
    resourceId: raw.resource,
    studentId: raw.student,
    entityId: raw.entity as EntityCode,
    dateEmprunt: raw.date_emprunt,
    dateRetourPrevue: raw.date_retour_prevue,
    dateRetourEffectif: raw.date_retour_effectif || undefined,
    statut: raw.statut,
  };
}

export function mapDrfArticle(raw: DrfAcademicArticle): AcademicArticle {
  return {
    id: raw.id,
    entityId: raw.entity as EntityCode,
    titre: raw.titre,
    categorie: raw.categorie,
    resume: raw.resume,
    contenu: raw.contenu,
    auteurId: raw.auteur_id,
    auteurNom: raw.auteur_nom,
    datePublication: raw.date_publication,
    statut: raw.statut,
    vues: raw.vues,
  };
}

export function mapDrfArticleComment(raw: DrfArticleComment): ArticleComment {
  return {
    id: raw.id,
    articleId: raw.article,
    auteurId: raw.auteur_id,
    auteurNom: raw.auteur_nom,
    auteurRole: raw.auteur_role,
    contenu: raw.contenu,
    dateCreation: raw.date_creation,
  };
}

export function mapDrfAuditLog(raw: DrfAuditLog): AuditLog {
  return {
    id: raw.id,
    horodatage: raw.horodatage,
    utilisateur: raw.utilisateur,
    role: raw.role,
    entityId: raw.entity_id as ScopeEntity,
    module: raw.module,
    action: raw.action,
    cible: raw.cible,
    avant: raw.avant || undefined,
    apres: raw.apres || undefined,
    niveau: raw.niveau,
  };
}

export function mapDrfAnnouncement(raw: DrfAnnouncement): Announcement {
  return {
    id: raw.id,
    titre: raw.titre,
    contenu: raw.contenu,
    entityId: raw.entity_id as ScopeEntity,
    destinataires: raw.destinataires,
    datePublication: raw.date_publication,
    auteur: raw.auteur,
    priorite: raw.priorite,
  };
}

export function mapDrfNotification(raw: DrfNotification): AppNotification {
  return {
    id: raw.id,
    titre: raw.titre,
    message: raw.message,
    date: raw.date,
    lue: raw.lue,
    entityId: raw.entity_id as ScopeEntity,
    moduleCible: (raw.module_cible as ModuleId) || undefined,
    type: raw.type,
  };
}

export function mapDrfUser(raw: DrfUserAccount): UserAccount {
  return {
    id: raw.id,
    nomComplet: raw.nom_complet,
    prenom: raw.first_name || undefined,
    nom: raw.last_name || undefined,
    email: raw.email,
    role: raw.role,
    entityId: raw.entity_id as ScopeEntity,
    admittedEntities: Array.isArray(raw.admitted_entities) ? (raw.admitted_entities as EntityCode[]) : undefined,
    linkedStudentId: raw.linked_student_id || undefined,
    linkedProfessorId: raw.linked_professor_id || undefined,
    actif: raw.actif,
    emailVerifie: raw.email_verifie ?? true,
    doubleFacteurActive: raw.double_facteur_active,
    dernierAcces: raw.dernier_acces || '',
    photoDataUrl: raw.photo_data_url || undefined,
    telephone: raw.telephone || undefined,
    titrePoste: raw.titre_poste || undefined,
    departement: raw.departement || undefined,
    bio: raw.bio || undefined,
    doitChangerMotDePasse: Boolean(raw.doit_changer_mot_de_passe),
    roleEditorial: raw.role_editorial || 'LECTEUR',
    pinCode: raw.pin_code || undefined,
  };
}

// -------------------- Full Hydration Snapshot --------------------

export interface FullGp7BackendSnapshot {
  entities: EntityConfig[];
  platformConfig: PlatformConfig | null;
  users: UserAccount[];
  rolePermissions: Partial<RolePermissionsMap>;
  programs: Program[];
  professors: Professor[];
  periods: AcademicPeriod[];
  courses: Course[];
  exams: ExamSchedule[];
  timetables: RoomTimetableEntry[];
  students: Student[];
  enrollments: Enrollment[];
  movements: AcademicMovement[];
  admissions: AdmissionImportRecord[];
  grades: GradeRecord[];
  theses: ThesisDefense[];
  acts: AcademicAct[];
  payments: PaymentRecord[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  library: LibraryResource[];
  loans: BookLoan[];
  articles: AcademicArticle[];
  articleComments: ArticleComment[];
  auditLogs: AuditLog[];
  announcements: Announcement[];
  notifications: AppNotification[];
}

export async function fetchFullGp7BackendState(): Promise<FullGp7BackendSnapshot> {
  const safeList = <T,>(path: string) => fetchAllPages<T>(path).catch(() => [] as T[]);

  const [
    entitiesRaw,
    platformRaw,
    usersRaw,
    permsRaw,
    programsRaw,
    professorsRaw,
    periodsRaw,
    coursesRaw,
    examsRaw,
    timetablesRaw,
    studentsRaw,
    enrollmentsRaw,
    movementsRaw,
    admissionsRaw,
    gradesRaw,
    thesesRaw,
    actsRaw,
    paymentsRaw,
    assignmentsRaw,
    submissionsRaw,
    libraryRaw,
    loansRaw,
    articlesRaw,
    articleCommentsRaw,
    auditRaw,
    announcementsRaw,
    notificationsRaw,
  ] = await Promise.all([
    safeList<DrfEntityConfig>('/api/entites/'),
    apiRequest<DrfPlatformConfig>('/api/entites/platform/').catch(() => null),
    safeList<DrfUserAccount>('/api/auth/users/'),
    safeList<DrfRolePermission>('/api/auth/permissions/'),
    safeList<DrfProgram>('/api/cours/programs/'),
    safeList<DrfProfessor>('/api/cours/professors/'),
    safeList<DrfAcademicPeriod>('/api/cours/periods/'),
    safeList<DrfCourse>('/api/cours/courses/'),
    safeList<DrfExamSchedule>('/api/cours/exams/'),
    safeList<DrfTimetable>('/api/cours/timetables/'),
    safeList<DrfStudent>('/api/etudiants/students/'),
    safeList<DrfEnrollment>('/api/etudiants/enrollments/'),
    safeList<DrfMovement>('/api/etudiants/movements/'),
    safeList<DrfAdmissionImport>('/api/etudiants/admissions/'),
    safeList<DrfGradeRecord>('/api/notes/records/'),
    safeList<DrfThesisDefense>('/api/notes/theses/'),
    safeList<DrfAcademicAct>('/api/actes/registre/'),
    safeList<DrfPaymentRecord>('/api/actes/paiements/'),
    safeList<DrfAssignment>('/api/devoirs/travaux/'),
    safeList<DrfAssignmentSubmission>('/api/devoirs/remises/'),
    safeList<DrfLibraryResource>('/api/portail/bibliotheque/'),
    safeList<DrfBookLoan>('/api/portail/emprunts/'),
    safeList<DrfAcademicArticle>('/api/portail/articles/'),
    safeList<DrfArticleComment>('/api/portail/commentaires/'),
    safeList<DrfAuditLog>('/api/portail/audit/'),
    safeList<DrfAnnouncement>('/api/portail/annonces/'),
    safeList<DrfNotification>('/api/portail/notifications/'),
  ]);

  const rolePermissions: Partial<RolePermissionsMap> = {};
  permsRaw.forEach((p) => {
    if (p.role && Array.isArray(p.modules)) {
      rolePermissions[p.role] = p.modules;
    }
  });

  return {
    entities: entitiesRaw.map(mapDrfEntity),
    platformConfig: platformRaw ? mapDrfPlatformConfig(platformRaw) : null,
    users: usersRaw.map(mapDrfUser),
    rolePermissions,
    programs: programsRaw.map(mapDrfProgram),
    professors: professorsRaw.map(mapDrfProfessor),
    periods: periodsRaw.map(mapDrfPeriod),
    courses: coursesRaw.map(mapDrfCourse),
    exams: examsRaw.map(mapDrfExam),
    timetables: timetablesRaw.map(mapDrfTimetable),
    students: studentsRaw.map(mapDrfStudent),
    enrollments: enrollmentsRaw.map(mapDrfEnrollment),
    movements: movementsRaw.map(mapDrfMovement),
    admissions: admissionsRaw.map(mapDrfAdmissionImport),
    grades: gradesRaw.map(mapDrfGrade),
    theses: thesesRaw.map(mapDrfThesis),
    acts: actsRaw.map(mapDrfAcademicAct),
    payments: paymentsRaw.map(mapDrfPayment),
    assignments: assignmentsRaw.map(mapDrfAssignment),
    submissions: submissionsRaw.map(mapDrfSubmission),
    library: libraryRaw.map(mapDrfLibraryResource),
    loans: loansRaw.map(mapDrfBookLoan),
    articles: articlesRaw.map(mapDrfArticle),
    articleComments: articleCommentsRaw.map(mapDrfArticleComment),
    auditLogs: auditRaw.map(mapDrfAuditLog),
    announcements: announcementsRaw.map(mapDrfAnnouncement),
    notifications: notificationsRaw.map(mapDrfNotification),
  };
}

// -------------------- Domain Mutation API Helpers --------------------

export async function updateCurrentProfileApi(patch: Partial<UserAccount>): Promise<UserAccount> {
  const payload: Record<string, unknown> = {};
  if (patch.nomComplet !== undefined) payload.nom_complet = patch.nomComplet;
  if (patch.prenom !== undefined) payload.first_name = patch.prenom;
  if (patch.nom !== undefined) payload.last_name = patch.nom;
  if (patch.telephone !== undefined) payload.telephone = patch.telephone;
  if (patch.titrePoste !== undefined) payload.titre_poste = patch.titrePoste;
  if (patch.departement !== undefined) payload.departement = patch.departement;
  if (patch.bio !== undefined) payload.bio = patch.bio;
  if (patch.photoDataUrl !== undefined) payload.photo_data_url = patch.photoDataUrl || null;
  if (patch.pinCode !== undefined) payload.pin_code = patch.pinCode;
  if (patch.doubleFacteurActive !== undefined) payload.double_facteur_active = patch.doubleFacteurActive;
  const updated = await apiRequest<DrfUserAccount>('/api/auth/me/', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return mapDrfUser(updated);
}

export async function deleteCurrentProfileApi(): Promise<void> {
  await apiRequest<void>('/api/auth/me/', { method: 'DELETE' });
}

export async function updateEntityConfigApi(entityId: EntityCode, patch: Partial<EntityConfig>): Promise<EntityConfig> {
  const payload: Record<string, unknown> = {};
  if (patch.sigle !== undefined) payload.sigle = patch.sigle;
  if (patch.nomComplet !== undefined) payload.nom_complet = patch.nomComplet;
  if (patch.adresse !== undefined) payload.adresse = patch.adresse;
  if (patch.telephone !== undefined) payload.telephone = patch.telephone;
  if (patch.email !== undefined) payload.email = patch.email;
  if (patch.doyen !== undefined) payload.doyen = patch.doyen;
  if (patch.registraireEntite !== undefined) payload.registraire_entite = patch.registraireEntite;
  if (patch.seuilSucces !== undefined) payload.seuil_succes = patch.seuilSucces;
  if (patch.seuilRepriseMin !== undefined) payload.seuil_reprise_min = patch.seuilRepriseMin;
  if (patch.seuilRepriseMax !== undefined) payload.seuil_reprise_max = patch.seuilRepriseMax;
  if (patch.seuilEchec !== undefined) payload.seuil_echec = patch.seuilEchec;
  if (patch.noteEliminatoire !== undefined) payload.note_eliminatoire = patch.noteEliminatoire;
  if (patch.creditsRequisNiveau !== undefined) payload.credits_requis_niveau = patch.creditsRequisNiveau;
  if (patch.maxReprisesParCours !== undefined) payload.max_reprises_par_cours = patch.maxReprisesParCours;
  if (patch.creditsOptionnelsMaxParPeriode !== undefined) {
    payload.credits_optionnels_max_par_periode = patch.creditsOptionnelsMaxParPeriode;
  }
  if (patch.fraisScolariteAnnuelHTG !== undefined) {
    payload.frais_scolarite_annuel_htg = patch.fraisScolariteAnnuelHTG;
  }
  if (patch.mentions !== undefined) payload.mentions = patch.mentions;
  if (patch.couleurAccent !== undefined) payload.couleur_accent = patch.couleurAccent;
  if (patch.reglementResume !== undefined) payload.reglement_resume = patch.reglementResume;
  if (patch.logoDataUrl !== undefined) payload.logo_data_url = patch.logoDataUrl || null;
  if (patch.siteWeb !== undefined) payload.site_web = patch.siteWeb || null;
  if (patch.deviseEntite !== undefined) payload.devise_entite = patch.deviseEntite || null;
  if (patch.boitePostale !== undefined) payload.boite_postale = patch.boitePostale || null;
  if (patch.piedPageActes !== undefined) payload.pied_page_actes = patch.piedPageActes || null;

  const updated = await apiRequest<DrfEntityConfig>(`/api/entites/${encodeURIComponent(entityId)}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return mapDrfEntity(updated);
}

export async function createEntityApi(input: {
  code: string;
  sigle: string;
  nomComplet: string;
  systeme: 'COHORTE' | 'CREDIT';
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
  programmeInitialNom: string;
  programmeInitialCode: string;
  couleurAccent: string;
  deviseEntite?: string;
}): Promise<EntityConfig> {
  const created = await apiRequest<DrfEntityConfig>('/api/entites/', {
    method: 'POST',
    body: JSON.stringify({
      code: input.code,
      sigle: input.sigle,
      nom_complet: input.nomComplet,
      systeme: input.systeme,
      adresse: input.adresse,
      telephone: input.telephone,
      email: input.email,
      doyen: input.doyen,
      registraire_entite: input.registraireEntite,
      seuil_succes: input.seuilSucces,
      seuil_reprise_min: input.seuilRepriseMin,
      note_eliminatoire: input.noteEliminatoire,
      credits_requis_niveau: input.creditsRequisNiveau,
      max_reprises_par_cours: input.maxReprisesParCours,
      frais_scolarite_annuel_htg: input.fraisScolariteAnnuelHTG,
      programme_initial_nom: input.programmeInitialNom,
      programme_initial_code: input.programmeInitialCode,
      couleur_accent: input.couleurAccent,
      devise_entite: input.deviseEntite || '',
    }),
  });
  return mapDrfEntity(created);
}

export async function updatePlatformConfigApi(patch: Partial<PlatformConfig>): Promise<PlatformConfig> {
  const payload: Record<string, unknown> = {};
  if (patch.nomApplication !== undefined) payload.nom_application = patch.nomApplication;
  if (patch.sousTitrePlateforme !== undefined) payload.sous_titre_plateforme = patch.sousTitrePlateforme;
  if (patch.nomInstitution !== undefined) payload.nom_institution = patch.nomInstitution;
  if (patch.directionCentrale !== undefined) payload.direction_centrale = patch.directionCentrale;
  if (patch.republiqueIntitule !== undefined) payload.republique_intitule = patch.republiqueIntitule;
  if (patch.deviseNationale !== undefined) payload.devise_nationale = patch.deviseNationale;
  if (patch.logoPlateformeDataUrl !== undefined) payload.logo_plateforme_data_url = patch.logoPlateformeDataUrl || null;
  if (patch.couleurPrimaire !== undefined) payload.couleur_primaire = patch.couleurPrimaire;
  if (patch.portailAdmissionUrl !== undefined) payload.portail_admission_url = patch.portailAdmissionUrl;
  if (patch.emailSupportDReg !== undefined) payload.email_support_dreg = patch.emailSupportDReg;
  if (patch.telephoneSupportDReg !== undefined) payload.telephone_support_dreg = patch.telephoneSupportDReg;
  if (patch.adresseRecteur !== undefined) payload.adresse_recteur = patch.adresseRecteur;
  if (patch.anneeAcademiqueActive !== undefined) payload.annee_academique_active = patch.anneeAcademiqueActive;
  if (patch.formatMatriculeGlobal !== undefined) payload.format_matricule_global = patch.formatMatriculeGlobal;
  if (patch.prefixeActesOfficiels !== undefined) payload.prefixe_actes_officiels = patch.prefixeActesOfficiels;
  if (patch.validationDossierNote3Obligatoire !== undefined) {
    payload.validation_dossier_note3_obligatoire = patch.validationDossierNote3Obligatoire;
  }
  if (patch.controlePaiementNote5Obligatoire !== undefined) {
    payload.controle_paiement_note5_obligatoire = patch.controlePaiementNote5Obligatoire;
  }
  if (patch.verrouillagePublicationNotesParDoyen !== undefined) {
    payload.verrouillage_publication_notes_par_doyen = patch.verrouillagePublicationNotesParDoyen;
  }
  if (patch.exigerMotifModificationNote !== undefined) {
    payload.exiger_motif_modification_note = patch.exigerMotifModificationNote;
  }
  if (patch.exiger2FAPourPersonnel !== undefined) payload.exiger_2fa_pour_personnel = patch.exiger2FAPourPersonnel;
  if (patch.exigerChangementMdpPremiereConnexion !== undefined) {
    payload.exiger_changement_mdp_premiere_connexion = patch.exigerChangementMdpPremiereConnexion;
  }
  if (patch.dureeExpirationSessionMin !== undefined) {
    payload.duree_expiration_session_min = patch.dureeExpirationSessionMin;
  }
  if (patch.tailleMaxImportMo !== undefined) payload.taille_max_import_mo = patch.tailleMaxImportMo;
  if (patch.modeMaintenance !== undefined) payload.mode_maintenance = patch.modeMaintenance;
  if (patch.messageMaintenance !== undefined) payload.message_maintenance = patch.messageMaintenance;
  if (patch.banniereGlobaleActive !== undefined) payload.banniere_globale_active = patch.banniereGlobaleActive;
  if (patch.banniereGlobaleTexte !== undefined) payload.banniere_globale_texte = patch.banniereGlobaleTexte;

  const updated = await apiRequest<DrfPlatformConfig>('/api/entites/platform/', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return mapDrfPlatformConfig(updated);
}

export async function resetPlatformConfigApi(): Promise<PlatformConfig> {
  const cfg = await apiRequest<DrfPlatformConfig>('/api/entites/platform/reset/', { method: 'POST' });
  return mapDrfPlatformConfig(cfg);
}

export async function updateRolePermissionsApi(role: UserRole, modules: ModuleId[]): Promise<ModuleId[]> {
  const res = await apiRequest<DrfRolePermission>(`/api/auth/permissions/${encodeURIComponent(role)}/`, {
    method: 'PUT',
    body: JSON.stringify({ role, modules }),
  });
  return res.modules;
}

export async function createUserAccountApi(input: Omit<UserAccount, 'id' | 'dernierAcces'> & { password?: string }): Promise<UserAccount> {
  const created = await apiRequest<DrfUserAccount>('/api/auth/users/', {
    method: 'POST',
    body: JSON.stringify({
      email: input.email,
      username: input.email,
      nom_complet: input.nomComplet,
      role: input.role,
      entity_id: input.entityId,
      linked_student_id: input.linkedStudentId || null,
      linked_professor_id: input.linkedProfessorId || null,
      actif: input.actif,
      double_facteur_active: input.doubleFacteurActive,
      telephone: input.telephone || '',
      titre_poste: input.titrePoste || '',
      departement: input.departement || '',
      bio: input.bio || '',
      doit_changer_mot_de_passe: input.doitChangerMotDePasse ?? true,
      role_editorial: input.roleEditorial || 'LECTEUR',
      ...(input.password || input.motDePassePerso ? { password: input.password || input.motDePassePerso } : {}),
    }),
  });
  return mapDrfUser(created);
}

export async function toggleUserActiveApi(userId: string): Promise<UserAccount> {
  const updated = await apiRequest<DrfUserAccount>(`/api/auth/users/${encodeURIComponent(userId)}/toggle_active/`, {
    method: 'POST',
  });
  return mapDrfUser(updated);
}

export async function toggleForcePasswordChangeApi(userId: string): Promise<UserAccount> {
  const updated = await apiRequest<DrfUserAccount>(
    `/api/auth/users/${encodeURIComponent(userId)}/toggle_force_password_change/`,
    { method: 'POST' }
  );
  return mapDrfUser(updated);
}

export async function updateUserEditorialRoleApi(userId: string, roleEditorial: EditorialRole): Promise<UserAccount> {
  const updated = await apiRequest<DrfUserAccount>(
    `/api/auth/users/${encodeURIComponent(userId)}/update_editorial_role/`,
    { method: 'POST', body: JSON.stringify({ role_editorial: roleEditorial }) }
  );
  return mapDrfUser(updated);
}

export async function createStudentApi(input: {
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
  campagneAdmission?: string;
  statut: StudentStatus;
  fraisAcquittes: boolean;
  conditionsPassageRemplies: boolean;
  verificationDossierEffectuee: boolean;
  sourceAdmission?: string;
  avatarCouleur?: string;
  dateEntree?: string;
}): Promise<Student> {
  const created = await apiRequest<DrfStudent>('/api/etudiants/students/', {
    method: 'POST',
    body: JSON.stringify({
      nif: input.nif,
      cin: input.cin,
      nom: input.nom,
      prenom: input.prenom,
      sexe: input.sexe,
      date_naissance: input.dateNaissance,
      lieu_naissance: input.lieuNaissance,
      email: input.email,
      telephone: input.telephone,
      adresse: input.adresse,
      entity: input.entityId,
      program: input.programId,
      niveau_actuel: input.niveauActuel,
      promotion: input.promotion,
      campagne_admission: input.campagneAdmission || '',
      statut: input.statut,
      frais_acquittes: input.fraisAcquittes,
      conditions_passage_remplies: input.conditionsPassageRemplies,
      verification_dossier_effectuee: input.verificationDossierEffectuee,
      source_admission: input.sourceAdmission || 'Saisie directe DReg',
      avatar_couleur: input.avatarCouleur || '#14307A',
      date_entree: input.dateEntree || new Date().toISOString().slice(0, 10),
    }),
  });
  return mapDrfStudent(created);
}

export async function verifyStudentDossierApi(studentId: string): Promise<Student> {
  const updated = await apiRequest<DrfStudent>(
    `/api/etudiants/students/${encodeURIComponent(studentId)}/verify_dossier/`,
    { method: 'POST', body: JSON.stringify({}) }
  );
  return mapDrfStudent(updated);
}

export async function updateStudentStatusApi(studentId: string, statut: StudentStatus, motif: string): Promise<Student> {
  const updated = await apiRequest<DrfStudent>(
    `/api/etudiants/students/${encodeURIComponent(studentId)}/update_status/`,
    { method: 'POST', body: JSON.stringify({ statut, motif }) }
  );
  return mapDrfStudent(updated);
}

export async function promoteBulkStudentsApi(studentIds: string[], targetLevel: string): Promise<{ promoted_count: number }> {
  return apiRequest<{ promoted_count: number }>('/api/etudiants/students/promote_bulk/', {
    method: 'POST',
    body: JSON.stringify({ student_ids: studentIds, target_level: targetLevel }),
  });
}

export async function bulkImportStudentsApi(rows: Array<Record<string, unknown>>): Promise<{
  added: number;
  skipped: number;
  created: Student[];
}> {
  const res = await apiRequest<{ added: number; skipped: number; created: DrfStudent[] }>(
    '/api/etudiants/students/bulk_import/',
    {
      method: 'POST',
      body: JSON.stringify({ rows }),
    }
  );
  return {
    added: res.added,
    skipped: res.skipped,
    created: (res.created || []).map(mapDrfStudent),
  };
}

export async function saveEnrollmentApi(
  studentId: string,
  periodId: string,
  obligatoiresIds: string[],
  optionnelsIds: string[],
  student: Student,
  totalCredits: number
): Promise<Enrollment> {
  const saved = await apiRequest<DrfEnrollment>('/api/etudiants/enrollments/', {
    method: 'POST',
    body: JSON.stringify({
      student: studentId,
      entity: student.entityId,
      program: student.programId,
      period: periodId,
      cours_obligatoires_ids: obligatoiresIds,
      cours_optionnels_ids: optionnelsIds,
      credits_inscrits: totalCredits,
    }),
  });
  return mapDrfEnrollment(saved);
}

export async function createMovementApi(input: Omit<AcademicMovement, 'id' | 'dateDemande' | 'statut' | 'traitePar'>): Promise<AcademicMovement> {
  const created = await apiRequest<DrfMovement>('/api/etudiants/movements/', {
    method: 'POST',
    body: JSON.stringify({
      student: input.studentId,
      entity: input.entityId,
      type: input.type,
      motif: input.motif,
      entite_cible: input.entiteCible || null,
      credits_equivalents: input.creditsEquivalents ?? null,
    }),
  });
  return mapDrfMovement(created);
}

export async function decideMovementApi(movementId: string, decision: 'APPROUVE' | 'REFUSE'): Promise<AcademicMovement> {
  const updated = await apiRequest<DrfMovement>(
    `/api/etudiants/movements/${encodeURIComponent(movementId)}/decide/`,
    { method: 'POST', body: JSON.stringify({ statut: decision }) }
  );
  return mapDrfMovement(updated);
}

export async function immatriculateAdmissionImportApi(admissionImportId: string): Promise<{
  student: Student;
  admission: AdmissionImportRecord;
}> {
  const res = await apiRequest<{ student: DrfStudent; admission: DrfAdmissionImport }>(
    `/api/etudiants/admissions/${encodeURIComponent(admissionImportId)}/immatriculate/`,
    { method: 'POST', body: JSON.stringify({}) }
  );
  return {
    student: mapDrfStudent(res.student),
    admission: mapDrfAdmissionImport(res.admission),
  };
}

export async function createProgramApi(program: Omit<Program, 'id'>): Promise<Program> {
  const created = await apiRequest<DrfProgram>('/api/cours/programs/', {
    method: 'POST',
    body: JSON.stringify({
      entity: program.entityId,
      departement: program.departement,
      code: program.code,
      nom: program.nom,
      type: program.type,
      niveau: program.niveau,
      duree_annees: program.dureeAnnees,
      credits_total_requis: program.creditsTotalRequis,
      actif: program.actif,
    }),
  });
  return mapDrfProgram(created);
}

export async function createCourseApi(course: Omit<Course, 'id'>): Promise<Course> {
  const created = await apiRequest<DrfCourse>('/api/cours/courses/', {
    method: 'POST',
    body: JSON.stringify({
      entity: course.entityId,
      program: course.programId,
      code: course.code,
      titre: course.titre,
      type: course.type,
      credits: course.credits,
      coefficient: course.coefficient,
      niveau: course.niveau,
      periode_type: course.periodeType,
      prerequis_codes: course.prerequisCodes,
      professeur: course.professeurId || null,
      heures_total: course.heuresTotal,
      actif: course.actif,
    }),
  });
  return mapDrfCourse(created);
}

export async function bulkImportCoursesApi(rows: Array<Record<string, unknown>>): Promise<{
  added: number;
  skipped: number;
  created: Course[];
}> {
  const res = await apiRequest<{ added: number; skipped: number; created: DrfCourse[] }>(
    '/api/cours/courses/bulk_import/',
    { method: 'POST', body: JSON.stringify({ rows }) }
  );
  return {
    added: res.added,
    skipped: res.skipped,
    created: (res.created || []).map(mapDrfCourse),
  };
}

export async function assignProfessorCourseApi(courseId: string, professorId: string): Promise<Course> {
  const updated = await apiRequest<DrfCourse>(
    `/api/cours/courses/${encodeURIComponent(courseId)}/assign_professor/`,
    { method: 'POST', body: JSON.stringify({ professeur: professorId }) }
  );
  return mapDrfCourse(updated);
}

export async function createProfessorApi(input: Omit<Professor, 'id'>): Promise<Professor> {
  const created = await apiRequest<DrfProfessor>('/api/cours/professors/', {
    method: 'POST',
    body: JSON.stringify({
      entity: input.entityId,
      matricule: input.matricule,
      nom: input.nom,
      prenom: input.prenom,
      sexe: input.sexe,
      grade: input.grade,
      specialite: input.specialite,
      email: input.email,
      telephone: input.telephone,
      statut: input.statut,
    }),
  });
  return mapDrfProfessor(created);
}

export async function createPeriodApi(input: Omit<AcademicPeriod, 'id'>): Promise<AcademicPeriod> {
  const created = await apiRequest<DrfAcademicPeriod>('/api/cours/periods/', {
    method: 'POST',
    body: JSON.stringify({
      entity: input.entityId,
      annee_academique: input.anneeAcademique,
      code: input.code,
      nom: input.nom,
      type: input.type,
      date_debut: input.dateDebut,
      date_fin: input.dateFin,
      inscription_ouverte: input.inscriptionOuverte,
      modification_choix_ouverte: input.modificationChoixOuverte,
      notes_publiees: input.notesPubliees,
      statut: input.statut,
    }),
  });
  return mapDrfPeriod(created);
}

export async function updatePeriodApi(periodId: string, patch: Partial<AcademicPeriod>): Promise<AcademicPeriod> {
  const payload: Record<string, unknown> = {};
  if (patch.inscriptionOuverte !== undefined) payload.inscription_ouverte = patch.inscriptionOuverte;
  if (patch.modificationChoixOuverte !== undefined) {
    payload.modification_choix_ouverte = patch.modificationChoixOuverte;
  }
  if (patch.notesPubliees !== undefined) payload.notes_publiees = patch.notesPubliees;
  if (patch.statut !== undefined) payload.statut = patch.statut;
  const updated = await apiRequest<DrfAcademicPeriod>(`/api/cours/periods/${encodeURIComponent(periodId)}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return mapDrfPeriod(updated);
}

export async function createExamScheduleApi(exam: Omit<ExamSchedule, 'id'>): Promise<ExamSchedule> {
  const created = await apiRequest<DrfExamSchedule>('/api/cours/exams/', {
    method: 'POST',
    body: JSON.stringify({
      entity: exam.entityId,
      program: exam.programId,
      course: exam.courseId,
      period: exam.periodId,
      type_session: exam.typeSession,
      date_examen: exam.dateExamen,
      heure_debut: exam.heureDebut,
      heure_fin: exam.heureFin,
      salle: exam.salle,
      surveillant: exam.surveillant,
    }),
  });
  return mapDrfExam(created);
}

export async function createTimetableEntryApi(entry: Omit<RoomTimetableEntry, 'id'>): Promise<RoomTimetableEntry> {
  const created = await apiRequest<DrfTimetable>('/api/cours/timetables/', {
    method: 'POST',
    body: JSON.stringify({
      entity: entry.entityId,
      program: entry.programId,
      course: entry.courseId,
      jour: entry.jour,
      heure_debut: entry.heureDebut,
      heure_fin: entry.heureFin,
      salle: entry.salle,
      capacite: entry.capacite,
    }),
  });
  return mapDrfTimetable(created);
}

export async function bulkImportTimetablesApi(rows: Array<Record<string, unknown>>): Promise<{
  added: number;
  skipped: number;
  created: RoomTimetableEntry[];
}> {
  const res = await apiRequest<{ added: number; skipped: number; created: DrfTimetable[] }>(
    '/api/cours/timetables/bulk_import/',
    { method: 'POST', body: JSON.stringify({ rows }) }
  );
  return {
    added: res.added,
    skipped: res.skipped,
    created: (res.created || []).map(mapDrfTimetable),
  };
}

export async function saveGradeRecordApi(input: {
  studentId: string;
  courseId: string;
  entityId: EntityCode;
  programId: string;
  periodId: string;
  noteIntra: number;
  noteFinal: number;
  noteReprise: number | null;
  motif: string;
  tentatives?: number;
  statutPublication?: GradeRecord['statutPublication'];
}): Promise<GradeRecord> {
  const saved = await apiRequest<DrfGradeRecord>('/api/notes/records/', {
    method: 'POST',
    body: JSON.stringify({
      student: input.studentId,
      course: input.courseId,
      entity: input.entityId,
      program: input.programId,
      period: input.periodId,
      note_intra: input.noteIntra,
      note_final: input.noteFinal,
      note_reprise: input.noteReprise,
      tentatives: input.tentatives ?? 1,
      statut_publication: input.statutPublication || 'BROUILLON',
      motif: input.motif,
    }),
  });
  return mapDrfGrade(saved);
}

export async function bulkImportGradesApi(
  rows: Array<{
    studentId: string;
    courseId: string;
    entityId: EntityCode;
    programId: string;
    periodId: string;
    noteIntra: number;
    noteFinal: number;
    motif?: string;
  }>
): Promise<{ added: number; skipped: number; records: GradeRecord[] }> {
  const res = await apiRequest<{ added: number; skipped: number; records: DrfGradeRecord[] }>(
    '/api/notes/records/bulk_import/',
    {
      method: 'POST',
      body: JSON.stringify({
        rows: rows.map((r) => ({
          student: r.studentId,
          course: r.courseId,
          entity: r.entityId,
          program: r.programId,
          period: r.periodId,
          note_intra: r.noteIntra,
          note_final: r.noteFinal,
          motif: r.motif || 'Importation Excel',
        })),
      }),
    }
  );
  return {
    added: res.added,
    skipped: res.skipped,
    records: (res.records || []).map(mapDrfGrade),
  };
}

export async function publishPeriodGradesApi(
  periodId: string,
  statut: 'BROUILLON' | 'VALIDE' | 'PUBLIE' = 'PUBLIE'
): Promise<{
  updated: number;
}> {
  return apiRequest<{ updated: number }>('/api/notes/records/publish_period/', {
    method: 'POST',
    body: JSON.stringify({ period_id: periodId, statut }),
  });
}

export async function createThesisDefenseApi(input: Omit<ThesisDefense, 'id'>): Promise<ThesisDefense> {
  const created = await apiRequest<DrfThesisDefense>('/api/notes/theses/', {
    method: 'POST',
    body: JSON.stringify({
      student: input.studentId,
      entity: input.entityId,
      program: input.programId,
      period: input.periodId,
      titre_memoire: input.titreMemoire,
      encadreur: input.encadreurId || null,
      president_jury: input.presidentJury,
      lecteur_critique: input.lecteurCritique,
      date_soutenance: input.dateSoutenance,
      salle: input.salle,
      note_soutenance: input.noteSoutenance,
      mention: input.mention,
      numero_pv: input.numeroPV,
      statut: input.statut,
    }),
  });
  return mapDrfThesis(created);
}

export async function issueAcademicActApi(
  student: Student,
  type: AcademicAct['type'],
  signataire: string,
  periodId: string,
  extra?: { moyenneGenerale?: number; mention?: string }
): Promise<AcademicAct> {
  const created = await apiRequest<DrfAcademicAct>('/api/actes/registre/', {
    method: 'POST',
    body: JSON.stringify({
      type,
      student: student.id,
      entity: student.entityId,
      program: student.programId,
      period: periodId,
      signataire,
      ...(extra?.moyenneGenerale !== undefined ? { moyenne_generale: extra.moyenneGenerale } : {}),
      ...(extra?.mention ? { mention: extra.mention } : {}),
    }),
  });
  return mapDrfAcademicAct(created);
}

export async function revokeAcademicActApi(actId: string, motif: string): Promise<AcademicAct> {
  const updated = await apiRequest<DrfAcademicAct>(`/api/actes/registre/${encodeURIComponent(actId)}/revoke/`, {
    method: 'POST',
    body: JSON.stringify({ motif }),
  });
  return mapDrfAcademicAct(updated);
}

export async function validateStudentPaymentApi(studentId: string, montantHTG?: number): Promise<PaymentRecord> {
  const payment = await apiRequest<DrfPaymentRecord>('/api/actes/paiements/validate_for_student/', {
    method: 'POST',
    body: JSON.stringify({
      student_id: studentId,
      ...(montantHTG !== undefined ? { montant_htg: montantHTG } : {}),
    }),
  });
  return mapDrfPayment(payment);
}

export async function processDigitalPaymentApi(
  studentId: string,
  modePaiement: 'MONCASH' | 'NATCASH',
  phone: string,
  montantHTG?: number
): Promise<PaymentRecord> {
  const payment = await apiRequest<DrfPaymentRecord>('/api/actes/paiements/digital_pay/', {
    method: 'POST',
    body: JSON.stringify({
      student_id: studentId,
      mode_paiement: modePaiement,
      phone,
      ...(montantHTG !== undefined ? { montant_htg: montantHTG } : {}),
    }),
  });
  return mapDrfPayment(payment);
}

export async function createAssignmentApi(input: {
  entityId: EntityCode;
  programId: string;
  courseId: string;
  periodId: string;
  professeurId: string;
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
  rubric?: Array<{ id?: string; titre: string; description?: string; pointsMax: number }>;
}): Promise<Assignment> {
  const created = await apiRequest<DrfAssignment>('/api/devoirs/travaux/', {
    method: 'POST',
    body: JSON.stringify({
      entity: input.entityId,
      program: input.programId,
      course: input.courseId,
      period: input.periodId,
      professeur: input.professeurId,
      titre: input.titre,
      theme: input.theme || '',
      type_travail: input.typeTravail || 'DEVOIR',
      description: input.description,
      consignes: input.consignes,
      date_limite: input.dateLimite,
      heure_limite: input.heureLimite || '23:59',
      bareme_max: input.baremeMax,
      autoriser_remise_tardive: input.autoriserRemiseTardive ?? true,
      ressource_nom: input.ressourceNom || '',
      attachments: (input.attachments || []).map((a) => ({
        nom: a.nom,
        taille_octets: a.tailleOctets,
        type_mime: a.typeMime,
        data_url: a.dataUrl || '',
        lien_externe: a.lienExterne || '',
      })),
      rubric: (input.rubric || []).map((r, idx) => ({
        titre: r.titre,
        description: r.description || '',
        points_max: r.pointsMax,
        ordre: idx,
      })),
    }),
  });
  return mapDrfAssignment(created);
}

export async function updateAssignmentApi(assignmentId: string, patch: Partial<Assignment>): Promise<Assignment> {
  const payload: Record<string, unknown> = {};
  if (patch.titre !== undefined) payload.titre = patch.titre;
  if (patch.theme !== undefined) payload.theme = patch.theme;
  if (patch.typeTravail !== undefined) payload.type_travail = patch.typeTravail;
  if (patch.description !== undefined) payload.description = patch.description;
  if (patch.consignes !== undefined) payload.consignes = patch.consignes;
  if (patch.dateLimite !== undefined) payload.date_limite = patch.dateLimite;
  if (patch.heureLimite !== undefined) payload.heure_limite = patch.heureLimite;
  if (patch.baremeMax !== undefined) payload.bareme_max = patch.baremeMax;
  if (patch.statut !== undefined) payload.statut = patch.statut;
  if (patch.autoriserRemiseTardive !== undefined) {
    payload.autoriser_remise_tardive = patch.autoriserRemiseTardive;
  }
  if (patch.ressourceNom !== undefined) {
    payload.ressource_nom = patch.ressourceNom;
  }
  if (patch.attachments !== undefined) {
    payload.attachments = patch.attachments.map((a) => ({
      nom: a.nom,
      taille_octets: a.tailleOctets,
      type_mime: a.typeMime,
      data_url: a.dataUrl || '',
      lien_externe: a.lienExterne || '',
    }));
  }
  if (patch.rubric !== undefined) {
    payload.rubric = patch.rubric.map((r, idx) => ({
      titre: r.titre,
      description: r.description || '',
      points_max: r.pointsMax,
      ordre: idx,
    }));
  }
  const updated = await apiRequest<DrfAssignment>(`/api/devoirs/travaux/${encodeURIComponent(assignmentId)}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return mapDrfAssignment(updated);
}

export async function toggleAssignmentStatusApi(assignmentId: string): Promise<Assignment> {
  const updated = await apiRequest<DrfAssignment>(
    `/api/devoirs/travaux/${encodeURIComponent(assignmentId)}/toggle_status/`,
    { method: 'POST', body: JSON.stringify({}) }
  );
  return mapDrfAssignment(updated);
}

export async function submitAssignmentApi(
  assignmentId: string,
  studentId: string,
  contenuReponse: string,
  fichierNom?: string,
  files?: AssignmentFileAttachment[]
): Promise<AssignmentSubmission> {
  const saved = await apiRequest<DrfAssignmentSubmission>('/api/devoirs/remises/submit/', {
    method: 'POST',
    body: JSON.stringify({
      assignment: assignmentId,
      student: studentId,
      contenu_reponse: contenuReponse,
      fichier_nom: fichierNom || '',
      files: (files || []).map((f) => ({
        nom: f.nom,
        taille_octets: f.tailleOctets,
        type_mime: f.typeMime,
        data_url: f.dataUrl || '',
        lien_externe: f.lienExterne || '',
      })),
    }),
  });
  return mapDrfSubmission(saved);
}

export async function unsubmitAssignmentApi(submissionId: string): Promise<AssignmentSubmission> {
  const updated = await apiRequest<DrfAssignmentSubmission>(
    `/api/devoirs/remises/${encodeURIComponent(submissionId)}/unsubmit/`,
    { method: 'POST', body: JSON.stringify({}) }
  );
  return mapDrfSubmission(updated);
}

export async function gradeAssignmentSubmissionApi(
  submissionId: string,
  note: number | null,
  commentaireProf: string,
  rubricScores?: Record<string, number>,
  rendreEtudiant = false
): Promise<AssignmentSubmission> {
  const updated = await apiRequest<DrfAssignmentSubmission>(
    `/api/devoirs/remises/${encodeURIComponent(submissionId)}/grade/`,
    {
      method: 'POST',
      body: JSON.stringify({
        note,
        commentaire_prof: commentaireProf,
        ...(rubricScores ? { rubric_scores: rubricScores } : {}),
        rendre_etudiant: rendreEtudiant,
      }),
    }
  );
  return mapDrfSubmission(updated);
}

export async function returnAssignmentGradesBulkApi(
  assignmentId: string,
  submissionIds?: string[]
): Promise<{ returned_count: number }> {
  return apiRequest<{ returned_count: number }>('/api/devoirs/remises/return_grades_bulk/', {
    method: 'POST',
    body: JSON.stringify({
      assignment_id: assignmentId,
      ...(submissionIds && submissionIds.length > 0 ? { submission_ids: submissionIds } : {}),
    }),
  });
}

export async function addAssignmentCommentApi(
  assignmentId: string,
  contenu: string,
  scope: 'CLASSE' | 'PRIVE',
  studentId?: string
): Promise<AssignmentComment> {
  if (scope === 'CLASSE') {
    const raw = await apiRequest<DrfAssignmentComment>(
      `/api/devoirs/travaux/${encodeURIComponent(assignmentId)}/class_comment/`,
      { method: 'POST', body: JSON.stringify({ contenu }) }
    );
    return mapDrfAssignmentComment(raw);
  }
  const raw = await apiRequest<DrfAssignmentComment>(
    `/api/devoirs/travaux/${encodeURIComponent(assignmentId)}/add_private_comment/`,
    { method: 'POST', body: JSON.stringify({ contenu, student_id: studentId }) }
  );
  return mapDrfAssignmentComment(raw);
}

export async function createLibraryResourceApi(
  input: Omit<LibraryResource, 'id' | 'exemplairesDisponibles'>
): Promise<LibraryResource> {
  const created = await apiRequest<DrfLibraryResource>('/api/portail/bibliotheque/', {
    method: 'POST',
    body: JSON.stringify({
      entity: input.entityId,
      course: input.courseId || null,
      type: input.type,
      titre: input.titre,
      auteur: input.auteur,
      isbn_ou_code: input.isbnOuCode,
      annee: input.annee,
      departement: input.departement,
      resume: input.resume,
      exemplaires_total: input.exemplairesTotal,
      exemplaires_disponibles: input.exemplairesTotal,
      emplacement: input.emplacement,
      lien_numerique: input.lienNumerique || '',
    }),
  });
  return mapDrfLibraryResource(created);
}

export async function borrowBookApi(resourceId: string, studentId: string, dateRetourPrevue: string): Promise<BookLoan> {
  const created = await apiRequest<DrfBookLoan>('/api/portail/emprunts/borrow/', {
    method: 'POST',
    body: JSON.stringify({
      resource: resourceId,
      student: studentId,
      date_retour_prevue: dateRetourPrevue,
    }),
  });
  return mapDrfBookLoan(created);
}

export async function returnBookLoanApi(loanId: string): Promise<BookLoan> {
  const updated = await apiRequest<DrfBookLoan>(`/api/portail/emprunts/${encodeURIComponent(loanId)}/return_loan/`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return mapDrfBookLoan(updated);
}

export async function createAcademicArticleApi(
  input: Omit<AcademicArticle, 'id' | 'datePublication' | 'vues' | 'auteurId' | 'auteurNom'>
): Promise<AcademicArticle> {
  const created = await apiRequest<DrfAcademicArticle>('/api/portail/articles/', {
    method: 'POST',
    body: JSON.stringify({
      entity: input.entityId,
      titre: input.titre,
      categorie: input.categorie,
      resume: input.resume,
      contenu: input.contenu,
      statut: input.statut,
    }),
  });
  return mapDrfArticle(created);
}

export async function toggleArticleStatusApi(articleId: string): Promise<AcademicArticle> {
  const updated = await apiRequest<DrfAcademicArticle>(
    `/api/portail/articles/${encodeURIComponent(articleId)}/toggle_status/`,
    { method: 'POST', body: JSON.stringify({}) }
  );
  return mapDrfArticle(updated);
}

export async function addArticleCommentApi(articleId: string, contenu: string): Promise<ArticleComment> {
  const created = await apiRequest<DrfArticleComment>('/api/portail/commentaires/', {
    method: 'POST',
    body: JSON.stringify({ article: articleId, contenu }),
  });
  return mapDrfArticleComment(created);
}

export async function incrementArticleViewApi(articleId: string): Promise<{ vues: number }> {
  return apiRequest<{ vues: number }>(`/api/portail/articles/${encodeURIComponent(articleId)}/increment_view/`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function publishAnnouncementApi(
  input: Omit<Announcement, 'id' | 'datePublication' | 'auteur'>
): Promise<Announcement> {
  const created = await apiRequest<DrfAnnouncement>('/api/portail/annonces/', {
    method: 'POST',
    body: JSON.stringify({
      titre: input.titre,
      contenu: input.contenu,
      entity_id: input.entityId,
      destinataires: input.destinataires,
      priorite: input.priorite,
    }),
  });
  return mapDrfAnnouncement(created);
}

export async function markNotificationReadApi(notifId: string): Promise<AppNotification> {
  const updated = await apiRequest<DrfNotification>(
    `/api/portail/notifications/${encodeURIComponent(notifId)}/mark_read/`,
    { method: 'POST', body: JSON.stringify({}) }
  );
  return mapDrfNotification(updated);
}

export async function markAllNotificationsReadApi(): Promise<{ marked_read: number }> {
  return apiRequest<{ marked_read: number }>('/api/portail/notifications/mark_all_read/', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}
