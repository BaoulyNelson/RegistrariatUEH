// Module Travaux & Devoirs inspiré de Google Classroom (GP7 Web - UEH)
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  File,
  FileImage,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Link2,
  Lock,
  MessageSquare,
  Paperclip,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  Unlock,
  UploadCloud,
  Users,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import {
  Assignment,
  AssignmentComment,
  AssignmentFileAttachment,
  AssignmentRubricCriterion,
  AssignmentSubmission,
  Student,
} from '../types/academic';
import {
  EmptyState,
  KpiCard,
  Modal,
  PageHeader,
  StatusBadge,
} from '../components/ui/CommonUI';
import {
  getProfessorCourseIds,
  parseStrictScore,
  resolveStudentForUser,
} from '../services/validationHelper';
import {
  ACCEPTED_ASSIGNMENT_EXTENSIONS,
  buildFallbackContentDataUrl,
  decodeTextDataUrl,
  downloadAttachment,
  formatFileSize,
  getPreviewKind,
  MAX_FILE_SIZE_MB,
  readFilesAsAttachments,
} from '../services/fileUploadHelper';

type ProfWorkspaceTab = 'TRAVAUX' | 'COPIES' | 'CARNET';
type StudentWorkspaceTab = 'TRAVAUX' | 'NOTES';
type StudentFilterState = 'TOUS' | 'A_REMETTRE' | 'REMIS' | 'NOTES_RENDUES' | 'EN_RETARD';

const TYPE_TRAVAIL_LABELS: Record<NonNullable<Assignment['typeTravail']>, string> = {
  DEVOIR: 'Devoir',
  TP: 'Travaux pratiques',
  QUESTIONNAIRE: 'Questionnaire',
  DOCUMENTATION: 'Documentation',
};

function getAttachmentFilesForAssignment(a: Assignment): AssignmentFileAttachment[] {
  if (a.attachments && a.attachments.length > 0) return a.attachments;
  if (a.ressourceNom) {
    return [
      {
        id: `LEGACY-ATT-${a.id}`,
        nom: a.ressourceNom,
        tailleOctets: 0,
        typeMime: 'application/octet-stream',
        ajouteLe: a.datePublication,
      },
    ];
  }
  return [];
}

function getSubmissionFiles(s?: AssignmentSubmission | null): AssignmentFileAttachment[] {
  if (!s) return [];
  if (s.files && s.files.length > 0) return s.files;
  if (s.fichierNom) {
    return [
      {
        id: `LEGACY-SUB-${s.id}`,
        nom: s.fichierNom,
        tailleOctets: 0,
        typeMime: 'application/octet-stream',
        ajouteLe: s.dateRemise || '',
      },
    ];
  }
  return [];
}

function renderFileIcon(file: AssignmentFileAttachment) {
  if (file.lienExterne && !file.dataUrl) {
    return <Link2 className="h-4 w-4 shrink-0 text-[#14307A] dark:text-blue-400" />;
  }
  const kind = getPreviewKind(file);
  if (kind === 'image') {
    return <FileImage className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />;
  }
  if (/\.(xls|xlsx|csv)$/i.test(file.nom)) {
    return <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />;
  }
  if (kind === 'pdf' || kind === 'text') {
    return <FileText className="h-4 w-4 shrink-0 text-[#C8102E] dark:text-rose-400" />;
  }
  return <File className="h-4 w-4 shrink-0 text-[#475569] dark:text-slate-400" />;
}

interface DropzoneProps {
  files: AssignmentFileAttachment[];
  onChange: (next: AssignmentFileAttachment[]) => void;
  maxMb: number;
  disabled?: boolean;
  label?: string;
  onError: (msg: string) => void;
}

const AttachmentUploadZone: React.FC<DropzoneProps> = ({
  files,
  onChange,
  maxMb,
  disabled = false,
  label = 'Téléverser des fichiers depuis votre appareil',
  onError,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  const handleIncomingFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || disabled) return;
    setReading(true);
    try {
      const { attachments, errors } = await readFilesAsAttachments(fileList, maxMb);
      if (errors.length > 0) {
        onError(errors[0]);
      }
      if (attachments.length > 0) {
        onChange([...files, ...attachments]);
      }
    } finally {
      setReading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleAddLink = () => {
    const rawUrl = linkUrl.trim();
    if (!rawUrl) return;
    const normalizedUrl =
      rawUrl.startsWith('http://') || rawUrl.startsWith('https://')
        ? rawUrl
        : `https://${rawUrl}`;
    try {
      const parsed = new URL(normalizedUrl);
      const item: AssignmentFileAttachment = {
        id: `LNK-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        nom: linkTitle.trim() || parsed.hostname,
        tailleOctets: 0,
        typeMime: 'text/uri-list',
        lienExterne: normalizedUrl,
        ajouteLe: new Date().toISOString().slice(0, 16).replace('T', ' '),
      };
      onChange([...files, item]);
      setLinkTitle('');
      setLinkUrl('');
      setShowLinkInput(false);
    } catch {
      onError('Adresse URL invalide. Exemple : https://drive.google.com/...');
    }
  };

  return (
    <div className="space-y-2.5">
      {!disabled && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleIncomingFiles(e.dataTransfer.files);
          }}
          className={`rounded-lg border border-dashed p-3.5 text-center transition-colors ${
            dragging
              ? 'border-[#14307A] bg-[#E8EEFB]/60 dark:border-blue-400 dark:bg-blue-950/30'
              : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#94A3B8] dark:border-slate-700 dark:bg-[#0B1222]'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPTED_ASSIGNMENT_EXTENSIONS}
            onChange={(e) => void handleIncomingFiles(e.target.files)}
            className="hidden"
          />
          <UploadCloud className="mx-auto h-5 w-5 text-[#14307A] dark:text-blue-400" />
          <p className="mt-1.5 text-xs font-medium text-[#0F172A] dark:text-slate-200">
            {reading ? 'Lecture des fichiers en cours…' : label}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
            Glissez-déposez ou sélectionnez (PDF, Word, Excel, Images, TXT, CSV, ZIP · max{' '}
            {Math.min(maxMb, MAX_FILE_SIZE_MB).toString().replace('.', ',')} Mo/fichier)
          </p>
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={reading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#14307A] bg-white px-3 py-1.5 text-xs font-semibold text-[#14307A] hover:bg-[#F4F7FC] disabled:opacity-50 dark:border-blue-500 dark:bg-[#11192C] dark:text-blue-300"
            >
              <Paperclip className="h-3.5 w-3.5" />
              Choisir un fichier
            </button>
            <button
              type="button"
              onClick={() => setShowLinkInput((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-medium text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-300"
            >
              <Link2 className="h-3.5 w-3.5" />
              Ajouter un lien
            </button>
          </div>

          {showLinkInput && (
            <div className="mt-3 space-y-2 border-t border-[#E3E8EF] pt-3 text-left dark:border-slate-800">
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={linkTitle}
                  onChange={(e) => setLinkTitle(e.target.value)}
                  placeholder="Libellé (ex. Dépôt GitHub / Drive)"
                  className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-100"
                />
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://..."
                  className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-100"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowLinkInput(false)}
                  className="rounded-md px-2.5 py-1 text-[11px] font-medium text-[#64748B] hover:text-[#0F172A] dark:text-slate-400"
                >
                  Fermer
                </button>
                <button
                  type="button"
                  onClick={handleAddLink}
                  className="rounded-md bg-[#14307A] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#0F2561]"
                >
                  Joindre le lien
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {files.length > 0 && (
        <div className="divide-y divide-[#E3E8EF] rounded-lg border border-[#E3E8EF] bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#11192C]">
          {files.map((f) => (
            <div
              key={f.id}
              className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                {renderFileIcon(f)}
                <div className="min-w-0">
                  <div className="truncate font-medium text-[#0F172A] dark:text-slate-100">
                    {f.nom}
                  </div>
                  <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                    {f.lienExterne ? f.lienExterne : formatFileSize(f.tailleOctets)}
                  </div>
                </div>
              </div>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => onChange(files.filter((x) => x.id !== f.id))}
                  title="Retirer cette pièce jointe"
                  className="rounded p-1 text-[#64748B] hover:bg-red-50 hover:text-[#C8102E] dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const AssignmentsModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    getModuleMeta,
    createAssignment,
    updateAssignment,
    submitAssignment,
    unsubmitAssignment,
    gradeAssignmentSubmission,
    returnAssignmentGradesBulk,
    addAssignmentComment,
    toggleAssignmentStatus,
    pushToast,
  } = useGP7();

  const meta = getModuleMeta('assignments');
  const isStudent = activeRole === 'ETUDIANT';
  const isProfessor = activeRole === 'PROFESSEUR';
  const isAuditor = activeRole === 'AUDITEUR';
  const canManageAssignments =
    !isStudent &&
    !isAuditor &&
    ['ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN', 'SECRETARIAT', 'PROFESSEUR'].includes(
      activeRole
    );

  const me = useMemo(
    () => (isStudent ? resolveStudentForUser(db.students, currentUser) : null),
    [isStudent, db.students, currentUser]
  );

  const profCourseIds = useMemo(
    () => (isProfessor ? getProfessorCourseIds(db.courses, currentUser) : new Set<string>()),
    [isProfessor, db.courses, currentUser]
  );

  const studentCourseIds = useMemo(() => {
    if (!me) return new Set<string>();
    const ids = new Set<string>();
    db.enrollments
      .filter((e) => e.studentId === me.id)
      .forEach((e) => {
        e.coursObligatoiresIds.forEach((cid) => ids.add(cid));
        e.coursOptionnelsIds.forEach((cid) => ids.add(cid));
      });
    if (ids.size === 0) {
      db.courses
        .filter((c) => c.programId === me.programId && c.entityId === me.entityId)
        .forEach((c) => ids.add(c.id));
    }
    return ids;
  }, [me, db.enrollments, db.courses]);

  const coursesById = useMemo(
    () => Object.fromEntries(db.courses.map((c) => [c.id, c])),
    [db.courses]
  );
  const studentsById = useMemo(
    () => Object.fromEntries(db.students.map((s) => [s.id, s])),
    [db.students]
  );
  const professorsById = useMemo(
    () => Object.fromEntries(db.professors.map((p) => [p.id, p])),
    [db.professors]
  );

  // États de navigation Classroom
  const [profTab, setProfTab] = useState<ProfWorkspaceTab>('TRAVAUX');
  const [studentTab, setStudentTab] = useState<StudentWorkspaceTab>('TRAVAUX');
  const [studentFilter, setStudentFilter] = useState<StudentFilterState>('TOUS');
  const [courseFilter, setCourseFilter] = useState<string>('TOUS');
  const [statusFilter, setStatusFilter] = useState<'TOUS' | 'OUVERT' | 'CLOTURE'>('TOUS');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string | null>(null);

  // États copies & correction (Professeur / Administration)
  const [selectedRosterStudentId, setSelectedRosterStudentId] = useState<string | null>(null);
  const [rosterSearch, setRosterSearch] = useState('');
  const [gradingRubricScores, setGradingRubricScores] = useState<Record<string, number>>({});
  const [gradingNoteInput, setGradingNoteInput] = useState('');
  const [gradingCommentInput, setGradingCommentInput] = useState('');

  // États "Votre travail" étudiant (inline Classroom card)
  const [draftFiles, setDraftFiles] = useState<AssignmentFileAttachment[]>([]);
  const [draftResponseText, setDraftResponseText] = useState('');

  // Commentaires de classe & privés
  const [classCommentText, setClassCommentText] = useState('');
  const [privateCommentText, setPrivateCommentText] = useState('');

  // Modale aperçu de pièce jointe
  const [previewAttachment, setPreviewAttachment] = useState<{
    file: AssignmentFileAttachment;
    contextLabel?: string;
  } | null>(null);

  // Modale création / édition devoir
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingAssignmentId, setEditingAssignmentId] = useState<string | null>(null);
  const [formCourseId, setFormCourseId] = useState('');
  const [formTheme, setFormTheme] = useState('');
  const [formType, setFormType] = useState<NonNullable<Assignment['typeTravail']>>('DEVOIR');
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formConsignes, setFormConsignes] = useState('');
  const [formDateLimite, setFormDateLimite] = useState('2026-06-20');
  const [formHeureLimite, setFormHeureLimite] = useState('23:59');
  const [formBareme, setFormBareme] = useState('100');
  const [formAllowLate, setFormAllowLate] = useState(true);
  const [formAttachments, setFormAttachments] = useState<AssignmentFileAttachment[]>([]);
  const [formRubric, setFormRubric] = useState<AssignmentRubricCriterion[]>([]);

  const eligibleCourses = useMemo(() => {
    return db.courses.filter((c) => {
      if (isProfessor) return profCourseIds.has(c.id);
      if (isStudent) return studentCourseIds.has(c.id);
      if (activeScope !== 'DREG' && c.entityId !== activeScope) return false;
      return true;
    });
  }, [db.courses, isProfessor, isStudent, profCourseIds, studentCourseIds, activeScope]);

  useEffect(() => {
    setCourseFilter('TOUS');
    setSelectedAssignmentId(null);
    setSelectedRosterStudentId(null);
  }, [activeScope]);

  // Liste des étudiants inscrits à un cours donné (pour le registre complet Classroom)
  const getEnrolledStudentsForCourse = useMemo(() => {
    const cache = new Map<string, Student[]>();
    return (courseId: string): Student[] => {
      if (cache.has(courseId)) return cache.get(courseId)!;
      const course = coursesById[courseId];
      if (!course) return [];
      const enrolledIds = new Set<string>();
      db.enrollments.forEach((e) => {
        if (
          e.coursObligatoiresIds.includes(courseId) ||
          e.coursOptionnelsIds.includes(courseId)
        ) {
          enrolledIds.add(e.studentId);
        }
      });
      let roster = db.students.filter((s) => enrolledIds.has(s.id));
      if (roster.length === 0) {
        roster = db.students.filter(
          (s) =>
            s.entityId === course.entityId &&
            s.programId === course.programId &&
            s.statut !== 'ABANDON' &&
            s.statut !== 'DOSSIER_FERME'
        );
      }
      roster.sort((a, b) => a.nom.localeCompare(b.nom));
      cache.set(courseId, roster);
      return roster;
    };
  }, [coursesById, db.enrollments, db.students]);

  const mySubmissionsMap = useMemo(() => {
    if (!me) return new Map<string, AssignmentSubmission>();
    return new Map(
      db.assignmentSubmissions
        .filter((s) => s.studentId === me.id)
        .map((s) => [s.assignmentId, s])
    );
  }, [db.assignmentSubmissions, me]);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const visibleAssignments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return db.assignments
      .filter((a) => {
        if (isStudent) {
          if (!me || a.entityId !== me.entityId) return false;
          if (!studentCourseIds.has(a.courseId)) return false;
        } else if (isProfessor) {
          if (!profCourseIds.has(a.courseId)) return false;
        } else if (activeScope !== 'DREG' && a.entityId !== activeScope) {
          return false;
        }
        if (courseFilter !== 'TOUS' && a.courseId !== courseFilter) return false;
        if (statusFilter !== 'TOUS' && a.statut !== statusFilter) return false;
        if (q) {
          const course = coursesById[a.courseId];
          const match =
            a.titre.toLowerCase().includes(q) ||
            (a.theme || '').toLowerCase().includes(q) ||
            (course?.code || '').toLowerCase().includes(q) ||
            (course?.titre || '').toLowerCase().includes(q);
          if (!match) return false;
        }
        if (isStudent && studentFilter !== 'TOUS') {
          const sub = mySubmissionsMap.get(a.id);
          const isTurnedIn =
            sub &&
            (sub.statut === 'SOUMIS' ||
              sub.statut === 'CORRIGE' ||
              sub.statut === 'RENDU_ETUDIANT');
          const isReturned = sub?.statut === 'RENDU_ETUDIANT';
          const isOverdue = !isTurnedIn && a.statut === 'OUVERT' && a.dateLimite < todayIso;

          if (studentFilter === 'A_REMETTRE' && isTurnedIn) return false;
          if (studentFilter === 'REMIS' && sub?.statut !== 'SOUMIS' && sub?.statut !== 'CORRIGE') {
            return false;
          }
          if (studentFilter === 'NOTES_RENDUES' && !isReturned) return false;
          if (studentFilter === 'EN_RETARD' && !isOverdue && !sub?.enRetard) return false;
        }
        return true;
      })
      .sort((a, b) => b.datePublication.localeCompare(a.datePublication));
  }, [
    db.assignments,
    isStudent,
    isProfessor,
    me,
    studentCourseIds,
    profCourseIds,
    activeScope,
    courseFilter,
    statusFilter,
    searchQuery,
    coursesById,
    studentFilter,
    mySubmissionsMap,
    todayIso,
  ]);

  const groupedByTheme = useMemo(() => {
    const groups = new Map<string, Assignment[]>();
    visibleAssignments.forEach((a) => {
      const key = a.theme?.trim() || 'Travaux généraux';
      const current = groups.get(key) || [];
      groups.set(key, [...current, a]);
    });
    return Array.from(groups.entries());
  }, [visibleAssignments]);

  const selectedAssignment = useMemo(() => {
    if (!selectedAssignmentId) return visibleAssignments[0] || null;
    return (
      visibleAssignments.find((a) => a.id === selectedAssignmentId) ||
      visibleAssignments[0] ||
      null
    );
  }, [visibleAssignments, selectedAssignmentId]);

  const mySelectedSubmission = useMemo(() => {
    if (!isStudent || !me || !selectedAssignment) return undefined;
    return mySubmissionsMap.get(selectedAssignment.id);
  }, [isStudent, me, selectedAssignment, mySubmissionsMap]);

  // Synchroniser le brouillon étudiant "Votre travail" lors du changement de devoir
  useEffect(() => {
    if (!isStudent || !selectedAssignment) return;
    const sub = mySubmissionsMap.get(selectedAssignment.id);
    setDraftFiles(getSubmissionFiles(sub));
    setDraftResponseText(sub?.contenuReponse || '');
  }, [isStudent, selectedAssignment?.id, mySubmissionsMap]);

  // Roster complet des étudiants pour le devoir sélectionné (vue Professeur / Admin)
  const assignmentRoster = useMemo(() => {
    if (!selectedAssignment || isStudent) return [];
    const enrolled = getEnrolledStudentsForCourse(selectedAssignment.courseId);
    const subsByStudent = new Map<string, AssignmentSubmission>();
    db.assignmentSubmissions
      .filter((s) => s.assignmentId === selectedAssignment.id)
      .forEach((s) => subsByStudent.set(s.studentId, s));

    // Inclure tout étudiant ayant remis même hors liste principale
    const studentList = [...enrolled];
    subsByStudent.forEach((_, sid) => {
      if (!studentList.some((st) => st.id === sid) && studentsById[sid]) {
        studentList.push(studentsById[sid]);
      }
    });

    const q = rosterSearch.trim().toLowerCase();
    return studentList
      .filter((st) => {
        if (!q) return true;
        return (
          `${st.prenom} ${st.nom}`.toLowerCase().includes(q) ||
          st.codeEtudiant.toLowerCase().includes(q)
        );
      })
      .map((student) => {
        const sub = subsByStudent.get(student.id);
        return { student, sub };
      });
  }, [
    selectedAssignment,
    isStudent,
    getEnrolledStudentsForCourse,
    db.assignmentSubmissions,
    studentsById,
    rosterSearch,
  ]);

  const activeRosterItem = useMemo(() => {
    if (assignmentRoster.length === 0) return null;
    if (selectedRosterStudentId) {
      const match = assignmentRoster.find((r) => r.student.id === selectedRosterStudentId);
      if (match) return match;
    }
    return (
      assignmentRoster.find((r) => r.sub?.statut === 'SOUMIS') ||
      assignmentRoster[0]
    );
  }, [assignmentRoster, selectedRosterStudentId]);

  // Synchroniser les champs de correction quand l'enseignant clique sur un étudiant
  useEffect(() => {
    if (isStudent || !selectedAssignment || !activeRosterItem) return;
    const sub = activeRosterItem.sub;
    const initialRubric: Record<string, number> = {};
    (selectedAssignment.rubric || []).forEach((crit) => {
      initialRubric[crit.id] = sub?.rubricScores?.[crit.id] ?? 0;
    });
    setGradingRubricScores(initialRubric);
    setGradingNoteInput(
      sub?.note !== null && sub?.note !== undefined ? String(sub.note) : ''
    );
    setGradingCommentInput(sub?.commentaireProf || '');
  }, [
    isStudent,
    selectedAssignment?.id,
    activeRosterItem?.student.id,
    activeRosterItem?.sub?.dateCorrection,
    activeRosterItem?.sub?.note,
  ]);

  const kpiStats = useMemo(() => {
    const openCount = visibleAssignments.filter((a) => a.statut === 'OUVERT').length;
    if (isStudent && me) {
      const submittedCount = visibleAssignments.filter((a) => {
        const st = mySubmissionsMap.get(a.id)?.statut;
        return st === 'SOUMIS' || st === 'CORRIGE' || st === 'RENDU_ETUDIANT';
      }).length;
      const returnedSubs = visibleAssignments
        .map((a) => ({ a, s: mySubmissionsMap.get(a.id) }))
        .filter((x) => x.s?.statut === 'RENDU_ETUDIANT' && x.s.note !== null && x.s.note !== undefined);
      const avgPct =
        returnedSubs.length > 0
          ? Math.round(
              returnedSubs.reduce(
                (acc, x) => acc + ((x.s!.note || 0) / x.a.baremeMax) * 100,
                0
              ) / returnedSubs.length
            )
          : null;
      return {
        total: visibleAssignments.length,
        openCount,
        col3Label: 'Travaux remis',
        col3Val: submittedCount,
        col3Sub: `${visibleAssignments.length - submittedCount} à remettre`,
        col4Label: 'Notes rendues',
        col4Val: returnedSubs.length,
        col4Sub: avgPct !== null ? `Moyenne : ${avgPct} %` : 'En attente de retour',
      };
    }

    const visibleIds = new Set(visibleAssignments.map((a) => a.id));
    const relatedSubs = db.assignmentSubmissions.filter((s) =>
      visibleIds.has(s.assignmentId)
    );
    const toGradeCount = relatedSubs.filter((s) => s.statut === 'SOUMIS').length;
    const returnedCount = relatedSubs.filter((s) => s.statut === 'RENDU_ETUDIANT').length;

    return {
      total: visibleAssignments.length,
      openCount,
      col3Label: 'À corriger',
      col3Val: toGradeCount,
      col3Sub: `${relatedSubs.filter((s) => s.statut !== 'ATTRIBUE').length} copies déposées`,
      col4Label: 'Notes rendues',
      col4Val: returnedCount,
      col4Sub: 'Copies restituées',
    };
  }, [visibleAssignments, isStudent, me, mySubmissionsMap, db.assignmentSubmissions]);

  const gradebookCourse = useMemo(() => {
    if (courseFilter !== 'TOUS' && coursesById[courseFilter]) {
      return coursesById[courseFilter];
    }
    if (selectedAssignment && coursesById[selectedAssignment.courseId]) {
      return coursesById[selectedAssignment.courseId];
    }
    return eligibleCourses[0] || null;
  }, [courseFilter, coursesById, selectedAssignment, eligibleCourses]);

  const gradebookData = useMemo(() => {
    if (!gradebookCourse) return { students: [], assignments: [] };
    const courseAssignments = db.assignments
      .filter((a) => a.courseId === gradebookCourse.id)
      .sort((a, b) => a.dateLimite.localeCompare(b.dateLimite));
    const courseStudents = getEnrolledStudentsForCourse(gradebookCourse.id);
    return { students: courseStudents, assignments: courseAssignments };
  }, [gradebookCourse, db.assignments, getEnrolledStudentsForCourse]);

  // Ouverture modale création / édition
  const openCreateEditor = () => {
    const defaultCourse =
      courseFilter !== 'TOUS' && eligibleCourses.some((c) => c.id === courseFilter)
        ? courseFilter
        : eligibleCourses[0]?.id || '';
    setEditingAssignmentId(null);
    setFormCourseId(defaultCourse);
    setFormTheme('Module 1 : Travaux pratiques');
    setFormType('DEVOIR');
    setFormTitle('');
    setFormDescription('');
    setFormConsignes('');
    setFormDateLimite('2026-06-20');
    setFormHeureLimite('23:59');
    setFormBareme('100');
    setFormAllowLate(true);
    setFormAttachments([]);
    setFormRubric([
      { id: `RUB-NEW-1`, titre: 'Qualité méthodologique', pointsMax: 40 },
      { id: `RUB-NEW-2`, titre: 'Analyse et justification', pointsMax: 40 },
      { id: `RUB-NEW-3`, titre: 'Présentation et synthèse', pointsMax: 20 },
    ]);
    setEditorOpen(true);
  };

  const openEditEditor = (a: Assignment) => {
    setEditingAssignmentId(a.id);
    setFormCourseId(a.courseId);
    setFormTheme(a.theme || 'Travaux généraux');
    setFormType(a.typeTravail || 'DEVOIR');
    setFormTitle(a.titre);
    setFormDescription(a.description);
    setFormConsignes(a.consignes);
    setFormDateLimite(a.dateLimite);
    setFormHeureLimite(a.heureLimite || '23:59');
    setFormBareme(String(a.baremeMax));
    setFormAllowLate(a.autoriserRemiseTardive ?? true);
    setFormAttachments(getAttachmentFilesForAssignment(a));
    setFormRubric(a.rubric ? [...a.rubric] : []);
    setEditorOpen(true);
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    const baremeNum = Number(formBareme);
    if (!Number.isFinite(baremeNum) || baremeNum < 10 || baremeNum > 100) {
      pushToast({
        titre: 'Barème invalide',
        message: 'Le barème doit être compris entre 10 et 100 points.',
        type: 'ERREUR',
      });
      return;
    }

    if (editingAssignmentId) {
      const res = await updateAssignment({
        assignmentId: editingAssignmentId,
        titre: formTitle,
        theme: formTheme,
        typeTravail: formType,
        description: formDescription,
        consignes: formConsignes,
        dateLimite: formDateLimite,
        heureLimite: formHeureLimite,
        baremeMax: baremeNum,
        autoriserRemiseTardive: formAllowLate,
        attachments: formAttachments,
        rubric: formRubric,
      });
      if (res.ok) setEditorOpen(false);
    } else {
      const res = await createAssignment({
        courseId: formCourseId,
        titre: formTitle,
        theme: formTheme,
        typeTravail: formType,
        description: formDescription,
        consignes: formConsignes,
        dateLimite: formDateLimite,
        heureLimite: formHeureLimite,
        baremeMax: baremeNum,
        autoriserRemiseTardive: formAllowLate,
        attachments: formAttachments,
        rubric: formRubric,
      });
      if (res.ok) {
        if (res.assignmentId) setSelectedAssignmentId(res.assignmentId);
        setEditorOpen(false);
      }
    }
  };

  const handleStudentTurnIn = async () => {
    if (!selectedAssignment || !me) return;
    const res = await submitAssignment({
      assignmentId: selectedAssignment.id,
      studentId: me.id,
      contenuReponse: draftResponseText,
      files: draftFiles,
    });
    if (!res.ok) {
      pushToast({
        titre: 'Remise impossible',
        message: res.message,
        type: 'ERREUR',
      });
    }
  };

  const handleStudentUnsubmit = async () => {
    if (!selectedAssignment || !me) return;
    const res = await unsubmitAssignment(selectedAssignment.id, me.id);
    if (!res.ok) {
      pushToast({
        titre: 'Action impossible',
        message: res.message,
        type: 'ERREUR',
      });
    }
  };

  const handleRubricScoreChange = (criterion: AssignmentRubricCriterion, valStr: string) => {
    const raw = Number(valStr);
    const bounded = Number.isFinite(raw)
      ? Math.max(0, Math.min(criterion.pointsMax, raw))
      : 0;
    const next = { ...gradingRubricScores, [criterion.id]: bounded };
    setGradingRubricScores(next);
    const sum = (selectedAssignment?.rubric || []).reduce(
      (acc, crit) => acc + (next[crit.id] ?? 0),
      0
    );
    const maxAllowed = selectedAssignment?.baremeMax || 100;
    setGradingNoteInput(String(Math.min(maxAllowed, Math.round(sum * 10) / 10)));
  };

  const handleProfessorGrade = async (returnToStudent: boolean) => {
    if (!selectedAssignment || !activeRosterItem?.sub) {
      pushToast({
        titre: 'Aucune copie déposée',
        message: 'Cet étudiant n’a pas encore déposé de copie à noter.',
        type: 'ALERTE',
      });
      return;
    }
    const parsed = parseStrictScore(gradingNoteInput);
    if (!parsed.ok || parsed.value === undefined) {
      pushToast({
        titre: 'Note invalide',
        message: parsed.message || 'Veuillez saisir une note numérique valide.',
        type: 'ERREUR',
      });
      return;
    }
    if (parsed.value > selectedAssignment.baremeMax) {
      pushToast({
        titre: 'Dépassement du barème',
        message: `La note ne peut pas dépasser ${selectedAssignment.baremeMax} points.`,
        type: 'ERREUR',
      });
      return;
    }
    await gradeAssignmentSubmission({
      submissionId: activeRosterItem.sub.id,
      note: parsed.value,
      commentaireProf: gradingCommentInput,
      rubricScores:
        (selectedAssignment.rubric?.length || 0) > 0 ? gradingRubricScores : undefined,
      returnToStudent,
    });
  };

  const handlePostClassComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAssignment || !classCommentText.trim()) return;
    const res = await addAssignmentComment({
      assignmentId: selectedAssignment.id,
      scope: 'CLASSE',
      contenu: classCommentText,
    });
    if (res.ok) setClassCommentText('');
  };

  const handlePostPrivateComment = async (e: React.FormEvent, targetStudentId: string) => {
    e.preventDefault();
    if (!selectedAssignment || !privateCommentText.trim()) return;
    const res = await addAssignmentComment({
      assignmentId: selectedAssignment.id,
      scope: 'PRIVE',
      studentId: targetStudentId,
      contenu: privateCommentText,
    });
    if (res.ok) setPrivateCommentText('');
  };

  if (isStudent && !me) {
    return (
      <div className="space-y-6">
        <PageHeader title={meta.titre} description={meta.description} />
        <EmptyState
          icon={<ClipboardList className="h-5 w-5" />}
          title="Dossier étudiant introuvable"
          description="Aucun dossier académique n’est associé à ce compte pour consulter les travaux et devoirs."
        />
      </div>
    );
  }

  const activeCourseBanner =
    courseFilter !== 'TOUS' ? coursesById[courseFilter] : null;
  const activeCourseProf = activeCourseBanner
    ? professorsById[activeCourseBanner.professeurId]
    : null;

  const isStudentLockedAfterReturn =
    mySelectedSubmission?.statut === 'RENDU_ETUDIANT';
  const isStudentSubmittedWaiting =
    mySelectedSubmission?.statut === 'SOUMIS' ||
    mySelectedSubmission?.statut === 'CORRIGE';
  const studentCanEditWork =
    Boolean(selectedAssignment) &&
    selectedAssignment?.statut === 'OUVERT' &&
    !isAuditor &&
    !isStudentSubmittedWaiting &&
    !isStudentLockedAfterReturn;

  return (
    <div className="space-y-5">
      <PageHeader
        title={meta.titre}
        description={meta.description}
        actions={
          canManageAssignments ? (
            <button
              type="button"
              onClick={openCreateEditor}
              disabled={eligibleCourses.length === 0}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Créer un devoir
            </button>
          ) : undefined
        }
      />

      {/* Indicateurs synthétiques */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Travaux publiés"
          value={kpiStats.total}
          subtext="Dans le cours sélectionné"
          icon={<ClipboardList className="h-4 w-4" />}
        />
        <KpiCard
          label="Devoirs ouverts"
          value={kpiStats.openCount}
          subtext="Dépôt de fichiers actif"
          icon={<Clock className="h-4 w-4" />}
        />
        <KpiCard
          label={kpiStats.col3Label}
          value={kpiStats.col3Val}
          subtext={kpiStats.col3Sub}
          icon={<UploadCloud className="h-4 w-4" />}
        />
        <KpiCard
          label={kpiStats.col4Label}
          value={kpiStats.col4Val}
          subtext={kpiStats.col4Sub}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </div>

      {/* Barre Classroom : Navigation par onglets + Sélecteur de cours & recherche */}
      <div className="space-y-3 rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-[#11192C]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
          {!isStudent ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'TRAVAUX', label: 'Travaux et devoirs', icon: FolderOpen },
                  { id: 'COPIES', label: 'Copies et correction', icon: Users },
                  { id: 'CARNET', label: 'Carnet de notes', icon: BookOpen },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = profTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setProfTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#14307A] text-white'
                        : 'text-[#475569] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'TRAVAUX', label: 'À faire et devoirs', icon: ClipboardList },
                  { id: 'NOTES', label: 'Mes notes de devoirs', icon: BookOpen },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = studentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStudentTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#14307A] text-white'
                        : 'text-[#475569] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#64748B]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un devoir ou thème..."
                className="w-48 rounded-lg border border-[#CBD5E1] bg-white py-1.5 pl-8 pr-3 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              />
            </div>
            <select
              aria-label="Filtrer par cours"
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
            >
              <option value="TOUS">Tous les cours ({eligibleCourses.length})</option>
              {eligibleCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.titre}
                </option>
              ))}
            </select>
            <select
              aria-label="Filtrer par statut"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'TOUS' | 'OUVERT' | 'CLOTURE')
              }
              className="rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
            >
              <option value="TOUS">Tous statuts</option>
              <option value="OUVERT">Ouverts</option>
              <option value="CLOTURE">Clôturés</option>
            </select>
          </div>
        </div>

        {/* Filtre rapide étudiant (À remettre / Remis / Notes rendues / En retard) */}
        {isStudent && studentTab === 'TRAVAUX' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'TOUS', label: 'Tous les travaux' },
                { id: 'A_REMETTRE', label: 'À remettre' },
                { id: 'REMIS', label: 'Remis (en attente)' },
                { id: 'NOTES_RENDUES', label: 'Notes rendues' },
                { id: 'EN_RETARD', label: 'En retard' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStudentFilter(f.id)}
                className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  studentFilter === f.id
                    ? 'border-[#14307A] bg-[#E8EEFB] font-semibold text-[#14307A] dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'border-[#E3E8EF] bg-white text-[#475569] hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0B1222] dark:text-slate-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {/* En-tête de classe lorsqu'un cours précis est sélectionné */}
        {activeCourseBanner && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-4 py-3 dark:border-slate-800 dark:bg-[#0B1222]">
            <div>
              <div className="text-[11px] font-semibold tracking-wide text-[#14307A] uppercase dark:text-blue-400">
                {activeCourseBanner.entityId} · {activeCourseBanner.code} ·{' '}
                {activeCourseBanner.credits} crédits
              </div>
              <div className="mt-0.5 font-display text-sm font-bold text-[#0F172A] dark:text-slate-100">
                {activeCourseBanner.titre}
              </div>
            </div>
            <div className="text-right text-xs text-[#475569] dark:text-slate-400">
              <div>
                Titulaire :{' '}
                <span className="font-semibold text-[#0F172A] dark:text-slate-200">
                  {activeCourseProf
                    ? `${activeCourseProf.grade} ${activeCourseProf.prenom} ${activeCourseProf.nom}`
                    : 'Non assigné'}
                </span>
              </div>
              <div className="font-mono-tabular text-[11px]">
                {getEnrolledStudentsForCourse(activeCourseBanner.id).length} étudiant(s) inscrit(s)
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* VUE 1 (PROFESSEUR / ADMIN) : CARNET DE NOTES DU COURS                 */}
      {/* ===================================================================== */}
      {!isStudent && profTab === 'CARNET' && (
        <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                Carnet de notes des devoirs —{' '}
                {gradebookCourse
                  ? `${gradebookCourse.code} · ${gradebookCourse.titre}`
                  : 'Aucun cours'}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Cliquez sur une cellule pour ouvrir et corriger la copie de l’étudiant dans l’espace de notation.
              </p>
            </div>
            {eligibleCourses.length > 1 && (
              <select
                value={gradebookCourse?.id || ''}
                onChange={(e) => setCourseFilter(e.target.value)}
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              >
                {eligibleCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.titre}
                  </option>
                ))}
              </select>
            )}
          </div>

          {!gradebookCourse || gradebookData.assignments.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="Aucun devoir dans ce cours"
              description="Créez un devoir pour suivre le carnet de notes de la classe."
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#E3E8EF] dark:border-slate-800">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3E8EF] bg-[#F8FAFC] dark:border-slate-800 dark:bg-[#0B1222]">
                    <th className="px-3.5 py-2.5 font-semibold text-[#334155] dark:text-slate-300">
                      Étudiant
                    </th>
                    {gradebookData.assignments.map((a) => (
                      <th
                        key={a.id}
                        className="px-3 py-2.5 font-semibold text-[#334155] dark:text-slate-300"
                      >
                        <div className="max-w-[160px] truncate" title={a.titre}>
                          {a.titre}
                        </div>
                        <div className="font-mono-tabular text-[10px] font-normal text-[#64748B] dark:text-slate-400">
                          Éch. {a.dateLimite} · /{a.baremeMax}
                        </div>
                      </th>
                    ))}
                    <th className="px-3.5 py-2.5 text-right font-semibold text-[#14307A] dark:text-blue-300">
                      Moyenne
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                  {gradebookData.students.map((stu) => {
                    let sumPct = 0;
                    let countGraded = 0;
                    return (
                      <tr
                        key={stu.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40"
                      >
                        <td className="px-3.5 py-2.5">
                          <div className="font-semibold text-[#0F172A] dark:text-slate-100">
                            {stu.prenom} {stu.nom}
                          </div>
                          <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                            {stu.codeEtudiant}
                          </div>
                        </td>
                        {gradebookData.assignments.map((a) => {
                          const sub = db.assignmentSubmissions.find(
                            (s) => s.assignmentId === a.id && s.studentId === stu.id
                          );
                          if (
                            sub &&
                            sub.note !== null &&
                            sub.note !== undefined &&
                            (sub.statut === 'CORRIGE' || sub.statut === 'RENDU_ETUDIANT')
                          ) {
                            sumPct += (sub.note / a.baremeMax) * 100;
                            countGraded += 1;
                          }
                          return (
                            <td key={a.id} className="px-3 py-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedAssignmentId(a.id);
                                  setSelectedRosterStudentId(stu.id);
                                  setProfTab('COPIES');
                                }}
                                className="w-full rounded border border-transparent px-2 py-1 text-left transition-colors hover:border-[#CBD5E1] hover:bg-white dark:hover:border-slate-700 dark:hover:bg-[#0B1222]"
                              >
                                {!sub || sub.statut === 'ATTRIBUE' ? (
                                  <span className="text-[#94A3B8]">Non remis</span>
                                ) : sub.statut === 'SOUMIS' ? (
                                  <span className="font-semibold text-[#14307A] dark:text-blue-400">
                                    Remis (à noter)
                                  </span>
                                ) : (
                                  <span className="font-mono-tabular font-bold text-[#0E9F6E] dark:text-emerald-400">
                                    {sub.note}/{a.baremeMax}
                                    {sub.statut === 'CORRIGE' ? ' (brouillon)' : ''}
                                  </span>
                                )}
                              </button>
                            </td>
                          );
                        })}
                        <td className="font-mono-tabular px-3.5 py-2.5 text-right font-bold text-[#0F172A] dark:text-slate-100">
                          {countGraded > 0 ? `${Math.round(sumPct / countGraded)} %` : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* VUE 2 (PROFESSEUR / ADMIN) : COPIES ET CORRECTION (CLASSROOM SPLIT)   */}
      {/* ===================================================================== */}
      {!isStudent && profTab === 'COPIES' && (
        <>
          {visibleAssignments.length === 0 || !selectedAssignment ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="Aucun devoir à corriger"
              description="Sélectionnez ou publiez un devoir pour consulter les copies des étudiants."
            />
          ) : (
            <div className="space-y-4">
              {/* Barre supérieure de sélection du devoir + bouton "Tout rendre" */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#11192C]">
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
                  <label
                    htmlFor="grading-assign-select"
                    className="text-xs font-semibold text-[#475569] dark:text-slate-400"
                  >
                    Devoir évalué :
                  </label>
                  <select
                    id="grading-assign-select"
                    value={selectedAssignment.id}
                    onChange={(e) => {
                      setSelectedAssignmentId(e.target.value);
                      setSelectedRosterStudentId(null);
                    }}
                    className="max-w-md flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
                  >
                    {visibleAssignments.map((a) => (
                      <option key={a.id} value={a.id}>
                        {coursesById[a.courseId]?.code} · {a.titre} (/{a.baremeMax})
                      </option>
                    ))}
                  </select>
                </div>

                {canManageAssignments && (
                  <button
                    type="button"
                    onClick={() => returnAssignmentGradesBulk(selectedAssignment.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B825A]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Rendre toutes les copies notées
                  </button>
                )}
              </div>

              <div className="grid gap-4 lg:grid-cols-12">
                {/* Colonne gauche : Liste complète des étudiants du cours */}
                <div className="space-y-3 rounded-xl border border-[#E3E8EF] bg-white p-4 lg:col-span-4 dark:border-slate-800 dark:bg-[#11192C]">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                      Étudiants ({assignmentRoster.length})
                    </h3>
                    <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                      {assignmentRoster.filter((r) => r.sub?.statut === 'SOUMIS').length} à noter
                    </span>
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[#64748B]" />
                    <input
                      type="text"
                      value={rosterSearch}
                      onChange={(e) => setRosterSearch(e.target.value)}
                      placeholder="Filtrer par nom ou code..."
                      className="w-full rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] py-1.5 pl-8 pr-3 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
                    />
                  </div>

                  <div className="max-h-[540px] divide-y divide-[#E3E8EF] overflow-y-auto rounded-lg border border-[#E3E8EF] dark:divide-slate-800 dark:border-slate-800">
                    {assignmentRoster.map(({ student, sub }) => {
                      const isActive = activeRosterItem?.student.id === student.id;
                      const stStatus = sub?.statut || 'ATTRIBUE';
                      return (
                        <button
                          key={student.id}
                          type="button"
                          onClick={() => setSelectedRosterStudentId(student.id)}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors ${
                            isActive
                              ? 'bg-[#E8EEFB] dark:bg-blue-950/40'
                              : 'bg-white hover:bg-slate-50 dark:bg-[#11192C] dark:hover:bg-slate-900/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-[#0F172A] dark:text-slate-100">
                              {student.prenom} {student.nom}
                            </div>
                            <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                              {student.codeEtudiant}
                              {sub?.enRetard ? ' · En retard' : ''}
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            {stStatus === 'RENDU_ETUDIANT' || stStatus === 'CORRIGE' ? (
                              <span className="font-mono-tabular text-xs font-bold text-[#0E9F6E] dark:text-emerald-400">
                                {sub?.note}/{selectedAssignment.baremeMax}
                              </span>
                            ) : stStatus === 'SOUMIS' ? (
                              <span className="text-[11px] font-semibold text-[#14307A] dark:text-blue-400">
                                Remis
                              </span>
                            ) : (
                              <span className="text-[11px] text-[#94A3B8]">Attribué</span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Colonne droite : Copie, fichiers joints, grille d'évaluation & commentaires privés */}
                <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-8 dark:border-slate-800 dark:bg-[#11192C]">
                  {!activeRosterItem ? (
                    <EmptyState
                      icon={<Users className="h-5 w-5" />}
                      title="Aucun étudiant sélectionné"
                      description="Sélectionnez un étudiant dans la liste pour inspecter et corriger sa copie."
                    />
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E3E8EF] pb-3.5 dark:border-slate-800">
                        <div>
                          <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                            {activeRosterItem.student.prenom} {activeRosterItem.student.nom}
                          </h3>
                          <div className="font-mono-tabular mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                            {activeRosterItem.student.codeEtudiant}
                            {activeRosterItem.sub?.dateRemise
                              ? ` · Remis le ${activeRosterItem.sub.dateRemise}`
                              : ' · Aucune remise enregistrée'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {activeRosterItem.sub?.enRetard && (
                            <StatusBadge status="EN_RETARD_REMISE" />
                          )}
                          <StatusBadge
                            status={activeRosterItem.sub?.statut || 'ATTRIBUE'}
                          />
                        </div>
                      </div>

                      {/* Pièces jointes remises par l'étudiant */}
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
                          Fichiers et travaux remis
                        </h4>
                        {(() => {
                          const subFiles = getSubmissionFiles(activeRosterItem.sub);
                          const hasAnswer = Boolean(
                            activeRosterItem.sub?.contenuReponse?.trim()
                          );
                          if (subFiles.length === 0 && !hasAnswer) {
                            return (
                              <div className="rounded-lg border border-dashed border-[#CBD5E1] px-4 py-5 text-center text-xs text-[#64748B] dark:border-slate-700 dark:text-slate-400">
                                L’étudiant n’a pas encore téléversé de fichier ni rédigé de réponse pour ce devoir.
                              </div>
                            );
                          }
                          return (
                            <div className="space-y-3">
                              {subFiles.length > 0 && (
                                <div className="grid gap-2 sm:grid-cols-2">
                                  {subFiles.map((file) => (
                                    <div
                                      key={file.id}
                                      className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-2.5 dark:border-slate-800 dark:bg-[#0B1222]"
                                    >
                                      <div className="flex min-w-0 items-center gap-2">
                                        {renderFileIcon(file)}
                                        <div className="min-w-0">
                                          <div className="truncate text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                                            {file.nom}
                                          </div>
                                          <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                                            {file.lienExterne
                                              ? 'Lien externe'
                                              : formatFileSize(file.tailleOctets)}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="flex shrink-0 items-center gap-1">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setPreviewAttachment({
                                              file,
                                              contextLabel: `${activeRosterItem.student.prenom} ${activeRosterItem.student.nom} — ${selectedAssignment.titre}`,
                                            })
                                          }
                                          title="Aperçu"
                                          className="rounded border border-[#CBD5E1] bg-white p-1.5 text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#11192C] dark:text-blue-300"
                                        >
                                          <Eye className="h-3.5 w-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            downloadAttachment(
                                              file,
                                              `${activeRosterItem.student.prenom} ${activeRosterItem.student.nom}`
                                            )
                                          }
                                          title="Télécharger"
                                          className="rounded border border-[#CBD5E1] bg-white p-1.5 text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-300"
                                        >
                                          <Download className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                              {hasAnswer && (
                                <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-xs leading-relaxed text-[#0F172A] dark:border-slate-800 dark:bg-[#0B1222] dark:text-slate-200">
                                  <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-slate-400">
                                    Réponse écrite de l’étudiant
                                  </div>
                                  {activeRosterItem.sub?.contenuReponse}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </div>

                      {/* Grille d'évaluation & notation */}
                      {canManageAssignments &&
                        activeRosterItem.sub &&
                        activeRosterItem.sub.statut !== 'ATTRIBUE' && (
                          <div className="space-y-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-[#0B1222]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h4 className="font-display text-xs font-bold uppercase tracking-wide text-[#14307A] dark:text-blue-300">
                                Évaluation & barème (/{selectedAssignment.baremeMax})
                              </h4>
                              <div className="flex items-center gap-2">
                                <label
                                  htmlFor="prof-grade-total"
                                  className="text-xs font-semibold text-[#334155] dark:text-slate-300"
                                >
                                  Note finale :
                                </label>
                                <input
                                  id="prof-grade-total"
                                  type="number"
                                  step="0.5"
                                  min={0}
                                  max={selectedAssignment.baremeMax}
                                  value={gradingNoteInput}
                                  onChange={(e) => setGradingNoteInput(e.target.value)}
                                  className="font-mono-tabular w-24 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-bold text-[#0F172A] dark:border-slate-700 dark:bg-[#11192C] dark:text-white"
                                />
                                <span className="font-mono-tabular text-xs text-[#64748B] dark:text-slate-400">
                                  / {selectedAssignment.baremeMax}
                                </span>
                              </div>
                            </div>

                            {selectedAssignment.rubric &&
                              selectedAssignment.rubric.length > 0 && (
                                <div className="space-y-2 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
                                  <div className="text-[11px] font-semibold text-[#475569] dark:text-slate-400">
                                    Grille d’évaluation détaillée (le total se met à jour automatiquement)
                                  </div>
                                  {selectedAssignment.rubric.map((crit) => (
                                    <div
                                      key={crit.id}
                                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E3E8EF] bg-white px-3 py-2 dark:border-slate-800 dark:bg-[#11192C]"
                                    >
                                      <div className="min-w-0 flex-1">
                                        <div className="text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                                          {crit.titre}
                                        </div>
                                        {crit.description && (
                                          <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                                            {crit.description}
                                          </div>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="number"
                                          min={0}
                                          max={crit.pointsMax}
                                          step="0.5"
                                          value={gradingRubricScores[crit.id] ?? 0}
                                          onChange={(e) =>
                                            handleRubricScoreChange(crit, e.target.value)
                                          }
                                          className="font-mono-tabular w-16 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs font-semibold text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
                                        />
                                        <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                                          / {crit.pointsMax}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                            <div>
                              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                                Appréciation globale sur la copie
                              </label>
                              <textarea
                                rows={2}
                                value={gradingCommentInput}
                                onChange={(e) => setGradingCommentInput(e.target.value)}
                                placeholder="Points forts, axes d’amélioration..."
                                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-100"
                              />
                            </div>

                            <div className="flex flex-wrap justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleProfessorGrade(false)}
                                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-200"
                              >
                                Enregistrer (brouillon)
                              </button>
                              <button
                                type="button"
                                onClick={() => handleProfessorGrade(true)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2561]"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Enregistrer et rendre la copie
                              </button>
                            </div>
                          </div>
                        )}

                      {/* Commentaires privés Professeur <-> Étudiant */}
                      <div className="space-y-2.5 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
                          <MessageSquare className="h-3.5 w-3.5" />
                          Commentaires privés avec {activeRosterItem.student.prenom}{' '}
                          {activeRosterItem.student.nom}
                        </h4>
                        <div className="space-y-2">
                          {(activeRosterItem.sub?.privateComments || []).length === 0 ? (
                            <p className="text-xs text-[#64748B] dark:text-slate-400">
                              Aucun échange privé sur cette copie pour le moment.
                            </p>
                          ) : (
                            (activeRosterItem.sub?.privateComments || []).map(
                              (c: AssignmentComment) => (
                                <div
                                  key={c.id}
                                  className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#0B1222]"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold text-[#0F172A] dark:text-slate-100">
                                      {c.auteurNom}
                                    </span>
                                    <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                                      {c.horodatage}
                                    </span>
                                  </div>
                                  <p className="mt-1 text-[#334155] dark:text-slate-300">
                                    {c.contenu}
                                  </p>
                                </div>
                              )
                            )
                          )}
                        </div>
                        {canManageAssignments && (
                          <form
                            onSubmit={(e) =>
                              handlePostPrivateComment(e, activeRosterItem.student.id)
                            }
                            className="flex gap-2"
                          >
                            <input
                              type="text"
                              value={privateCommentText}
                              onChange={(e) => setPrivateCommentText(e.target.value)}
                              placeholder={`Écrire un commentaire privé à ${activeRosterItem.student.prenom}...`}
                              className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
                            />
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1 rounded-lg bg-[#14307A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2561]"
                            >
                              <Send className="h-3.5 w-3.5" />
                              Envoyer
                            </button>
                          </form>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ===================================================================== */}
      {/* VUE 3 (ÉTUDIANT) : MES NOTES DE DEVOIRS                               */}
      {/* ===================================================================== */}
      {isStudent && studentTab === 'NOTES' && (
        <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
              Relevé de mes notes de devoirs et TP
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Seules les copies officiellement rendues par l’enseignant affichent leur note définitive.
            </p>
          </div>
          {visibleAssignments.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="Aucun devoir trouvé"
              description="Aucun travail pratique ou devoir ne correspond aux filtres sélectionnés."
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#E3E8EF] dark:border-slate-800">
              <table className="w-full min-w-[620px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3E8EF] bg-[#F8FAFC] dark:border-slate-800 dark:bg-[#0B1222]">
                    <th className="px-3.5 py-2.5 font-semibold text-[#334155] dark:text-slate-300">
                      Cours
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-[#334155] dark:text-slate-300">
                      Devoir
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-[#334155] dark:text-slate-300">
                      Date limite
                    </th>
                    <th className="px-3.5 py-2.5 font-semibold text-[#334155] dark:text-slate-300">
                      Statut
                    </th>
                    <th className="px-3.5 py-2.5 text-right font-semibold text-[#334155] dark:text-slate-300">
                      Note
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                  {visibleAssignments.map((a) => {
                    const sub = mySubmissionsMap.get(a.id);
                    const course = coursesById[a.courseId];
                    const showGrade =
                      sub?.statut === 'RENDU_ETUDIANT' &&
                      sub.note !== null &&
                      sub.note !== undefined;
                    return (
                      <tr
                        key={a.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40"
                      >
                        <td className="px-3.5 py-2.5 font-medium text-[#14307A] dark:text-blue-400">
                          {course?.code || a.courseId}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAssignmentId(a.id);
                              setStudentTab('TRAVAUX');
                            }}
                            className="font-semibold text-[#0F172A] hover:underline dark:text-slate-100"
                          >
                            {a.titre}
                          </button>
                        </td>
                        <td className="font-mono-tabular px-3.5 py-2.5 text-[#475569] dark:text-slate-400">
                          {a.dateLimite}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <StatusBadge
                            status={
                              sub?.statut === 'CORRIGE'
                                ? 'SOUMIS'
                                : sub?.statut || 'ATTRIBUE'
                            }
                          />
                        </td>
                        <td className="font-mono-tabular px-3.5 py-2.5 text-right font-bold text-[#0F172A] dark:text-white">
                          {showGrade ? `${sub!.note} / ${a.baremeMax}` : `— / ${a.baremeMax}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* VUE PRINCIPALE : TRAVAUX & DEVOIRS (GROUPÉS PAR THÈME + WORKSPACE)    */}
      {/* ===================================================================== */}
      {((!isStudent && profTab === 'TRAVAUX') || (isStudent && studentTab === 'TRAVAUX')) && (
        <>
          {visibleAssignments.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="h-5 w-5" />}
              title="Aucun devoir pour ces critères"
              description={
                isProfessor
                  ? 'Publiez un premier devoir avec pièces jointes et grille d’évaluation pour vos cours.'
                  : 'Aucun devoir n’est disponible avec les filtres actuels.'
              }
              action={
                canManageAssignments && eligibleCourses.length > 0 ? (
                  <button
                    type="button"
                    onClick={openCreateEditor}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Créer un devoir
                  </button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Colonne gauche : Travaux groupés par thème (style Google Classroom) */}
              <div className="space-y-4 lg:col-span-4">
                {groupedByTheme.map(([themeName, themeAssignments]) => (
                  <div key={themeName} className="space-y-2">
                    <div className="flex items-center justify-between border-b border-[#E3E8EF] pb-1.5 dark:border-slate-800">
                      <h3 className="font-display text-xs font-bold uppercase tracking-wide text-[#14307A] dark:text-blue-400">
                        {themeName}
                      </h3>
                      <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                        {themeAssignments.length}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {themeAssignments.map((assign) => {
                        const course = coursesById[assign.courseId];
                        const isSelected = selectedAssignment?.id === assign.id;
                        const mySub = isStudent ? mySubmissionsMap.get(assign.id) : undefined;
                        const attCount = getAttachmentFilesForAssignment(assign).length;
                        const rosterCount = getEnrolledStudentsForCourse(assign.courseId).length;
                        const subs = db.assignmentSubmissions.filter(
                          (s) => s.assignmentId === assign.id && s.statut !== 'ATTRIBUE'
                        );
                        const returnedCount = subs.filter(
                          (s) => s.statut === 'RENDU_ETUDIANT'
                        ).length;

                        return (
                          <button
                            key={assign.id}
                            type="button"
                            onClick={() => setSelectedAssignmentId(assign.id)}
                            className={`w-full rounded-xl border p-3.5 text-left transition-colors ${
                              isSelected
                                ? 'border-[#14307A] bg-[#F4F7FC] dark:border-blue-500 dark:bg-blue-950/30'
                                : 'border-[#E3E8EF] bg-white hover:border-[#CBD5E1] dark:border-slate-800 dark:bg-[#11192C] dark:hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[11px] font-semibold text-[#14307A] dark:text-blue-400">
                                  {course?.code || assign.courseId} ·{' '}
                                  {TYPE_TRAVAIL_LABELS[assign.typeTravail || 'DEVOIR']}
                                </div>
                                <h4 className="mt-1 font-display text-sm font-bold text-[#0F172A] dark:text-slate-100">
                                  {assign.titre}
                                </h4>
                              </div>
                              <StatusBadge status={assign.statut} />
                            </div>

                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E3E8EF] pt-2 text-[11px] text-[#64748B] dark:border-slate-800 dark:text-slate-400">
                              <span className="font-mono-tabular">
                                Éch. {assign.dateLimite}
                                {attCount > 0 ? ` · ${attCount} fichier(s)` : ''}
                              </span>
                              {isStudent ? (
                                mySub?.statut === 'RENDU_ETUDIANT' ? (
                                  <span className="font-mono-tabular font-bold text-[#0E9F6E] dark:text-emerald-400">
                                    {mySub.note}/{assign.baremeMax}
                                  </span>
                                ) : mySub?.statut === 'SOUMIS' || mySub?.statut === 'CORRIGE' ? (
                                  <span className="font-semibold text-[#14307A] dark:text-blue-400">
                                    Remis
                                  </span>
                                ) : assign.dateLimite < todayIso && assign.statut === 'OUVERT' ? (
                                  <span className="font-semibold text-[#C8102E] dark:text-rose-400">
                                    En retard
                                  </span>
                                ) : (
                                  <span className="font-medium text-[#B45309] dark:text-amber-400">
                                    Attribué
                                  </span>
                                )
                              ) : (
                                <span className="font-mono-tabular font-medium">
                                  {subs.length}/{rosterCount} remis · {returnedCount} rendus
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Colonne droite : Détail complet + "Votre travail" (étudiant) ou Synthèse (prof) */}
              {selectedAssignment && (
                <div className="space-y-5 lg:col-span-8">
                  <div className="grid gap-5 xl:grid-cols-12">
                    {/* Instructions, pièces jointes du cours, barème & commentaires de classe */}
                    <div
                      className={`space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C] ${
                        isStudent ? 'xl:col-span-7' : 'xl:col-span-12'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E3E8EF] pb-4 dark:border-slate-800">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#14307A] dark:text-blue-400">
                            {selectedAssignment.entityId} ·{' '}
                            {coursesById[selectedAssignment.courseId]?.code} —{' '}
                            {coursesById[selectedAssignment.courseId]?.titre}
                          </div>
                          <h2 className="mt-1 font-display text-lg font-bold text-[#0F172A] dark:text-white">
                            {selectedAssignment.titre}
                          </h2>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
                            <span>
                              {professorsById[selectedAssignment.professeurId]
                                ? `${professorsById[selectedAssignment.professeurId].grade} ${professorsById[selectedAssignment.professeurId].prenom} ${professorsById[selectedAssignment.professeurId].nom}`
                                : 'Enseignant'}
                            </span>
                            <span>·</span>
                            <span className="font-mono-tabular">
                              Publié le {selectedAssignment.datePublication}
                            </span>
                            <span>·</span>
                            <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-slate-200">
                              Échéance : {selectedAssignment.dateLimite} à{' '}
                              {selectedAssignment.heureLimite || '23:59'}
                            </span>
                            <span>·</span>
                            <span className="font-mono-tabular font-semibold">
                              {selectedAssignment.baremeMax} points
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={selectedAssignment.statut} />
                          {canManageAssignments && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditEditor(selectedAssignment)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-200"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                                Modifier
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleAssignmentStatus(selectedAssignment.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-200"
                              >
                                {selectedAssignment.statut === 'OUVERT' ? (
                                  <>
                                    <Lock className="h-3.5 w-3.5" />
                                    Clôturer
                                  </>
                                ) : (
                                  <>
                                    <Unlock className="h-3.5 w-3.5" />
                                    Réouvrir
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setProfTab('COPIES')}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2561]"
                              >
                                <Users className="h-3.5 w-3.5" />
                                Voir les copies
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Description et consignes */}
                      <div className="space-y-3">
                        <p className="text-sm leading-relaxed text-[#0F172A] dark:text-slate-200">
                          {selectedAssignment.description}
                        </p>
                        <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-[#0B1222]">
                          <h4 className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
                            Consignes de remise
                          </h4>
                          <p className="mt-1 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
                            {selectedAssignment.consignes}
                          </p>
                        </div>
                      </div>

                      {/* Pièces jointes du cours (téléchargeables & prévisualisables) */}
                      {(() => {
                        const courseFiles = getAttachmentFilesForAssignment(selectedAssignment);
                        if (courseFiles.length === 0) return null;
                        return (
                          <div className="space-y-2">
                            <h4 className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
                              Documents supports ({courseFiles.length})
                            </h4>
                            <div className="grid gap-2 sm:grid-cols-2">
                              {courseFiles.map((file) => (
                                <div
                                  key={file.id}
                                  className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-2.5 dark:border-slate-800 dark:bg-[#0B1222]"
                                >
                                  <div className="flex min-w-0 items-center gap-2">
                                    {renderFileIcon(file)}
                                    <div className="min-w-0">
                                      <div className="truncate text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                                        {file.nom}
                                      </div>
                                      <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                                        {file.lienExterne
                                          ? 'Lien externe'
                                          : formatFileSize(file.tailleOctets)}
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPreviewAttachment({
                                          file,
                                          contextLabel: selectedAssignment.titre,
                                        })
                                      }
                                      title="Aperçu du document"
                                      className="rounded border border-[#CBD5E1] bg-white p-1.5 text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#11192C] dark:text-blue-300"
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        downloadAttachment(file, selectedAssignment.titre)
                                      }
                                      title="Télécharger"
                                      className="rounded border border-[#CBD5E1] bg-white p-1.5 text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-300"
                                    >
                                      <Download className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Grille d'évaluation du devoir */}
                      {selectedAssignment.rubric && selectedAssignment.rubric.length > 0 && (
                        <div className="space-y-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
                            Grille d’évaluation ({selectedAssignment.rubric.length} critères)
                          </h4>
                          <div className="divide-y divide-[#E3E8EF] rounded-lg border border-[#E3E8EF] dark:divide-slate-800 dark:border-slate-800">
                            {selectedAssignment.rubric.map((crit) => {
                              const earned =
                                isStudent && mySelectedSubmission?.statut === 'RENDU_ETUDIANT'
                                  ? mySelectedSubmission.rubricScores?.[crit.id]
                                  : undefined;
                              return (
                                <div
                                  key={crit.id}
                                  className="flex items-start justify-between gap-3 px-3.5 py-2.5 text-xs"
                                >
                                  <div>
                                    <div className="font-semibold text-[#0F172A] dark:text-slate-100">
                                      {crit.titre}
                                    </div>
                                    {crit.description && (
                                      <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                                        {crit.description}
                                      </div>
                                    )}
                                  </div>
                                  <span className="font-mono-tabular shrink-0 font-bold text-[#14307A] dark:text-blue-300">
                                    {earned !== undefined
                                      ? `${earned} / ${crit.pointsMax} pts`
                                      : `${crit.pointsMax} pts`}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Commentaires de classe (Classroom Stream Comments) */}
                      <div className="space-y-2.5 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
                        <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
                          <MessageSquare className="h-3.5 w-3.5" />
                          Commentaires de classe ({(selectedAssignment.classComments || []).length})
                        </h4>
                        <div className="space-y-2">
                          {(selectedAssignment.classComments || []).length === 0 ? (
                            <p className="text-xs text-[#64748B] dark:text-slate-400">
                              Aucun commentaire de classe publié pour ce devoir.
                            </p>
                          ) : (
                            (selectedAssignment.classComments || []).map((c) => (
                              <div
                                key={c.id}
                                className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#0B1222]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-semibold text-[#0F172A] dark:text-slate-100">
                                    {c.auteurNom}
                                  </span>
                                  <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                                    {c.horodatage}
                                  </span>
                                </div>
                                <p className="mt-1 text-[#334155] dark:text-slate-300">
                                  {c.contenu}
                                </p>
                              </div>
                            ))
                          )}
                        </div>
                        {!isAuditor && (
                          <form onSubmit={handlePostClassComment} className="flex gap-2">
                            <input
                              type="text"
                              value={classCommentText}
                              onChange={(e) => setClassCommentText(e.target.value)}
                              placeholder="Ajouter un commentaire visible par la classe..."
                              className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
                            />
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#14307A] bg-white px-3 py-1.5 text-xs font-semibold text-[#14307A] hover:bg-[#F4F7FC] dark:border-blue-500 dark:bg-[#0B1222] dark:text-blue-300"
                            >
                              <Send className="h-3.5 w-3.5" />
                              Publier
                            </button>
                          </form>
                        )}
                      </div>
                    </div>

                    {/* Colonne droite dédiée étudiant : Carte "Votre travail" + Commentaires privés */}
                    {isStudent && (
                      <div className="space-y-4 xl:col-span-5">
                        <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
                          <div className="flex items-center justify-between gap-2 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                            <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                              Votre travail
                            </h3>
                            <StatusBadge
                              status={
                                mySelectedSubmission?.statut === 'CORRIGE'
                                  ? 'SOUMIS'
                                  : mySelectedSubmission?.enRetard &&
                                      mySelectedSubmission.statut === 'SOUMIS'
                                    ? 'EN_RETARD_REMISE'
                                    : mySelectedSubmission?.statut || 'ATTRIBUE'
                              }
                            />
                          </div>

                          {/* Résultat noté et rendu par l'enseignant */}
                          {isStudentLockedAfterReturn && mySelectedSubmission && (
                            <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                                  Note officielle rendue
                                </span>
                                <span className="font-mono-tabular text-base font-bold text-[#0E9F6E] dark:text-emerald-300">
                                  {mySelectedSubmission.note} / {selectedAssignment.baremeMax}
                                </span>
                              </div>
                              {mySelectedSubmission.commentaireProf && (
                                <p className="text-xs text-emerald-900 dark:text-emerald-200">
                                  <span className="font-semibold">Appréciation : </span>
                                  {mySelectedSubmission.commentaireProf}
                                </p>
                              )}
                              {mySelectedSubmission.corrigePar && (
                                <div className="text-[11px] text-emerald-800 dark:text-emerald-300">
                                  Évalué par {mySelectedSubmission.corrigePar}
                                  {mySelectedSubmission.renduLe
                                    ? ` · Rendu le ${mySelectedSubmission.renduLe}`
                                    : ''}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Zone de téléversement réelle (drag & drop + input file + lien) */}
                          <AttachmentUploadZone
                            files={draftFiles}
                            onChange={setDraftFiles}
                            maxMb={db.platformConfig.tailleMaxImportMo}
                            disabled={!studentCanEditWork}
                            label="Téléverser votre devoir (PDF, Word, Excel, Image…)"
                            onError={(msg) =>
                              pushToast({
                                titre: 'Fichier non accepté',
                                message: msg,
                                type: 'ERREUR',
                              })
                            }
                          />

                          {/* Aperçu / téléchargement des fichiers déjà attachés dans Votre travail */}
                          {draftFiles.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {draftFiles.map((file) => (
                                <div key={`act-${file.id}`} className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewAttachment({
                                        file,
                                        contextLabel: `Votre travail — ${selectedAssignment.titre}`,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#14307A] hover:bg-white dark:border-slate-700 dark:bg-[#0B1222] dark:text-blue-300"
                                  >
                                    <Eye className="h-3 w-3" />
                                    Aperçu ({file.nom.slice(0, 18)}
                                    {file.nom.length > 18 ? '…' : ''})
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      downloadAttachment(file, selectedAssignment.titre)
                                    }
                                    className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-1 text-[11px] font-medium text-[#334155] hover:bg-white dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-300"
                                  >
                                    <Download className="h-3 w-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                              Note ou réponse rédigée (facultatif si fichier joint)
                            </label>
                            <textarea
                              rows={3}
                              disabled={!studentCanEditWork}
                              value={draftResponseText}
                              onChange={(e) => setDraftResponseText(e.target.value)}
                              placeholder="Ajoutez une synthèse écrite ou un message accompagnant votre fichier..."
                              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] disabled:bg-slate-50 disabled:text-[#64748B] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100 dark:disabled:bg-slate-900"
                            />
                          </div>

                          {/* Boutons d'action Google Classroom : Remettre / Annuler la remise */}
                          {selectedAssignment.statut === 'CLOTURE' ? (
                            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                              <Lock className="h-3.5 w-3.5 shrink-0" />
                              Ce devoir est clôturé : les remises ne sont plus modifiables.
                            </div>
                          ) : isStudentSubmittedWaiting ? (
                            <div className="space-y-2">
                              <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                                Remis le {mySelectedSubmission?.dateRemise}
                              </div>
                              <button
                                type="button"
                                onClick={handleStudentUnsubmit}
                                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-200"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Annuler la remise pour modifier
                              </button>
                            </div>
                          ) : !isStudentLockedAfterReturn ? (
                            <button
                              type="button"
                              onClick={handleStudentTurnIn}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561]"
                            >
                              <Send className="h-3.5 w-3.5" />
                              Remettre le devoir
                            </button>
                          ) : null}
                        </div>

                        {/* Commentaires privés avec l'enseignant */}
                        {me && (
                          <div className="space-y-3 rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-[#11192C]">
                            <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#475569] dark:text-slate-400">
                              <MessageSquare className="h-3.5 w-3.5" />
                              Commentaires privés (avec le professeur)
                            </h4>
                            <div className="space-y-2">
                              {(mySelectedSubmission?.privateComments || []).length === 0 ? (
                                <p className="text-xs text-[#64748B] dark:text-slate-400">
                                  Posez une question privée à votre enseignant sur ce devoir.
                                </p>
                              ) : (
                                (mySelectedSubmission?.privateComments || []).map((c) => (
                                  <div
                                    key={c.id}
                                    className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#0B1222]"
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-semibold text-[#0F172A] dark:text-slate-100">
                                        {c.auteurNom}
                                      </span>
                                      <span className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                                        {c.horodatage}
                                      </span>
                                    </div>
                                    <p className="mt-1 text-[#334155] dark:text-slate-300">
                                      {c.contenu}
                                    </p>
                                  </div>
                                ))
                              )}
                            </div>
                            <form
                              onSubmit={(e) => handlePostPrivateComment(e, me.id)}
                              className="flex gap-2"
                            >
                              <input
                                type="text"
                                value={privateCommentText}
                                onChange={(e) => setPrivateCommentText(e.target.value)}
                                placeholder="Message privé à l’enseignant..."
                                className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
                              />
                              <button
                                type="submit"
                                className="inline-flex items-center gap-1 rounded-lg bg-[#14307A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2561]"
                              >
                                <Send className="h-3.5 w-3.5" />
                              </button>
                            </form>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ===================================================================== */}
      {/* MODALE CRÉATION / ÉDITION DE DEVOIR (PIÈCES JOINTES & GRILLE)         */}
      {/* ===================================================================== */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingAssignmentId ? 'Modifier le devoir' : 'Créer un devoir'}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveEditor} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Cours concerné *
              </label>
              <select
                required
                disabled={Boolean(editingAssignmentId)}
                value={formCourseId}
                onChange={(e) => setFormCourseId(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] disabled:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              >
                {eligibleCourses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.entityId} · {c.code} — {c.titre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Type de travail
              </label>
              <select
                value={formType}
                onChange={(e) =>
                  setFormType(e.target.value as NonNullable<Assignment['typeTravail']>)
                }
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              >
                <option value="DEVOIR">Devoir</option>
                <option value="TP">Travaux pratiques (TP)</option>
                <option value="QUESTIONNAIRE">Questionnaire</option>
                <option value="DOCUMENTATION">Documentation</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Intitulé du devoir *
              </label>
              <input
                type="text"
                required
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="Ex. Étude de cas sur la fertilité des sols"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Thème / Chapitre
              </label>
              <input
                type="text"
                value={formTheme}
                onChange={(e) => setFormTheme(e.target.value)}
                placeholder="Ex. Module 1 : Pédologie"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Date limite *
              </label>
              <input
                type="date"
                required
                value={formDateLimite}
                onChange={(e) => setFormDateLimite(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Heure limite
              </label>
              <input
                type="time"
                value={formHeureLimite}
                onChange={(e) => setFormHeureLimite(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Barème max (10–100) *
              </label>
              <input
                type="number"
                min={10}
                max={100}
                required
                value={formBareme}
                onChange={(e) => setFormBareme(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
              Description pédagogique *
            </label>
            <textarea
              required
              rows={2}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
              Consignes détaillées *
            </label>
            <textarea
              required
              rows={2}
              value={formConsignes}
              onChange={(e) => setFormConsignes(e.target.value)}
              placeholder="Format attendu, documents à joindre, critères d’évaluation..."
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
            />
          </div>

          {/* Téléversement réel de documents supports par l'enseignant */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
              Documents supports & pièces jointes du cours
            </label>
            <AttachmentUploadZone
              files={formAttachments}
              onChange={setFormAttachments}
              maxMb={db.platformConfig.tailleMaxImportMo}
              label="Joindre un énoncé, jeu de données ou lien ressource"
              onError={(msg) =>
                pushToast({
                  titre: 'Pièce jointe refusée',
                  message: msg,
                  type: 'ERREUR',
                })
              }
            />
          </div>

          {/* Constructeur de grille d'évaluation */}
          <div className="space-y-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-[#0B1222]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                Grille d’évaluation (critères de correction)
              </span>
              <button
                type="button"
                onClick={() =>
                  setFormRubric([
                    ...formRubric,
                    {
                      id: `RUB-${Date.now()}-${formRubric.length}`,
                      titre: 'Nouveau critère',
                      pointsMax: 10,
                    },
                  ])
                }
                className="inline-flex items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-semibold text-[#14307A] dark:border-slate-700 dark:bg-[#11192C] dark:text-blue-300"
              >
                <Plus className="h-3 w-3" />
                Critère
              </button>
            </div>
            {formRubric.map((crit, idx) => (
              <div key={crit.id} className="flex items-center gap-2">
                <input
                  type="text"
                  value={crit.titre}
                  onChange={(e) =>
                    setFormRubric(
                      formRubric.map((r, i) =>
                        i === idx ? { ...r, titre: e.target.value } : r
                      )
                    )
                  }
                  placeholder="Titre du critère"
                  className="flex-1 rounded border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-100"
                />
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={crit.pointsMax}
                  onChange={(e) =>
                    setFormRubric(
                      formRubric.map((r, i) =>
                        i === idx ? { ...r, pointsMax: Number(e.target.value) || 0 } : r
                      )
                    )
                  }
                  className="font-mono-tabular w-20 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() =>
                    setFormRubric(formRubric.filter((_, i) => i !== idx))
                  }
                  className="rounded p-1 text-[#64748B] hover:text-[#C8102E]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {formRubric.length > 0 && (
              <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                Total des critères :{' '}
                {formRubric.reduce((acc, r) => acc + (r.pointsMax || 0), 0)} pts (barème fixé :{' '}
                {formBareme || 100} pts)
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 text-xs text-[#334155] dark:text-slate-300">
            <input
              type="checkbox"
              checked={formAllowLate}
              onChange={(e) => setFormAllowLate(e.target.checked)}
              className="rounded border-[#CBD5E1]"
            />
            Autoriser les remises tardives après la date limite (marquées « En retard »)
          </label>

          <div className="flex justify-end gap-2 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-xs font-medium text-[#334155] dark:border-slate-700 dark:text-slate-300"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
            >
              {editingAssignmentId ? 'Enregistrer les modifications' : 'Publier le devoir'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ===================================================================== */}
      {/* MODALE D'APERÇU INTÉGRÉ DE PIÈCE JOINTE (PDF / IMAGE / TEXTE / LIEN)  */}
      {/* ===================================================================== */}
      <Modal
        open={Boolean(previewAttachment)}
        onClose={() => setPreviewAttachment(null)}
        title={previewAttachment?.file.nom || 'Aperçu du document'}
        maxWidthClass="max-w-3xl"
      >
        {previewAttachment && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E8EF] pb-3 text-xs dark:border-slate-800">
              <div className="font-mono-tabular text-[#64748B] dark:text-slate-400">
                {previewAttachment.file.lienExterne
                  ? previewAttachment.file.lienExterne
                  : `${previewAttachment.file.typeMime} · ${formatFileSize(previewAttachment.file.tailleOctets)}`}
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadAttachment(
                    previewAttachment.file,
                    previewAttachment.contextLabel
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2561]"
              >
                {previewAttachment.file.lienExterne && !previewAttachment.file.dataUrl ? (
                  <>
                    <ExternalLink className="h-3.5 w-3.5" />
                    Ouvrir le lien
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    Télécharger le fichier
                  </>
                )}
              </button>
            </div>

            {(() => {
              const { file, contextLabel } = previewAttachment;
              const kind = getPreviewKind(file);
              const resolvedUrl =
                file.dataUrl || buildFallbackContentDataUrl(file, contextLabel);

              if (kind === 'link' && file.lienExterne) {
                return (
                  <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-6 text-center dark:border-slate-800 dark:bg-[#0B1222]">
                    <Link2 className="mx-auto h-8 w-8 text-[#14307A] dark:text-blue-400" />
                    <p className="mt-2 text-sm font-semibold text-[#0F172A] dark:text-white">
                      Ressource externe liée
                    </p>
                    <p className="mt-1 break-all font-mono-tabular text-xs text-[#64748B] dark:text-slate-400">
                      {file.lienExterne}
                    </p>
                  </div>
                );
              }

              if (kind === 'image' && file.dataUrl) {
                return (
                  <div className="flex max-h-[65vh] justify-center overflow-auto rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-[#0B1222]">
                    <img
                      src={file.dataUrl}
                      alt={file.nom}
                      className="max-h-[60vh] rounded object-contain"
                    />
                  </div>
                );
              }

              if (kind === 'pdf' && file.dataUrl) {
                return (
                  <iframe
                    title={file.nom}
                    src={file.dataUrl}
                    className="h-[65vh] w-full rounded-lg border border-[#E3E8EF] bg-white dark:border-slate-800"
                  />
                );
              }

              const decodedText = decodeTextDataUrl(resolvedUrl);
              if (decodedText !== null) {
                return (
                  <pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 font-mono text-xs leading-relaxed text-[#0F172A] dark:border-slate-800 dark:bg-[#0B1222] dark:text-slate-200">
                    {decodedText}
                  </pre>
                );
              }

              return (
                <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-6 text-center dark:border-slate-800 dark:bg-[#0B1222]">
                  <AlertTriangle className="mx-auto h-7 w-7 text-[#B45309] dark:text-amber-400" />
                  <p className="mt-2 text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                    Aperçu direct non pris en charge pour ce format ({file.typeMime}).
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                    Utilisez le bouton « Télécharger le fichier » ci-dessus pour l’ouvrir sur votre appareil.
                  </p>
                </div>
              );
            })()}
          </div>
        )}
      </Modal>
    </div>
  );
};
