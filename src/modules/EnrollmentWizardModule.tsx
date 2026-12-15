// Module 4 : Inscription pédagogique en 5 étapes (Notes 1, 2, 4, 5) + Listes réglementaires exportables
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import { canStudentRegisterPedagogically } from '../services/rulesEngine';
import { exportRowsToExcel } from '../services/excelHelper';
import { printDocument } from '../services/printHelper';
import { resolveStudentForUser } from '../services/validationHelper';
import { FR } from '../i18n/fr';
import { A4DocumentPreview } from '../components/ui/A4DocumentPreview';
import {
  EmptyState,
  Modal,
  PageHeader,
  StatusBadge,
  Stepper,
  StudentAvatar,
} from '../components/ui/CommonUI';

export const EnrollmentWizardModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    saveEnrollment,
    verifyStudentDossier,
    validateStudentPayment,
    pushToast,
    getModuleMeta,
    terms,
  } = useGP7();
  const enrollmentMeta = getModuleMeta('enrollment');

  const [mainTab, setMainTab] = useState<'assistant' | 'listes'>('assistant');
  const [step, setStep] = useState<number>(0);

  const canViewRegulatoryLists =
    activeRole !== 'ETUDIANT' && activeRole !== 'PROFESSEUR';
  const canMutateEnrollment =
    activeRole !== 'AUDITEUR' && activeRole !== 'PROFESSEUR';

  const activeScopeEntityConfig = useMemo(() => {
    if (activeScope === 'DREG' || activeScope === 'AUCUNE') return undefined;
    return (
      db.entityConfigs[activeScope] ||
      Object.values(db.entityConfigs).find(
        (c) =>
          c.id.toUpperCase() === activeScope.toUpperCase() ||
          c.sigle.toUpperCase() === activeScope.toUpperCase()
      )
    );
  }, [activeScope, db.entityConfigs]);

  const effectiveScopeEntityId = activeScopeEntityConfig?.id || activeScope;

  const availableStudents = useMemo(() => {
    if (activeRole === 'ETUDIANT') {
      const me = resolveStudentForUser(db.students, currentUser);
      return me ? [me] : [];
    }
    return activeScope === 'DREG'
      ? db.students
      : db.students.filter((s) => s.entityId === effectiveScopeEntityId);
  }, [db.students, activeScope, effectiveScopeEntityId, activeRole, currentUser]);

  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    availableStudents[0]?.id || ''
  );

  useEffect(() => {
    if (!canViewRegulatoryLists && mainTab === 'listes') {
      setMainTab('assistant');
    }
  }, [canViewRegulatoryLists, mainTab]);

  useEffect(() => {
    const firstStu = availableStudents[0];
    setSelectedStudentId(firstStu?.id || '');
    setChosenProgramId(firstStu?.programId || '');
    setStep(0);
    setSelectedOptionals([]);
    setSavedEnrollmentId(null);
    const nextCourse = firstStu
      ? db.courses.find((c) => c.entityId === firstStu.entityId)
      : db.courses.find((c) => activeScope === 'DREG' || c.entityId === effectiveScopeEntityId);
    setListCourseId(nextCourse?.id || '');
  }, [activeScope, effectiveScopeEntityId, activeRole, currentUser.id]);

  const selectedStudent = useMemo(
    () =>
      availableStudents.find((s) => s.id === selectedStudentId) ||
      availableStudents[0],
    [availableStudents, selectedStudentId]
  );

  const entityConfig =
    (selectedStudent ? db.entityConfigs[selectedStudent.entityId] : undefined) ||
    activeScopeEntityConfig ||
    Object.values(db.entityConfigs)[0];

  const entityPrograms = useMemo(
    () =>
      selectedStudent
        ? db.programs.filter((p) => p.entityId === selectedStudent.entityId)
        : activeScopeEntityConfig
          ? db.programs.filter((p) => p.entityId === activeScopeEntityConfig.id)
          : [],
    [db.programs, selectedStudent, activeScopeEntityConfig]
  );

  const currentPeriod = useMemo(
    () =>
      selectedStudent
        ? db.periods.find(
            (p) =>
              p.entityId === selectedStudent.entityId && p.statut === 'EN_COURS'
          ) || db.periods.find((p) => p.entityId === selectedStudent.entityId)
        : undefined,
    [db.periods, selectedStudent]
  );

  const [chosenProgramId, setChosenProgramId] = useState<string>(
    selectedStudent?.programId || ''
  );

  const activeProgramId = chosenProgramId || selectedStudent?.programId || '';

  const existingEnrollmentForPeriod = useMemo(
    () =>
      selectedStudent && currentPeriod
        ? db.enrollments.find(
            (e) =>
              e.studentId === selectedStudent.id &&
              e.periodId === currentPeriod.id
          )
        : undefined,
    [db.enrollments, selectedStudent, currentPeriod]
  );

  const isLockedByNote2 = Boolean(
    existingEnrollmentForPeriod &&
      currentPeriod &&
      !currentPeriod.modificationChoixOuverte
  );

  const eligibility = useMemo(
    () =>
      selectedStudent
        ? canStudentRegisterPedagogically(selectedStudent)
        : { allowed: false, reasons: ['Aucun étudiant sélectionné'] },
    [selectedStudent]
  );

  const programCourses = useMemo(
    () =>
      selectedStudent
        ? db.courses.filter((c) => c.entityId === selectedStudent.entityId)
        : [],
    [db.courses, selectedStudent]
  );

  const mandatoryCourses = useMemo(
    () => programCourses.filter((c) => c.type === 'OBLIGATOIRE').slice(0, 6),
    [programCourses]
  );
  const optionalCourses = useMemo(
    () => programCourses.filter((c) => c.type === 'OPTIONNEL'),
    [programCourses]
  );

  const carriedOverGradeByCourseId = useMemo(() => {
    const map: Record<string, (typeof db.grades)[number]> = {};
    if (!selectedStudent) return map;
    const seuil = entityConfig?.seuilSucces ?? 60;
    db.grades.forEach((g) => {
      if (
        g.studentId === selectedStudent.id &&
        g.noteReportee &&
        g.moyenneCours >= seuil
      ) {
        map[g.courseId] = g;
      }
    });
    return map;
  }, [db.grades, selectedStudent, entityConfig]);

  const mandatoryCoursesToTake = useMemo(
    () => mandatoryCourses.filter((c) => !carriedOverGradeByCourseId[c.id]),
    [mandatoryCourses, carriedOverGradeByCourseId]
  );
  const exemptedMandatoryCourses = useMemo(
    () => mandatoryCourses.filter((c) => Boolean(carriedOverGradeByCourseId[c.id])),
    [mandatoryCourses, carriedOverGradeByCourseId]
  );

  const [selectedOptionals, setSelectedOptionals] = useState<string[]>([]);
  const [savedEnrollmentId, setSavedEnrollmentId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Onglet Listes réglementaires (fonctionnalités 2, 3, 9, 10, 11, 12, 13)
  const [listMode, setListMode] = useState<
    | 'PAYES'
    | 'PASSAGE_OK'
    | 'PASSAGE_KO'
    | 'PAR_PROGRAMME'
    | 'PAR_COURS'
    | 'PAR_NIVEAU'
    | 'PAR_STATUT'
  >('PAYES');
  const [dregListEntityFilter, setDregListEntityFilter] = useState<string>('TOUTES');
  const [listProgramId, setListProgramId] = useState<string>('TOUS');
  const [listCourseId, setListCourseId] = useState<string>(
    programCourses[0]?.id || ''
  );

  useEffect(() => {
    if (activeScope !== 'DREG') {
      setDregListEntityFilter('TOUTES');
    }
    setListProgramId('TOUS');
  }, [activeScope]);

  const listTargetEntityId =
    activeScope === 'DREG' ? dregListEntityFilter : effectiveScopeEntityId;

  const listEntityConfig = useMemo(() => {
    if (activeScope !== 'DREG') {
      return activeScopeEntityConfig;
    }
    if (dregListEntityFilter !== 'TOUTES' && db.entityConfigs[dregListEntityFilter]) {
      return db.entityConfigs[dregListEntityFilter];
    }
    return {
      id: 'DREG',
      sigle: 'DReg',
      nomComplet: db.platformConfig.directionCentrale || 'Direction du Bureau du Registraire (DReg)',
      systeme: 'CREDIT' as const,
      adresse: db.platformConfig.adresseRecteur || '',
      telephone: db.platformConfig.telephoneSupportDReg || '',
      email: db.platformConfig.emailSupportDReg || '',
      doyen: 'Direction du Bureau du Registraire (DReg)',
      registraireEntite: 'Registraire Central UEH',
      propedeutiqueDuree: '',
      specialiteOptionsCount: 0,
      specialiteDuree: '',
      periodesDescription: '',
      periodeRepriseDescription: '',
      seuilSucces: 60,
      seuilRepriseMin: 50,
      seuilRepriseMax: 59.99,
      seuilEchec: 50,
      noteEliminatoire: 0,
      creditsRequisNiveau: 30,
      coursMinSpecialite: 0,
      coursMaxSpecialite: 0,
      coursReussisNiveau1: 0,
      maxReprisesParCours: 3,
      tauxReussiteApresRepriseMin: 50,
      creditsOptionnelsMaxParPeriode: 6,
      formatCodeEtudiant: '',
      fraisScolariteAnnuelHTG: 0,
      mentions: [],
      couleurAccent: db.platformConfig.couleurPrimaire || '#14307A',
      reglementResume: '',
    };
  }, [activeScope, activeScopeEntityConfig, dregListEntityFilter, db.entityConfigs, db.platformConfig]);

  const listPrograms = useMemo(
    () =>
      listTargetEntityId === 'TOUTES'
        ? db.programs
        : db.programs.filter((p) => p.entityId === listTargetEntityId),
    [db.programs, listTargetEntityId]
  );

  const listCourses = useMemo(
    () =>
      listTargetEntityId === 'TOUTES'
        ? db.courses
        : db.courses.filter((c) => c.entityId === listTargetEntityId),
    [db.courses, listTargetEntityId]
  );

  useEffect(() => {
    if (
      listProgramId !== 'TOUS' &&
      !listPrograms.some((p) => p.id === listProgramId)
    ) {
      setListProgramId('TOUS');
    }
  }, [listPrograms, listProgramId]);

  useEffect(() => {
    if (
      listCourses.length > 0 &&
      !listCourses.some((c) => c.id === listCourseId)
    ) {
      setListCourseId(listCourses[0].id);
    } else if (listCourses.length === 0 && listCourseId !== '') {
      setListCourseId('');
    }
  }, [listCourses, listCourseId]);

  const listResultStudents = useMemo(() => {
    const base =
      activeScope === 'DREG' && dregListEntityFilter !== 'TOUTES'
        ? availableStudents.filter((s) => s.entityId === dregListEntityFilter)
        : availableStudents;
    if (listMode === 'PAYES') return base.filter((s) => s.fraisAcquittes);
    if (listMode === 'PASSAGE_OK')
      return base.filter((s) => s.conditionsPassageRemplies);
    if (listMode === 'PASSAGE_KO')
      return base.filter((s) => !s.conditionsPassageRemplies);
    if (listMode === 'PAR_PROGRAMME') {
      if (listProgramId && listProgramId !== 'TOUS') {
        return base.filter((s) => s.programId === listProgramId);
      }
      return [...base].sort((a, b) =>
        a.programId.localeCompare(b.programId, 'fr')
      );
    }
    if (listMode === 'PAR_COURS') {
      if (!listCourseId) return [];
      const enrolledStu = new Set(
        db.enrollments
          .filter(
            (e) =>
              e.coursObligatoiresIds.includes(listCourseId) ||
              e.coursOptionnelsIds.includes(listCourseId)
          )
          .map((e) => e.studentId)
      );
      return base.filter((s) => enrolledStu.has(s.id));
    }
    if (listMode === 'PAR_NIVEAU')
      return [...base].sort((a, b) =>
        a.niveauActuel.localeCompare(b.niveauActuel, 'fr')
      );
    return base;
  }, [
    availableStudents,
    activeScope,
    dregListEntityFilter,
    listMode,
    listProgramId,
    listCourseId,
    db.enrollments,
  ]);

  const optionalCredits = selectedOptionals.reduce((sum, cid) => {
    const c = optionalCourses.find((x) => x.id === cid);
    return sum + (c ? c.credits : 0);
  }, 0);

  const mandatoryCredits = mandatoryCoursesToTake.reduce(
    (s, c) => s + c.credits,
    0
  );
  const exemptedCredits = exemptedMandatoryCourses.reduce(
    (s, c) => s + c.credits,
    0
  );
  const totalCredits = mandatoryCredits + optionalCredits;

  const toggleOptional = (courseId: string, credits: number) => {
    if (carriedOverGradeByCourseId[courseId]) return;
    if (selectedOptionals.includes(courseId)) {
      setSelectedOptionals((prev) => prev.filter((id) => id !== courseId));
    } else {
      const maxOptCredits = entityConfig?.creditsOptionnelsMaxParPeriode ?? 6;
      if (optionalCredits + credits > maxOptCredits) {
        pushToast({
          titre: 'Plafond de crédits optionnels atteint',
          message: `Maximum autorisé pour ${entityConfig?.sigle || selectedStudent?.entityId || 'l’entité'} : ${maxOptCredits} crédits optionnels.`,
          type: 'ALERTE',
        });
        return;
      }
      setSelectedOptionals((prev) => [...prev, courseId]);
    }
  };

  const handleConfirmEnrollment = async () => {
    if (!selectedStudent || !currentPeriod) return;
    const res = await saveEnrollment({
      studentId: selectedStudent.id,
      programId: activeProgramId,
      periodId: currentPeriod.id,
      coursObligatoiresIds: mandatoryCoursesToTake.map((c) => c.id),
      coursOptionnelsIds: selectedOptionals,
      creditsInscrits: totalCredits,
    });
    if (res.ok && res.enrollment) {
      setSavedEnrollmentId(res.enrollment.id);
      setStep(4);
    } else {
      pushToast({ titre: 'Action bloquée', message: res.message, type: 'ERREUR' });
    }
  };

  const coursesById = useMemo(() => {
    const m: Record<string, (typeof db.courses)[number]> = {};
    db.courses.forEach((c) => {
      m[c.id] = c;
    });
    return m;
  }, [db.courses]);

  const latestEnrollment =
    db.enrollments.find((e) => e.id === savedEnrollmentId) ||
    db.enrollments.find((e) => e.studentId === selectedStudent?.id);

  const prevGrades = selectedStudent
    ? db.grades.filter((g) => g.studentId === selectedStudent.id)
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={enrollmentMeta.titre}
        description={enrollmentMeta.description}
        actions={
          canViewRegulatoryLists ? (
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setMainTab('assistant')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  mainTab === 'assistant'
                    ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#11192C] dark:text-white'
                    : 'text-[#475569] dark:text-slate-400'
                }`}
              >
                Assistant en 5 étapes
              </button>
              <button
                type="button"
                onClick={() => setMainTab('listes')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  mainTab === 'listes'
                    ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#11192C] dark:text-white'
                    : 'text-[#475569] dark:text-slate-400'
                }`}
              >
                Listes réglementaires
              </button>
            </div>
          ) : undefined
        }
      />

      {mainTab === 'assistant' && !selectedStudent && (
        <EmptyState
          icon={<AlertCircle className="h-6 w-6" />}
          title="Aucun dossier étudiant disponible"
          description="Aucun étudiant n’est rattaché au périmètre sélectionné."
        />
      )}

      {mainTab === 'assistant' && selectedStudent && (
        <div className="space-y-6">
          {/* Sélection de l'étudiant (masqué si rôle étudiant) */}
          {activeRole !== 'ETUDIANT' && (
            <div className="flex flex-col gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex-1">
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-slate-400">
                  Étudiant à inscrire (testez un dossier bloqué ou éligible)
                </label>
                <select
                  value={selectedStudent.id}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedStudentId(id);
                    const stu = availableStudents.find((s) => s.id === id);
                    if (stu) setChosenProgramId(stu.programId);
                    setStep(0);
                  }}
                  className="w-full max-w-lg rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {availableStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.codeEtudiant} — {s.nom} {s.prenom} ({s.fraisAcquittes && s.conditionsPassageRemplies ? 'Éligible' : 'Bloqué Note 1'})
                    </option>
                  ))}
                </select>
              </div>
              <div className="text-xs text-[#64748B] dark:text-slate-400">
                Période active :{' '}
                <strong className="text-[#0F172A] dark:text-white">
                  {currentPeriod?.nom}
                </strong>
                {currentPeriod?.modificationChoixOuverte
                  ? ' · Modifications ouvertes (Note 2)'
                  : ' · Modifications closes'}
              </div>
            </div>
          )}

          {/* Stepper horizontal */}
          <Stepper
            currentIndex={step}
            onStepClick={(idx) => setStep(idx)}
            steps={[
              { id: 'verif', label: 'Vérification du dossier' },
              {
                id: 'prog',
                label: 'Choix du programme',
                disabled: !eligibility.allowed || isLockedByNote2 || !canMutateEnrollment,
              },
              {
                id: 'obli',
                label: 'Cours obligatoires',
                disabled: !eligibility.allowed || isLockedByNote2 || !canMutateEnrollment,
              },
              {
                id: 'opt',
                label: 'Cours optionnels',
                disabled: !eligibility.allowed || isLockedByNote2 || !canMutateEnrollment,
              },
              {
                id: 'recap',
                label: 'Récapitulatif & fiche',
                disabled: !eligibility.allowed,
              },
            ]}
          />

          {/* Étape 1 : Vérification dossier + Notes période précédente (Note 1 & Note 4) */}
          {step === 0 && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-2 dark:border-slate-800 dark:bg-[#11192C]">
                <div className="flex items-center gap-4">
                  <StudentAvatar
                    nom={selectedStudent.nom}
                    prenom={selectedStudent.prenom}
                    color={selectedStudent.avatarCouleur}
                    size="lg"
                  />
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                      {selectedStudent.prenom} {selectedStudent.nom}
                    </h2>
                    <div className="font-mono-tabular text-xs text-[#64748B] dark:text-slate-400">
                      {selectedStudent.codeEtudiant} · NIF : {selectedStudent.nif} · CIN : {selectedStudent.cin}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      <StatusBadge status={selectedStudent.statut} />
                      <StatusBadge
                        status={
                          selectedStudent.fraisAcquittes ? 'ACQUITTE' : 'EN_ATTENTE'
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Alerte bloquante Note 1 */}
                {!eligibility.allowed ? (
                  <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 dark:border-rose-900 dark:bg-rose-950/30">
                    <div className="flex items-start gap-2.5">
                      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#C8102E] dark:text-rose-400" />
                      <div className="space-y-1.5 text-xs">
                        <div className="font-bold text-[#C8102E] dark:text-rose-400">
                          Étapes ② à ④ désactivées — Règle d’accès (Note 1)
                        </div>
                        <p className="text-[#475569] dark:text-slate-300">
                          {FR.reglesNotes.note1}
                        </p>
                        <ul className="list-disc pl-4 text-[#C8102E] dark:text-rose-300">
                          {eligibility.reasons.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                        {activeRole !== 'ETUDIANT' && (
                          <div className="flex flex-wrap gap-2 pt-2">
                            {!selectedStudent.verificationDossierEffectuee && (
                              <button
                                type="button"
                                onClick={() =>
                                  verifyStudentDossier(selectedStudent.id)
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-[#14307A] px-3 py-1.5 font-semibold text-white hover:bg-[#0F2561]"
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Confirmer vérification (Note 3)
                              </button>
                            )}
                            {!selectedStudent.fraisAcquittes && (
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await validateStudentPayment(
                                    selectedStudent.id
                                  );
                                  if (!res.ok) {
                                    pushToast({
                                      titre: 'Contrôle Note 5',
                                      message: res.message,
                                      type: 'ALERTE',
                                    });
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#0E9F6E] px-3 py-1.5 font-semibold text-white hover:opacity-90"
                              >
                                Valider acquittement des frais
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900 dark:bg-emerald-950/30">
                    <div className="flex items-center gap-2.5 text-xs text-[#0E9F6E] dark:text-emerald-400">
                      <CheckCircle2 className="h-5 w-5 shrink-0" />
                      <div>
                        <div className="font-bold">
                          {isLockedByNote2
                            ? 'Inscription enregistrée et verrouillée (Note 2)'
                            : 'Dossier conforme — Inscription pédagogique autorisée'}
                        </div>
                        <div>
                          {isLockedByNote2
                            ? `La fenêtre de modification des choix de cours pour ${currentPeriod?.nom} est clôturée.`
                            : 'Conditions de passage remplies et frais acquittés.'}
                        </div>
                      </div>
                    </div>
                    {isLockedByNote2 ? (
                      <button
                        type="button"
                        onClick={() => setStep(4)}
                        className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                      >
                        Voir la fiche d’inscription
                      </button>
                    ) : canMutateEnrollment ? (
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                      >
                        Continuer vers ② Programme
                      </button>
                    ) : null}
                  </div>
                )}
              </div>

              {/* Notes de la période précédente (Fonctionnalité 5, Note 4) */}
              <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    Notes période précédente
                  </h3>
                  {activeRole !== 'ETUDIANT' ? (
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#14307A] hover:underline dark:text-blue-400"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Imprimer
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                      Consultation seule (Note 4)
                    </span>
                  )}
                </div>
                <div className="mt-3 divide-y divide-[#E3E8EF] text-xs dark:divide-slate-800">
                  {prevGrades.slice(0, 6).map((g) => (
                    <div
                      key={g.id}
                      className="flex items-center justify-between py-2"
                    >
                      <span className="font-medium text-[#334155] dark:text-slate-300">
                        {coursesById[g.courseId]?.code}
                        {g.noteReportee && (
                          <span className="ml-1.5 text-[10px] font-semibold text-[#14307A] dark:text-blue-300">
                            (Report UEH)
                          </span>
                        )}
                      </span>
                      <span
                        className={`font-mono-tabular font-bold ${
                          g.moyenneCours >= (entityConfig?.seuilSucces ?? 60)
                            ? 'text-[#0E9F6E] dark:text-emerald-400'
                            : 'text-[#C8102E] dark:text-rose-400'
                        }`}
                      >
                        {g.moyenneCours.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Étape 2 : Choix du programme */}
          {step === 1 && (
            <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                ② Sélection du programme ({entityConfig?.sigle || selectedStudent.entityId})
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {entityPrograms.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setChosenProgramId(p.id)}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      activeProgramId === p.id
                        ? 'border-[#14307A] bg-[#E8EEFB]/50 dark:border-blue-500 dark:bg-blue-950/30'
                        : 'border-[#E3E8EF] hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-tabular font-bold text-[#14307A] dark:text-blue-400">
                        {p.code}
                      </span>
                      <span className="text-[#64748B] dark:text-slate-400">
                        {p.type === 'PROPEDEUTIQUE' ? 'Propédeutique' : 'Spécialité'} · {p.dureeAnnees} an(s)
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-white">
                      {p.nom}
                    </div>
                    <div className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                      Département : {p.departement} · {p.niveau}
                    </div>
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="rounded-lg border border-[#E3E8EF] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Retour
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                >
                  Continuer vers ③ Cours obligatoires
                </button>
              </div>
            </div>
          )}

          {/* Étape 3 : Cours obligatoires pré-cochés et verrouillés */}
          {step === 2 && (
            <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                    ③ Cours obligatoires (pré-cochés et verrouillés)
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    À suivre cette période : {mandatoryCredits} crédits
                    {exemptedCredits > 0 ? ` · ${exemptedCredits} crédits déjà acquis par report propédeutique` : ''}
                  </p>
                </div>
              </div>
              {exemptedMandatoryCourses.length > 0 && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/25">
                  <div className="font-bold text-[#0E9F6E] dark:text-emerald-300">
                    Matières propédeutiques conservées par report UEH ({exemptedMandatoryCourses.length}) — Dispensé de repasser
                  </div>
                  <div className="mt-2 divide-y divide-emerald-200/70 dark:divide-emerald-900/40">
                    {exemptedMandatoryCourses.map((c) => {
                      const gr = carriedOverGradeByCourseId[c.id];
                      return (
                        <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                          <div>
                            <span className="font-mono-tabular font-bold text-[#14307A] dark:text-blue-300">
                              {c.code}
                            </span>{' '}
                            <span className="font-semibold text-[#0F172A] dark:text-white">
                              {c.titre}
                            </span>
                          </div>
                          <span className="font-mono-tabular font-semibold text-[#0E9F6E] dark:text-emerald-300">
                            Acquis : {gr?.moyenneCours.toFixed(2)}/100 ({c.credits} cr. · Report {gr?.reporteDepuisCode || 'UEH'})
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <div className="divide-y divide-[#E3E8EF] rounded-xl border border-[#E3E8EF] dark:divide-slate-800 dark:border-slate-800">
                {mandatoryCoursesToTake.length === 0 ? (
                  <div className="px-4 py-4 text-xs text-[#64748B] dark:text-slate-400">
                    Toutes les matières obligatoires listées ont déjà été validées par report propédeutique UEH.
                  </div>
                ) : (
                  mandatoryCoursesToTake.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked
                          disabled
                          className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
                        />
                        <div>
                          <span className="font-mono-tabular font-bold text-[#14307A] dark:text-blue-400">
                            {c.code}
                          </span>{' '}
                          <span className="font-semibold text-[#0F172A] dark:text-white">
                            {c.titre}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono-tabular text-[#475569] dark:text-slate-300">
                        {c.credits} crédits · Coef. {c.coefficient}
                      </span>
                    </div>
                  ))
                )}
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-lg border border-[#E3E8EF] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Retour
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                >
                  Continuer vers ④ Cours optionnels
                </button>
              </div>
            </div>
          )}

          {/* Étape 4 : Cours optionnels avec plafond de crédits */}
          {step === 3 && (
            <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                    ④ Cours optionnels (Max {entityConfig?.creditsOptionnelsMaxParPeriode ?? 6} crédits)
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Crédits optionnels sélectionnés :{' '}
                    <strong className="font-mono-tabular text-[#14307A] dark:text-blue-400">
                      {optionalCredits} / {entityConfig?.creditsOptionnelsMaxParPeriode ?? 6}
                    </strong>
                  </p>
                </div>
              </div>
              <div className="divide-y divide-[#E3E8EF] rounded-xl border border-[#E3E8EF] dark:divide-slate-800 dark:border-slate-800">
                {optionalCourses.map((c) => {
                  const carriedGrade = carriedOverGradeByCourseId[c.id];
                  const checked = !carriedGrade && selectedOptionals.includes(c.id);
                  return (
                    <label
                      key={c.id}
                      className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs ${
                        carriedGrade
                          ? 'bg-emerald-50/40 opacity-85 dark:bg-emerald-950/20'
                          : 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={Boolean(carriedGrade)}
                          onChange={() => toggleOptional(c.id, c.credits)}
                          className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
                        />
                        <div>
                          <span className="font-mono-tabular font-bold text-[#14307A] dark:text-blue-400">
                            {c.code}
                          </span>{' '}
                          <span className="font-semibold text-[#0F172A] dark:text-white">
                            {c.titre}
                          </span>
                          {carriedGrade && (
                            <span className="ml-2 text-[11px] font-semibold text-[#0E9F6E] dark:text-emerald-400">
                              Dispensé — Note reportée ({carriedGrade.moyenneCours.toFixed(2)}/100)
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="font-mono-tabular text-[#475569] dark:text-slate-300">
                        {c.credits} crédits
                      </span>
                    </label>
                  );
                })}
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-lg border border-[#E3E8EF] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Retour
                </button>
                <button
                  type="button"
                  disabled={!canMutateEnrollment || isLockedByNote2}
                  onClick={handleConfirmEnrollment}
                  className="rounded-lg bg-[#0E9F6E] px-4 py-2 text-xs font-semibold text-white disabled:opacity-45 hover:opacity-90"
                >
                  {terms.enrollmentSubmitLabel}
                </button>
              </div>
            </div>
          )}

          {/* Étape 5 : Récapitulatif et Fiche d'inscription imprimable avec photo */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900 dark:bg-emerald-950/30">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#0E9F6E] dark:text-emerald-400">
                  <CheckCircle2 className="h-5 w-5 shrink-0" />
                  <span>
                    Inscription pédagogique enregistrée · {totalCredits} crédits inscrits
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    printDocument({
                      title: `Fiche d’inscription — ${selectedStudent.prenom} ${selectedStudent.nom}`,
                      fileName: `GP7_Fiche_Inscription_${selectedStudent.codeEtudiant}.html`,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Imprimer la fiche avec photo
                </button>
              </div>

              {entityConfig && (
                <A4DocumentPreview
                  mode="FICHE_INSCRIPTION"
                  entityConfig={entityConfig}
                  student={selectedStudent}
                  program={db.programs.find((p) => p.id === activeProgramId)}
                  enrollment={latestEnrollment}
                  coursesById={coursesById}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Onglet Listes réglementaires */}
      {canViewRegulatoryLists && mainTab === 'listes' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-[#11192C]">
            <div className="flex flex-wrap items-center gap-2">
              {activeScope === 'DREG' && (
                <select
                  value={dregListEntityFilter}
                  onChange={(e) => setDregListEntityFilter(e.target.value)}
                  aria-label="Filtrer la liste réglementaire par entité"
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] sm:w-auto dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="TOUTES">Toutes les entités (DReg)</option>
                  {Object.values(db.entityConfigs).map((cfg) => (
                    <option key={cfg.id} value={cfg.id}>
                      {cfg.sigle} — {cfg.nomComplet}
                    </option>
                  ))}
                </select>
              )}
              {(
                [
                  { id: 'PAYES', label: 'Frais acquittés' },
                  { id: 'PASSAGE_OK', label: 'Conditions réussies' },
                  { id: 'PASSAGE_KO', label: 'Conditions échouées' },
                  { id: 'PAR_PROGRAMME', label: 'Par programme' },
                  { id: 'PAR_COURS', label: 'Par cours' },
                  { id: 'PAR_NIVEAU', label: 'Par niveau' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setListMode(m.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    listMode === m.id
                      ? 'bg-[#14307A] text-white'
                      : 'border border-[#E3E8EF] text-[#475569] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
              {listMode === 'PAR_PROGRAMME' && (
                <select
                  value={listProgramId}
                  onChange={(e) => setListProgramId(e.target.value)}
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] sm:w-auto dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="TOUS">Tous les programmes ({listPrograms.length})</option>
                  {listPrograms.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.nom}
                    </option>
                  ))}
                </select>
              )}
              {listMode === 'PAR_COURS' && (
                <select
                  value={listCourseId}
                  onChange={(e) => setListCourseId(e.target.value)}
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] sm:w-auto dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {listCourses.length === 0 ? (
                    <option value="">Aucun cours disponible</option>
                  ) : (
                    listCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.titre}
                      </option>
                    ))
                  )}
                </select>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  exportRowsToExcel(
                    listResultStudents.map((s) => ({
                      Code: s.codeEtudiant,
                      Nom: s.nom,
                      Prenom: s.prenom,
                      Niveau: s.niveauActuel,
                      Frais: s.fraisAcquittes ? 'Acquitté' : 'En attente',
                      Statut: FR.statutsEtudiant[s.statut],
                    })),
                    'Liste_Reglementaire',
                    `GP7_Liste_${listMode}_${listEntityConfig?.sigle || activeScope}.xlsx`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel
              </button>
              <button
                type="button"
                disabled={!listEntityConfig}
                onClick={() =>
                  printDocument({
                    title: `Liste réglementaire (${listMode}) — ${listEntityConfig?.sigle || activeScope}`,
                    fileName: `GP7_Liste_${listMode}_${listEntityConfig?.sigle || activeScope}.html`,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-45"
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimer ({listResultStudents.length})
              </button>
            </div>
          </div>

          {!listEntityConfig ? (
            <EmptyState
              icon={<AlertCircle className="h-6 w-6" />}
              title="Entité introuvable dans la base de données"
              description="Aucune configuration d’entité n’est disponible pour générer cette liste réglementaire."
            />
          ) : (
            <A4DocumentPreview
              mode="LISTE_PROGRAMME"
              entityConfig={listEntityConfig}
              listStudents={listResultStudents}
              listTitle={`Liste réglementaire (${listMode}) — ${listEntityConfig.sigle}`}
            />
          )}
        </div>
      )}

      {/* Modal impression notes période précédente (personnel autorisé uniquement) */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Aperçu imprimable — Notes de la période précédente"
        maxWidthClass="max-w-4xl"
        footer={
          <button
            type="button"
            onClick={() =>
              printDocument({
                title: `Relevé période précédente — ${selectedStudent?.codeEtudiant || ''}`,
                fileName: `GP7_Notes_Precedentes_${selectedStudent?.codeEtudiant || 'UEH'}.html`,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
          >
            <Printer className="h-3.5 w-3.5" />
            Lancer l’impression
          </button>
        }
      >
        {selectedStudent && entityConfig && (
          <A4DocumentPreview
            mode="ACT"
            entityConfig={entityConfig}
            student={selectedStudent}
            program={db.programs.find((p) => p.id === selectedStudent.programId)}
            act={{
              id: 'TMP-REL',
              numeroSerie: `REL-${selectedStudent.codeEtudiant}`,
              codeVerificationQR: selectedStudent.codeEtudiant,
              type: 'RELEVE_NOTES',
              studentId: selectedStudent.id,
              entityId: selectedStudent.entityId,
              programId: selectedStudent.programId,
              periodId: currentPeriod?.id || '',
              dateEmission: '2025-10-16',
              emisPar: currentUser.nomComplet,
              signataire: entityConfig.registraireEntite,
              statut: 'VALIDE',
            }}
            grades={prevGrades}
            coursesById={coursesById}
          />
        )}
      </Modal>
    </div>
  );
};
