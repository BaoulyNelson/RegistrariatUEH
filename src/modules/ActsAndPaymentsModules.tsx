// Modules 17, 18, 19, 20 : Actes académiques A4, Registre & Vérification QR, Fiches imprimables, Paiements
import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  CreditCard,
  FileBadge2,
  FileSpreadsheet,
  Printer,
  QrCode,
  ShieldCheck,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import { evaluateStudentAcademicStanding } from '../services/rulesEngine';
import { exportRowsToExcel } from '../services/excelHelper';
import { printDocument } from '../services/printHelper';
import { resolveStudentForUser } from '../services/validationHelper';
import { FR } from '../i18n/fr';
import { AcademicAct, ActType } from '../types/academic';
import { A4DocumentPreview } from '../components/ui/A4DocumentPreview';
import { EmptyState, Modal, PageHeader, StatusBadge } from '../components/ui/CommonUI';
import { ConfirmDangerModal } from '../components/ui/ConfirmDangerModal';

/* ============================================================================
 * MODULE 17 : GÉNÉRATION DES ACTES ACADÉMIQUES (NOTES 4, 9, 10)
 * ==========================================================================*/
export const ActsGeneratorModule: React.FC = () => {
  const { db, activeScope, activeRole, issueAcademicAct, currentUser, getModuleMeta } = useGP7();
  const actsGenMeta = getModuleMeta('acts_generator');

  const canIssueAct =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    activeRole === 'SECRETARIAT';

  const scopedStudents = db.students.filter(
    (s) => activeScope === 'DREG' || s.entityId === activeScope
  );

  const [studentId, setStudentId] = useState(scopedStudents[0]?.id || '');
  const [actType, setActType] = useState<ActType>('RELEVE_NOTES');
  const [customNote, setCustomNote] = useState(
    'Format paramétrable — conforme aux directives transitoires DReg / DI.'
  );
  const [issuedAct, setIssuedAct] = useState<AcademicAct | null>(null);

  useEffect(() => {
    setStudentId(scopedStudents[0]?.id || '');
    setIssuedAct(null);
  }, [activeScope]);

  const student =
    scopedStudents.find((s) => s.id === studentId) || scopedStudents[0];

  const coursesById = useMemo(() => {
    const m: Record<string, (typeof db.courses)[number]> = {};
    db.courses.forEach((c) => {
      m[c.id] = c;
    });
    return m;
  }, [db.courses]);

  const contextData = useMemo(() => {
    if (!student) return null;
    const cfg = db.entityConfigs[student.entityId];
    const prg = db.programs.find((p) => p.id === student.programId);
    const stuGrades = db.grades.filter((g) => g.studentId === student.id);
    const evalRes = evaluateStudentAcademicStanding(
      student,
      cfg,
      prg,
      stuGrades,
      coursesById
    );
    const per =
      db.periods.find((p) => p.entityId === student.entityId && p.statut === 'CLOTUREE') ||
      db.periods.find((p) => p.entityId === student.entityId)!;
    return { cfg, prg, stuGrades, evalRes, per };
  }, [student, db, coursesById]);

  if (!student || !contextData) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={actsGenMeta.titre}
          description={actsGenMeta.description}
        />
        <EmptyState
          icon={<FileBadge2 className="h-6 w-6" />}
          title="Aucun étudiant dans ce périmètre"
          description="Aucun dossier étudiant n’est disponible pour générer un acte dans cette entité."
        />
      </div>
    );
  }

  const previewAct: AcademicAct = issuedAct && issuedAct.studentId === student.id && issuedAct.type === actType
    ? issuedAct
    : {
        id: 'PREVIEW',
        numeroSerie: `APERCU-${student.entityId}-2025`,
        codeVerificationQR: `VERIF-${student.codeEtudiant}-${actType}`,
        type: actType,
        studentId: student.id,
        entityId: student.entityId,
        programId: student.programId,
        periodId: contextData.per.id,
        dateEmission: '2025-10-16',
        emisPar: currentUser.nomComplet,
        signataire: contextData.cfg.doyen,
        mention: contextData.evalRes.mention,
        moyenneGenerale: contextData.evalRes.moyenneGenerale,
        statut: 'VALIDE',
      };

  return (
    <div className="space-y-6">
      <PageHeader
        title={actsGenMeta.titre}
        description={actsGenMeta.description}
        actions={
          <>
            {canIssueAct && (
              <button
                type="button"
                onClick={async () => {
                  const act = await issueAcademicAct({
                    studentId: student.id,
                    type: actType,
                    periodId: contextData.per.id,
                    moyenneGenerale: contextData.evalRes.moyenneGenerale,
                    mention: contextData.evalRes.mention,
                  });
                  setIssuedAct(act);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                <FileBadge2 className="h-3.5 w-3.5" />
                Émettre & enregistrer au registre QR
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                printDocument({
                  title: `${FR.actes[actType]} — ${student.prenom} ${student.nom}`,
                  fileName: `GP7_${actType}_${student.codeEtudiant}.html`,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimer / Exporter PDF A4
            </button>
          </>
        }
      />

      <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 md:grid-cols-3 dark:border-slate-800 dark:bg-[#11192C]">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-200">
            Étudiant destinataire
          </label>
          <select
            value={student.id}
            onChange={(e) => {
              setStudentId(e.target.value);
              setIssuedAct(null);
            }}
            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {scopedStudents.map((s) => (
              <option key={s.id} value={s.id}>
                {s.codeEtudiant} — {s.nom} {s.prenom}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-200">
            Type d’acte officiel
          </label>
          <select
            value={actType}
            onChange={(e) => {
              setActType(e.target.value as ActType);
              setIssuedAct(null);
            }}
            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {(Object.keys(FR.actes) as ActType[]).map((t) => (
              <option key={t} value={t}>
                {FR.actes[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-200">
            Mention paramétrable (Note 10)
          </label>
          <input
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </div>

      <A4DocumentPreview
        mode="ACT"
        entityConfig={contextData.cfg}
        student={student}
        program={contextData.prg}
        act={previewAct}
        grades={contextData.stuGrades}
        coursesById={coursesById}
        customHeaderText={customNote}
      />
    </div>
  );
};

/* ============================================================================
 * MODULE 18 : REGISTRE DES ACTES & VÉRIFICATION PUBLIQUE QR
 * ==========================================================================*/
export const ActsRegistryModule: React.FC = () => {
  const { db, activeScope, activeRole, currentUser, revokeAcademicAct, getModuleMeta } = useGP7();
  const actsRegMeta = getModuleMeta('acts_registry');
  const [qrInput, setQrInput] = useState(db.acts[0]?.numeroSerie || '');
  const [previewAct, setPreviewAct] = useState<AcademicAct | null>(null);
  const [actToRevoke, setActToRevoke] = useState<AcademicAct | null>(null);

  const visibleActs = useMemo(() => {
    if (activeRole === 'ETUDIANT') {
      const me = resolveStudentForUser(db.students, currentUser);
      return me ? db.acts.filter((a) => a.studentId === me.id) : [];
    }
    return db.acts.filter(
      (a) => activeScope === 'DREG' || a.entityId === activeScope
    );
  }, [db.acts, db.students, activeScope, activeRole, currentUser]);

  useEffect(() => {
    setQrInput(visibleActs[0]?.numeroSerie || '');
  }, [activeScope, activeRole, currentUser.id]);

  const verifiedAct = useMemo(() => {
    const q = qrInput.trim().toLowerCase();
    if (!q) return null;
    return (
      db.acts.find(
        (a) =>
          a.numeroSerie.toLowerCase() === q ||
          a.codeVerificationQR.toLowerCase() === q
      ) || null
    );
  }, [db.acts, qrInput]);

  const coursesById = useMemo(() => {
    const m: Record<string, (typeof db.courses)[number]> = {};
    db.courses.forEach((c) => {
      m[c.id] = c;
    });
    return m;
  }, [db.courses]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={actsRegMeta.titre}
        description={actsRegMeta.description}
      />

      {/* Portail public de vérification d'authenticité par numéro ou QR */}
      <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A] dark:text-white">
          <QrCode className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
          Portail public de vérification d’authenticité (N° de série ou code QR)
        </div>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            type="search"
            value={qrInput}
            onChange={(e) => setQrInput(e.target.value)}
            placeholder={
              visibleActs[0]
                ? `Saisir numéro de série (ex. ${visibleActs[0].numeroSerie}) ou code QR…`
                : 'Saisir numéro de série ou code QR…'
            }
            className="font-mono-tabular flex-1 rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <div className="flex flex-wrap gap-1.5">
            {(visibleActs.length > 0 ? visibleActs : db.acts).slice(0, 3).map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setQrInput(a.numeroSerie)}
                className="font-mono-tabular rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {a.numeroSerie}
              </button>
            ))}
          </div>
        </div>

        {qrInput.trim() && (
          <div className="mt-4 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 text-xs dark:border-slate-800 dark:bg-slate-900/60">
            {verifiedAct ? (() => {
              const stu = db.students.find((s) => s.id === verifiedAct.studentId);
              const prg = db.programs.find((p) => p.id === verifiedAct.programId);
              return (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {verifiedAct.statut === 'VALIDE' ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 text-[#0E9F6E] dark:text-emerald-400" />
                    ) : (
                      <XCircle className="mt-0.5 h-5 w-5 text-[#C8102E] dark:text-rose-400" />
                    )}
                    <div>
                      <div className="font-bold text-[#0F172A] dark:text-white">
                        {verifiedAct.statut === 'VALIDE'
                          ? 'Document authentique certifié par la DReg UEH'
                          : 'Attention : ce document a été révoqué par la DReg'}
                      </div>
                      <div className="mt-0.5 text-[#475569] dark:text-slate-300">
                        {FR.actes[verifiedAct.type]} · Titulaire :{' '}
                        <strong>{stu ? `${stu.prenom} ${stu.nom}` : ''}</strong> ({stu?.codeEtudiant}) · {prg?.nom}
                      </div>
                      <div className="font-mono-tabular mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                        Émis le {verifiedAct.dateEmission} · QR : {verifiedAct.codeVerificationQR}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={verifiedAct.statut} />
                </div>
              );
            })() : (
              <div className="flex items-center gap-2 font-semibold text-[#C8102E] dark:text-rose-400">
                <XCircle className="h-4 w-4" />
                <span>Aucun acte correspondant trouvé dans le registre officiel DReg.</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Registre complet */}
      <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
        {visibleActs.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<FileBadge2 className="h-6 w-6" />}
              title="Aucun acte enregistré"
              description="Aucun acte académique n’a encore été émis dans ce périmètre."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">N° Série</th>
                  <th className="px-4 py-3 whitespace-nowrap">Type d’acte</th>
                  <th className="px-4 py-3 whitespace-nowrap">Titulaire</th>
                  <th className="px-4 py-3 whitespace-nowrap">Date</th>
                  <th className="px-4 py-3 whitespace-nowrap">Statut</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                {visibleActs.map((a) => {
                  const stu = db.students.find((s) => s.id === a.studentId);
                  return (
                    <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="font-mono-tabular px-4 py-3 font-bold text-[#14307A] dark:text-blue-400 whitespace-nowrap">
                        {a.numeroSerie}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#0F172A] dark:text-white">
                        {FR.actes[a.type]}
                      </td>
                      <td className="px-4 py-3 text-[#334155] dark:text-slate-300 whitespace-nowrap">
                        {stu ? `${stu.prenom} ${stu.nom}` : a.studentId}
                      </td>
                      <td className="font-mono-tabular px-4 py-3 text-[#475569] dark:text-slate-300 whitespace-nowrap">
                        {a.dateEmission}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={a.statut} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewAct(a)}
                            className="rounded border border-[#E3E8EF] bg-white px-2.5 py-1 font-medium text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                          >
                            Aperçu A4
                          </button>
                          {(activeRole === 'ADMIN' || activeRole === 'REGISTRAIRE_CENTRAL') &&
                            a.statut === 'VALIDE' && (
                              <button
                                type="button"
                                onClick={() => setActToRevoke(a)}
                                className="rounded border border-red-200 px-2.5 py-1 font-medium text-[#C8102E] hover:bg-red-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
                              >
                                Révoquer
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
        )}
      </div>

      <Modal
        open={Boolean(previewAct)}
        onClose={() => setPreviewAct(null)}
        title={`Acte officiel — ${previewAct?.numeroSerie}`}
        maxWidthClass="max-w-4xl"
        footer={
          <button
            type="button"
            onClick={() =>
              printDocument({
                title: `Acte officiel — ${previewAct?.numeroSerie || ''}`,
                fileName: `GP7_Acte_${previewAct?.numeroSerie || 'UEH'}.html`,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimer
          </button>
        }
      >
        {previewAct && (() => {
          const stu = db.students.find((s) => s.id === previewAct.studentId);
          const cfg = db.entityConfigs[previewAct.entityId];
          const prg = db.programs.find((p) => p.id === previewAct.programId);
          const grades = db.grades.filter((g) => g.studentId === previewAct.studentId);
          return (
            <A4DocumentPreview
              mode="ACT"
              entityConfig={cfg}
              student={stu}
              program={prg}
              act={previewAct}
              grades={grades}
              coursesById={coursesById}
            />
          );
        })()}
      </Modal>

      <ConfirmDangerModal
        open={Boolean(actToRevoke)}
        onClose={() => setActToRevoke(null)}
        onConfirm={() => {
          if (actToRevoke) revokeAcademicAct(actToRevoke.id);
        }}
        severity="CRITIQUE"
        title="Révoquer définitivement cet acte académique ?"
        description="La révocation invalide officiellement le titre académique dans le registre national DReg et sur le portail public de vérification QR."
        targetSummary={
          actToRevoke
            ? `${actToRevoke.numeroSerie} · ${FR.actes[actToRevoke.type]}`
            : undefined
        }
        impacts={[
          'Toute lecture du QR code affichera désormais le statut « Révoqué ».',
          'L’événement critique sera consigné de façon immuable dans le journal d’audit.',
          'Cette révocation ne peut pas être annulée automatiquement.',
        ]}
        requireCheckbox="Je confirme que cette décision de révocation émane de l’autorité compétente (DReg / Décanat)."
        requirePhrase="REVOQUER"
        confirmLabel="Révoquer l’acte"
      />
    </div>
  );
};

/* ============================================================================
 * MODULE 19 : FICHES IMPRIMABLES (INSCRIPTION AVEC PHOTO, PAIEMENT, LISTES)
 * ==========================================================================*/
export const PrintableSheetsModule: React.FC = () => {
  const { db, activeScope, activeRole, currentUser, getModuleMeta } = useGP7();
  const sheetsMeta = getModuleMeta('printable_sheets');
  const isStudent = activeRole === 'ETUDIANT';
  const [sheetType, setSheetType] = useState<
    'FICHE_INSCRIPTION' | 'FICHE_PAIEMENT' | 'CARTE_ETUDIANT' | 'LISTE_PROGRAMME'
  >(isStudent ? 'CARTE_ETUDIANT' : 'FICHE_INSCRIPTION');

  const scopedStudents = useMemo(() => {
    if (isStudent) {
      const me = resolveStudentForUser(db.students, currentUser);
      return me ? [me] : [];
    }
    return db.students.filter(
      (s) => activeScope === 'DREG' || s.entityId === activeScope
    );
  }, [db.students, isStudent, currentUser, activeScope]);

  const [studentId, setStudentId] = useState(scopedStudents[0]?.id || '');

  useEffect(() => {
    setStudentId(scopedStudents[0]?.id || '');
  }, [activeScope, isStudent, scopedStudents]);

  useEffect(() => {
    if (isStudent && sheetType === 'LISTE_PROGRAMME') {
      setSheetType('CARTE_ETUDIANT');
    }
  }, [isStudent, sheetType]);

  const stu = scopedStudents.find((s) => s.id === studentId) || scopedStudents[0];
  const coursesById = useMemo(() => {
    const m: Record<string, (typeof db.courses)[number]> = {};
    db.courses.forEach((c) => {
      m[c.id] = c;
    });
    return m;
  }, [db.courses]);

  if (!stu) {
    return (
      <div className="space-y-6">
        <PageHeader title={sheetsMeta.titre} description={sheetsMeta.description} />
        <EmptyState
          icon={<QrCode className="h-6 w-6" />}
          title="Aucun dossier disponible"
          description="Aucun dossier étudiant n’est associé à ce périmètre pour éditer une fiche ou une carte."
        />
      </div>
    );
  }
  const cfg = db.entityConfigs[stu.entityId];
  const prg = db.programs.find((p) => p.id === stu.programId);
  const enr = db.enrollments.find((e) => e.studentId === stu.id);
  const pay = db.payments.find((p) => p.studentId === stu.id);

  const availableTabs = (
    [
      { id: 'FICHE_INSCRIPTION', label: 'Fiche d’inscription (photo)' },
      { id: 'CARTE_ETUDIANT', label: 'Carte étudiante QR' },
      { id: 'FICHE_PAIEMENT', label: 'Fiche de paiement' },
      { id: 'LISTE_PROGRAMME', label: 'Liste par programme' },
    ] as const
  ).filter((t) => (!isStudent ? true : t.id !== 'LISTE_PROGRAMME'));

  return (
    <div className="space-y-6">
      <PageHeader
        title={sheetsMeta.titre}
        description={sheetsMeta.description}
        actions={
          <button
            type="button"
            onClick={() =>
              printDocument({
                title: `Document A4 — ${stu.prenom} ${stu.nom}`,
                fileName: `GP7_${sheetType}_${stu.codeEtudiant}.html`,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimer en A4
          </button>
        }
      />

      <div className="no-print flex flex-wrap items-center gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-[#11192C]">
        <div className="flex max-w-full flex-wrap gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
          {availableTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSheetType(t.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                sheetType === t.id
                  ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#11192C] dark:text-white'
                  : 'text-[#475569] dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {!isStudent && sheetType !== 'LISTE_PROGRAMME' && (
          <select
            value={stu.id}
            onChange={(e) => setStudentId(e.target.value)}
            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] sm:w-auto sm:min-w-[260px] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {scopedStudents.map((s) => (
              <option key={s.id} value={s.id}>
                {s.codeEtudiant} — {s.nom} {s.prenom}
              </option>
            ))}
          </select>
        )}
      </div>

      <A4DocumentPreview
        mode={sheetType}
        entityConfig={cfg}
        student={stu}
        program={prg}
        enrollment={enr}
        payment={pay}
        coursesById={coursesById}
        listStudents={scopedStudents.filter((s) => s.programId === stu.programId)}
        listTitle={`Liste des étudiants — ${prg?.nom || cfg.sigle}`}
      />
    </div>
  );
};

/* ============================================================================
 * MODULE 20 : SUIVI DES PAIEMENTS DE SCOLARITÉ (NOTE 5)
 * ==========================================================================*/
export const PaymentsModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    verifyStudentDossier,
    validateStudentPayment,
    processDigitalPayment,
    pushToast,
    getModuleMeta,
    terms,
  } = useGP7();
  const paymentsMeta = getModuleMeta('payments');

  const canMutateFinance =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    activeRole === 'SECRETARIAT';
  const canPayDigital = canMutateFinance || activeRole === 'ETUDIANT';

  const [filterPaid, setFilterPaid] = useState<'TOUS' | 'ACQUITTE' | 'EN_ATTENTE'>('TOUS');
  const [digitalStudentId, setDigitalStudentId] = useState<string | null>(null);
  const [digitalChannel, setDigitalChannel] = useState<'MONCASH' | 'NATCASH'>('MONCASH');
  const [digitalPhone, setDigitalPhone] = useState('+509 3710-4422');
  const [digitalError, setDigitalError] = useState('');
  const [digitalReceipt, setDigitalReceipt] = useState<string | null>(null);

  const items = useMemo(() => {
    let baseStudents = db.students;
    if (activeRole === 'ETUDIANT') {
      const me = resolveStudentForUser(db.students, currentUser);
      baseStudents = me ? [me] : [];
    } else if (activeScope !== 'DREG') {
      baseStudents = baseStudents.filter((s) => s.entityId === activeScope);
    }

    return baseStudents
      .filter((s) => {
        if (filterPaid === 'ACQUITTE') return s.fraisAcquittes;
        if (filterPaid === 'EN_ATTENTE') return !s.fraisAcquittes;
        return true;
      })
      .map((student) => ({
        student,
        payment: db.payments.find((p) => p.studentId === student.id),
      }));
  }, [db.students, db.payments, activeScope, activeRole, currentUser, filterPaid]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={paymentsMeta.titre}
        description={paymentsMeta.description}
        actions={
          <button
            type="button"
            onClick={() =>
              exportRowsToExcel(
                items.map((it) => ({
                  Code: it.student.codeEtudiant,
                  Nom: `${it.student.nom} ${it.student.prenom}`,
                  Entite: it.student.entityId,
                  MontantHTG:
                    it.payment?.montantHTG ||
                    db.entityConfigs[it.student.entityId]?.fraisScolariteAnnuelHTG ||
                    0,
                  Bordereau: it.payment?.referenceBordereau || '—',
                  Statut: it.student.fraisAcquittes ? 'Acquitté' : 'En attente',
                })),
                'Paiements_Scolarite',
                `GP7_Paiements_${activeScope}.xlsx`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            {terms.paymentsExportLabel}
          </button>
        }
      />

      {activeRole !== 'ETUDIANT' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'TOUS', label: 'Tous' },
                { id: 'ACQUITTE', label: 'Acquittés' },
                { id: 'EN_ATTENTE', label: 'En attente' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterPaid(f.id)}
                className={`rounded-lg px-3 py-1.5 font-semibold ${
                  filterPaid === f.id
                    ? 'bg-[#14307A] text-white'
                    : 'border border-[#E3E8EF] text-[#475569] dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <span className="text-[#64748B] dark:text-slate-400">{FR.reglesNotes.note5}</span>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
        {items.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<CreditCard className="h-6 w-6" />}
              title={terms.paymentsEmptyTitle}
              description={terms.paymentsEmptyDescription}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Étudiant</th>
                  <th className="px-4 py-3 whitespace-nowrap">Bordereau & Mode</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Montant</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Vérif. Note 3</th>
                  <th className="px-4 py-3 text-center whitespace-nowrap">Statut paiement</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                {items.slice(0, 35).map(({ student, payment }) => (
                  <tr key={student.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0F172A] dark:text-white">
                        {student.nom} {student.prenom}
                      </div>
                      <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                        {student.codeEtudiant} · {student.entityId}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono-tabular text-[#334155] dark:text-slate-300">
                        {payment?.referenceBordereau || '—'}
                      </div>
                      {payment?.modePaiement && (
                        <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                          {FR.modesPaiement[payment.modePaiement]}
                        </div>
                      )}
                    </td>
                    <td className="font-mono-tabular px-4 py-3 text-right font-semibold text-[#0F172A] dark:text-white whitespace-nowrap">
                      {(
                        payment?.montantHTG ||
                        db.entityConfigs[student.entityId]?.fraisScolariteAnnuelHTG ||
                        0
                      ).toLocaleString('fr-FR')}{' '}
                      HTG
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      {student.verificationDossierEffectuee ? (
                        <span className="font-semibold text-[#0E9F6E] dark:text-emerald-400">
                          Vérifié
                        </span>
                      ) : canMutateFinance ? (
                        <button
                          type="button"
                          onClick={() => verifyStudentDossier(student.id)}
                          className="inline-flex items-center gap-1 rounded border border-[#14307A] px-2 py-0.5 font-semibold text-[#14307A] hover:bg-[#E8EEFB] dark:border-blue-500 dark:text-blue-400 dark:hover:bg-blue-950/40"
                        >
                          <ShieldCheck className="h-3 w-3" /> Vérifier
                        </button>
                      ) : (
                        <span className="text-[#D97706] dark:text-amber-400">
                          En attente
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <StatusBadge
                        status={student.fraisAcquittes ? 'ACQUITTE' : 'EN_ATTENTE'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {!student.fraisAcquittes && canPayDigital ? (
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setDigitalStudentId(student.id);
                              setDigitalPhone(student.telephone || '+509 3710-4422');
                              setDigitalError('');
                              setDigitalReceipt(null);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-[#14307A] bg-white px-2.5 py-1 font-semibold text-[#14307A] hover:bg-[#E8EEFB] dark:border-blue-500 dark:bg-slate-900 dark:text-blue-300 dark:hover:bg-blue-950/40"
                          >
                            <Smartphone className="h-3.5 w-3.5" />
                            MonCash / NatCash
                          </button>
                          {canMutateFinance && (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await validateStudentPayment(student.id);
                                if (!res.ok) {
                                  pushToast({
                                    titre: 'Ordre obligatoire (Note 5)',
                                    message: res.message,
                                    type: 'ALERTE',
                                  });
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-md bg-[#0E9F6E] px-2.5 py-1 font-semibold text-white hover:opacity-90"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              Valider acquittement
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#64748B] dark:text-slate-400">
                          {student.fraisAcquittes
                            ? payment?.validePar || 'Validé'
                            : 'En attente'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modale paiement numérique MonCash / NatCash */}
      <Modal
        open={Boolean(digitalStudentId)}
        onClose={() => {
          setDigitalStudentId(null);
          setDigitalReceipt(null);
          setDigitalError('');
        }}
        title="Paiement numérique de scolarité (MonCash / NatCash)"
        maxWidthClass="max-w-md"
      >
        {(() => {
          const target = db.students.find((s) => s.id === digitalStudentId);
          if (!target) return null;
          const amount = db.entityConfigs[target.entityId]?.fraisScolariteAnnuelHTG || 0;
          return (
            <div className="space-y-4">
              <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-xs dark:border-slate-800 dark:bg-[#0B1222]">
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  {target.prenom} {target.nom} ({target.codeEtudiant})
                </div>
                <div className="font-mono-tabular mt-1 text-sm font-bold text-[#14307A] dark:text-blue-300">
                  Montant dû : {amount.toLocaleString('fr-FR')} HTG
                </div>
                <div className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400">
                  {FR.reglesNotes.note5}
                </div>
              </div>

              {digitalReceipt ? (
                <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <div className="flex items-center gap-2 font-bold">
                    <CheckCircle2 className="h-4 w-4 text-[#0E9F6E]" />
                    Transaction validée avec succès
                  </div>
                  <div className="font-mono-tabular">
                    Bordereau généré : <strong>{digitalReceipt}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDigitalStudentId(null);
                      setDigitalReceipt(null);
                    }}
                    className="w-full rounded-lg bg-[#14307A] py-2 font-semibold text-white"
                  >
                    Fermer
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setDigitalError('');
                    const res = await processDigitalPayment({
                      studentId: target.id,
                      modePaiement: digitalChannel,
                      numeroTelephone: digitalPhone,
                      montantHTG: amount,
                    });
                    if (!res.ok) {
                      setDigitalError(res.message);
                    } else {
                      setDigitalReceipt(res.referenceBordereau || 'OK');
                    }
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                      Opérateur de paiement mobile *
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['MONCASH', 'NATCASH'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setDigitalChannel(mode)}
                          className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                            digitalChannel === mode
                              ? 'border-[#14307A] bg-[#E8EEFB] text-[#14307A] dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                              : 'border-[#CBD5E1] bg-white text-[#475569] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-300'
                          }`}
                        >
                          {FR.modesPaiement[mode]}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                      Numéro de téléphone Haïti (+509...) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={digitalPhone}
                      onChange={(e) => setDigitalPhone(e.target.value)}
                      placeholder="+509 3710-0000"
                      className="font-mono-tabular w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
                    />
                  </div>
                  {digitalError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                      {digitalError}
                    </div>
                  )}
                  <div className="flex justify-end gap-2 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setDigitalStudentId(null)}
                      className="rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-xs font-medium text-[#334155] dark:border-slate-700 dark:text-slate-300"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                    >
                      <Smartphone className="h-3.5 w-3.5" />
                      Payer {amount.toLocaleString('fr-FR')} HTG
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};
