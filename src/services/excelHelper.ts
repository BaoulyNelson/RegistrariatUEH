// Utilitaires d'exportation et d'importation Excel (.xlsx) réels via SheetJS
import * as XLSX from 'xlsx';
import {
  formatHaitiNif,
  isValidBirthDate,
  isValidCourseCode,
  isValidEmail,
  isValidHaitiCin,
  isValidHaitiNif,
  isValidPersonName,
  isValidTimeHHMM,
  parseStrictScore,
} from './validationHelper';
import { EntityCode, RoomTimetableEntry, ScopeEntity, UserRole } from '../types/academic';

export function exportRowsToExcel(
  rows: Array<Record<string, string | number | boolean | null | undefined>>,
  sheetName: string,
  fileName: string
): void {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 31));
  XLSX.writeFile(workbook, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
}

export interface ParsedGradeImportRow {
  ligne: number;
  codeEtudiant: string;
  codeCours: string;
  noteIntra: number;
  noteFinal: number;
  valide: boolean;
  erreur?: string;
}

export async function parseGradesExcelFile(
  file: File
): Promise<ParsedGradeImportRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) return [];
  const sheet = workbook.Sheets[firstSheet];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });

  return rawRows.map((row, index) => {
    const keys = Object.keys(row);
    const findVal = (candidates: string[]) => {
      const k = keys.find((key) =>
        candidates.some((c) => key.toLowerCase().includes(c))
      );
      return k ? row[k] : '';
    };

    const codeEtudiant = String(
      findVal(['code', 'matricule', 'etudiant', 'étudiant'])
    ).trim();
    const codeCours = String(findVal(['cours', 'ue', 'matiere'])).trim();
    const intraCheck = parseStrictScore(findVal(['intra', 'partiel', 'cc']));
    const finalCheck = parseStrictScore(findVal(['final', 'examen', 'note']));

    const errors: string[] = [];
    if (!codeEtudiant) errors.push('Code étudiant manquant');
    if (!codeCours) errors.push('Code cours manquant');
    if (!intraCheck.ok) {
      errors.push(`Intra : ${intraCheck.message || 'invalide (0–100)'}`);
    }
    if (!finalCheck.ok) {
      errors.push(`Finale : ${finalCheck.message || 'invalide (0–100)'}`);
    }

    return {
      ligne: index + 2,
      codeEtudiant,
      codeCours,
      noteIntra: intraCheck.ok && intraCheck.value !== undefined ? intraCheck.value : 0,
      noteFinal: finalCheck.ok && finalCheck.value !== undefined ? finalCheck.value : 0,
      valide: errors.length === 0,
      erreur: errors.length > 0 ? errors.join(' ; ') : undefined,
    };
  });
}

export function downloadSampleGradesTemplate(): void {
  const sample = [
    {
      CodeEtudiant: 'UEH-2021-FAMV-00101',
      CodeCours: 'AGR-101',
      NoteIntra: 72,
      NoteFinal: 78,
    },
    {
      CodeEtudiant: 'UEH-2022-FAMV-00102',
      CodeCours: 'AGR-101',
      NoteIntra: 58,
      NoteFinal: 61,
    },
    {
      CodeEtudiant: 'UEH-INCONNU-000',
      CodeCours: 'AGR-101',
      NoteIntra: 112,
      NoteFinal: 70,
    },
  ];
  exportRowsToExcel(sample, 'Modele_Notes', 'GP7_Modele_Import_Notes.xlsx');
}

/* ============================================================================
 * IMPORT EN MASSE : ÉTUDIANTS (.xlsx)
 * ==========================================================================*/
export interface ParsedStudentImportRow {
  ligne: number;
  nom: string;
  prenom: string;
  sexe: 'M' | 'F';
  nif: string;
  cin: string;
  dateNaissance: string;
  lieuNaissance: string;
  entityId: EntityCode;
  programCode: string;
  niveauActuel: string;
  valide: boolean;
  erreur?: string;
}

const DEFAULT_VALID_ENTITIES: EntityCode[] = ['FAMV', 'FLA', 'IERAH', 'FASCH'];

function normalizeExcelRowLookup(row: Record<string, unknown>) {
  const keys = Object.keys(row);
  return (candidates: string[]) => {
    const k = keys.find((key) =>
      candidates.some((c) => key.toLowerCase().includes(c))
    );
    return k ? String(row[k] ?? '').trim() : '';
  };
}

export async function parseStudentsExcelFile(
  file: File,
  validEntities: EntityCode[] = DEFAULT_VALID_ENTITIES
): Promise<ParsedStudentImportRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) return [];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    workbook.Sheets[firstSheet],
    { defval: '' }
  );

  return rawRows.map((row, index) => {
    const findVal = normalizeExcelRowLookup(row);
    const nom = findVal(['nom']).toUpperCase();
    const prenom = findVal(['prenom', 'prénom']);
    const sexeRaw = findVal(['sexe', 'genre']).toUpperCase();
    const sexe: 'M' | 'F' = sexeRaw === 'F' ? 'F' : 'M';
    const nifRaw = findVal(['nif']);
    const cin = findVal(['cin', 'ninu']);
    const dateNaissance = findVal(['naissance', 'datenaissance', 'date']);
    const lieuNaissance = findVal(['lieu', 'ville']) || 'Port-au-Prince';
    const entRaw = findVal(['entite', 'entité', 'faculte']).toUpperCase() as EntityCode;
    const programCode = findVal(['programme', 'programcode', 'codeprogramme']).toUpperCase();
    const niveauActuel = findVal(['niveau']) || 'Niveau 1';

    const errors: string[] = [];
    if (!isValidPersonName(nom) || !isValidPersonName(prenom)) {
      errors.push('Nom ou prénom invalide (lettres uniquement)');
    }
    if (sexeRaw !== 'M' && sexeRaw !== 'F') {
      errors.push('Sexe invalide (M ou F attendu)');
    }
    if (!isValidHaitiNif(nifRaw)) {
      errors.push('NIF invalide (10 chiffres attendus)');
    }
    if (!isValidHaitiCin(cin)) {
      errors.push('CIN invalide (10 à 17 chiffres)');
    }
    const birthCheck = isValidBirthDate(dateNaissance);
    if (!birthCheck.ok) {
      errors.push(birthCheck.message || 'Date de naissance invalide');
    }
    if (!validEntities.includes(entRaw)) {
      errors.push(`Entité invalide (${validEntities.join(', ')})`);
    }
    if (!programCode) {
      errors.push('Code programme manquant');
    }

    return {
      ligne: index + 2,
      nom,
      prenom,
      sexe,
      nif: isValidHaitiNif(nifRaw) ? formatHaitiNif(nifRaw) : nifRaw,
      cin,
      dateNaissance,
      lieuNaissance,
      entityId: validEntities.includes(entRaw) ? entRaw : validEntities[0] || 'FAMV',
      programCode,
      niveauActuel,
      valide: errors.length === 0,
      erreur: errors.length > 0 ? errors.join(' ; ') : undefined,
    };
  });
}

export function downloadSampleStudentsTemplate(): void {
  exportRowsToExcel(
    [
      {
        Nom: 'LOUIS-JEAN',
        Prenom: 'Mirlène',
        Sexe: 'F',
        NIF: '004-812-903-1',
        CIN: '00-02-99-2003-04-00129',
        DateNaissance: '2003-04-12',
        LieuNaissance: 'Jacmel',
        Entite: 'FAMV',
        CodeProgramme: 'FAMV-PROP',
        Niveau: 'Propédeutique 1re année',
      },
      {
        Nom: 'EXUME',
        Prenom: 'Peterson',
        Sexe: 'M',
        NIF: '007-654-321-9',
        CIN: '00-01-99-2002-09-00841',
        DateNaissance: '2002-09-21',
        LieuNaissance: 'Cap-Haïtien',
        Entite: 'FASCH',
        CodeProgramme: 'FASCH-PSYC',
        Niveau: 'Niveau 1',
      },
    ],
    'Modele_Etudiants',
    'GP7_Modele_Import_Etudiants.xlsx'
  );
}

/* ============================================================================
 * IMPORT EN MASSE : COURS / UNITÉS D'ENSEIGNEMENT (.xlsx)
 * ==========================================================================*/
export interface ParsedCourseImportRow {
  ligne: number;
  entityId: EntityCode;
  programCode: string;
  code: string;
  titre: string;
  type: 'OBLIGATOIRE' | 'OPTIONNEL';
  credits: number;
  coefficient: number;
  niveau: string;
  heuresTotal: number;
  valide: boolean;
  erreur?: string;
}

export async function parseCoursesExcelFile(
  file: File,
  validEntities: EntityCode[] = DEFAULT_VALID_ENTITIES
): Promise<ParsedCourseImportRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) return [];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    workbook.Sheets[firstSheet],
    { defval: '' }
  );

  return rawRows.map((row, index) => {
    const findVal = normalizeExcelRowLookup(row);
    const entRaw = findVal(['entite', 'entité']).toUpperCase() as EntityCode;
    const programCode = findVal(['programme', 'programcode']).toUpperCase();
    const code = findVal(['codecours', 'code']).toUpperCase();
    const titre = findVal(['titre', 'intitule', 'intitulé']);
    const typeRaw = findVal(['type', 'nature']).toUpperCase();
    const type: 'OBLIGATOIRE' | 'OPTIONNEL' =
      typeRaw === 'OPTIONNEL' ? 'OPTIONNEL' : 'OBLIGATOIRE';
    const credits = Number(findVal(['credit', 'crédit']) || 0);
    const coefficient = Number(findVal(['coef', 'coefficient']) || 1);
    const niveau = findVal(['niveau']) || 'Niveau 1';
    const heuresTotal = Number(findVal(['heures', 'volume']) || 45);

    const errors: string[] = [];
    if (!validEntities.includes(entRaw)) {
      errors.push(`Entité invalide (${validEntities.join(', ')})`);
    }
    if (!programCode) errors.push('Code programme manquant');
    if (!isValidCourseCode(code)) {
      errors.push('Code cours invalide (ex. AGR-310)');
    }
    if (titre.length < 4) errors.push('Intitulé trop court');
    if (!Number.isFinite(credits) || credits < 1 || credits > 12) {
      errors.push('Crédits invalides (1 à 12)');
    }
    if (!Number.isFinite(coefficient) || coefficient < 1 || coefficient > 10) {
      errors.push('Coefficient invalide (1 à 10)');
    }

    return {
      ligne: index + 2,
      entityId: validEntities.includes(entRaw) ? entRaw : validEntities[0] || 'FAMV',
      programCode,
      code,
      titre,
      type,
      credits: Number.isFinite(credits) ? credits : 3,
      coefficient: Number.isFinite(coefficient) ? coefficient : 2,
      niveau,
      heuresTotal: Number.isFinite(heuresTotal) && heuresTotal >= 10 ? heuresTotal : 45,
      valide: errors.length === 0,
      erreur: errors.length > 0 ? errors.join(' ; ') : undefined,
    };
  });
}

export function downloadSampleCoursesTemplate(): void {
  exportRowsToExcel(
    [
      {
        Entite: 'FAMV',
        CodeProgramme: 'FAMV-PHYT',
        CodeCours: 'AGR-412',
        Titre: 'Sélection Végétale et Amélioration Génétique',
        Type: 'OBLIGATOIRE',
        Credits: 4,
        Coefficient: 3,
        Niveau: 'Spécialité 1re année',
        HeuresTotal: 60,
      },
      {
        Entite: 'FLA',
        CodeProgramme: 'FLA-LING',
        CodeCours: 'LIN-312',
        Titre: 'Créolistique Comparée de la Caraïbe',
        Type: 'OPTIONNEL',
        Credits: 3,
        Coefficient: 2,
        Niveau: 'Spécialité 1re année',
        HeuresTotal: 45,
      },
    ],
    'Modele_Cours',
    'GP7_Modele_Import_Cours.xlsx'
  );
}

/* ============================================================================
 * IMPORT EN MASSE : EMPLOIS DU TEMPS & SALLES (.xlsx)
 * ==========================================================================*/
const VALID_DAYS: RoomTimetableEntry['jour'][] = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
];

export interface ParsedTimetableImportRow {
  ligne: number;
  entityId: EntityCode;
  courseCode: string;
  jour: RoomTimetableEntry['jour'];
  heureDebut: string;
  heureFin: string;
  salle: string;
  capacite: number;
  valide: boolean;
  erreur?: string;
}

export async function parseTimetableExcelFile(
  file: File,
  validEntities: EntityCode[] = DEFAULT_VALID_ENTITIES
): Promise<ParsedTimetableImportRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) return [];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    workbook.Sheets[firstSheet],
    { defval: '' }
  );

  return rawRows.map((row, index) => {
    const findVal = normalizeExcelRowLookup(row);
    const entRaw = findVal(['entite', 'entité']).toUpperCase() as EntityCode;
    const courseCode = findVal(['codecours', 'cours']).toUpperCase();
    const jourRaw = findVal(['jour', 'day']);
    const matchedDay = VALID_DAYS.find(
      (d) => d.toLowerCase() === jourRaw.toLowerCase()
    );
    const heureDebut = findVal(['debut', 'début', 'heuredebut']);
    const heureFin = findVal(['fin', 'heurefin']);
    const salle = findVal(['salle', 'local']);
    const capacite = Number(findVal(['capacite', 'capacité', 'places']) || 45);

    const errors: string[] = [];
    if (!validEntities.includes(entRaw)) {
      errors.push(`Entité invalide (${validEntities.join(', ')})`);
    }
    if (!courseCode) errors.push('Code cours manquant');
    if (!matchedDay) {
      errors.push('Jour invalide (Lundi à Samedi)');
    }
    if (!isValidTimeHHMM(heureDebut) || !isValidTimeHHMM(heureFin)) {
      errors.push('Horaires invalides (format HH:MM)');
    } else if (heureDebut >= heureFin) {
      errors.push('L’heure de fin doit être après l’heure de début');
    }
    if (!salle) errors.push('Salle manquante');
    if (!Number.isFinite(capacite) || capacite < 5 || capacite > 500) {
      errors.push('Capacité invalide (5–500)');
    }

    return {
      ligne: index + 2,
      entityId: validEntities.includes(entRaw) ? entRaw : validEntities[0] || 'FAMV',
      courseCode,
      jour: matchedDay || 'Lundi',
      heureDebut,
      heureFin,
      salle,
      capacite: Number.isFinite(capacite) ? capacite : 45,
      valide: errors.length === 0,
      erreur: errors.length > 0 ? errors.join(' ; ') : undefined,
    };
  });
}

export function downloadSampleTimetableTemplate(): void {
  exportRowsToExcel(
    [
      {
        Entite: 'FAMV',
        CodeCours: 'AGR-101',
        Jour: 'Lundi',
        HeureDebut: '08:00',
        HeureFin: '10:00',
        Salle: 'Amphi Damien A',
        Capacite: 80,
      },
      {
        Entite: 'FASCH',
        CodeCours: 'FSH-101',
        Jour: 'Mercredi',
        HeureDebut: '10:30',
        HeureFin: '12:30',
        Salle: 'Salle Christophe 204',
        Capacite: 60,
      },
    ],
    'Modele_Emploi_Du_Temps',
    'GP7_Modele_Import_Emploi_Du_Temps.xlsx'
  );
}

/* ============================================================================
 * INVITATIONS EN MASSE : UTILISATEURS & FONCTIONS (.xlsx ou saisie multiple)
 * ==========================================================================*/
export interface ParsedUserInviteRow {
  ligne: number;
  email: string;
  role: UserRole;
  entityId: ScopeEntity;
  nomComplet: string;
  titrePoste: string;
  valide: boolean;
  erreur?: string;
}

const CENTRAL_INVITE_ROLES: UserRole[] = ['ADMIN', 'REGISTRAIRE_CENTRAL', 'AUDITEUR'];

export function normalizeInviteRoleInput(raw: string, fallback: UserRole): UserRole | null {
  const clean = raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (!clean) return fallback;
  if (clean === 'admin' || clean.includes('administrateur')) return 'ADMIN';
  if (clean === 'registraire_central' || clean.includes('registraire')) return 'REGISTRAIRE_CENTRAL';
  if (clean === 'doyen' || clean.includes('directeur') || clean.includes('decanat')) return 'DOYEN';
  if (clean === 'secretariat' || clean.includes('secretaire')) return 'SECRETARIAT';
  if (clean === 'professeur' || clean.includes('enseignant') || clean === 'prof') return 'PROFESSEUR';
  if (clean === 'etudiant' || clean.includes('etudiant')) return 'ETUDIANT';
  if (clean === 'auditeur' || clean.includes('audit')) return 'AUDITEUR';
  return null;
}

export function parseUserInvitesTextLines(
  rawText: string,
  defaultRole: UserRole,
  defaultEntity: ScopeEntity,
  validEntities: EntityCode[] = DEFAULT_VALID_ENTITIES
): ParsedUserInviteRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  return lines.map((line, index) => {
    const parts = line.split(/[;,\t|]+/).map((p) => p.trim());
    const email = (parts[0] || '').toLowerCase();
    const rawRole = parts[1] || '';
    const nomComplet = parts[2] || '';
    const rawEntity = (parts[3] || '').toUpperCase();
    const titrePoste = parts[4] || '';

    const parsedRole = normalizeInviteRoleInput(rawRole, defaultRole);
    const errors: string[] = [];

    if (!isValidEmail(email)) {
      errors.push('Courriel invalide');
    }
    if (!parsedRole) {
      errors.push(`Fonction inconnue (« ${rawRole} »)`);
    }

    const effectiveRole = parsedRole || defaultRole;
    let entityId: ScopeEntity = rawEntity
      ? (rawEntity as ScopeEntity)
      : defaultEntity;

    if (CENTRAL_INVITE_ROLES.includes(effectiveRole)) {
      entityId = 'DREG';
    } else if (entityId === 'DREG') {
      entityId = validEntities[0] || 'FAMV';
    } else if (!validEntities.includes(entityId)) {
      errors.push(`Entité inconnue (${validEntities.join(', ')})`);
    }

    return {
      ligne: index + 1,
      email,
      role: effectiveRole,
      entityId,
      nomComplet,
      titrePoste,
      valide: errors.length === 0,
      erreur: errors.length > 0 ? errors.join(' ; ') : undefined,
    };
  });
}

export async function parseUserInvitesExcelFile(
  file: File,
  defaultRole: UserRole,
  defaultEntity: ScopeEntity,
  validEntities: EntityCode[] = DEFAULT_VALID_ENTITIES
): Promise<ParsedUserInviteRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) return [];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
    workbook.Sheets[firstSheet],
    { defval: '' }
  );

  return rawRows.map((row, index) => {
    const findVal = normalizeExcelRowLookup(row);
    const email = findVal(['email', 'courriel', 'mail']).toLowerCase();
    const rawRole = findVal(['fonction', 'role', 'rôle', 'profil']);
    const nomComplet = findVal(['nom', 'nomcomplet', 'fullname']);
    const titrePoste = findVal(['poste', 'titre', 'titreposte']);
    const rawEntity = findVal(['entite', 'entité', 'faculte']).toUpperCase();

    const parsedRole = normalizeInviteRoleInput(rawRole, defaultRole);
    const errors: string[] = [];
    if (!isValidEmail(email)) {
      errors.push('Courriel invalide');
    }
    if (!parsedRole) {
      errors.push(`Fonction inconnue (« ${rawRole} »)`);
    }

    const effectiveRole = parsedRole || defaultRole;
    let entityId: ScopeEntity = rawEntity
      ? (rawEntity as ScopeEntity)
      : defaultEntity;

    if (CENTRAL_INVITE_ROLES.includes(effectiveRole)) {
      entityId = 'DREG';
    } else if (entityId === 'DREG') {
      entityId = validEntities[0] || 'FAMV';
    } else if (!validEntities.includes(entityId)) {
      errors.push(`Entité inconnue (${validEntities.join(', ')})`);
    }

    return {
      ligne: index + 2,
      email,
      role: effectiveRole,
      entityId,
      nomComplet,
      titrePoste,
      valide: errors.length === 0,
      erreur: errors.length > 0 ? errors.join(' ; ') : undefined,
    };
  });
}

export function downloadSampleUserInvitesTemplate(defaultEntity: ScopeEntity = 'FAMV'): void {
  const ent = defaultEntity === 'DREG' ? 'FAMV' : defaultEntity;
  exportRowsToExcel(
    [
      {
        Email: `prof.agronomie@${ent.toLowerCase()}.ueh.edu.ht`,
        Fonction: 'PROFESSEUR',
        NomComplet: 'Prof. Jean-Claude Augustin',
        TitrePoste: 'Enseignant titulaire',
        Entite: ent,
      },
      {
        Email: `secretariat.adjoint@${ent.toLowerCase()}.ueh.edu.ht`,
        Fonction: 'SECRETARIAT',
        NomComplet: 'Mme Farah Étienne',
        TitrePoste: 'Secrétaire académique adjointe',
        Entite: ent,
      },
    ],
    'Modele_Invitations',
    'GP7_Modele_Invitations_Utilisateurs.xlsx'
  );
}
