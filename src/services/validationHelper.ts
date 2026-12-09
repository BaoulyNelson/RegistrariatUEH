// Utilitaires centralisés de contrôle de saisie, validation typée et isolation des données GP7 Web
import {
  AdmissionApplication,
  AdmissionCandidateProfile,
  AdmissionExamSubjectScore,
  Course,
  Enrollment,
  EntityConfig,
  GradeRecord,
  Program,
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

export interface HistoricalSameEntityDuplicate {
  entityId: string;
  campaign: string;
  tracks: Student[];
}

export interface CampaignAdmissionConflictResult extends CandidateTracksLookup {
  targetCampaign: string;
  sameEntitySameCampaignTracks: Student[];
  sameEntityActiveTracks: Student[];
  sameCampaignOtherEntityActiveTracks: Student[];
  crossCampaignActiveTracks: Student[];
  blockingTracks: Student[];
  historicalSameEntityDuplicates: HistoricalSameEntityDuplicate[];
}

export function findCampaignAdmissionConflicts(
  students: Student[],
  identity: CampaignAdmissionConflictInput
): CampaignAdmissionConflictResult {
  const { allTracks, activeTracks, closedTracks } = findStudentTracksForIdentity(students, identity);
  const targetCampaign = normalizeCampaignYear(identity.targetCampaign);
  const targetEntityId = (identity.targetEntityId || '').trim().toUpperCase();

  const sameEntitySameCampaignTracks: Student[] = [];
  const sameEntityActiveTracks: Student[] = [];
  const sameCampaignOtherEntityActiveTracks: Student[] = [];
  const crossCampaignActiveTracks: Student[] = [];

  for (const track of allTracks) {
    const trackEntity = (track.entityId || '').trim().toUpperCase();
    const trackCampaign = resolveStudentCampaign(track);
    const isActive = isStudentTrackActive(track);
    const isSameEntity = Boolean(targetEntityId && trackEntity === targetEntityId);
    const isSameCampaign = Boolean(targetCampaign && trackCampaign === targetCampaign);

    if (isSameEntity && isSameCampaign) {
      sameEntitySameCampaignTracks.push(track);
    }
    if (isActive) {
      if (isSameEntity) {
        sameEntityActiveTracks.push(track);
      } else if (isSameCampaign) {
        sameCampaignOtherEntityActiveTracks.push(track);
      } else {
        crossCampaignActiveTracks.push(track);
      }
    }
  }

  const seenIds = new Set<string>();
  const blockingTracks: Student[] = [];
  for (const track of [
    ...sameEntitySameCampaignTracks,
    ...sameEntityActiveTracks,
    ...crossCampaignActiveTracks,
  ]) {
    if (!seenIds.has(track.id)) {
      seenIds.add(track.id);
      blockingTracks.push(track);
    }
  }

  const groupedByEntityCampaign: Record<string, { entityId: string; campaign: string; tracks: Student[] }> = {};
  for (const track of allTracks) {
    const trackEntity = (track.entityId || '').trim().toUpperCase();
    const trackCampaign = resolveStudentCampaign(track) || 'Inconnue';
    const key = `${trackEntity}::${trackCampaign}`;
    if (!groupedByEntityCampaign[key]) {
      groupedByEntityCampaign[key] = {
        entityId: trackEntity,
        campaign: trackCampaign,
        tracks: [],
      };
    }
    groupedByEntityCampaign[key].tracks.push(track);
  }
  const historicalSameEntityDuplicates = Object.values(groupedByEntityCampaign).filter(
    (g) => g.tracks.length > 1
  );

  return {
    allTracks,
    activeTracks,
    closedTracks,
    targetCampaign,
    sameEntitySameCampaignTracks,
    sameEntityActiveTracks,
    sameCampaignOtherEntityActiveTracks,
    crossCampaignActiveTracks,
    blockingTracks,
    historicalSameEntityDuplicates,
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
    const entityCampaignKeys = new Set(
      tracks.map((t) => `${t.entityId}::${resolveStudentCampaign(t) || '__UNKNOWN__'}`)
    );
    const hasSameEntitySameCampaignCollision = entityCampaignKeys.size < tracks.length;
    const activeTracks = tracks.filter((t) => isStudentTrackActive(t));
    const activeEntityKeys = new Set(activeTracks.map((t) => t.entityId));
    const hasSameEntityActiveCollision = activeEntityKeys.size < activeTracks.length;
    const activeCampaigns = new Set(
      activeTracks.map((t) => resolveStudentCampaign(t) || '__UNKNOWN__')
    );
    const hasCrossCampaignActiveCollision =
      activeTracks.length > 1 && activeCampaigns.size > 1;

    if (
      hasSameEntitySameCampaignCollision ||
      hasSameEntityActiveCollision ||
      hasCrossCampaignActiveCollision
    ) {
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
    const cleanEmail = user.email.trim().toLowerCase();
    const byEmail = students.find(
      (s) => (s.email || '').trim().toLowerCase() === cleanEmail
    );
    if (byEmail) return byEmail;
  }
  return null;
}

export function normalizeIdentityText(value?: string): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function doesAdmissionProfileMatchUser(
  profile: Pick<AdmissionCandidateProfile, 'userId' | 'email' | 'prenom' | 'nom'>,
  user: Pick<UserAccount, 'id' | 'email' | 'prenom' | 'nom' | 'nomComplet'>
): boolean {
  if (profile.userId && profile.userId === user.id) return true;
  const userEmail = (user.email || '').trim().toLowerCase();
  const profileEmail = (profile.email || '').trim().toLowerCase();
  if (userEmail && profileEmail && profileEmail === userEmail) return true;

  // Rattachement par nom complet uniquement lorsque le profil n'est encore lié à aucun compte ni aucun autre e-mail
  if (!profile.userId && !profileEmail) {
    const profileFull = normalizeIdentityText(`${profile.prenom || ''} ${profile.nom || ''}`);
    const profileRev = normalizeIdentityText(`${profile.nom || ''} ${profile.prenom || ''}`);
    const userFromParts = normalizeIdentityText(
      user.prenom && user.nom ? `${user.prenom} ${user.nom}` : ''
    );
    const userDisplay = normalizeIdentityText(user.nomComplet);
    if (
      profileFull &&
      ((userFromParts && (profileFull === userFromParts || profileRev === userFromParts)) ||
        (userDisplay && (profileFull === userDisplay || profileRev === userDisplay)))
    ) {
      return true;
    }
  }
  return false;
}

export function resolveCandidateProfilesForUser(params: {
  profiles: AdmissionCandidateProfile[];
  applications: AdmissionApplication[];
  user: Pick<UserAccount, 'id' | 'email' | 'prenom' | 'nom' | 'nomComplet' | 'linkedStudentId'>;
}): {
  primaryProfile: AdmissionCandidateProfile | null;
  matchedProfiles: AdmissionCandidateProfile[];
  matchedProfileIds: Set<string>;
} {
  const { profiles, applications, user } = params;
  const matched = profiles.filter((p) => doesAdmissionProfileMatchUser(p, user));

  const matchedIds = new Set(matched.map((p) => p.id));
  if (user.linkedStudentId) {
    applications.forEach((a) => {
      if (a.studentIdGP7 === user.linkedStudentId && a.candidatId) {
        matchedIds.add(a.candidatId);
      }
    });
  }

  const allMatchedProfiles = profiles.filter((p) => matchedIds.has(p.id));
  if (allMatchedProfiles.length === 0) {
    return {
      primaryProfile: null,
      matchedProfiles: [],
      matchedProfileIds: matchedIds,
    };
  }

  const appCountByProfile = new Map<string, number>();
  applications.forEach((a) => {
    appCountByProfile.set(a.candidatId, (appCountByProfile.get(a.candidatId) || 0) + 1);
  });

  const sorted = [...allMatchedProfiles].sort((a, b) => {
    const countDiff = (appCountByProfile.get(b.id) || 0) - (appCountByProfile.get(a.id) || 0);
    if (countDiff !== 0) return countDiff;
    const aDirect = a.userId === user.id ? 1 : 0;
    const bDirect = b.userId === user.id ? 1 : 0;
    if (bDirect !== aDirect) return bDirect - aDirect;
    const aScore =
      (a.nif || a.ninu ? 2 : 0) +
      (a.telephone ? 1 : 0) +
      (a.etablissementScolaire ? 1 : 0) +
      (a.documents?.length || 0);
    const bScore =
      (b.nif || b.ninu ? 2 : 0) +
      (b.telephone ? 1 : 0) +
      (b.etablissementScolaire ? 1 : 0) +
      (b.documents?.length || 0);
    return bScore - aScore;
  });

  return {
    primaryProfile: sorted[0] || null,
    matchedProfiles: sorted,
    matchedProfileIds: matchedIds,
  };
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

export interface PreparatoryCarryoverItem {
  course: Course;
  sourceStudent: Student;
  sourceGrade: GradeRecord;
  sourceProgram?: Program;
}

export interface PreparatoryCarryoverLookupInput extends CandidateIdentityMatchInput {
  entityId: string;
  targetCampaign?: string;
  seuilSucces?: number;
}

const PREPARATORY_LEVEL_PATTERN =
  /prop[eé]deutique|pr[eé]paratoire|\bprop\b|\bprep\b/i;

export function isPreparatoryProgramOrTrack(params: {
  program?: Pick<Program, 'type' | 'nom' | 'code' | 'niveau'>;
  student?: Pick<Student, 'niveauActuel'>;
  course?: Pick<Course, 'niveau'>;
}): boolean {
  if (params.program) {
    if (params.program.type === 'PROPEDEUTIQUE') return true;
    if (
      PREPARATORY_LEVEL_PATTERN.test(params.program.nom || '') ||
      PREPARATORY_LEVEL_PATTERN.test(params.program.code || '') ||
      PREPARATORY_LEVEL_PATTERN.test(params.program.niveau || '')
    ) {
      return true;
    }
  }
  if (params.course && PREPARATORY_LEVEL_PATTERN.test(params.course.niveau || '')) {
    return true;
  }
  if (params.student && PREPARATORY_LEVEL_PATTERN.test(params.student.niveauActuel || '')) {
    return true;
  }
  return false;
}

/**
 * Règle UEH : un candidat admis qui n'a pas validé son année préparatoire ou propédeutique
 * conserve les notes des matières déjà réussies (>= seuilSucces) dans la même entité.
 * Lorsqu'il est réadmis et réimmatriculé lors d'une campagne ultérieure, ces notes sont reportées.
 */
export function findEligiblePreparatoryCarryoverGrades(params: {
  students: Student[];
  grades: GradeRecord[];
  courses: Course[];
  programs: Program[];
  identity: PreparatoryCarryoverLookupInput;
}): PreparatoryCarryoverItem[] {
  const { students, grades, courses, programs, identity } = params;
  const targetEntity = (identity.entityId || '').trim().toUpperCase();
  if (!targetEntity) return [];

  const seuilSucces = Number.isFinite(identity.seuilSucces)
    ? Number(identity.seuilSucces)
    : 60;
  const targetCampaign = normalizeCampaignYear(identity.targetCampaign);

  const { allTracks } = findStudentTracksForIdentity(students, identity);
  const priorEntityTracks = allTracks.filter((trk) => {
    if ((trk.entityId || '').trim().toUpperCase() !== targetEntity) return false;
    if (trk.statut === 'DIPLOME') return false;
    if (targetCampaign && resolveStudentCampaign(trk) === targetCampaign) return false;
    return true;
  });

  if (priorEntityTracks.length === 0) return [];

  const trackById = new Map<string, Student>();
  priorEntityTracks.forEach((t) => trackById.set(t.id, t));

  const courseById = new Map<string, Course>();
  courses.forEach((c) => courseById.set(c.id, c));

  const programById = new Map<string, Program>();
  programs.forEach((p) => programById.set(p.id, p));

  const bestByCourseId = new Map<string, PreparatoryCarryoverItem>();

  for (const grade of grades) {
    const sourceStudent = trackById.get(grade.studentId);
    if (!sourceStudent) continue;
    if (grade.statutPublication === 'BROUILLON') continue;
    if (grade.moyenneCours < seuilSucces) continue;

    const course = courseById.get(grade.courseId);
    if (!course || (course.entityId || '').trim().toUpperCase() !== targetEntity) {
      continue;
    }

    const courseProgram = programById.get(course.programId);
    const studentProgram = programById.get(sourceStudent.programId);

    const isCoursePrep = courseProgram
      ? isPreparatoryProgramOrTrack({ program: courseProgram, course })
      : isPreparatoryProgramOrTrack({ course });
    const isStudentTrackPrep = isPreparatoryProgramOrTrack({
      program: studentProgram,
      student: sourceStudent,
    });
    const isEligiblePrep =
      isCoursePrep ||
      (isStudentTrackPrep && (!courseProgram || courseProgram.type === 'PROPEDEUTIQUE'));

    if (!isEligiblePrep) continue;

    const existing = bestByCourseId.get(course.id);
    if (!existing || grade.moyenneCours > existing.sourceGrade.moyenneCours) {
      bestByCourseId.set(course.id, {
        course,
        sourceStudent,
        sourceGrade: grade,
        sourceProgram: courseProgram || studentProgram,
      });
    }
  }

  return Array.from(bestByCourseId.values()).sort((a, b) =>
    a.course.code.localeCompare(b.course.code, 'fr')
  );
}

export function buildCarriedOverGradeRecords(params: {
  items: PreparatoryCarryoverItem[];
  newStudent: Student;
  targetPeriodId?: string;
  dateSaisie: string;
  timestamp: string;
  saisiPar: string;
  actorRole: UserRole;
}): GradeRecord[] {
  const {
    items,
    newStudent,
    targetPeriodId,
    dateSaisie,
    timestamp,
    saisiPar,
    actorRole,
  } = params;
  return items.map((item, idx) => {
    const srcCampaign = resolveStudentCampaign(item.sourceStudent);
    const idSuffix = `${Date.now().toString(36).slice(-4)}${idx}`;
    return {
      id: `GRD-REP-${newStudent.id}-${item.course.code}-${idSuffix}`,
      studentId: newStudent.id,
      courseId: item.course.id,
      entityId: newStudent.entityId,
      programId: newStudent.programId,
      periodId: targetPeriodId || item.sourceGrade.periodId,
      noteIntra: item.sourceGrade.noteIntra,
      noteFinal: item.sourceGrade.noteFinal,
      noteReprise: item.sourceGrade.noteReprise ?? null,
      moyenneCours: item.sourceGrade.moyenneCours,
      tentatives: item.sourceGrade.tentatives,
      statutPublication: 'PUBLIE',
      dateSaisie,
      saisiPar: `Report UEH (${saisiPar})`,
      noteReportee: true,
      reporteDepuisCode: item.sourceStudent.codeEtudiant,
      reporteDepuisCampagne: srcCampaign || undefined,
      historiqueModifications: [
        {
          id: `HIST-REP-${newStudent.id}-${idx}-${idSuffix}`,
          date: timestamp,
          auteur: saisiPar,
          role: actorRole,
          ancienneNote: null,
          nouvelleNote: item.sourceGrade.moyenneCours,
          motif: `Report propédeutique UEH : note validée (${item.sourceGrade.moyenneCours.toFixed(2)}/100) conservée depuis ${item.sourceStudent.codeEtudiant}${srcCampaign ? ` (${srcCampaign})` : ''}.`,
        },
      ],
    };
  });
}

export interface CohortRankingSummary {
  poolKey: string;
  entityId: string;
  campaign: string;
  optionFilter?: string;
  quota: number;
  seuilMinimal: number;
  notePlancherEpreuve: number;
  totalClasses: number;
  totalEligiblesSeuils: number;
  totalAdmis: number;
  exAequoRetenus: number;
  barreAdmission: number | null;
  isOfficial: boolean;
}

export function computeExamWeightedAverage(
  epreuves: Pick<AdmissionExamSubjectScore, 'note' | 'bareme' | 'coefficient'>[]
): number {
  if (!epreuves || epreuves.length === 0) return 0;
  let totalCoef = 0;
  let weighted = 0;
  for (const ep of epreuves) {
    const bareme = Number(ep.bareme) > 0 ? Number(ep.bareme) : 100;
    const note = Number(ep.note) || 0;
    const coef = Math.max(1, Number(ep.coefficient) || 1);
    totalCoef += coef;
    weighted += (note / bareme) * 100 * coef;
  }
  if (totalCoef <= 0) return 0;
  return Math.round((weighted / totalCoef) * 100) / 100;
}

export function resolveAdmissionQuotaForApplication(
  entityConfig: Partial<EntityConfig> | undefined,
  optionNom?: string
): { quota: number; optionScoped?: string } {
  const baseQuota = Math.max(1, Math.round(Number(entityConfig?.quotaPlacesAdmission) || 60));
  const quotasMap = entityConfig?.quotasOptionsAdmission;
  if (quotasMap && optionNom) {
    const targetNorm = optionNom.trim().toLowerCase();
    for (const [optKey, optVal] of Object.entries(quotasMap)) {
      if (optKey.trim().toLowerCase() === targetNorm && Number(optVal) > 0) {
        return {
          quota: Math.max(1, Math.round(Number(optVal))),
          optionScoped: optKey.trim(),
        };
      }
    }
  }
  return { quota: baseQuota };
}

function getPoolKeyForApplication(
  app: Pick<AdmissionApplication, 'entityId' | 'anneeAcademique' | 'optionNom'>,
  entityConfig: Partial<EntityConfig> | undefined
): {
  poolKey: string;
  campaign: string;
  quota: number;
  optionScoped?: string;
} {
  const campaign = normalizeCampaignYear(app.anneeAcademique) || app.anneeAcademique || '2025-2026';
  const { quota, optionScoped } = resolveAdmissionQuotaForApplication(entityConfig, app.optionNom);
  const poolKey = optionScoped
    ? `${app.entityId}::${campaign}::OPT::${optionScoped.toLowerCase()}`
    : `${app.entityId}::${campaign}::ENTITY`;
  return { poolKey, campaign, quota, optionScoped };
}

/**
 * Moteur officiel de classement UEH :
 * 1. Seuls les dossiers validés avec notes saisies entrent dans le classement de la cohorte.
 * 2. Les candidats sont classés par ordre décroissant de moyenne pondérée (/100).
 * 3. Les seuils facultatifs (moyenne minimale /100 et note plancher par épreuve /100) filtrent les candidats éligibles.
 * 4. La barre dynamique correspond à la note du dernier candidat classé dans le quota de places.
 * 5. Principe d'équité ex æquo : tous les candidats éligibles ayant exactement la même note que le dernier retenu dans le quota sont également admis.
 */
export function computeCohortAdmissionRanking(params: {
  applications: AdmissionApplication[];
  entityConfigs: Record<string, EntityConfig>;
  targetEntityId?: string;
  targetCampaign?: string;
}): {
  applications: AdmissionApplication[];
  summaries: Record<string, CohortRankingSummary>;
} {
  const { applications, entityConfigs, targetEntityId, targetCampaign } = params;
  const targetCampNorm = targetCampaign ? normalizeCampaignYear(targetCampaign) : '';

  const clonedApps: AdmissionApplication[] = applications.map((a) => ({
    ...a,
    resultat: a.resultat ? { ...a.resultat } : undefined,
  }));

  const pools = new Map<
    string,
    {
      entityId: string;
      campaign: string;
      optionFilter?: string;
      quota: number;
      seuilMinimal: number;
      notePlancherEpreuve: number;
      items: Array<{
        app: AdmissionApplication;
        moyenne: number;
        passesMinAvg: boolean;
        passesSubjectFloor: boolean;
        passesFloors: boolean;
      }>;
    }
  >();

  for (const app of clonedApps) {
    if (targetEntityId && app.entityId !== targetEntityId) continue;
    const appCampaign = normalizeCampaignYear(app.anneeAcademique) || app.anneeAcademique;
    if (targetCampNorm && appCampaign !== targetCampNorm) continue;
    if (!app.resultat || !app.resultat.epreuves || app.resultat.epreuves.length === 0) continue;

    const moyenne = computeExamWeightedAverage(app.resultat.epreuves);
    app.resultat.moyenne = moyenne;

    if (app.statut !== 'VALIDE') {
      app.resultat.admis = false;
      app.resultat.rang = undefined;
      app.resultat.totalClasses = 0;
      app.resultat.retenuParExAequo = false;
      app.resultat.motifNonAdmission =
        app.statut === 'REJETE'
          ? 'Dossier rejeté : exclu du classement officiel'
          : 'Dossier en attente de validation';
      continue;
    }

    const cfg = entityConfigs[app.entityId];
    const seuilMinimal = Math.max(0, Number(cfg?.seuilMinimalAdmission) || 0);
    const notePlancherEpreuve = Math.max(0, Number(cfg?.notePlancherEpreuveAdmission) || 0);
    const { poolKey, campaign, quota, optionScoped } = getPoolKeyForApplication(app, cfg);

    const passesMinAvg = seuilMinimal <= 0 || moyenne >= seuilMinimal;
    const passesSubjectFloor =
      notePlancherEpreuve <= 0 ||
      app.resultat.epreuves.every((ep) => {
        const bareme = Number(ep.bareme) > 0 ? Number(ep.bareme) : 100;
        const equiv100 = (Number(ep.note) / bareme) * 100;
        return equiv100 >= notePlancherEpreuve;
      });
    const passesFloors = passesMinAvg && passesSubjectFloor;

    if (!pools.has(poolKey)) {
      pools.set(poolKey, {
        entityId: app.entityId,
        campaign,
        optionFilter: optionScoped,
        quota,
        seuilMinimal,
        notePlancherEpreuve,
        items: [],
      });
    }
    pools.get(poolKey)!.items.push({
      app,
      moyenne,
      passesMinAvg,
      passesSubjectFloor,
      passesFloors,
    });
  }

  const summaries: Record<string, CohortRankingSummary> = {};

  for (const [poolKey, pool] of pools.entries()) {
    pool.items.sort((a, b) => {
      if (b.moyenne !== a.moyenne) return b.moyenne - a.moyenne;
      return a.app.numeroDossier.localeCompare(b.app.numeroDossier, 'fr');
    });

    const totalClasses = pool.items.length;
    let currentRank = 0;
    let prevMoyenne: number | null = null;
    pool.items.forEach((entry, idx) => {
      if (prevMoyenne === null || entry.moyenne < prevMoyenne) {
        currentRank = idx + 1;
        prevMoyenne = entry.moyenne;
      }
      entry.app.resultat!.rang = currentRank;
      entry.app.resultat!.totalClasses = totalClasses;
      entry.app.resultat!.quotaApplique = pool.quota;
    });

    const eligible = pool.items.filter((x) => x.passesFloors);
    let barreAdmission: number | null = null;
    if (eligible.length > 0) {
      const cutoffIdx = Math.min(pool.quota, eligible.length) - 1;
      barreAdmission = eligible[cutoffIdx].moyenne;
    } else if (pool.seuilMinimal > 0) {
      barreAdmission = pool.seuilMinimal;
    }

    let eligibleAdmisCount = 0;
    let exAequoRetenus = 0;
    const eligibleIndexByAppId = new Map<string, number>();
    eligible.forEach((entry, eIdx) => {
      eligibleIndexByAppId.set(entry.app.id, eIdx);
    });

    for (const entry of pool.items) {
      const res = entry.app.resultat!;
      res.barreAdmission = barreAdmission ?? undefined;
      if (!entry.passesFloors) {
        res.admis = false;
        res.retenuParExAequo = false;
        res.motifNonAdmission = !entry.passesMinAvg
          ? `Moyenne (${entry.moyenne.toFixed(2)}) sous le seuil minimal requis (${pool.seuilMinimal.toFixed(2)}/100)`
          : `Note d’épreuve inférieure au plancher requis (${pool.notePlancherEpreuve.toFixed(2)}/100)`;
        continue;
      }

      const eIdx = eligibleIndexByAppId.get(entry.app.id) ?? 0;
      const inQuotaOrTie =
        barreAdmission !== null && (eIdx < pool.quota || entry.moyenne === barreAdmission);
      if (inQuotaOrTie) {
        res.admis = true;
        const isTieExtension = eIdx >= pool.quota && entry.moyenne === barreAdmission;
        res.retenuParExAequo = isTieExtension;
        res.motifNonAdmission = undefined;
        eligibleAdmisCount += 1;
        if (isTieExtension) exAequoRetenus += 1;
      } else {
        res.admis = false;
        res.retenuParExAequo = false;
        res.motifNonAdmission =
          barreAdmission !== null
            ? `Hors quota (${pool.quota} places · barre ${barreAdmission.toFixed(2)}/100)`
            : 'Hors quota de places disponible';
      }
    }

    const isOfficial =
      pool.items.length > 0 &&
      pool.items.every(
        (x) => x.app.resultat?.publie && x.app.resultat?.statutClassement === 'OFFICIEL'
      );

    summaries[poolKey] = {
      poolKey,
      entityId: pool.entityId,
      campaign: pool.campaign,
      optionFilter: pool.optionFilter,
      quota: pool.quota,
      seuilMinimal: pool.seuilMinimal,
      notePlancherEpreuve: pool.notePlancherEpreuve,
      totalClasses,
      totalEligiblesSeuils: eligible.length,
      totalAdmis: eligibleAdmisCount,
      exAequoRetenus,
      barreAdmission,
      isOfficial,
    };
  }

  return { applications: clonedApps, summaries };
}

export function previewCandidateScoreInCohort(params: {
  applications: AdmissionApplication[];
  entityConfigs: Record<string, EntityConfig>;
  targetApp: AdmissionApplication;
  draftEpreuves: AdmissionExamSubjectScore[];
}): {
  moyenne: number;
  admis: boolean;
  rang?: number;
  totalClasses: number;
  quota: number;
  barreAdmission: number | null;
  retenuParExAequo: boolean;
  motifNonAdmission?: string;
} {
  const { applications, entityConfigs, targetApp, draftEpreuves } = params;
  const moyenne = computeExamWeightedAverage(draftEpreuves);
  const simulatedApps = applications.map((a) =>
    a.id === targetApp.id
      ? {
          ...a,
          resultat: {
            moyenne,
            admis: false,
            publie: Boolean(a.resultat?.publie),
            datePublication: a.resultat?.datePublication,
            epreuves: draftEpreuves,
            statutClassement: a.resultat?.statutClassement,
          },
        }
      : a
  );
  const { applications: ranked } = computeCohortAdmissionRanking({
    applications: simulatedApps,
    entityConfigs,
    targetEntityId: targetApp.entityId,
    targetCampaign: targetApp.anneeAcademique,
  });
  const updated = ranked.find((a) => a.id === targetApp.id)?.resultat;
  const { quota } = resolveAdmissionQuotaForApplication(
    entityConfigs[targetApp.entityId],
    targetApp.optionNom
  );
  return {
    moyenne,
    admis: Boolean(updated?.admis),
    rang: updated?.rang,
    totalClasses: updated?.totalClasses || 0,
    quota: updated?.quotaApplique || quota,
    barreAdmission: updated?.barreAdmission ?? null,
    retenuParExAequo: Boolean(updated?.retenuParExAequo),
    motifNonAdmission: updated?.motifNonAdmission,
  };
}

