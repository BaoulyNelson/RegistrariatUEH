// Modules 15 & 16 : Délibérations en masse, passage au niveau supérieur, Mémoires et procès-verbaux de soutenance
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Printer,
  Scale,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import { evaluateStudentAcademicStanding } from '../services/rulesEngine';
import { printDocument } from '../services/printHelper';
import { parseStrictScore, resolveStudentForUser } from '../services/validationHelper';
import { FR } from '../i18n/fr';
import { A4DocumentPreview } from '../components/ui/A4DocumentPreview';
import { EmptyState, Modal, PageHeader, StatusBadge } from '../components/ui/CommonUI';
import { ConfirmDangerModal } from '../components/ui/ConfirmDangerModal';
import { DataColumn, DataTable } from '../components/ui/DataTable';
import { ThesisDefense } from '../types/academic';

/* ============================================================================
 * MODULE 15 : DÉLIBÉRATIONS ET DÉCISIONS EN MASSE
 * ==========================================================================*/
export const DeliberationsModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    promoteStudentsBulk,
    setSelectedStudentIdForDrawer,
    getModuleMeta,
  } = useGP7();
  const deliberationsMeta = getModuleMeta('deliberations');

  const canPromote =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    activeRole === 'SECRETARIAT';

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [targetLevel, setTargetLevel] = useState('Spécialité 2e année');
  const [pendingPromoteIds, setPendingPromoteIds] = useState<string[] | null>(null);
  const [activeTab, setActiveTab] = useState<'deliberations' | 'palmares'>('deliberations');
  const [honorOnly, setHonorOnly] = useState(true);
  const [palmaresPreviewOpen, setPalmaresPreviewOpen] = useState(false);

  useEffect(() => {
    setSelectedIds([]);
    setPendingPromoteIds(null);
  }, [activeScope]);

  const coursesById = useMemo(() => {
    const m: Record<string, (typeof db.courses)[number]> = {};
    db.courses.forEach((c) => {
      m[c.id] = c;
    });
    return m;
  }, [db.courses]);

  const rows = useMemo(() => {
    const students = db.students.filter(
      (s) => activeScope === 'DREG' || s.entityId === activeScope
    );
    return students.map((student) => {
      const cfg = db.entityConfigs[student.entityId];
      const prg = db.programs.find((p) => p.id === student.programId);
      const stuGrades = db.grades.filter((g) => g.studentId === student.id);
      const evaluation = evaluateStudentAcademicStanding(
        student,
        cfg,
        prg,
        stuGrades,
        coursesById
      );
      return {
        student,
        programName: prg?.nom || '',
        evaluation,
      };
    });
  }, [db, activeScope, coursesById]);

  const columns: DataColumn<(typeof rows)[number]>[] = [
    {
      key: 'student',
      header: 'Étudiant',
      sortValue: (r) => r.student.nom,
      render: (r) => (
        <div>
          <div className="font-semibold text-[#0F172A] dark:text-white">
            {r.student.nom} {r.student.prenom}
          </div>
          <div className="font-mono-tabular text-[11px] text-[#64748B]">
            {r.student.codeEtudiant} · {r.student.entityId}
          </div>
        </div>
      ),
    },
    {
      key: 'moyenne',
      header: 'Moyenne',
      align: 'right',
      sortValue: (r) => r.evaluation.moyenneGenerale,
      render: (r) => (
        <span className="font-mono-tabular font-bold">
          {r.evaluation.moyenneGenerale.toFixed(2)}
        </span>
      ),
    },
    {
      key: 'gpa',
      header: 'GPA (/4.00)',
      align: 'right',
      sortValue: (r) => r.evaluation.gpa,
      render: (r) => (
        <span className="font-mono-tabular font-semibold text-[#14307A] dark:text-blue-300">
          {r.evaluation.gpa.toFixed(2)}
        </span>
      ),
    },
    {
      key: 'credits',
      header: 'Crédits / Cours',
      align: 'right',
      sortValue: (r) => r.evaluation.creditsValides,
      render: (r) => (
        <span className="font-mono-tabular text-xs">
          {r.evaluation.creditsValides}/{r.evaluation.creditsInscrits} cr. ({r.evaluation.coursReussis}/{r.evaluation.coursTotaux})
        </span>
      ),
    },
    {
      key: 'decision',
      header: 'Décision calculée',
      sortValue: (r) => r.evaluation.decision,
      render: (r) => <StatusBadge status={r.evaluation.decision} />,
    },
    {
      key: 'explication',
      header: 'Justification moteur de règles',
      render: (r) => (
        <div className="max-w-md text-xs text-[#475569] dark:text-slate-300">
          {r.evaluation.explicationDetaillee}
        </div>
      ),
    },
  ];

  const eligibleForPromotion = rows
    .filter((r) => r.evaluation.eligibleNiveauSuivant)
    .map((r) => r.student.id);

  const palmaresSorted = useMemo(() => {
    const filtered = rows
      .filter((r) => {
        if (!honorOnly) return r.evaluation.moyenneGenerale > 0;
        return r.evaluation.moyenneGenerale >= 75 || r.evaluation.gpa >= 3.2;
      })
      .sort((a, b) => {
        if (b.evaluation.moyenneGenerale !== a.evaluation.moyenneGenerale) {
          return b.evaluation.moyenneGenerale - a.evaluation.moyenneGenerale;
        }
        return b.evaluation.gpa - a.evaluation.gpa;
      });
    return filtered;
  }, [rows, honorOnly]);

  const palmaresCfg =
    (activeScope === 'DREG'
      ? Object.values(db.entityConfigs)[0]
      : db.entityConfigs[activeScope]) || Object.values(db.entityConfigs)[0];

  return (
    <div className="space-y-5">
      <PageHeader
        title={deliberationsMeta.titre}
        description={deliberationsMeta.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'palmares' && (
              <button
                type="button"
                onClick={() => setPalmaresPreviewOpen(true)}
                disabled={palmaresSorted.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimer Palmarès A4
              </button>
            )}
            {activeTab === 'deliberations' && canPromote && (
              <>
                <select
                  value={targetLevel}
                  onChange={(e) => setTargetLevel(e.target.value)}
                  className="rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value="Spécialité 1re année">Spécialité 1re année</option>
                  <option value="Spécialité 2e année">Spécialité 2e année</option>
                  <option value="Phase de Mémoire">Phase de Mémoire</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const targets =
                      selectedIds.length > 0 ? selectedIds : eligibleForPromotion;
                    if (targets.length > 0) {
                      setPendingPromoteIds(targets);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  Promouvoir {selectedIds.length > 0 ? `(${selectedIds.length} sélectionnés)` : `les admis (${eligibleForPromotion.length})`}
                </button>
              </>
            )}
          </div>
        }
      />

      {/* Onglets Délibérations / Palmarès */}
      <div className="flex overflow-x-auto border-b border-[#E3E8EF] dark:border-slate-800">
        <div className="flex min-w-max gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('deliberations')}
            className={`border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap ${
              activeTab === 'deliberations'
                ? 'border-[#14307A] text-[#14307A] dark:border-blue-400 dark:text-blue-300'
                : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-slate-400'
            }`}
          >
            Délibérations ({rows.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('palmares')}
            className={`border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap ${
              activeTab === 'palmares'
                ? 'border-[#14307A] text-[#14307A] dark:border-blue-400 dark:text-blue-300'
                : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-slate-400'
            }`}
          >
            Palmarès & Tableau d’honneur ({palmaresSorted.length})
          </button>
        </div>
      </div>

      {activeTab === 'deliberations' ? (
        <>
          <div className="flex items-center gap-2 rounded-xl border border-[#E3E8EF] bg-white px-4 py-3 text-xs text-[#475569] dark:border-slate-800 dark:bg-[#11192C] dark:text-slate-300">
            <Scale className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
            <span>
              Toutes les décisions ci-dessous sont calculées en temps réel par le moteur de règles selon les seuils configurés pour chaque entité (Cohorte et Crédit).
            </span>
          </div>

          <DataTable
            data={rows}
            columns={columns}
            getRowId={(r) => r.student.id}
            selectable={canPromote}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            searchPlaceholder="Filtrer par nom, code étudiant ou cas limite…"
            searchFilter={(r, q) =>
              r.student.codeEtudiant.toLowerCase().includes(q) ||
              `${r.student.nom} ${r.student.prenom}`.toLowerCase().includes(q) ||
              r.evaluation.explicationDetaillee.toLowerCase().includes(q)
            }
            onRowClick={(r) => setSelectedStudentIdForDrawer(r.student.id)}
          />
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-[#11192C]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setHonorOnly(true)}
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  honorOnly
                    ? 'bg-[#14307A] text-white'
                    : 'border border-[#E3E8EF] text-[#475569] dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Tableau d’honneur (Moy. ≥ 75 · GPA ≥ 3.20)
              </button>
              <button
                type="button"
                onClick={() => setHonorOnly(false)}
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  !honorOnly
                    ? 'bg-[#14307A] text-white'
                    : 'border border-[#E3E8EF] text-[#475569] dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                Classement général complet
              </button>
            </div>
            <span className="font-mono-tabular text-[#64748B] dark:text-slate-400">
              {palmaresSorted.length} étudiant(s) classé(s)
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
            {palmaresSorted.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<Award className="h-6 w-6" />}
                  title="Aucun lauréat pour ce filtre"
                  description="Affichez le classement général complet ou modifiez le périmètre d’entité."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                    <tr>
                      <th className="px-4 py-3 text-center">Rang</th>
                      <th className="px-4 py-3">Étudiant</th>
                      <th className="px-4 py-3">Programme</th>
                      <th className="px-4 py-3 text-right">Moyenne /100</th>
                      <th className="px-4 py-3 text-right">GPA /4.00</th>
                      <th className="px-4 py-3">Mention</th>
                      <th className="px-4 py-3">Décision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                    {palmaresSorted.map((r, idx) => (
                      <tr
                        key={r.student.id}
                        onClick={() => setSelectedStudentIdForDrawer(r.student.id)}
                        className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="font-mono-tabular px-4 py-3 text-center font-bold text-[#14307A] dark:text-blue-300">
                          #{idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#0F172A] dark:text-white">
                            {r.student.nom} {r.student.prenom}
                          </div>
                          <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                            {r.student.codeEtudiant} · {r.student.entityId}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#334155] dark:text-slate-300">
                          {r.programName}
                        </td>
                        <td className="font-mono-tabular px-4 py-3 text-right font-bold text-[#0F172A] dark:text-white">
                          {r.evaluation.moyenneGenerale.toFixed(2)}
                        </td>
                        <td className="font-mono-tabular px-4 py-3 text-right font-bold text-[#0E9F6E] dark:text-emerald-400">
                          {r.evaluation.gpa.toFixed(2)}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#334155] dark:text-slate-200">
                          {r.evaluation.mention}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={r.evaluation.decision} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <Modal
        open={palmaresPreviewOpen}
        onClose={() => setPalmaresPreviewOpen(false)}
        title="Palmarès officiel & Tableau d’honneur (A4)"
        maxWidthClass="max-w-4xl"
        footer={
          <button
            type="button"
            onClick={() =>
              printDocument({
                title: `Palmarès officiel — ${activeScope}`,
                fileName: `GP7_Palmares_${activeScope}.html`,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimer le palmarès
          </button>
        }
      >
        <A4DocumentPreview
          mode="PALMARES"
          entityConfig={palmaresCfg}
          listTitle={
            honorOnly
              ? `Tableau d’honneur officiel (${activeScope === 'DREG' ? 'UEH' : activeScope})`
              : `Palmarès général (${activeScope === 'DREG' ? 'UEH' : activeScope})`
          }
          palmaresRows={palmaresSorted.map((r) => ({
            student: r.student,
            programName: r.programName,
            moyenne: r.evaluation.moyenneGenerale,
            gpa: r.evaluation.gpa,
            mention: r.evaluation.mention,
            decision: r.evaluation.decision,
          }))}
        />
      </Modal>

      <ConfirmDangerModal
        open={Boolean(pendingPromoteIds && pendingPromoteIds.length > 0)}
        onClose={() => setPendingPromoteIds(null)}
        onConfirm={() => {
          if (pendingPromoteIds && pendingPromoteIds.length > 0) {
            promoteStudentsBulk(pendingPromoteIds, targetLevel);
            setSelectedIds([]);
          }
        }}
        severity="SENSIBLE"
        title="Confirmer le passage en masse au niveau supérieur ?"
        description="Tous les dossiers sélectionnés seront promus collectivement et leurs conditions de passage seront marquées comme acquises."
        targetSummary={`${pendingPromoteIds?.length || 0} étudiant(s) → ${targetLevel}`}
        impacts={[
          'Modification collective du niveau académique et du statut des dossiers concernés.',
          'Écriture d’une trace critique globale dans le journal d’audit DReg.',
        ]}
        confirmLabel="Confirmer la promotion"
      />
    </div>
  );
};

/* ============================================================================
 * MODULE 16 : MÉMOIRES ET SOUTENANCES (PV PAR LISTE ET PAR ÉTUDIANT - NOTE 8)
 * ==========================================================================*/
export const ThesesModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    addThesis,
    getModuleMeta,
    terms,
  } = useGP7();
  const thesesMeta = getModuleMeta('theses');
  const [selectedThesis, setSelectedThesis] = useState<ThesisDefense | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const scopedStudents = db.students.filter(
    (s) => activeScope === 'DREG' || s.entityId === activeScope
  );
  const [studentId, setStudentId] = useState(scopedStudents[0]?.id || '');
  const [titreMemoire, setTitreMemoire] = useState('');
  const [noteInput, setNoteInput] = useState('82');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setStudentId(scopedStudents[0]?.id || '');
  }, [activeScope]);

  const theses = useMemo(() => {
    if (activeRole === 'ETUDIANT') {
      const me = resolveStudentForUser(db.students, currentUser);
      return me ? db.theses.filter((t) => t.studentId === me.id) : [];
    }
    return db.theses.filter(
      (t) => activeScope === 'DREG' || t.entityId === activeScope
    );
  }, [db.theses, db.students, activeScope, activeRole, currentUser]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={thesesMeta.titre}
        description={thesesMeta.description}
        actions={
          activeRole !== 'ETUDIANT' && activeRole !== 'AUDITEUR' ? (
            <button
              type="button"
              onClick={() => {
                setStudentId(scopedStudents[0]?.id || '');
                setTitreMemoire('');
                setNoteInput('82');
                setFormError('');
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Award className="h-3.5 w-3.5" />
              Enregistrer un PV de soutenance
            </button>
          ) : undefined
        }
      />

      {theses.length === 0 ? (
        <EmptyState
          title={terms.thesesEmptyTitle}
          description={terms.thesesEmptyDescription}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3">N° PV</th>
                  <th className="px-4 py-3">Impétrant(e)</th>
                  <th className="px-4 py-3">Sujet du mémoire</th>
                  <th className="px-4 py-3">Date & Jury</th>
                  <th className="px-4 py-3 text-right">Note & Mention</th>
                  <th className="px-4 py-3 text-right">Procès-verbal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                {theses.map((t) => {
                  const stu = db.students.find((s) => s.id === t.studentId);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="font-mono-tabular px-4 py-3 font-bold text-[#14307A] whitespace-nowrap dark:text-blue-400">
                        {t.numeroPV}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0F172A] dark:text-white">
                          {stu ? `${stu.prenom} ${stu.nom}` : t.studentId}
                        </div>
                        <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                          {stu?.codeEtudiant} · {t.entityId}
                        </div>
                      </td>
                      <td className="max-w-xs px-4 py-3 text-[#334155] dark:text-slate-300">
                        {t.titreMemoire}
                      </td>
                      <td className="px-4 py-3 text-[#475569] dark:text-slate-400">
                        <div className="font-mono-tabular">{t.dateSoutenance}</div>
                        <div className="text-[11px]">Président : {t.presidentJury}</div>
                      </td>
                      <td className="font-mono-tabular px-4 py-3 text-right whitespace-nowrap">
                        <div className="font-bold text-[#0F172A] dark:text-white">
                          {t.noteSoutenance}/100
                        </div>
                        <div className="text-[11px] text-[#926B0B] dark:text-amber-300">
                          {t.mention}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedThesis(t)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E3E8EF] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] whitespace-nowrap hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Voir PV
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Aperçu PV A4 */}
      <Modal
        open={Boolean(selectedThesis)}
        onClose={() => setSelectedThesis(null)}
        title={`Procès-verbal de soutenance — ${selectedThesis?.numeroPV}`}
        maxWidthClass="max-w-4xl"
        footer={
          <button
            type="button"
            onClick={() =>
              printDocument({
                title: `PV de soutenance — ${selectedThesis?.numeroPV || ''}`,
                fileName: `GP7_PV_Soutenance_${selectedThesis?.numeroPV || 'UEH'}.html`,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimer le PV officiel
          </button>
        }
      >
        {selectedThesis && (() => {
          const stu = db.students.find((s) => s.id === selectedThesis.studentId);
          const cfg = db.entityConfigs[selectedThesis.entityId];
          const prg = db.programs.find((p) => p.id === selectedThesis.programId);
          return (
            <A4DocumentPreview
              mode="PV_SOUTENANCE"
              entityConfig={cfg}
              student={stu}
              program={prg}
              thesis={selectedThesis}
            />
          );
        })()}
      </Modal>

      {/* Modal création PV */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Enregistrer un procès-verbal de soutenance"
        footer={
          <button
            type="button"
            onClick={() => {
              const stu = scopedStudents.find((s) => s.id === studentId);
              if (!stu) {
                setFormError('Veuillez sélectionner un impétrant dans le périmètre actif.');
                return;
              }
              if (titreMemoire.trim().length < 5) {
                setFormError('Le sujet du mémoire doit comporter au moins 5 caractères.');
                return;
              }
              const parsedScore = parseStrictScore(noteInput);
              if (!parsedScore.ok || parsedScore.value === undefined) {
                setFormError(
                  parsedScore.message || 'La note de soutenance doit être comprise entre 0 et 100.'
                );
                return;
              }
              const score = parsedScore.value;
              const cfg = db.entityConfigs[stu.entityId];
              const prof =
                db.professors.find((p) => p.entityId === stu.entityId) ||
                db.professors[0];
              const per =
                db.periods.find((p) => p.entityId === stu.entityId) ||
                db.periods[0];
              if (!prof || !per) return;
              addThesis({
                studentId: stu.id,
                entityId: stu.entityId,
                programId: stu.programId,
                periodId: per.id,
                titreMemoire: titreMemoire.trim(),
                encadreurId: prof.id,
                presidentJury: cfg.doyen,
                lecteurCritique: `${prof.prenom} ${prof.nom}`,
                dateSoutenance: new Date().toISOString().slice(0, 10),
                salle: `Salle des Actes ${stu.entityId}`,
                noteSoutenance: score,
                mention:
                  score >= 85
                    ? 'Très Bien'
                    : score >= 75
                      ? 'Bien'
                      : score >= 60
                        ? 'Assez Bien'
                        : 'Passable',
                numeroPV: `PV-${stu.entityId}-2025-${String(db.theses.length + 10).padStart(4, '0')}`,
                statut: 'SOUTENU',
              });
              setCreateOpen(false);
              setTitreMemoire('');
              setFormError('');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Valider le PV
          </button>
        }
      >
        <div className="space-y-3 text-xs text-[#0F172A] dark:text-slate-200">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {formError}
            </div>
          )}
          <div>
            <label className="mb-1 block font-semibold">Impétrant(e)</label>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {scopedStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.codeEtudiant} — {s.nom} {s.prenom}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Sujet du mémoire</label>
            <textarea
              rows={3}
              value={titreMemoire}
              onChange={(e) => {
                setTitreMemoire(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Titre complet du travail de fin d'études"
              className="w-full rounded-lg border border-[#E3E8EF] bg-white p-3 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Note de soutenance (/100)</label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={noteInput}
              onChange={(e) => {
                setNoteInput(e.target.value);
                if (formError) setFormError('');
              }}
              className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};
