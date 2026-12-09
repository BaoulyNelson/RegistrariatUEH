// Utilitaires centralisés de contrôle de saisie, validation typée et isolation des données GP7 Web
import {
  Course,
  Enrollment,
  EntityConfig,
  GradeRecord,
  ScopeEntity,
  Student,
  StudentStatus,
  UserAccount,
  UserRole,
} from '../types/academic';

export function isValidPersonName(value: string, allowTitles = false): boolean {
  const trimmed = value.trim();
  if (trimmed.length < 2 || trimmed.length > 80) return false;
  if (/\d/.test(trimmed)) return false;
  const pattern = allowTitles
    ? /^[A-Za-zÀ-ÖØ-öø-ÿ'’\-\s.()]+$/
    : /^[A-Za-zÀ-ÖØ-öø-ÿ'’\-\s]+$/;
  if (!pattern.test(trimmed)) return false;
  const letterCount = (trimmed.match(/[A-Za-zÀ-ÖØ-öø-ÿ]/g) || []).length;
  return letterCount >= 2;
}

export function normalizeNifDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/**
 * Formate le NIF en temps réel (XXX-XXX-XXX-X) après chaque chiffre saisi,
 * tout en permettant de reculer facilement avec Retour arrière sur les tirets.
 */
export function formatHaitiNifLive(rawValue: string, prevValue = ''): string {
  const isDeleting = rawValue.length < prevValue.length;
  let digits = rawValue.replace(/\D/g, '').slice(0, 10);

  if (isDeleting && prevValue.endsWith('-') && rawValue === prevValue.slice(0, -1)) {
    digits = digits.slice(0, -1);
  }

  if (!digits) return '';
  if (digits.length < 3) return digits;
  if (digits.length === 3) return `${digits}-`;
  if (digits.length < 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  if (digits.length === 6) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-`;
  if (digits.length < 9) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 9) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 9)}-`;
  }
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 9)}-${digits.slice(9, 10)}`;
}

export function extractHaitiLocalDigits(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+509')) {
    return trimmed.replace(/^\+509\s*/, '').replace(/\D/g, '').slice(0, 8);
  }
  if (trimmed.startsWith('00509')) {
    return trimmed.replace(/^00509\s*/, '').replace(/\D/g, '').slice(0, 8);
  }
  const allDigits = trimmed.replace(/\D/g, '');
  if (allDigits.length > 8 && allDigits.startsWith('509')) {
    return allDigits.slice(3, 11);
  }
  return allDigits.slice(0, 8);
}

export function formatHaitiPhoneLocal(raw: string, prevLocal = ''): string {
  const isDeleting = raw.length < prevLocal.length;
  let digits = extractHaitiLocalDigits(raw);

  if (isDeleting && prevLocal.endsWith('-') && raw === prevLocal.slice(0, -1)) {
    digits = digits.slice(0, -1);
  }

  if (!digits) return '';
  if (digits.length < 4) return digits;
  if (digits.length === 4) return `${digits}-`;
  return `${digits.slice(0, 4)}-${digits.slice(4, 8)}`;
}

export function buildHaitiFullPhone(rawLocalOrFull: string): string {
  const digits = extractHaitiLocalDigits(rawLocalOrFull);
  if (!digits) return '';
  return digits.length > 4
    ? `+509 ${digits.slice(0, 4)}-${digits.slice(4, 8)}`
    : `+509 ${digits}`;
}

export function isValidHaitiNif(value: string): boolean {
  const trimmed = value.trim();
  if (!/^[\d-]+$/.test(trimmed)) return false;
  const digits = normalizeNifDigits(trimmed);
  if (digits.length !== 10) return false;
  if (trimmed.includes('-')) {
    return /^\d{3}-\d{3}-\d{3}-\d$/.test(trimmed);
  }
  return true;
}

export function formatHaitiNif(value: string): string {
  const digits = normalizeNifDigits(value);
  if (digits.length !== 10) return value.trim();
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 9)}-${digits.slice(9, 10)}`;
}

export function normalizeCinDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function isValidHaitiCin(value: string): boolean {
  const trimmed = value.trim();
  if (!/^[\d-]+$/.test(trimmed)) return false;
  const digits = normalizeCinDigits(trimmed);
  return digits.length >= 10 && digits.length <= 17;
}

export const CLOSED_STUDENT_STATUSES: ReadonlySet<StudentStatus> = new Set([
  'DOSSIER_FERME',
  'ABANDON',
  'DIPLOME',
]);

export const STUDENT_STATUS_SHORT_LABELS: Record<StudentStatus, string> = {
  EN_COURS: 'En cours',
  DOSSIER_OUVERT: 'Dossier ouvert',
  REPRISE: 'En reprise',
  ECHEC: 'Échec',
  DOSSIER_FERME: 'Dossier fermé',
  ABANDON: 'Abandon',
  CONGE: 'Congé académique',
  DIPLOME: 'Diplômé',
};

export function isStudentTrackActive(student: Pick<Student, 'statut'>): boolean {
  return !CLOSED_STUDENT_STATUSES.has(student.statut);
}

export interface CandidateIdentityMatchInput {
  nif?: string;
  cin?: string;
  ninu?: string;
  email?: string;
  linkedStudentIds?: string[];
  excludeStudentId?: string;
}

export interface CandidateTracksLookup {
  allTracks: Student[];
  activeTracks: Student[];
  closedTracks: Student[];
}

export function findStudentTracksForIdentity(
  students: Student[],
  identity: CandidateIdentityMatchInput
): CandidateTracksLookup {
  const nifDigits = normalizeNifDigits(identity.nif || '');
  const cinCandidates = new Set(
    [identity.cin, identity.ninu]
      .map((v) => normalizeCinDigits(v || ''))
      .filter(Boolean)
  );
  const emailNorm = (identity.email || '').trim().toLowerCase();
  const linkedIds = new Set((identity.linkedStudentIds || []).filter(Boolean));

  const allTracks = students.filter((s) => {
    if (identity.excludeStudentId && s.id === identity.excludeStudentId) {
      return false;
    }
    if (linkedIds.size > 0 && linkedIds.has(s.id)) return true;
    const sNif = normalizeNifDigits(s.nif || '');
    if (nifDigits && sNif && sNif === nifDigits) return true;
    const sCin = normalizeCinDigits(s.cin || '');
    if (sCin && cinCandidates.has(sCin)) return true;
    const sEmail = (s.email || '').trim().toLowerCase();
    if (emailNorm && sEmail && sEmail === emailNorm) return true;
    return false;
  });

  const activeTracks = allTracks.filter((s) => isStudentTrackActive(s));
  const closedTracks = allTracks.filter((s) => !isStudentTrackActive(s));
  return { allTracks, activeTracks, closedTracks };
}

export function formatStudentTracksSummary(tracks: Student[]): string {
  return tracks
    .map(
      (t) =>
        `${t.entityId} (${t.codeEtudiant} · ${STUDENT_STATUS_SHORT_LABELS[t.statut] || t.statut})`
    )
    .join(', ');
}

export function normalizeCampaignYear(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const spanMatch = trimmed.match(/(20\d{2})\s*[-/]\s*(20\d{2})/);
  if (spanMatch) {
    return `${spanMatch[1]}-${spanMatch[2]}`;
  }
  const yearMatch = trimmed.match(/\b(20\d{2})\b/);
  if (yearMatch) {
    const y = Number(yearMatch[1]);
    return `${y}-${y + 1}`;
  }
  return trimmed.toUpperCase();
}

export function resolveStudentCampaign(
  student: Pick<Student, 'campagneAdmission' | 'promotion' | 'codeEtudiant' | 'dateEntree'>
): string {
  if (student.campagneAdmission && student.campagneAdmission.trim()) {
    return normalizeCampaignYear(student.campagneAdmission);
  }
  const promoSpan = (student.promotion || '').match(/(20\d{2})\s*[-/]\s*(20\d{2})/);
  if (promoSpan) {
    return `${promoSpan[1]}-${promoSpan[2]}`;
  }
  const codeMatch = (student.codeEtudiant || '').match(/-(20\d{2})-/);
  if (codeMatch) {
    const y = Number(codeMatch[1]);
    return `${y}-${y + 1}`;
  }
  const promoYear = (student.promotion || '').match(/\b(20\d{2})\b/);
  if (promoYear) {
    const y = Number(promoYear[1]);
    return `${y}-${y + 1}`;
  }
  const entryYear = (student.dateEntree || '').match(/^(20\d{2})-/);
  if (entryYear) {
    const y = Number(entryYear[1]);
    return `${y}-${y + 1}`;
  }
  return '';
}

export interface CampaignAdmissionConflictInput extends CandidateIdentityMatchInput {
  targetEntityId?: string;
  targetCampaign?: string;
}

export interface CampaignAdmissionConflictResult extends CandidateTracksLookup {
  targetCampaign: string;
  sameEntityActiveTracks: Student[];
  sameCampaignOtherEntityActiveTracks: Student[];
  crossCampaignActiveTracks: Student[];
  blockingTracks: Student[];
}

export function findCampaignAdmissionConflicts(
  students: Student[],
  identity: CampaignAdmissionConflictInput
): CampaignAdmissionConflictResult {
  const { allTracks, activeTracks, closedTracks } = findStudentTracksForIdentity(students, identity);
  const targetCampaign = normalizeCampaignYear(identity.targetCampaign);
  const targetEntityId = (identity.targetEntityId || '').trim().toUpperCase();

  const sameEntityActiveTracks: Student[] = [];
  const sameCampaignOtherEntityActiveTracks: Student[] = [];
  const crossCampaignActiveTracks: Student[] = [];

  for (const track of activeTracks) {
    const trackEntity = (track.entityId || '').trim().toUpperCase();
    const trackCampaign = resolveStudentCampaign(track);
    if (targetEntityId && trackEntity === targetEntityId) {
      sameEntityActiveTracks.push(track);
    } else if (targetCampaign && trackCampaign === targetCampaign) {
      sameCampaignOtherEntityActiveTracks.push(track);
    } else {
      crossCampaignActiveTracks.push(track);
    }
  }

  const seenIds = new Set<string>();
  const blockingTracks: Student[] = [];
  for (const track of [...sameEntityActiveTracks, ...crossCampaignActiveTracks]) {
    if (!seenIds.has(track.id)) {
      seenIds.add(track.id);
      blockingTracks.push(track);
    }
  }

  return {
    allTracks,
    activeTracks,
    closedTracks,
    targetCampaign,
    sameEntityActiveTracks,
    sameCampaignOtherEntityActiveTracks,
    crossCampaignActiveTracks,
    blockingTracks,
  };
}

export function classifyNifIdentityGroups(students: Student[]): {
  duplicateNifs: Set<string>;
  multiEntitySameCampaignNifs: Set<string>;
} {
  const groups: Record<string, Student[]> = {};
  students.forEach((s) => {
    const key = normalizeNifDigits(s.nif) || s.nif.trim();
    if (!key) return;
    groups[key] = groups[key] || [];
    groups[key].push(s);
  });

  const duplicateNifs = new Set<string>();
  const multiEntitySameCampaignNifs = new Set<string>();

  Object.entries(groups).forEach(([nifKey, tracks]) => {
    if (tracks.length <= 1) return;
    const distinctEntities = new Set(tracks.map((t) => t.entityId));
    const hasSameEntityCollision = distinctEntities.size < tracks.length;
    const activeTracks = tracks.filter((t) => isStudentTrackActive(t));
    const activeCampaigns = new Set(
      activeTracks.map((t) => resolveStudentCampaign(t) || '__UNKNOWN__')
    );
    const hasCrossCampaignActiveCollision =
      activeTracks.length > 1 && activeCampaigns.size > 1;

    if (hasSameEntityCollision || hasCrossCampaignActiveCollision) {
      duplicateNifs.add(nifKey);
    } else {
      multiEntitySameCampaignNifs.add(nifKey);
    }
  });

  return { duplicateNifs, multiEntitySameCampaignNifs };
}

export function isValidBirthDate(isoDate: string): {
  ok: boolean;
  message?: string;
} {
  const trimmed = isoDate.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return {
      ok: false,
      message: 'La date de naissance doit être au format AAAA-MM-JJ.',
    };
  }
  const [yStr, mStr, dStr] = trimmed.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== y ||
    parsed.getUTCMonth() !== m - 1 ||
    parsed.getUTCDate() !== d
  ) {
    return { ok: false, message: 'Date de naissance calendaire invalide.' };
  }
  const now = new Date();
  if (parsed.getTime() > now.getTime()) {
    return {
      ok: false,
      message: 'La date de naissance ne peut pas être dans le futur.',
    };
  }
  const age = now.getUTCFullYear() - y;
  if (age < 15 || age > 95) {
    return {
      ok: false,
      message: 'L’âge de l’étudiant doit être compris entre 15 et 95 ans.',
    };
  }
  return { ok: true };
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!/^[\d+\-\s()]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, '');
  if (trimmed.startsWith('+509')) {
    return digits.length === 11;
  }
  return digits.length >= 8 && digits.length <= 15;
}

export function isValidUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidCourseCode(value: string): boolean {
  return /^[A-Za-z]{2,8}-?\d{2,4}[A-Za-z]?$/.test(value.trim());
}

export function isValidProgramCode(value: string): boolean {
  return /^[A-Za-z0-9-]{3,20}$/.test(value.trim());
}

export function isValidTimeHHMM(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value.trim());
}

export function parseStrictScore(raw: unknown): {
  ok: boolean;
  value?: number;
  message?: string;
} {
  if (raw === null || raw === undefined) {
    return { ok: false, message: 'Note manquante (0–100)' };
  }
  const str = String(raw).trim().replace(',', '.');
  if (!str) {
    return { ok: false, message: 'Note manquante (0–100)' };
  }
  const num = Number(str);
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return { ok: false, message: 'Note invalide (bornes strictes 0–100)' };
  }
  return { ok: true, value: Math.round(num * 100) / 100 };
}

export function validateEntityConfig(cfg: EntityConfig): string | null {
  if (!cfg.nomComplet.trim() || !cfg.sigle.trim()) {
    return 'Le nom complet et le sigle de l’entité sont obligatoires.';
  }
  if (!cfg.doyen.trim() || !cfg.registraireEntite.trim()) {
    return 'Les noms des signataires (Doyen et Registraire d’entité) sont requis.';
  }
  if (!isValidEmail(cfg.email)) {
    return 'Le courriel officiel du registrariat n’est pas valide.';
  }
  if (cfg.telephone.trim() && !isValidPhone(cfg.telephone)) {
    return 'Le numéro de téléphone officiel de l’entité est invalide.';
  }
  if (cfg.siteWeb?.trim() && !isValidUrl(cfg.siteWeb)) {
    return 'L’adresse du site web doit commencer par http:// ou https://.';
  }
  const {
    seuilSucces,
    seuilRepriseMin,
    noteEliminatoire,
    creditsRequisNiveau,
    creditsOptionnelsMaxParPeriode,
    maxReprisesParCours,
    fraisScolariteAnnuelHTG,
  } = cfg;
  if (
    ![
      seuilSucces,
      seuilRepriseMin,
      noteEliminatoire,
      creditsRequisNiveau,
      creditsOptionnelsMaxParPeriode,
      maxReprisesParCours,
      fraisScolariteAnnuelHTG,
    ].every((n) => Number.isFinite(n))
  ) {
    return 'Tous les seuils et montants réglementaires doivent être des nombres valides.';
  }
  if (seuilSucces < 0 || seuilSucces > 100) {
    return 'Le seuil de succès doit être compris entre 0 et 100.';
  }
  if (seuilRepriseMin < 0 || seuilRepriseMin > seuilSucces) {
    return 'Le plancher de reprise doit être compris entre 0 et le seuil de succès.';
  }
  if (noteEliminatoire < 0 || noteEliminatoire > seuilRepriseMin) {
    return 'La note éliminatoire doit être comprise entre 0 et le plancher de reprise.';
  }
  if (creditsRequisNiveau < 1 || creditsRequisNiveau > 240) {
    return 'Les crédits requis par niveau doivent être compris entre 1 et 240.';
  }
  if (creditsOptionnelsMaxParPeriode < 0 || creditsOptionnelsMaxParPeriode > 60) {
    return 'Le plafond de crédits optionnels doit être compris entre 0 et 60.';
  }
  if (maxReprisesParCours < 1 || maxReprisesParCours > 5) {
    return 'Le nombre maximal de reprises par cours doit être compris entre 1 et 5.';
  }
  if (fraisScolariteAnnuelHTG < 0) {
    return 'Les frais annuels de scolarité ne peuvent pas être négatifs.';
  }
  return null;
}

export function resolveStudentForUser(
  students: Student[],
  user: UserAccount
): Student | null {
  if (user.linkedStudentId) {
    const byId = students.find((s) => s.id === user.linkedStudentId);
    if (byId) return byId;
  }
  if (user.email) {
    const byEmail = students.find(
      (s) => s.email.toLowerCase() === user.email.toLowerCase()
    );
    if (byEmail) return byEmail;
  }
  return null;
}

export function getProfessorCourseIds(
  courses: Course[],
  user: UserAccount
): Set<string> {
  if (!user.linkedProfessorId) return new Set();
  return new Set(
    courses
      .filter((c) => c.professeurId === user.linkedProfessorId)
      .map((c) => c.id)
  );
}

export function getProfessorStudentIds(
  courses: Course[],
  enrollments: Enrollment[],
  grades: GradeRecord[],
  user: UserAccount
): Set<string> {
  const courseIds = getProfessorCourseIds(courses, user);
  const ids = new Set<string>();
  if (courseIds.size === 0) return ids;

  enrollments.forEach((e) => {
    const hasAssignedCourse =
      e.coursObligatoiresIds.some((cid) => courseIds.has(cid)) ||
      e.coursOptionnelsIds.some((cid) => courseIds.has(cid));
    if (hasAssignedCourse) ids.add(e.studentId);
  });

  grades.forEach((g) => {
    if (courseIds.has(g.courseId)) ids.add(g.studentId);
  });

  return ids;
}

export function canUserViewStudent(params: {
  student: Student;
  activeRole: UserRole;
  activeScope: ScopeEntity;
  currentUser: UserAccount;
  courses: Course[];
  enrollments: Enrollment[];
  grades: GradeRecord[];
}): boolean {
  const {
    student,
    activeRole,
    activeScope,
    currentUser,
    courses,
    enrollments,
    grades,
  } = params;

  if (activeRole === 'ETUDIANT') {
    const me = resolveStudentForUser(
      [student],
      currentUser
    );
    // Si linkedStudentId existe, vérifier correspondance exacte ; sinon email exact
    if (currentUser.linkedStudentId) {
      return student.id === currentUser.linkedStudentId;
    }
    return Boolean(me);
  }

  if (activeRole === 'PROFESSEUR') {
    if (
      currentUser.entityId !== 'DREG' &&
      student.entityId !== currentUser.entityId
    ) {
      return false;
    }
    const allowedIds = getProfessorStudentIds(
      courses,
      enrollments,
      grades,
      currentUser
    );
    return allowedIds.has(student.id);
  }

  if (
    (activeRole === 'DOYEN' || activeRole === 'SECRETARIAT') &&
    currentUser.entityId !== 'DREG' &&
    student.entityId !== currentUser.entityId
  ) {
    return false;
  }

  if (activeScope !== 'DREG' && student.entityId !== activeScope) {
    return false;
  }

  return true;
}
