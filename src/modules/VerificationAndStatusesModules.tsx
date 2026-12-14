// Modules 5, 6 et 7 : Vérification de dossier (Note 3 & 5), Statuts et parcours, Mouvements académiques
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  CreditCard,
  Printer,
  Search,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import { evaluateStudentAcademicStanding } from '../services/rulesEngine';
import { printDocument } from '../services/printHelper';
import { canUserViewStudent } from '../services/validationHelper';
import { FR } from '../i18n/fr';
import { AcademicMovement, EntityCode, StudentStatus } from '../types/academic';
import { A4DocumentPreview } from '../components/ui/A4DocumentPreview';
import {
  EmptyState,
  Modal,
  PageHeader,
  StatusBadge,
  StudentAvatar,
} from '../components/ui/CommonUI';
import { ConfirmDangerModal } from '../components/ui/ConfirmDangerModal';
import { DataColumn, DataTable } from '../components/ui/DataTable';

/* ============================================================================
 * MODULE 5 : VÉRIFICATION DE DOSSIER (NOTE 3 & NOTE 5)
 * ==========================================================================*/
export const VerificationModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    verifyStudentDossier,
    validateStudentPayment,
    setSelectedStudentIdForDrawer,
    pushToast,
    getModuleMeta,
  } = useGP7();
  const verificationMeta = getModuleMeta('verification');

  const canVerifyOrPay =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    activeRole === 'SECRETARIAT';

  const visibleStudentPool = useMemo(
    () =>
      db.students.filter((s) =>
        canUserViewStudent({
          student: s,
          activeRole,
          activeScope,
          currentUser,
          courses: db.courses,
          enrollments: db.enrollments,
          grades: db.grades,
        })
      ),
    [
      db.students,
      db.courses,
      db.enrollments,
      db.grades,
      activeRole,
      activeScope,
      currentUser,
    ]
  );

  const [query, setQuery] = useState(visibleStudentPool[0]?.codeEtudiant || '');
  const [printPaymentOpen, setPrintPaymentOpen] = useState(false);

  useEffect(() => {
    setQuery(visibleStudentPool[0]?.codeEtudiant || '');
  }, [activeScope, activeRole, currentUser.id, visibleStudentPool]);

  const coursesById = useMemo(() => {
    const m: Record<string, (typeof db.courses)[number]> = {};
    db.courses.forEach((c) => {
      m[c.id] = c;
    });
    return m;
  }, [db.courses]);

  const foundStudent = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return (
      visibleStudentPool.find(
        (s) =>
          s.codeEtudiant.toLowerCase() === q ||
          s.nif.toLowerCase() === q ||
          s.cin.toLowerCase() === q ||
          s.codeEtudiant.toLowerCase().includes(q) ||
          `${s.nom} ${s.prenom}`.toLowerCase().includes(q)
      ) || null
    );
  }, [visibleStudentPool, query]);

  const details = useMemo(() => {
    if (!foundStudent) return null;
    const cfg = db.entityConfigs[foundStudent.entityId];
    const prg = db.programs.find((p) => p.id === foundStudent.programId);
    const grades = db.grades.filter((g) => g.studentId === foundStudent.id);
    const payment = db.payments.find((p) => p.studentId === foundStudent.id);
    const decision = evaluateStudentAcademicStanding(
      foundStudent,
      cfg,
      prg,
      grades,
      coursesById
    );
    return { cfg, prg, grades, payment, decision };
  }, [foundStudent, db, coursesById]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={verificationMeta.titre}
        description={verificationMeta.description}
      />

      <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
        <label className="mb-2 block text-xs font-semibold text-[#0F172A] dark:text-slate-200">
          Identifier un étudiant par Code étudiant, NIF ou CIN (Note 3)
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                visibleStudentPool[0]
                  ? `Saisir code (ex. ${visibleStudentPool[0].codeEtudiant}), NIF ou CIN…`
                  : 'Saisir code étudiant, NIF ou CIN…'
              }
              className="w-full rounded-lg border border-[#E3E8EF] bg-white py-2.5 pl-9 pr-3 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {visibleStudentPool.slice(0, 3).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setQuery(s.codeEtudiant)}
                className="font-mono-tabular rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                {s.codeEtudiant}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!foundStudent || !details ? (
        <EmptyState
          title="Aucun dossier correspondant"
          description="Vérifiez le code étudiant, le NIF ou le numéro CIN saisi."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-2 dark:border-slate-800 dark:bg-[#11192C]">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <StudentAvatar
                  nom={foundStudent.nom}
                  prenom={foundStudent.prenom}
                  color={foundStudent.avatarCouleur}
                  size="lg"
                />
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                    {foundStudent.prenom} {foundStudent.nom}
                  </h2>
                  <div className="font-mono-tabular text-xs text-[#64748B] dark:text-slate-400">
                    {foundStudent.codeEtudiant} · NIF : {foundStudent.nif} · CIN : {foundStudent.cin}
                  </div>
                  <div className="mt-1 text-xs font-medium text-[#14307A] dark:text-blue-400">
                    {details.cfg.sigle} — {details.prg?.nom} ({foundStudent.niveauActuel})
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentIdForDrawer(foundStudent.id)}
                className="rounded-lg border border-[#E3E8EF] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Ouvrir Dossier 360°
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-[#E3E8EF] p-3 text-xs dark:border-slate-800">
                <span className="text-[#64748B] dark:text-slate-400">1. Vérification dossier (Note 3)</span>
                <div className="mt-1 flex items-center gap-1.5 font-semibold">
                  {foundStudent.verificationDossierEffectuee ? (
                    <span className="text-[#0E9F6E] dark:text-emerald-400">Effectuée</span>
                  ) : (
                    <span className="text-[#D97706] dark:text-amber-400">À confirmer</span>
                  )}
                </div>
              </div>
              <div className="rounded-lg border border-[#E3E8EF] p-3 text-xs dark:border-slate-800">
                <span className="text-[#64748B] dark:text-slate-400">2. Conditions de passage</span>
                <div className="mt-1 font-semibold">
                  {foundStudent.conditionsPassageRemplies ? (
                    <span className="text-[#0E9F6E] dark:text-emerald-400">Remplies</span>
                  ) : (
                    <span className="text-[#C8102E] dark:text-rose-400">Non remplies</span>
                  )}
                </div>
              </div>
              <div className="rounded-lg border border-[#E3E8EF] p-3 text-xs dark:border-slate-800">
                <span className="text-[#64748B] dark:text-slate-400">3. Frais de scolarité</span>
                <div className="mt-1 font-semibold">
                  {foundStudent.fraisAcquittes ? (
                    <span className="text-[#0E9F6E] dark:text-emerald-400">Acquittés</span>
                  ) : (
                    <span className="text-[#C8102E] dark:text-rose-400">Non acquittés</span>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 text-xs dark:border-slate-800 dark:bg-slate-900/50">
              <div className="font-semibold text-[#0F172A] dark:text-white">
                Diagnostic académique ({details.cfg.sigle})
              </div>
              <p className="mt-1 text-[#475569] dark:text-slate-300">
                {details.decision.explicationDetaillee}
              </p>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              Actions de contrôle (Note 3 & Note 5)
            </h3>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              {FR.reglesNotes.note5}
            </p>
            <button
              type="button"
              disabled={!canVerifyOrPay || foundStudent.verificationDossierEffectuee}
              onClick={() => verifyStudentDossier(foundStudent.id)}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#14307A] px-3.5 py-2.5 text-xs font-semibold text-white disabled:opacity-45 hover:bg-[#0F2561]"
            >
              <ShieldCheck className="h-4 w-4" />
              {foundStudent.verificationDossierEffectuee
                ? 'Dossier déjà vérifié'
                : 'Confirmer vérification du dossier'}
            </button>

            <button
              type="button"
              disabled={!canVerifyOrPay || foundStudent.fraisAcquittes}
              onClick={async () => {
                const res = await validateStudentPayment(foundStudent.id);
                if (!res.ok) {
                  pushToast({
                    titre: 'Blocage Note 5',
                    message: res.message,
                    type: 'ALERTE',
                  });
                }
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0E9F6E] px-3.5 py-2.5 text-xs font-semibold text-white disabled:opacity-45 hover:opacity-90"
            >
              <CreditCard className="h-4 w-4" />
              {foundStudent.fraisAcquittes
                ? 'Paiement déjà acquitté'
                : 'Valider acquittement des frais'}
            </button>

            <button
              type="button"
              disabled={!foundStudent.conditionsPassageRemplies}
              onClick={() => setPrintPaymentOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E3E8EF] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0F172A] disabled:opacity-45 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <Printer className="h-4 w-4" />
              Imprimer fiche paiement de scolarité
            </button>
          </div>
        </div>
      )}

      <Modal
        open={printPaymentOpen}
        onClose={() => setPrintPaymentOpen(false)}
        title="Fiche de paiement de scolarité"
        maxWidthClass="max-w-4xl"
        footer={
          <button
            type="button"
            onClick={() =>
              printDocument({
                title: `Fiche de paiement — ${foundStudent?.codeEtudiant || ''}`,
                fileName: `GP7_Paiement_${foundStudent?.codeEtudiant || 'UEH'}.html`,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimer
          </button>
        }
      >
        {foundStudent && details && (
          <A4DocumentPreview
            mode="FICHE_PAIEMENT"
            entityConfig={details.cfg}
            student={foundStudent}
            program={details.prg}
            payment={details.payment}
          />
        )}
      </Modal>
    </div>
  );
};

/* ============================================================================
 * MODULE 6 : STATUTS ET PARCOURS (REPRISE DE DOSSIER, DOSSIERS FERMÉS)
 * ==========================================================================*/
export const StatusesModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    updateStudentStatus,
    setSelectedStudentIdForDrawer,
    getModuleMeta,
  } = useGP7();
  const statusesMeta = getModuleMeta('statuses');

  const canEditStatus =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    activeRole === 'SECRETARIAT';

  const [selectedStatus, setSelectedStatus] = useState<string>('TOUS');
  const [targetStudentId, setTargetStudentId] = useState<string | null>(null);
  const [newStatus, setNewStatus] = useState<StudentStatus>('DOSSIER_OUVERT');
  const [motif, setMotif] = useState('');
  const [motifError, setMotifError] = useState('');
  const [confirmCriticalStatus, setConfirmCriticalStatus] = useState<{
    studentId: string;
    status: StudentStatus;
    motif: string;
  } | null>(null);

  useEffect(() => {
    setTargetStudentId(null);
    setConfirmCriticalStatus(null);
  }, [activeScope]);

  const list = useMemo(() => {
    return db.students.filter((s) => {
      if (activeScope !== 'DREG' && s.entityId !== activeScope) return false;
      if (selectedStatus !== 'TOUS' && s.statut !== selectedStatus) return false;
      return true;
    });
  }, [db.students, activeScope, selectedStatus]);

  const columns: DataColumn<(typeof list)[number]>[] = [
    {
      key: 'etudiant',
      header: 'Étudiant',
      sortValue: (s) => s.nom,
      render: (s) => (
        <div>
          <div className="font-semibold text-[#0F172A] dark:text-white">
            {s.nom} {s.prenom}
          </div>
          <div className="font-mono-tabular text-xs text-[#64748B] dark:text-slate-400">
            {s.codeEtudiant}
          </div>
        </div>
      ),
    },
    {
      key: 'niveau',
      header: 'Niveau & Promotion',
      sortValue: (s) => s.niveauActuel,
      render: (s) => (
        <div className="text-xs">
          <div>{s.niveauActuel}</div>
          <div className="text-[#64748B] dark:text-slate-400">{s.promotion}</div>
        </div>
      ),
    },
    {
      key: 'statut',
      header: 'Statut actuel',
      sortValue: (s) => s.statut,
      render: (s) => <StatusBadge status={s.statut} />,
    },
    {
      key: 'action',
      header: 'Gestion du parcours',
      align: 'right',
      render: (s) => (
        <div className="flex justify-end gap-2">
          {canEditStatus ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setTargetStudentId(s.id);
                setMotifError('');
                setNewStatus(
                  s.statut === 'DOSSIER_FERME' ? 'DOSSIER_OUVERT' : 'EN_COURS'
                );
                setMotif(
                  s.statut === 'DOSSIER_FERME'
                    ? 'Réouverture de dossier accordée après examen du registraire.'
                    : 'Mise à jour administrative du parcours.'
                );
              }}
              className="rounded-md border border-[#E3E8EF] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Changer statut
            </button>
          ) : (
            <span className="text-[11px] text-[#64748B] dark:text-slate-400">
              Lecture seule
            </span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={statusesMeta.titre}
        description={statusesMeta.description}
      />

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedStatus('TOUS')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
            selectedStatus === 'TOUS'
              ? 'bg-[#14307A] text-white'
              : 'border border-[#E3E8EF] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          Tous
        </button>
        {(Object.keys(FR.statutsEtudiant) as StudentStatus[]).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setSelectedStatus(st)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              selectedStatus === st
                ? 'bg-[#14307A] text-white'
                : 'border border-[#E3E8EF] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {FR.statutsEtudiant[st]}
          </button>
        ))}
      </div>

      <DataTable
        data={list}
        columns={columns}
        getRowId={(s) => s.id}
        searchPlaceholder="Rechercher par code ou nom…"
        searchFilter={(s, q) =>
          s.codeEtudiant.toLowerCase().includes(q) ||
          `${s.nom} ${s.prenom}`.toLowerCase().includes(q)
        }
        onRowClick={(s) => setSelectedStudentIdForDrawer(s.id)}
      />

      <Modal
        open={Boolean(targetStudentId)}
        onClose={() => setTargetStudentId(null)}
        title="Modification du statut académique"
        subtitle="Toute modification ou reprise de dossier fermé est consignée dans le journal d'audit."
        footer={
          <>
            <button
              type="button"
              onClick={() => setTargetStudentId(null)}
              className="rounded-lg border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={() => {
                if (!targetStudentId) return;
                if (motif.trim().length < 5) {
                  setMotifError(
                    'Veuillez saisir un motif réglementaire d’au moins 5 caractères.'
                  );
                  return;
                }
                if (newStatus === 'DOSSIER_FERME' || newStatus === 'ABANDON') {
                  setConfirmCriticalStatus({
                    studentId: targetStudentId,
                    status: newStatus,
                    motif: motif.trim(),
                  });
                  setTargetStudentId(null);
                  return;
                }
                updateStudentStatus(targetStudentId, newStatus, motif.trim());
                setTargetStudentId(null);
              }}
              className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
            >
              Confirmer le statut
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs text-[#0F172A] dark:text-slate-200">
          {motifError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {motifError}
            </div>
          )}
          <div>
            <label className="mb-1 block font-semibold">Nouveau statut</label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as StudentStatus)}
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {(Object.keys(FR.statutsEtudiant) as StudentStatus[]).map((st) => (
                <option key={st} value={st}>
                  {FR.statutsEtudiant[st]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-semibold">
              Motif réglementaire obligatoire
            </label>
            <textarea
              rows={3}
              value={motif}
              onChange={(e) => {
                setMotif(e.target.value);
                if (motifError) setMotifError('');
              }}
              className="w-full rounded-lg border border-[#E3E8EF] bg-white p-3 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>
      </Modal>

      <ConfirmDangerModal
        open={Boolean(confirmCriticalStatus)}
        onClose={() => setConfirmCriticalStatus(null)}
        onConfirm={() => {
          if (confirmCriticalStatus) {
            updateStudentStatus(
              confirmCriticalStatus.studentId,
              confirmCriticalStatus.status,
              confirmCriticalStatus.motif
            );
          }
        }}
        severity="CRITIQUE"
        title="Appliquer un statut restrictif ou de clôture de dossier ?"
        description="Ce changement bloque immédiatement l’inscription pédagogique et les conditions de passage de l’étudiant."
        targetSummary={
          confirmCriticalStatus
            ? `Nouveau statut : ${FR.statutsEtudiant[confirmCriticalStatus.status]}`
            : undefined
        }
        impacts={[
          'Blocage immédiat des réinscriptions et choix de cours.',
          'Traçabilité réglementaire obligatoire dans le journal d’audit.',
        ]}
        requireCheckbox="Je confirme que le motif réglementaire a été vérifié par le registrariat."
        confirmLabel="Appliquer le statut"
      />
    </div>
  );
};

/* ============================================================================
 * MODULE 7 : MOUVEMENTS ACADÉMIQUES
 * ==========================================================================*/
export const MovementsModule: React.FC = () => {
  const { db, activeScope, activeRole, addMovement, processMovement, getModuleMeta } = useGP7();
  const movementsMeta = getModuleMeta('movements');
  const [modalOpen, setModalOpen] = useState(false);

  const canMutateMovements =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    activeRole === 'SECRETARIAT';

  const scopedStudents = db.students.filter(
    (s) => activeScope === 'DREG' || s.entityId === activeScope
  );

  const [studentId, setStudentId] = useState(scopedStudents[0]?.id || '');
  const [type, setType] = useState<AcademicMovement['type']>('REPRISE_DOSSIER');
  const [entiteCible, setEntiteCible] = useState<EntityCode>(
    Object.keys(db.entityConfigs).find((e) => e !== scopedStudents[0]?.entityId) ||
      Object.keys(db.entityConfigs)[0] ||
      'FAMV'
  );
  const [motif, setMotif] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmMovement, setConfirmMovement] = useState<AcademicMovement | null>(null);

  useEffect(() => {
    const firstStu = scopedStudents[0];
    setStudentId(firstStu?.id || '');
    const nextOther =
      Object.keys(db.entityConfigs).find((e) => e !== firstStu?.entityId) ||
      Object.keys(db.entityConfigs)[0] ||
      'FAMV';
    setEntiteCible(nextOther);
  }, [activeScope, db.entityConfigs]);

  const movements = db.movements.filter(
    (m) => activeScope === 'DREG' || m.entityId === activeScope
  );

  const typeLabels: Record<AcademicMovement['type'], string> = {
    TRANSFERT: 'Transfert inter-entités',
    EQUIVALENCE: 'Équivalence de crédits',
    CONGE: 'Congé académique',
    REPRISE_DOSSIER: 'Reprise de dossier d’études',
    ABANDON: 'Déclaration d’abandon',
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={movementsMeta.titre}
        description={movementsMeta.description}
        actions={
          canMutateMovements ? (
            <button
              type="button"
              onClick={() => {
                const firstStu = scopedStudents[0];
                setStudentId(firstStu?.id || '');
                setType('REPRISE_DOSSIER');
                setEntiteCible(
                  Object.keys(db.entityConfigs).find(
                    (e) => e !== firstStu?.entityId
                  ) ||
                    Object.keys(db.entityConfigs)[0] ||
                    'FAMV'
                );
                setMotif('');
                setFormError('');
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Enregistrer un mouvement
            </button>
          ) : undefined
        }
      />

      {movements.length === 0 ? (
        <EmptyState
          title="Aucun mouvement académique enregistré"
          description="Aucun transfert, équivalence, congé ou demande de reprise pour cette sélection."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3">Étudiant</th>
                  <th className="px-4 py-3">Nature du mouvement</th>
                  <th className="px-4 py-3">Motif / Détail</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Décision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                {movements.map((m) => {
                  const stu = db.students.find((s) => s.id === m.studentId);
                  return (
                    <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0F172A] dark:text-white">
                          {stu ? `${stu.prenom} ${stu.nom}` : m.studentId}
                        </div>
                        <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                          {stu?.codeEtudiant}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium whitespace-nowrap">
                        {typeLabels[m.type]}
                      </td>
                      <td className="max-w-xs px-4 py-3 text-[#475569] dark:text-slate-300">
                        {m.motif}
                      </td>
                      <td className="font-mono-tabular px-4 py-3 whitespace-nowrap">{m.dateDemande}</td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          status={m.statut === 'APPROUVE' ? 'VALIDE' : m.statut === 'REFUSE' ? 'ECHEC' : 'EN_ATTENTE'}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {m.statut === 'EN_ETUDE' && canMutateMovements ? (
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              title="Approuver le mouvement"
                              aria-label="Approuver le mouvement"
                              onClick={() => {
                                if (m.type === 'ABANDON' || m.type === 'TRANSFERT') {
                                  setConfirmMovement(m);
                                } else {
                                  processMovement(m.id, 'APPROUVE');
                                }
                              }}
                              className="rounded-lg bg-[#0E9F6E] p-1.5 text-white hover:opacity-90"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Refuser le mouvement"
                              aria-label="Refuser le mouvement"
                              onClick={() => processMovement(m.id, 'REFUSE')}
                              className="rounded-lg bg-[#C8102E] p-1.5 text-white hover:opacity-90"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[#64748B] dark:text-slate-400">{m.traitePar}</span>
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nouvelle demande de mouvement académique"
        footer={
          <button
            type="button"
            onClick={() => {
              const stu = scopedStudents.find((s) => s.id === studentId);
              if (!stu) {
                setFormError('Veuillez sélectionner un étudiant valide.');
                return;
              }
              if (motif.trim().length < 5) {
                setFormError('Veuillez saisir un motif détaillé (au moins 5 caractères).');
                return;
              }
              addMovement({
                studentId: stu.id,
                entityId: stu.entityId,
                type,
                entiteCible: type === 'TRANSFERT' ? entiteCible : undefined,
                dateDemande: new Date().toISOString().slice(0, 10),
                motif: motif.trim(),
                statut: 'EN_ETUDE',
                traitePar: 'En attente de commission',
              });
              setModalOpen(false);
              setMotif('');
              setFormError('');
            }}
            className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
          >
            Soumettre la demande
          </button>
        }
      >
        <div className="space-y-4 text-xs text-[#0F172A] dark:text-slate-200">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {formError}
            </div>
          )}
          <div>
            <label className="mb-1 block font-semibold">Étudiant</label>
            <select
              value={studentId}
              onChange={(e) => {
                const nextId = e.target.value;
                setStudentId(nextId);
                const nextStu = scopedStudents.find((s) => s.id === nextId);
                if (nextStu && entiteCible === nextStu.entityId) {
                  const alt = Object.keys(db.entityConfigs).find(
                    (ent) => ent !== nextStu.entityId
                  );
                  if (alt) setEntiteCible(alt);
                }
              }}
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
            <label className="mb-1 block font-semibold">Type de mouvement</label>
            <select
              value={type}
              onChange={(e) =>
                setType(e.target.value as AcademicMovement['type'])
              }
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {(Object.keys(typeLabels) as AcademicMovement['type'][]).map((k) => (
                <option key={k} value={k}>
                  {typeLabels[k]}
                </option>
              ))}
            </select>
          </div>
          {type === 'TRANSFERT' && (
            <div>
              <label className="mb-1 block font-semibold">Entité d’accueil souhaitée</label>
              <select
                value={entiteCible}
                onChange={(e) => setEntiteCible(e.target.value as EntityCode)}
                className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {Object.values(db.entityConfigs)
                  .filter(
                    (cfg) =>
                      cfg.id !==
                      scopedStudents.find((s) => s.id === studentId)?.entityId
                  )
                  .map((cfg) => (
                    <option key={cfg.id} value={cfg.id}>
                      {cfg.sigle} — {cfg.nomComplet}
                    </option>
                  ))}
              </select>
            </div>
          )}
          <div>
            <label className="mb-1 block font-semibold">Motif détaillé</label>
            <textarea
              rows={3}
              value={motif}
              onChange={(e) => setMotif(e.target.value)}
              placeholder="Ex. Demande de réouverture de dossier après suspension…"
              className="w-full rounded-lg border border-[#E3E8EF] bg-white p-3 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>
      </Modal>

      <ConfirmDangerModal
        open={Boolean(confirmMovement)}
        onClose={() => setConfirmMovement(null)}
        onConfirm={() => {
          if (confirmMovement) processMovement(confirmMovement.id, 'APPROUVE');
        }}
        severity="CRITIQUE"
        title="Approuver ce mouvement académique majeur ?"
        description="L’approbation entraîne une modification structurelle immédiate du dossier étudiant (clôture pour abandon ou changement d’entité d’affectation)."
        targetSummary={
          confirmMovement
            ? `${typeLabels[confirmMovement.type]} · ${confirmMovement.motif}`
            : undefined
        }
        impacts={[
          'Modification immédiate du statut ou de l’entité de rattachement de l’étudiant.',
          'Décision consignée de façon permanente dans le journal d’audit.',
        ]}
        confirmLabel="Approuver le mouvement"
      />
    </div>
  );
};
