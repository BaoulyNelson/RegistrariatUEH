// Modules 13 & 14 : Programmation des examens, Saisie, Modification (Note 7), Import Excel et Confidentialité des notes
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  History,
  Lock,
  Save,
  Upload,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import {
  downloadSampleGradesTemplate,
  exportRowsToExcel,
  parseGradesExcelFile,
  ParsedGradeImportRow,
} from '../services/excelHelper';
import {
  getProfessorCourseIds,
  parseStrictScore,
  resolveStudentForUser,
} from '../services/validationHelper';
import { FR } from '../i18n/fr';
import { EntityCode, GradeRecord } from '../types/academic';
import { EmptyState, Modal, PageHeader, StatusBadge } from '../components/ui/CommonUI';
import { ConfirmDangerModal } from '../components/ui/ConfirmDangerModal';

/* ============================================================================
 * MODULE 13 : PROGRAMMATION DES EXAMENS
 * ==========================================================================*/
export const ExamsModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    addExam,
    getModuleMeta,
    terms,
  } = useGP7();
  const examsMeta = getModuleMeta('exams');
  const [modalOpen, setModalOpen] = useState(false);

  const firstEntityId: EntityCode =
    Object.keys(db.entityConfigs)[0] || '';
  const defaultEntity: EntityCode =
    activeScope === 'DREG' ? firstEntityId : activeScope;
  const entCourses = useMemo(
    () =>
      activeScope === 'DREG'
        ? db.courses
        : db.courses.filter((c) => c.entityId === activeScope),
    [db.courses, activeScope]
  );
  const [courseId, setCourseId] = useState(entCourses[0]?.id || '');
  const [typeSession, setTypeSession] = useState<'ORDINAIRE' | 'REPRISE'>('ORDINAIRE');
  const [dateExamen, setDateExamen] = useState('2026-02-12');
  const [salle, setSalle] = useState(
    `Auditorium ${entCourses[0]?.entityId || defaultEntity}-1`
  );
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const first = entCourses[0];
    setCourseId(first?.id || '');
    setSalle(`Auditorium ${first?.entityId || defaultEntity}-1`);
  }, [activeScope, defaultEntity, entCourses]);

  const exams = useMemo(() => {
    if (activeRole === 'PROFESSEUR') {
      const profCourseIds = getProfessorCourseIds(db.courses, currentUser);
      return db.exams.filter((ex) => profCourseIds.has(ex.courseId));
    }
    if (activeRole === 'ETUDIANT') {
      const me = resolveStudentForUser(db.students, currentUser);
      if (!me) return [];
      const enrolledCourseIds = new Set<string>();
      db.enrollments
        .filter((e) => e.studentId === me.id)
        .forEach((e) => {
          e.coursObligatoiresIds.forEach((id) => enrolledCourseIds.add(id));
          e.coursOptionnelsIds.forEach((id) => enrolledCourseIds.add(id));
        });
      return db.exams.filter(
        (ex) =>
          ex.entityId === me.entityId &&
          (enrolledCourseIds.size > 0
            ? enrolledCourseIds.has(ex.courseId)
            : ex.programId === me.programId)
      );
    }
    return db.exams.filter(
      (ex) => activeScope === 'DREG' || ex.entityId === activeScope
    );
  }, [db.exams, db.courses, db.students, db.enrollments, activeScope, activeRole, currentUser]);

  const canProgramExam =
    activeRole !== 'ETUDIANT' &&
    activeRole !== 'PROFESSEUR' &&
    activeRole !== 'AUDITEUR';

  return (
    <div className="space-y-5">
      <PageHeader
        title={examsMeta.titre}
        description={examsMeta.description}
        actions={
          canProgramExam ? (
            <button
              type="button"
              onClick={() => {
                const first = entCourses[0];
                setCourseId(first?.id || '');
                setSalle(`Auditorium ${first?.entityId || defaultEntity}-1`);
                setFormError('');
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Calendar className="h-3.5 w-3.5" />
              Programmer une épreuve
            </button>
          ) : undefined
        }
      />

      {exams.length === 0 ? (
        <EmptyState
          title={terms.examsEmptyTitle}
          description={terms.examsEmptyDescription}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3">Entité · Cours</th>
                  <th className="px-4 py-3">Session</th>
                  <th className="px-4 py-3">Date & Horaire</th>
                  <th className="px-4 py-3">Salle</th>
                  <th className="px-4 py-3">Surveillant</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                {exams.slice(0, 30).map((ex) => {
                  const crs = db.courses.find((c) => c.id === ex.courseId);
                  return (
                    <tr key={ex.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <span className="font-mono-tabular font-bold text-[#14307A] dark:text-blue-400">
                          {ex.entityId} · {crs?.code}
                        </span>{' '}
                        <span className="font-medium text-[#0F172A] dark:text-white">
                          {crs?.titre}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-semibold ${
                            ex.typeSession === 'REPRISE'
                              ? 'text-[#B45309] dark:text-amber-400'
                              : 'text-[#0E9F6E] dark:text-emerald-400'
                          }`}
                        >
                          {ex.typeSession === 'REPRISE' ? 'Reprise' : 'Ordinaire'}
                        </span>
                      </td>
                      <td className="font-mono-tabular px-4 py-3 whitespace-nowrap">
                        {ex.dateExamen} · {ex.heureDebut}–{ex.heureFin}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{ex.salle}</td>
                      <td className="px-4 py-3 text-[#475569] dark:text-slate-300">
                        {ex.surveillant}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Programmer un examen"
        footer={
          <button
            type="button"
            onClick={() => {
              const crs = db.courses.find((c) => c.id === courseId);
              const per =
                db.periods.find(
                  (p) => p.entityId === crs?.entityId && p.statut === 'EN_COURS'
                ) || db.periods.find((p) => p.entityId === crs?.entityId);
              if (!crs || !per) {
                setFormError('Cours ou période académique introuvable.');
                return;
              }
              if (!dateExamen) {
                setFormError('Veuillez préciser la date de l’épreuve.');
                return;
              }
              if (!salle.trim()) {
                setFormError('Veuillez indiquer la salle d’examen.');
                return;
              }
              addExam({
                entityId: crs.entityId,
                programId: crs.programId,
                courseId: crs.id,
                periodId: per.id,
                typeSession,
                dateExamen,
                heureDebut: '09:00',
                heureFin: '11:30',
                salle: salle.trim(),
                surveillant: 'Surveillant DReg',
              });
              setModalOpen(false);
              setFormError('');
            }}
            className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white"
          >
            Enregistrer l’épreuve
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {formError}
            </div>
          )}
          <div>
            <label className="mb-1 block font-semibold">Cours</label>
            <select
              value={courseId}
              onChange={(e) => {
                const nextId = e.target.value;
                setCourseId(nextId);
                const nextCourse = entCourses.find((c) => c.id === nextId);
                if (nextCourse && salle.startsWith('Auditorium ')) {
                  setSalle(`Auditorium ${nextCourse.entityId}-1`);
                }
              }}
              className="w-full rounded-lg border border-[#E3E8EF] px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
            >
              {entCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {activeScope === 'DREG' ? `${c.entityId} · ` : ''}
                  {c.code} — {c.titre}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Session</label>
              <select
                value={typeSession}
                onChange={(e) =>
                  setTypeSession(e.target.value as 'ORDINAIRE' | 'REPRISE')
                }
                className="w-full rounded-lg border border-[#E3E8EF] px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="ORDINAIRE">Ordinaire</option>
                <option value="REPRISE">Reprise</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Date</label>
              <input
                type="date"
                value={dateExamen}
                onChange={(e) => setDateExamen(e.target.value)}
                className="w-full rounded-lg border border-[#E3E8EF] px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Salle</label>
            <input
              value={salle}
              onChange={(e) => setSalle(e.target.value)}
              className="w-full rounded-lg border border-[#E3E8EF] px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

/* ============================================================================
 * MODULE 14 : SAISIE, MODIFICATION (NOTE 7), IMPORT EXCEL & CONFIDENTIALITÉ
 * ==========================================================================*/
export const GradesModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    updateGradeWithAudit,
    bulkImportGrades,
    publishPeriodGrades,
    pushToast,
    getModuleMeta,
  } = useGP7();
  const gradesMeta = getModuleMeta('grades');

  const firstEntityId: EntityCode =
    Object.keys(db.entityConfigs)[0] || '';
  const defaultEntity: EntityCode =
    activeScope === 'DREG' ? firstEntityId : activeScope;

  const [selectedEntity, setSelectedEntity] = useState<EntityCode>(defaultEntity);
  const [tab, setTab] = useState<'grille' | 'import'>('grille');

  useEffect(() => {
    if (activeScope !== 'DREG') {
      setSelectedEntity(activeScope);
    } else if (!db.entityConfigs[selectedEntity]) {
      setSelectedEntity(firstEntityId);
    }
  }, [activeScope, db.entityConfigs, firstEntityId, selectedEntity]);

  const entityPeriods = useMemo(
    () => db.periods.filter((p) => p.entityId === selectedEntity),
    [db.periods, selectedEntity]
  );
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>(
    entityPeriods[1]?.id || entityPeriods[0]?.id || ''
  );

  const entityCourses = useMemo(() => {
    const base = db.courses.filter((c) => c.entityId === selectedEntity);
    if (activeRole === 'PROFESSEUR') {
      const profCourseIds = getProfessorCourseIds(db.courses, currentUser);
      return base.filter((c) => profCourseIds.has(c.id));
    }
    return base;
  }, [db.courses, selectedEntity, activeRole, currentUser]);

  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    entityCourses[0]?.id || ''
  );

  useEffect(() => {
    const nextPeriods = db.periods.filter((p) => p.entityId === selectedEntity);
    setSelectedPeriodId(nextPeriods[1]?.id || nextPeriods[0]?.id || '');
    const nextCourses = entityCourses;
    setSelectedCourseId(nextCourses[0]?.id || '');
  }, [selectedEntity, activeRole]);

  // Saisie / Modification avec motif obligatoire (Note 7)
  const [editingGrade, setEditingGrade] = useState<{
    studentId: string;
    studentName: string;
    intraInput: string;
    finalInput: string;
    existing?: GradeRecord;
  } | null>(null);
  const [motifModif, setMotifModif] = useState('');
  const [gradeError, setGradeError] = useState('');
  const [historyModal, setHistoryModal] = useState<GradeRecord | null>(null);

  // Import Excel & Publication
  const [parsedRows, setParsedRows] = useState<ParsedGradeImportRow[]>([]);
  const [importFileName, setImportFileName] = useState('');
  const [confirmPublishOpen, setConfirmPublishOpen] = useState(false);

  // Vue restreinte Étudiant (Note 4 & Note 8)
  if (activeRole === 'ETUDIANT') {
    const me = resolveStudentForUser(db.students, currentUser);
    if (!me) {
      return (
        <div className="space-y-5">
          <PageHeader
            title={gradesMeta.titre}
            description={gradesMeta.description}
          />
          <EmptyState
            title="Dossier étudiant introuvable"
            description="Aucun dossier n’est associé à ce compte pour la consultation des notes."
          />
        </div>
      );
    }
    const myGrades = db.grades.filter((g) => g.studentId === me.id);
    const cfg = db.entityConfigs[me.entityId];

    return (
      <div className="space-y-5">
        <PageHeader
          title={gradesMeta.titre}
          description={`${me.codeEtudiant} · ${gradesMeta.description}`}
        />

        {myGrades.length === 0 ? (
          <EmptyState
            title="Aucune note disponible"
            description="Vos résultats d'examens apparaîtront ici dès leur publication officielle par le Registraire."
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                  <tr>
                    <th className="px-4 py-3">Cours</th>
                    <th className="px-4 py-3 text-right">Intra (40 %)</th>
                    <th className="px-4 py-3 text-right">Final (60 %)</th>
                    <th className="px-4 py-3 text-right">Moyenne</th>
                    <th className="px-4 py-3 text-center">Décision cours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                  {myGrades.map((g) => {
                    const crs = db.courses.find((c) => c.id === g.courseId);
                    const hidden = g.statutPublication !== 'PUBLIE';
                    const pass = g.moyenneCours >= (cfg?.seuilSucces ?? 60);
                    return (
                      <tr key={g.id}>
                        <td className="px-4 py-3">
                          <div>
                            <span className="font-mono-tabular font-bold text-[#14307A] dark:text-blue-400">
                              {crs?.code}
                            </span>{' '}
                            {crs?.titre}
                          </div>
                          {g.noteReportee && (
                            <div className="mt-0.5 text-[11px] font-medium text-[#0E9F6E] dark:text-emerald-400">
                              Report propédeutique UEH{g.reporteDepuisCode ? ` (depuis ${g.reporteDepuisCode})` : ''} — dispensé de repasser
                            </div>
                          )}
                        </td>
                        <td className="font-mono-tabular px-4 py-3 text-right">
                          {hidden ? 'Masqué' : g.noteIntra.toFixed(1)}
                        </td>
                        <td className="font-mono-tabular px-4 py-3 text-right">
                          {hidden ? 'Masqué' : g.noteFinal.toFixed(1)}
                        </td>
                        <td className="font-mono-tabular px-4 py-3 text-right font-bold">
                          {hidden ? 'En attente de publication' : g.moyenneCours.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {hidden ? (
                            <StatusBadge status="BROUILLON" />
                          ) : (
                            <span
                              className={`font-semibold ${
                                pass
                                  ? 'text-[#0E9F6E] dark:text-emerald-400'
                                  : 'text-[#C8102E] dark:text-rose-400'
                              }`}
                            >
                              {pass ? 'Validé' : 'Reprise'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  const activeCourseId =
    entityCourses.find((c) => c.id === selectedCourseId)?.id ||
    entityCourses[0]?.id ||
    '';
  const activePeriodId =
    entityPeriods.find((p) => p.id === selectedPeriodId)?.id ||
    entityPeriods[1]?.id ||
    entityPeriods[0]?.id ||
    '';

  const cfg =
    db.entityConfigs[selectedEntity] || Object.values(db.entityConfigs)[0];

  // Note 6 : un professeur ne voit que les étudiants inscrits ou évalués dans son cours actif
  const entityStudents = useMemo(() => {
    const base = db.students.filter((s) => s.entityId === selectedEntity);
    if (activeRole !== 'PROFESSEUR') return base;
    if (!activeCourseId) return [];
    const allowedIds = new Set<string>();
    db.enrollments.forEach((e) => {
      if (
        e.coursObligatoiresIds.includes(activeCourseId) ||
        e.coursOptionnelsIds.includes(activeCourseId)
      ) {
        allowedIds.add(e.studentId);
      }
    });
    db.grades.forEach((g) => {
      if (g.courseId === activeCourseId) allowedIds.add(g.studentId);
    });
    return base.filter((s) => allowedIds.has(s.id));
  }, [db.students, db.enrollments, db.grades, selectedEntity, activeRole, activeCourseId]);

  const isReadOnlyAuditor = activeRole === 'AUDITEUR';

  const canModifyPublishedGrades =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    (activeRole === 'SECRETARIAT' &&
      !db.platformConfig.verrouillagePublicationNotesParDoyen);

  const handleFileUpload = async (file: File) => {
    const maxBytes = db.platformConfig.tailleMaxImportMo * 1024 * 1024;
    if (file.size > maxBytes) {
      pushToast({
        titre: 'Fichier trop volumineux',
        message: `La taille maximale autorisée est de ${db.platformConfig.tailleMaxImportMo} Mo.`,
        type: 'ERREUR',
      });
      return;
    }
    setImportFileName(file.name);
    const rows = await parseGradesExcelFile(file);
    setParsedRows(rows);
  };

  const confirmExcelImport = () => {
    const profCourseIds = getProfessorCourseIds(db.courses, currentUser);
    const validRows = parsedRows.filter((r) => r.valide);
    const mapped = validRows
      .map((r) => {
        const stu = db.students.find(
          (s) => s.codeEtudiant.toLowerCase() === r.codeEtudiant.toLowerCase()
        );
        const crs = db.courses.find(
          (c) => c.code.toLowerCase() === r.codeCours.toLowerCase()
        );
        if (!stu || !crs) return null;
        if (activeScope !== 'DREG' && (stu.entityId !== activeScope || crs.entityId !== activeScope)) {
          return null;
        }
        if (activeRole === 'PROFESSEUR' && !profCourseIds.has(crs.id)) {
          return null;
        }
        return {
          studentId: stu.id,
          courseId: crs.id,
          periodId: activePeriodId,
          noteIntra: r.noteIntra,
          noteFinal: r.noteFinal,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (mapped.length === 0) {
      pushToast({
        titre: 'Aucune correspondance valide',
        message: 'Vérifiez que les codes étudiants, cours et votre périmètre correspondent.',
        type: 'ALERTE',
      });
      return;
    }
    bulkImportGrades(mapped);
    setParsedRows([]);
    setTab('grille');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={gradesMeta.titre}
        description={gradesMeta.description}
        actions={
          !isReadOnlyAuditor ? (
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setTab('grille')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  tab === 'grille'
                    ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#11192C] dark:text-white'
                    : 'text-[#475569] dark:text-slate-400'
                }`}
              >
                Grille de saisie
              </button>
              <button
                type="button"
                onClick={() => setTab('import')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  tab === 'import'
                    ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#11192C] dark:text-white'
                    : 'text-[#475569] dark:text-slate-400'
                }`}
              >
                Import Excel
              </button>
            </div>
          ) : undefined
        }
      />

      {/* Sélecteurs Entité / Période / Cours + Workflow publication */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 md:grid-cols-4 dark:border-slate-800 dark:bg-[#11192C]">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#64748B] dark:text-slate-400">Entité</label>
          <select
            value={selectedEntity}
            disabled={activeScope !== 'DREG'}
            onChange={(e) => setSelectedEntity(e.target.value as EntityCode)}
            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] disabled:opacity-75 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {Object.values(db.entityConfigs).map((cfg) => (
              <option key={cfg.id} value={cfg.id}>
                {cfg.sigle}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#64748B] dark:text-slate-400">Période</label>
          <select
            value={activePeriodId}
            onChange={(e) => setSelectedPeriodId(e.target.value)}
            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {entityPeriods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#64748B] dark:text-slate-400">Cours</label>
          <select
            value={activeCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {entityCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code} — {c.titre}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col justify-end gap-1.5">
          {canModifyPublishedGrades && (
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => publishPeriodGrades(activePeriodId, 'VALIDE')}
                className="flex-1 rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-2 text-[11px] font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Valider
              </button>
              <button
                type="button"
                onClick={() => setConfirmPublishOpen(true)}
                className="flex-1 rounded-lg bg-[#0E9F6E] px-2.5 py-2 text-[11px] font-semibold text-white hover:opacity-90"
              >
                Publier
              </button>
            </div>
          )}
        </div>
      </div>

      {tab === 'grille' ? (
        <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex flex-col gap-2 border-b border-[#E3E8EF] px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
            <span className="text-[#475569] dark:text-slate-300">
              Seuil succès {cfg?.sigle || selectedEntity || '—'} : <strong className="font-mono-tabular text-[#0F172A] dark:text-white">{cfg?.seuilSucces ?? 60}/100</strong> · {FR.reglesNotes.note7}
            </span>
            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  entityStudents.map((s) => {
                    const g = db.grades.find(
                      (gr) =>
                        gr.studentId === s.id &&
                        gr.courseId === activeCourseId &&
                        gr.periodId === activePeriodId
                    );
                    return {
                      CodeEtudiant: s.codeEtudiant,
                      Nom: s.nom,
                      Prenom: s.prenom,
                      Intra: g?.noteIntra ?? '',
                      Final: g?.noteFinal ?? '',
                      Moyenne: g?.moyenneCours ?? '',
                    };
                  }),
                  'Notes_Cours',
                  `GP7_Notes_${activeCourseId}.xlsx`
                )
              }
              className="inline-flex items-center gap-1 font-semibold text-[#14307A] hover:underline dark:text-blue-400"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Exporter cette grille
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-2.5">Code & Étudiant</th>
                  <th className="px-4 py-2.5 text-right">Intra (40 %)</th>
                  <th className="px-4 py-2.5 text-right">Final (60 %)</th>
                  <th className="px-4 py-2.5 text-right">Moyenne</th>
                  <th className="px-4 py-2.5 text-center">Diffusion</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                {entityStudents.slice(0, 25).map((s) => {
                  const g = db.grades.find(
                    (gr) =>
                      gr.studentId === s.id &&
                      gr.courseId === activeCourseId &&
                      gr.periodId === activePeriodId
                  );
                  const lockedForProf =
                    activeRole === 'PROFESSEUR' &&
                    g?.statutPublication === 'PUBLIE';
                  return (
                    <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-[#0F172A] dark:text-white">
                          {s.nom} {s.prenom}
                        </div>
                        <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                          {s.codeEtudiant}
                          {g?.noteReportee && (
                            <span className="ml-1.5 font-sans font-semibold text-[#0E9F6E] dark:text-emerald-400">
                              · Report UEH{g.reporteDepuisCode ? ` (${g.reporteDepuisCode})` : ''}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="font-mono-tabular px-4 py-2.5 text-right">
                        {g ? g.noteIntra.toFixed(1) : '—'}
                      </td>
                      <td className="font-mono-tabular px-4 py-2.5 text-right">
                        {g ? g.noteFinal.toFixed(1) : '—'}
                      </td>
                      <td
                        className={`font-mono-tabular px-4 py-2.5 text-right font-bold ${
                          g
                            ? g.moyenneCours >= (cfg?.seuilSucces ?? 60)
                              ? 'text-[#0E9F6E] dark:text-emerald-400'
                              : 'text-[#C8102E] dark:text-rose-400'
                            : ''
                        }`}
                      >
                        {g ? g.moyenneCours.toFixed(2) : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <StatusBadge status={g?.statutPublication || 'BROUILLON'} />
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {g && g.historiqueModifications.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setHistoryModal(g)}
                              title="Historique des modifications"
                              className="rounded border border-[#E3E8EF] p-1 text-[#475569] hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              <History className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {!isReadOnlyAuditor && (
                            <button
                              type="button"
                              disabled={lockedForProf}
                              onClick={() => {
                                setGradeError('');
                                setEditingGrade({
                                  studentId: s.id,
                                  studentName: `${s.prenom} ${s.nom}`,
                                  intraInput: g ? String(g.noteIntra) : '65',
                                  finalInput: g ? String(g.noteFinal) : '68',
                                  existing: g,
                                });
                                setMotifModif('');
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E3E8EF] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] disabled:opacity-40 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                              {lockedForProf ? (
                                <>
                                  <Lock className="h-3 w-3" /> Verrouillé
                                </>
                              ) : g ? (
                                'Modifier'
                              ) : (
                                'Saisir'
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Onglet Import Excel avec aperçu et rapport d'erreurs */
        <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-6 dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                Importation de notes depuis un fichier Excel (.xlsx / .xls)
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Colonnes détectées automatiquement : CodeEtudiant, CodeCours, NoteIntra, NoteFinal
              </p>
            </div>
            <button
              type="button"
              onClick={downloadSampleGradesTemplate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              Télécharger modèle Excel d’exemple
            </button>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-8 text-center hover:border-[#14307A] dark:border-slate-700 dark:bg-slate-900/50">
            <Upload className="mb-2 h-7 w-7 text-[#14307A] dark:text-blue-400" />
            <span className="text-sm font-semibold text-[#0F172A] dark:text-white">
              {importFileName || 'Cliquez pour sélectionner un fichier Excel (.xlsx)'}
            </span>
            <span className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
              Contrôle automatique des bornes [0–100] et vérification des codes
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileUpload(f);
              }}
            />
          </label>

          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>
                  Aperçu : <strong>{parsedRows.filter((r) => r.valide).length}</strong> ligne(s) valide(s) ·{' '}
                  <strong className="text-[#C8102E] dark:text-rose-400">
                    {parsedRows.filter((r) => !r.valide).length}
                  </strong>{' '}
                  erreur(s)
                </span>
                <button
                  type="button"
                  onClick={confirmExcelImport}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-4 py-2 font-semibold text-white"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirmer l’importation des lignes valides
                </button>
              </div>
              <div className="overflow-x-auto rounded-lg border border-[#E3E8EF] dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] dark:bg-slate-900">
                    <tr>
                      <th className="px-3 py-2">Ligne</th>
                      <th className="px-3 py-2">Code étudiant</th>
                      <th className="px-3 py-2">Code cours</th>
                      <th className="px-3 py-2 text-right">Intra</th>
                      <th className="px-3 py-2 text-right">Final</th>
                      <th className="px-3 py-2">Contrôle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                    {parsedRows.map((r) => (
                      <tr key={r.ligne}>
                        <td className="font-mono-tabular px-3 py-2">{r.ligne}</td>
                        <td className="font-mono-tabular px-3 py-2">{r.codeEtudiant}</td>
                        <td className="font-mono-tabular px-3 py-2">{r.codeCours}</td>
                        <td className="font-mono-tabular px-3 py-2 text-right">{r.noteIntra}</td>
                        <td className="font-mono-tabular px-3 py-2 text-right">{r.noteFinal}</td>
                        <td className="px-3 py-2">
                          {r.valide ? (
                            <span className="font-semibold text-[#0E9F6E]">Valide</span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#C8102E]">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              {r.erreur}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Saisie / Modification de note avec motif obligatoire */}
      <Modal
        open={Boolean(editingGrade)}
        onClose={() => setEditingGrade(null)}
        title={`Note d’examen — ${editingGrade?.studentName}`}
        subtitle="Bornes strictes : 0 à 100 · Moyenne = 40 % Intra + 60 % Final"
        footer={
          <button
            type="button"
            onClick={() => {
              if (!editingGrade) return;
              const intraRes = parseStrictScore(editingGrade.intraInput);
              const finalRes = parseStrictScore(editingGrade.finalInput);
              if (!intraRes.ok || intraRes.value === undefined) {
                setGradeError(`Note Intra : ${intraRes.message || 'valeur invalide.'}`);
                return;
              }
              if (!finalRes.ok || finalRes.value === undefined) {
                setGradeError(`Note Finale : ${finalRes.message || 'valeur invalide.'}`);
                return;
              }
              if (
                editingGrade.existing &&
                db.platformConfig.exigerMotifModificationNote &&
                motifModif.trim().length < 4
              ) {
                setGradeError(
                  'Motif officiel obligatoire (Note 7 — au moins 4 caractères).'
                );
                return;
              }
              updateGradeWithAudit({
                studentId: editingGrade.studentId,
                courseId: activeCourseId,
                periodId: activePeriodId,
                noteIntra: intraRes.value,
                noteFinal: finalRes.value,
                motif: motifModif.trim(),
              });
              setEditingGrade(null);
              setGradeError('');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white"
          >
            <Save className="h-3.5 w-3.5" />
            Enregistrer la note
          </button>
        }
      >
        {editingGrade && (
          <div className="space-y-4 text-xs text-[#0F172A] dark:text-slate-200">
            {gradeError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                {gradeError}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold">Note Intra (/100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={editingGrade.intraInput}
                  onChange={(e) => {
                    setEditingGrade({
                      ...editingGrade,
                      intraInput: e.target.value,
                    });
                    if (gradeError) setGradeError('');
                  }}
                  className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold">Note Finale (/100)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={editingGrade.finalInput}
                  onChange={(e) => {
                    setEditingGrade({
                      ...editingGrade,
                      finalInput: e.target.value,
                    });
                    if (gradeError) setGradeError('');
                  }}
                  className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
            {editingGrade.existing && (
              <div>
                <label className="mb-1 block font-semibold text-[#C8102E] dark:text-rose-400">
                  Motif officiel de modification (obligatoire — Note 7)
                </label>
                <textarea
                  rows={3}
                  value={motifModif}
                  onChange={(e) => {
                    setMotifModif(e.target.value);
                    if (gradeError) setGradeError('');
                  }}
                  placeholder="Ex. Correction suite à révision de copie approuvée par le titulaire…"
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white p-3 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Modal Historique des modifications d'une note */}
      <Modal
        open={Boolean(historyModal)}
        onClose={() => setHistoryModal(null)}
        title="Historique complet des modifications de note (Note 7)"
      >
        <div className="space-y-3 text-xs">
          {historyModal?.historiqueModifications.map((h) => (
            <div
              key={h.id}
              className="rounded-lg border border-[#E3E8EF] p-3 dark:border-slate-800"
            >
              <div className="flex items-center justify-between font-semibold">
                <span>{h.auteur}</span>
                <span className="font-mono-tabular text-[#64748B]">{h.date}</span>
              </div>
              <div className="font-mono-tabular mt-1">
                Ancienne moyenne : <strong>{h.ancienneNote}</strong> → Nouvelle :{' '}
                <strong className="text-[#14307A]">{h.nouvelleNote}</strong>
              </div>
              <div className="mt-1 text-[#475569] dark:text-slate-300">
                Motif : {h.motif}
              </div>
            </div>
          ))}
        </div>
      </Modal>

      <ConfirmDangerModal
        open={confirmPublishOpen}
        onClose={() => setConfirmPublishOpen(false)}
        onConfirm={() => publishPeriodGrades(activePeriodId, 'PUBLIE')}
        severity="SENSIBLE"
        title="Publier officiellement les résultats de cette période ?"
        description="La publication rend les notes immédiatement consultables par les étudiants et verrouille la modification directe par les enseignants."
        targetSummary={`${selectedEntity} · ${
          entityPeriods.find((p) => p.id === activePeriodId)?.nom || activePeriodId
        }`}
        impacts={[
          'Visibilité immédiate sur tous les portails étudiants concernés.',
          'Verrouillage de la saisie pour les professeurs (toute correction exigera un motif Note 7 via le Registraire).',
        ]}
        confirmLabel="Publier officiellement"
      />
    </div>
  );
};
