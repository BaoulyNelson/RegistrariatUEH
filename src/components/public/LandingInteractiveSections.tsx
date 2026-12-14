// Sections 1 à 9 de la landing page GP7 Web : Hero, Bande de confiance, Chiffres clés, Fonctionnalités, Profils, Simulateur, Entités, Étapes, Vérificateur d'acte
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BellRing,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  FileBadge2,
  FileSpreadsheet,
  FileText,
  History,
  LogIn,
  MailCheck,
  Megaphone,
  Printer,
  QrCode,
  Scale,
  Search,
  ShieldAlert,
  Sliders,
  Upload,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { useGP7 } from '../../services/gp7Store';
import {
  IS_BACKEND_API_MODE,
  PublicActVerificationResult,
  verifyPublicActViaApi,
} from '../../services/apiClient';
import {
  getAdmissionOptionsForEntity,
  getAdmissionSubjectsForEntity,
} from '../../data/admissionRefData';
import { computeMention } from '../../services/rulesEngine';
import { getLandingCopy } from '../../i18n/landingTranslations';
import { AcademicDecision, EntityCode } from '../../types/academic';
import { OfficialSealSvg, QrCodeSvg } from '../ui/OfficialGraphics';

const FEATURE_ICONS = [
  UserCheck,
  Users,
  FileSpreadsheet,
  Scale,
  FileBadge2,
  BarChart3,
  UserCog,
  History,
  CalendarDays,
  Megaphone,
];

const CANDIDATE_STEP_ICONS = [
  MailCheck,
  UserCheck,
  Upload,
  Building2,
  FileText,
  Award,
];

function useCountUp(target: number, active: boolean, durationMs = 900) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setValue(target);
      return;
    }

    let frameId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, active, durationMs]);

  return value;
}

export const LandingInteractiveSections: React.FC = () => {
  const {
    db,
    isAuthenticated,
    openLoginScreen,
    enterWorkspace,
    publicSampleActs,
    publicOverviewStats,
    language,
  } = useGP7();

  const copy = getLandingCopy(language);

  const entityConfigsList = useMemo(
    () => Object.values(db.entityConfigs),
    [db.entityConfigs]
  );

  // Stats calculées en direct depuis la base GP7
  const liveStats = useMemo(() => {
    if (IS_BACKEND_API_MODE && !isAuthenticated) {
      return {
        students: publicOverviewStats?.students ?? 0,
        courses: publicOverviewStats?.courses ?? 0,
        acts: publicOverviewStats?.acts ?? 0,
        entities: publicOverviewStats?.entities || entityConfigsList.length,
        passRate: publicOverviewStats?.passRate ?? 0,
      };
    }
    const totalStudents = db.students.length;
    const activeOrGrad = db.students.filter(
      (s) =>
        s.statut === 'EN_COURS' ||
        s.statut === 'DOSSIER_OUVERT' ||
        s.statut === 'DIPLOME'
    ).length;
    const passRate =
      totalStudents > 0 ? Math.round((activeOrGrad / totalStudents) * 100) : 0;
    return {
      students: totalStudents,
      courses: db.courses.length,
      acts: db.acts.length,
      entities: entityConfigsList.length,
      passRate,
    };
  }, [
    isAuthenticated,
    publicOverviewStats,
    db.students,
    db.courses,
    db.acts,
    entityConfigsList.length,
  ]);

  // Animation des chiffres clés au défilement
  const statsRef = useRef<HTMLElement | null>(null);
  const [statsVisible, setStatsVisible] = useState(false);

  useEffect(() => {
    const el = statsRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setStatsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setStatsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const animStudents = useCountUp(liveStats.students, statsVisible);
  const animCourses = useCountUp(liveStats.courses, statsVisible);
  const animActs = useCountUp(liveStats.acts, statsVisible);
  const animEntities = useCountUp(liveStats.entities, statsVisible, 500);
  const animPassRate = useCountUp(liveStats.passRate, statsVisible);

  // Onglets « Un espace pour chaque profil »
  const [activeProfileTab, setActiveProfileTab] = useState<
    'ETUDIANT' | 'PROFESSEUR' | 'SECRETARIAT' | 'DOYEN' | 'ADMIN'
  >('ETUDIANT');
  const currentProfile = useMemo(
    () =>
      copy.profiles.items.find((p) => p.id === activeProfileTab) ||
      copy.profiles.items[0],
    [copy.profiles.items, activeProfileTab]
  );

  // Simulateur « Moteur de règles académiques »
  const [simEntity, setSimEntity] = useState<EntityCode>(
    () => entityConfigsList[0]?.id || ''
  );
  const [simCycle, setSimCycle] = useState<'PROPEDEUTIQUE' | 'SPECIALITE'>(
    'PROPEDEUTIQUE'
  );
  const [simMoyenne, setSimMoyenne] = useState<number>(64.5);
  const [simCredits, setSimCredits] = useState<number>(30);
  const [simCoursReussis, setSimCoursReussis] = useState<number>(6);
  const [simReprisesCours, setSimReprisesCours] = useState<number>(1);

  useEffect(() => {
    if (entityConfigsList.length === 0) {
      if (simEntity !== '') setSimEntity('');
      return;
    }
    if (!simEntity || !db.entityConfigs[simEntity]) {
      setSimEntity(entityConfigsList[0].id);
    }
  }, [entityConfigsList, db.entityConfigs, simEntity]);

  const simResult = useMemo(() => {
    const cfg = simEntity ? db.entityConfigs[simEntity] : undefined;
    if (!cfg) return null;
    let decision: AcademicDecision = 'EN_ATTENTE';
    let raison = '';
    const mention = computeMention(simMoyenne, cfg);
    const r = copy.simulator.reasons;
    const usesCourseWindow = cfg.coursMaxSpecialite > 0 && cfg.creditsRequisNiveau <= 0;

    if (cfg.systeme === 'COHORTE') {
      if (simMoyenne >= cfg.seuilSucces) {
        decision = 'SUCCES';
        raison = r.cohortPass(simMoyenne.toFixed(2), cfg.seuilSucces, cfg.sigle);
      } else if (simMoyenne >= cfg.seuilRepriseMin) {
        decision = 'REPRISE';
        raison = r.cohortRetake(simMoyenne.toFixed(2), cfg.seuilRepriseMin, cfg.seuilRepriseMax);
      } else {
        decision = 'ECHEC';
        raison = r.cohortFail(simMoyenne.toFixed(2), cfg.seuilEchec, cfg.sigle);
      }
    } else if (usesCourseWindow) {
      if (simCycle === 'PROPEDEUTIQUE') {
        if (simMoyenne >= cfg.seuilSucces) {
          decision = 'SUCCES';
          raison = r.ierahPropaPass(simMoyenne.toFixed(2), cfg.seuilSucces);
        } else if (simMoyenne >= cfg.seuilRepriseMin) {
          decision = 'REPRISE';
          raison = r.ierahPropaRetake(simMoyenne.toFixed(2), cfg.seuilRepriseMin, cfg.seuilRepriseMax);
        } else {
          decision = 'ECHEC';
          raison = r.ierahPropaFail(simMoyenne.toFixed(2), cfg.seuilRepriseMin, cfg.tauxReussiteApresRepriseMin);
        }
      } else {
        if (
          simCoursReussis >= cfg.coursMinSpecialite &&
          simCoursReussis <= cfg.coursMaxSpecialite &&
          simMoyenne >= cfg.seuilSucces
        ) {
          decision = 'SUCCES';
          raison = r.ierahSpecPass(simCoursReussis, cfg.coursMinSpecialite, cfg.coursMaxSpecialite, simMoyenne.toFixed(2));
        } else if (simCoursReussis < Math.ceil(cfg.coursMinSpecialite * 0.5)) {
          decision = 'ECHEC';
          raison = r.ierahSpecFail(cfg.tauxReussiteApresRepriseMin, simCoursReussis);
        } else {
          decision = 'REPRISE';
          raison = r.ierahSpecRetake(simCoursReussis, cfg.coursMinSpecialite, simMoyenne.toFixed(2));
        }
      }
    } else {
      if (cfg.maxReprisesParCours > 0 && simReprisesCours >= cfg.maxReprisesParCours) {
        decision = 'DOSSIER_FERME';
        raison = r.faschClosed(simReprisesCours, cfg.maxReprisesParCours);
      } else if (simCycle === 'PROPEDEUTIQUE') {
        if (simCoursReussis >= cfg.coursReussisNiveau1 && simMoyenne >= cfg.seuilSucces) {
          decision = 'SUCCES';
          raison = r.faschPropaPass(simCoursReussis, cfg.coursReussisNiveau1, simMoyenne.toFixed(2));
        } else if (simCoursReussis >= Math.max(4, cfg.coursReussisNiveau1 - 3)) {
          decision = 'REPRISE';
          raison = r.faschPropaRetake(simCoursReussis, cfg.coursReussisNiveau1, cfg.maxReprisesParCours);
        } else {
          decision = 'ECHEC';
          raison = r.faschPropaFail(simCoursReussis, cfg.coursReussisNiveau1);
        }
      } else {
        if (simCredits >= cfg.creditsRequisNiveau && simMoyenne >= cfg.seuilSucces) {
          decision = 'SUCCES';
          raison = r.faschSpecPass(simCredits, cfg.creditsRequisNiveau, simMoyenne.toFixed(2));
        } else if (simCredits >= Math.round(cfg.creditsRequisNiveau * 0.6)) {
          decision = 'REPRISE';
          raison = r.faschSpecRetake(simCredits, cfg.creditsRequisNiveau);
        } else {
          decision = 'ECHEC';
          raison = r.faschSpecFail(simCredits, cfg.creditsRequisNiveau);
        }
      }
    }

    return { cfg, decision, mention, raison };
  }, [
    db.entityConfigs,
    simEntity,
    simCycle,
    simMoyenne,
    simCredits,
    simCoursReussis,
    simReprisesCours,
    copy.simulator.reasons,
  ]);

  // Vérificateur public d'acte académique (connecté au registre réel)
  const sampleActs = useMemo(() => {
    if (IS_BACKEND_API_MODE && !isAuthenticated) {
      return publicSampleActs.slice(0, 3);
    }
    return db.acts.slice(0, 3).map((a) => ({
      id: a.id,
      numeroSerie: a.numeroSerie,
      codeVerificationQR: a.codeVerificationQR,
      type: a.type,
      statut: a.statut,
      entite: db.entityConfigs[a.entityId]?.sigle || a.entityId,
      dateEmission: a.dateEmission,
    }));
  }, [isAuthenticated, publicSampleActs, db.acts, db.entityConfigs]);

  const [actInput, setActInput] = useState('');
  const [searchedActQuery, setSearchedActQuery] = useState('');
  const [verifyingAct, setVerifyingAct] = useState(false);
  const [verifyActError, setVerifyActError] = useState('');
  const [apiActResult, setApiActResult] = useState<PublicActVerificationResult | null>(null);

  const runVerifyAct = async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    setSearchedActQuery(trimmed);
    setVerifyActError('');
    if (!trimmed) {
      setApiActResult(null);
      return;
    }
    if (IS_BACKEND_API_MODE) {
      setVerifyingAct(true);
      try {
        const result = await verifyPublicActViaApi(trimmed);
        setApiActResult(result);
      } catch {
        setVerifyActError(copy.verifyAct.errorText);
        setApiActResult(null);
      } finally {
        setVerifyingAct(false);
      }
    }
  };

  const verifiedActDisplay = useMemo(() => {
    const q = searchedActQuery.trim().toLowerCase();
    if (!q) return null;

    if (IS_BACKEND_API_MODE) {
      if (!apiActResult) return null;
      if (!apiActResult.valid && !apiActResult.numeroSerie) {
        return { found: false as const };
      }
      return {
        found: true as const,
        statut: apiActResult.statut || 'VALIDE',
        holderName: apiActResult.etudiant || copy.verifyAct.archivedFallback,
        studentCode: apiActResult.codeEtudiant || '—',
        entitySigle: apiActResult.entite || 'UEH',
        programName: apiActResult.programme || '—',
        type: apiActResult.type || 'DIPLOME',
        mention: apiActResult.mention || '',
        moyenneGenerale: apiActResult.moyenneGenerale,
        dateEmission: apiActResult.dateEmission || '—',
        signataire: apiActResult.signataire || 'Direction du Bureau du Registraire (DReg)',
        qrCode: apiActResult.codeVerificationQR || apiActResult.numeroSerie || searchedActQuery,
      };
    }

    const act = db.acts.find(
      (a) =>
        a.numeroSerie.toLowerCase() === q ||
        a.codeVerificationQR.toLowerCase() === q
    );
    if (!act) return { found: false as const };
    const student = db.students.find((s) => s.id === act.studentId);
    const program = db.programs.find((p) => p.id === act.programId);
    const entity = db.entityConfigs[act.entityId];
    return {
      found: true as const,
      statut: act.statut,
      holderName: student ? `${student.prenom} ${student.nom}` : copy.verifyAct.archivedFallback,
      studentCode: student?.codeEtudiant || '—',
      entitySigle: entity?.sigle || act.entityId,
      programName: program?.nom || '—',
      type: act.type,
      mention: act.mention || '',
      moyenneGenerale: act.moyenneGenerale ?? null,
      dateEmission: act.dateEmission,
      signataire: act.signataire,
      qrCode: act.codeVerificationQR,
    };
  }, [
    searchedActQuery,
    apiActResult,
    db.acts,
    db.students,
    db.programs,
    db.entityConfigs,
    copy.verifyAct.archivedFallback,
  ]);

  const [selectedAdmissionEntity, setSelectedAdmissionEntity] = useState<EntityCode>(
    () => entityConfigsList[0]?.id || ''
  );

  useEffect(() => {
    if (entityConfigsList.length === 0) {
      if (selectedAdmissionEntity !== '') setSelectedAdmissionEntity('');
      return;
    }
    if (!selectedAdmissionEntity || !db.entityConfigs[selectedAdmissionEntity]) {
      setSelectedAdmissionEntity(entityConfigsList[0].id);
    }
  }, [entityConfigsList, db.entityConfigs, selectedAdmissionEntity]);

  const openAdmissionsCount = useMemo(
    () => entityConfigsList.filter((e) => e.inscriptionAdmissionOuverte !== false).length,
    [entityConfigsList]
  );
  const latestPublishedAct = sampleActs[0] || null;

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      {/* 1. SECTION HERO */}
      <section
        id="accueil"
        className="relative overflow-hidden border-b border-[#E3E8EF] bg-gradient-to-b from-white via-[#F6F8FB] to-[#F6F8FB] pt-12 pb-16 sm:pt-16 sm:pb-24 dark:border-slate-800 dark:from-[#0E162B] dark:via-[#0B1120] dark:to-[#0B1120]"
      >
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
          {/* Colonne texte gauche */}
          <div className="lg:col-span-6">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-[#14307A] uppercase dark:text-blue-300">
              <span>{db.platformConfig.nomInstitution}</span>
              <span className="text-[#94A3B8]">·</span>
              <span>DReg</span>
            </div>

            <h1
              className="font-display mt-4 font-extrabold tracking-tight text-[#0F172A] dark:text-white"
              style={{ fontSize: 'clamp(2.15rem, 4vw, 3.4rem)', lineHeight: 1.08 }}
            >
              {copy.hero.title}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#475569] sm:text-lg dark:text-slate-300">
              {copy.hero.subtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={enterWorkspace}
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#14307A] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <span>{copy.nav.enterWorkspace}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => openLoginScreen('login')}
                    className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#14307A] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>{copy.nav.loginShort}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openLoginScreen('register')}
                    className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#14307A] bg-white px-5 py-3 text-sm font-semibold text-[#14307A] transition-colors hover:bg-[#EEF4FF] dark:border-blue-400 dark:bg-[#11192C] dark:text-blue-300 dark:hover:bg-slate-800"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>{copy.nav.createCandidate}</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => scrollToSection('entites')}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#14307A] hover:text-[#14307A] dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-100 dark:hover:border-blue-400"
              >
                <span>{copy.hero.admissionBtn}</span>
              </button>
            </div>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => scrollToSection('verifier-acte')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14307A] hover:underline dark:text-blue-400"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>{copy.hero.verifyLink}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Repères factuels sans empilement de badges */}
            <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-[#E3E8EF] pt-6 text-xs dark:border-slate-800">
              <div>
                <dt className="text-[#64748B] dark:text-slate-400">{copy.hero.systemsLabel}</dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A] dark:text-white">
                  {copy.hero.systemsValue}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B] dark:text-slate-400">{copy.hero.controlsLabel}</dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A] dark:text-white">
                  {copy.hero.controlsValue}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B] dark:text-slate-400">{copy.hero.traceabilityLabel}</dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A] dark:text-white">
                  {copy.hero.traceabilityValue}
                </dd>
              </div>
            </dl>
          </div>

          {/* Colonne droite : Mockup HTML/CSS réaliste de GP7 Web */}
          <div className="lg:col-span-6">
            <div className="relative rounded-2xl border border-[#E3E8EF] bg-white p-4 shadow-xl sm:p-5 dark:border-slate-800 dark:bg-[#11192C]">
              {/* En-tête fenêtre applicative */}
              <div className="flex items-center justify-between border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <OfficialSealSvg className="h-6 w-6" />
                  <span className="font-display text-xs font-bold text-[#14307A] dark:text-white">
                    {copy.hero.mockupHeader}
                  </span>
                </div>
                <span className="font-mono-tabular text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                  {copy.hero.mockupYearPrefix} {db.platformConfig.anneeAcademiqueActive}
                </span>
              </div>

              {/* Aperçu Tableau de bord + KPIs */}
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/70">
                  <div className="text-[10px] font-semibold text-[#64748B] uppercase dark:text-slate-400">
                    {copy.hero.kpiStudents}
                  </div>
                  <div className="font-mono-tabular mt-1 text-lg font-extrabold text-[#0F172A] dark:text-white">
                    {liveStats.students}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/70">
                  <div className="text-[10px] font-semibold text-[#64748B] uppercase dark:text-slate-400">
                    {copy.hero.kpiCourses}
                  </div>
                  <div className="font-mono-tabular mt-1 text-lg font-extrabold text-[#14307A] dark:text-blue-400">
                    {liveStats.courses}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/70">
                  <div className="text-[10px] font-semibold text-[#64748B] uppercase dark:text-slate-400">
                    {copy.hero.kpiActs}
                  </div>
                  <div className="font-mono-tabular mt-1 text-lg font-extrabold text-[#0E9F6E]">
                    {liveStats.acts}
                  </div>
                </div>
              </div>

              {/* Aperçu réel de la base UEH + Registre des actes */}
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="rounded-xl border border-[#E3E8EF] bg-white p-3.5 sm:col-span-7 dark:border-slate-800 dark:bg-slate-900/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#14307A] dark:text-blue-300">
                      {copy.hero.liveOverviewTitle}
                    </span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#0E9F6E] dark:bg-emerald-950/60">
                      {copy.hero.liveOverviewBadge}
                    </span>
                  </div>
                  <div className="mt-2 font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    {db.platformConfig.nomInstitution}
                  </div>
                  <div className="font-mono-tabular mt-0.5 truncate text-[11px] text-[#475569] dark:text-slate-400">
                    {entityConfigsList.map((e) => e.sigle).join(' · ') || 'DReg UEH'}
                  </div>
                  <div className="mt-3 space-y-1.5 border-t border-[#E3E8EF] pt-2.5 text-[11px] dark:border-slate-800">
                    <div className="flex justify-between gap-2">
                      <span className="text-[#64748B] dark:text-slate-400">
                        {copy.hero.liveEntitiesLabel}
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-slate-200">
                        {liveStats.entities}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#64748B] dark:text-slate-400">
                        {copy.hero.liveAdmissionsLabel}
                      </span>
                      <span className="font-semibold text-[#0E9F6E]">
                        {copy.hero.liveAdmissionsOpenCount(
                          openAdmissionsCount,
                          entityConfigsList.length
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-[#64748B] dark:text-slate-400">
                        {copy.hero.livePeriodsLabel}
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-slate-200">
                        {db.periods.length}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-[#C9971C]/40 bg-gradient-to-br from-[#FFFDF7] to-white p-3.5 sm:col-span-5 dark:border-[#C9971C]/30 dark:from-slate-900 dark:to-[#11192C]">
                  <div>
                    <div className="text-[10px] font-bold tracking-wider text-[#9A7010] uppercase dark:text-[#F3D37A]">
                      {copy.hero.liveRegistryKicker}
                    </div>
                    <div className="font-serif-official mt-1 text-xs font-bold text-[#0F172A] dark:text-white">
                      {copy.hero.liveRegistryTitle}
                    </div>
                    <div className="font-mono-tabular mt-1 truncate text-[10px] text-[#475569] dark:text-slate-400">
                      {latestPublishedAct
                        ? latestPublishedAct.numeroSerie
                        : copy.hero.liveRegistryEmpty}
                    </div>
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    {latestPublishedAct ? (
                      <QrCodeSvg value={latestPublishedAct.codeVerificationQR} size={58} />
                    ) : (
                      <OfficialSealSvg className="h-14 w-14" />
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (latestPublishedAct) {
                          setActInput(latestPublishedAct.numeroSerie);
                          void runVerifyAct(latestPublishedAct.numeroSerie);
                        }
                        scrollToSection('verifier-acte');
                      }}
                      className="text-[10px] font-semibold text-[#0E9F6E] hover:underline"
                    >
                      {copy.hero.liveRegistryTag}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. BANDE DE CONFIANCE */}
      <section className="border-b border-[#E3E8EF] bg-white py-6 dark:border-slate-800 dark:bg-[#11192C]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-4 sm:px-6 lg:flex-row">
          <p className="text-center text-xs font-semibold tracking-wide text-[#475569] uppercase lg:text-left dark:text-slate-400">
            {copy.trust.headline}
          </p>
          <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4 lg:w-auto lg:gap-6">
            {entityConfigsList.map((cfg) => (
              <div
                key={cfg.id}
                className="flex items-center justify-center gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[#14307A] dark:text-blue-400" />
                <span className="font-display text-xs font-bold text-[#0F172A] dark:text-white">
                  {cfg.sigle}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. CHIFFRES CLÉS ANIMÉS AU DÉFILEMENT */}
      <section
        ref={statsRef}
        className="border-b border-[#E3E8EF] bg-[#F6F8FB] py-12 sm:py-16 dark:border-slate-800 dark:bg-[#0B1120]"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="font-mono-tabular text-3xl font-extrabold text-[#14307A] dark:text-blue-400">
                {animStudents}
              </div>
              <div className="mt-1 text-xs font-semibold text-[#0F172A] dark:text-white">
                {copy.stats.studentsLabel}
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                {copy.stats.studentsSub}
              </div>
            </div>

            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="font-mono-tabular text-3xl font-extrabold text-[#0F172A] dark:text-white">
                {animCourses}
              </div>
              <div className="mt-1 text-xs font-semibold text-[#0F172A] dark:text-white">
                {copy.stats.coursesLabel}
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                {copy.stats.coursesSub}
              </div>
            </div>

            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="font-mono-tabular text-3xl font-extrabold text-[#0E9F6E]">
                {animActs}
              </div>
              <div className="mt-1 text-xs font-semibold text-[#0F172A] dark:text-white">
                {copy.stats.actsLabel}
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                {copy.stats.actsSub}
              </div>
            </div>

            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="font-mono-tabular text-3xl font-extrabold text-[#C9971C]">
                {animEntities}
              </div>
              <div className="mt-1 text-xs font-semibold text-[#0F172A] dark:text-white">
                {copy.stats.entitiesLabel}
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                {copy.stats.entitiesSub}
              </div>
            </div>

            <div className="col-span-2 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:col-span-1 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="font-mono-tabular text-3xl font-extrabold text-[#0F172A] dark:text-white">
                {animPassRate} %
              </div>
              <div className="mt-1 text-xs font-semibold text-[#0F172A] dark:text-white">
                {copy.stats.passRateLabel}
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                {copy.stats.passRateSub}
              </div>
            </div>
          </div>

          <p className="mt-4 text-center text-[11px] text-[#64748B] dark:text-slate-400">
            {copy.stats.footnote}
          </p>
        </div>
      </section>

      {/* 4. FONCTIONNALITÉS PRINCIPALES (10 CAPACITÉS) */}
      <section
        id="fonctionnalites"
        className="scroll-mt-24 border-b border-[#E3E8EF] bg-white py-16 sm:py-20 dark:border-slate-800 dark:bg-[#11192C]"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <div className="text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
              {copy.features.kicker}
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
              {copy.features.title}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
              {copy.features.subtitle}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {copy.features.items.map((feat, idx) => {
              const Icon = FEATURE_ICONS[idx] || ClipboardCheck;
              const isFeatured = idx === 0 || idx === 3;
              return (
                <article
                  key={feat.numero}
                  className={`rounded-xl border border-[#E3E8EF] p-5 transition-colors hover:border-[#14307A]/40 dark:border-slate-800 dark:hover:border-blue-500/40 ${
                    isFeatured
                      ? 'bg-[#F8FAFC] lg:col-span-2 dark:bg-slate-900/60'
                      : 'bg-white dark:bg-[#11192C]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E8EEFB] text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono-tabular text-xs font-bold text-[#94A3B8]">
                      {feat.numero}
                    </span>
                  </div>
                  <h3 className="font-display mt-4 text-base font-bold text-[#0F172A] dark:text-white">
                    {feat.titre}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#475569] sm:text-[13px] dark:text-slate-300">
                    {feat.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. UN ESPACE POUR CHAQUE PROFIL */}
      <section
        id="profils"
        className="scroll-mt-24 border-b border-[#E3E8EF] bg-[#F6F8FB] py-16 sm:py-20 dark:border-slate-800 dark:bg-[#0B1120]"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <div className="text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
                {copy.profiles.kicker}
              </div>
              <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
                {copy.profiles.title}
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#475569] dark:text-slate-400">
              {copy.profiles.subtitle}
            </p>
          </div>

          {/* Onglets interactifs */}
          <div
            role="tablist"
            aria-label={copy.profiles.title}
            className="mt-8 flex flex-wrap gap-2"
          >
            {copy.profiles.items.map((prof) => {
              const active = prof.id === activeProfileTab;
              return (
                <button
                  key={prof.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveProfileTab(prof.id)}
                  className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#14307A] text-white dark:bg-blue-600'
                      : 'border border-[#E3E8EF] bg-white text-[#334155] hover:border-[#14307A]/40 dark:border-slate-800 dark:bg-[#11192C] dark:text-slate-300'
                  }`}
                >
                  {prof.onglet}
                </button>
              );
            })}
          </div>

          {/* Contenu de l'onglet actif */}
          <div className="mt-6 grid grid-cols-1 gap-6 rounded-2xl border border-[#E3E8EF] bg-white p-6 lg:grid-cols-12 lg:p-8 dark:border-slate-800 dark:bg-[#11192C]">
            <div className="lg:col-span-6">
              <div className="text-xs font-semibold text-[#14307A] dark:text-blue-400">
                {currentProfile.sousTitre}
              </div>
              <h3 className="font-display mt-1 text-xl font-bold text-[#0F172A] dark:text-white">
                {currentProfile.titre}
              </h3>

              <ul className="mt-5 space-y-3">
                {currentProfile.avantages.map((adv, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-[#334155] dark:text-slate-300">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0E9F6E]" />
                    <span>{adv}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => (isAuthenticated ? enterWorkspace() : openLoginScreen('login'))}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#14307A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <span>
                    {isAuthenticated
                      ? copy.nav.enterWorkspace
                      : `${copy.profiles.accessSpacePrefix} ${currentProfile.onglet}`}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Aperçu stylisé miniature de l'interface du profil */}
            <div className="lg:col-span-6">
              <div className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/70">
                <div className="flex items-center justify-between border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                  <span className="font-display text-xs font-bold text-[#0F172A] dark:text-white">
                    {currentProfile.ecranExemple}
                  </span>
                  <span className="rounded bg-[#E8EEFB] px-2 py-0.5 text-[10px] font-semibold text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                    {copy.profiles.viewPrefix} {currentProfile.onglet}
                  </span>
                </div>
                <div className="mt-3 space-y-2.5">
                  {currentProfile.apercuLignes.map((ligne, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] bg-white px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-[#11192C]"
                    >
                      <span className="font-medium text-[#475569] dark:text-slate-300">
                        {ligne.libelle}
                      </span>
                      <span
                        className={`font-semibold ${
                          ligne.etat === 'ok'
                            ? 'text-[#0E9F6E]'
                            : ligne.etat === 'alerte'
                              ? 'text-[#D97706]'
                              : 'text-[#14307A] dark:text-blue-400'
                        }`}
                      >
                        {ligne.valeur}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. MOTEUR DE RÈGLES ACADÉMIQUES (SIMULATEUR INTERACTIF) */}
      <section
        id="moteur-regles"
        className="scroll-mt-24 border-b border-[#E3E8EF] bg-white py-16 sm:py-20 dark:border-slate-800 dark:bg-[#11192C]"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
                <Sliders className="h-3.5 w-3.5" />
                <span>{copy.simulator.kicker}</span>
              </div>
              <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
                {copy.simulator.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                {copy.simulator.subtitle}
              </p>
              {simResult ? (
                <div className="mt-6 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-4 text-xs text-[#475569] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
                  <div className="font-bold text-[#0F172A] dark:text-white">
                    {copy.simulator.activeRuleLabel} {simResult.cfg.sigle} (
                    {simResult.cfg.systeme === 'COHORTE'
                      ? copy.entitiesSection.cohortLabel
                      : copy.entitiesSection.creditLabel}
                    )
                  </div>
                  <p className="mt-1 leading-relaxed">{simResult.cfg.reglementResume}</p>
                </div>
              ) : (
                <div className="mt-6 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-xs text-[#64748B] dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
                  Aucune entité universitaire enregistrée dans la base de données.
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[#E3E8EF] bg-[#F8FAFC] p-5 sm:p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900/50">
              {!simResult ? (
                <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white p-6 text-center dark:border-slate-700 dark:bg-[#11192C]">
                  <Building2 className="h-7 w-7 text-[#94A3B8]" />
                  <p className="mt-3 text-sm font-semibold text-[#0F172A] dark:text-white">
                    Aucune entité configurée en base
                  </p>
                  <p className="mt-1 max-w-md text-xs text-[#64748B] dark:text-slate-400">
                    Le simulateur de règlement s’activera automatiquement dès qu’une entité académique existera dans la base de données.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="sim-entity"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        {copy.simulator.entityLabel}
                      </label>
                      <select
                        id="sim-entity"
                        value={simEntity}
                        onChange={(e) => setSimEntity(e.target.value as EntityCode)}
                        className="w-full rounded-xl border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-[#11192C] dark:text-white"
                      >
                        {entityConfigsList.map((cfg) => (
                          <option key={cfg.id} value={cfg.id}>
                            {cfg.sigle} — {cfg.nomComplet}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="sim-cycle"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        {copy.simulator.cycleLabel}
                      </label>
                      <select
                        id="sim-cycle"
                        value={simCycle}
                        onChange={(e) =>
                          setSimCycle(e.target.value as 'PROPEDEUTIQUE' | 'SPECIALITE')
                        }
                        className="w-full rounded-xl border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-[#11192C] dark:text-white"
                      >
                        <option value="PROPEDEUTIQUE">{copy.simulator.cyclePropa}</option>
                        <option value="SPECIALITE">{copy.simulator.cycleSpec}</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <label
                          htmlFor="sim-moyenne"
                          className="font-semibold text-[#0F172A] dark:text-slate-200"
                        >
                          {copy.simulator.avgLabel}
                        </label>
                        <span className="font-mono-tabular font-bold text-[#14307A] dark:text-blue-400">
                          {simMoyenne.toFixed(1)} / 100
                        </span>
                      </div>
                      <input
                        id="sim-moyenne"
                        type="range"
                        min={0}
                        max={100}
                        step={0.5}
                        value={simMoyenne}
                        onChange={(e) => setSimMoyenne(Number(e.target.value))}
                        className="w-full accent-[#14307A]"
                      />
                    </div>

                    {simResult.cfg.systeme === 'CREDIT' && (
                      <>
                        <div>
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <label
                              htmlFor="sim-cours"
                              className="font-semibold text-[#0F172A] dark:text-slate-200"
                            >
                              {copy.simulator.passedCoursesLabel}
                            </label>
                            <span className="font-mono-tabular font-bold text-[#0F172A] dark:text-white">
                              {simCoursReussis} {copy.simulator.passedCoursesUnit}
                            </span>
                          </div>
                          <input
                            id="sim-cours"
                            type="range"
                            min={0}
                            max={10}
                            step={1}
                            value={simCoursReussis}
                            onChange={(e) => setSimCoursReussis(Number(e.target.value))}
                            className="w-full accent-[#14307A]"
                          />
                        </div>

                        {!(simResult.cfg.coursMaxSpecialite > 0 && simResult.cfg.creditsRequisNiveau <= 0) && (
                          <>
                            <div>
                              <div className="mb-1 flex items-center justify-between text-xs">
                                <label
                                  htmlFor="sim-credits"
                                  className="font-semibold text-[#0F172A] dark:text-slate-200"
                                >
                                  {copy.simulator.creditsLabel}
                                </label>
                                <span className="font-mono-tabular font-bold text-[#0F172A] dark:text-white">
                                  {simCredits} {copy.simulator.creditsUnit}
                                </span>
                              </div>
                              <input
                                id="sim-credits"
                                type="range"
                                min={0}
                                max={36}
                                step={1}
                                value={simCredits}
                                onChange={(e) => setSimCredits(Number(e.target.value))}
                                className="w-full accent-[#14307A]"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <div className="mb-1 flex items-center justify-between text-xs">
                                <label
                                  htmlFor="sim-reprises"
                                  className="font-semibold text-[#0F172A] dark:text-slate-200"
                                >
                                  {copy.simulator.retakesLabel}
                                </label>
                                <span className="font-mono-tabular font-bold text-[#C8102E] dark:text-rose-400">
                                  {simReprisesCours} {copy.simulator.retakesMaxSuffix}
                                </span>
                              </div>
                              <input
                                id="sim-reprises"
                                type="range"
                                min={0}
                                max={3}
                                step={1}
                                value={simReprisesCours}
                                onChange={(e) => setSimReprisesCours(Number(e.target.value))}
                                className="w-full accent-[#C8102E]"
                              />
                            </div>
                          </>
                        )}
                      </>
                    )}
                  </div>

                  {/* Résultat du simulateur */}
                  <div
                    aria-live="polite"
                    className="mt-5 rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-[#11192C]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {simResult.decision === 'SUCCES' ? (
                          <CheckCircle2 className="h-5 w-5 text-[#0E9F6E]" />
                        ) : simResult.decision === 'REPRISE' ? (
                          <AlertTriangle className="h-5 w-5 text-[#D97706]" />
                        ) : (
                          <XCircle className="h-5 w-5 text-[#C8102E]" />
                        )}
                        <span className="font-display text-base font-extrabold text-[#0F172A] dark:text-white">
                          {simResult.decision === 'SUCCES'
                            ? copy.simulator.decisionSuccess
                            : simResult.decision === 'REPRISE'
                              ? copy.simulator.decisionRetake
                              : simResult.decision === 'DOSSIER_FERME'
                                ? copy.simulator.decisionClosed
                                : copy.simulator.decisionFail}
                        </span>
                      </div>
                      <span className="rounded-lg bg-[#E8EEFB] px-2.5 py-1 text-xs font-semibold text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                        {copy.simulator.mentionPrefix} {simResult.mention}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                      {simResult.raison}
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 7. NOS ENTITÉS PILOTES */}
      <section
        id="entites"
        className="scroll-mt-24 border-b border-[#E3E8EF] bg-[#F6F8FB] py-16 sm:py-20 dark:border-slate-800 dark:bg-[#0B1120]"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <div className="text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
              {copy.entitiesSection.kicker}
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
              {copy.entitiesSection.title}
            </h2>
          </div>

          {entityConfigsList.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center text-xs text-[#64748B] dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-400">
              Aucune entité universitaire enregistrée dans la base de données pour le moment.
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
              {entityConfigsList.map((cfg) => {
                const code = cfg.id as EntityCode;
                return (
                  <article
                    key={code}
                    className="flex flex-col justify-between rounded-2xl border border-[#E3E8EF] bg-white p-6 dark:border-slate-800 dark:bg-[#11192C]"
                  >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-display text-lg font-extrabold text-[#14307A] dark:text-blue-400">
                          {cfg.sigle}
                        </span>
                        <h3 className="mt-0.5 text-sm font-bold text-[#0F172A] dark:text-white">
                          {cfg.nomComplet}
                        </h3>
                      </div>
                      <span
                        className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold ${
                          cfg.systeme === 'COHORTE'
                            ? 'bg-[#E8EEFB] text-[#14307A] dark:bg-blue-950 dark:text-blue-300'
                            : 'bg-amber-50 text-[#92400E] dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {copy.entitiesSection.regimePrefix}{' '}
                        {cfg.systeme === 'COHORTE'
                          ? copy.entitiesSection.cohortLabel
                          : copy.entitiesSection.creditLabel}
                      </span>
                    </div>

                    <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#E3E8EF] pt-4 text-xs dark:border-slate-800">
                      <div>
                        <dt className="text-[#64748B] dark:text-slate-400">
                          {copy.entitiesSection.propaLabel}
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#0F172A] dark:text-slate-200">
                          {cfg.propedeutiqueDuree}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B] dark:text-slate-400">
                          {copy.entitiesSection.specLabel}
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#0F172A] dark:text-slate-200">
                          {cfg.specialiteOptionsCount} {copy.entitiesSection.optionsWord} ·{' '}
                          {cfg.specialiteDuree}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B] dark:text-slate-400">
                          {copy.entitiesSection.periodsLabel}
                        </dt>
                        <dd className="mt-0.5 font-semibold text-[#0F172A] dark:text-slate-200">
                          {cfg.periodesDescription}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B] dark:text-slate-400">
                          {copy.entitiesSection.passThresholdLabel}
                        </dt>
                        <dd className="font-mono-tabular mt-0.5 font-semibold text-[#0E9F6E]">
                          M ≥ {cfg.seuilSucces} / 100
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-4 border-t border-[#E3E8EF] pt-3 text-[11px] text-[#475569] dark:border-slate-800 dark:text-slate-400">
                    {cfg.reglementResume}
                  </div>
                </article>
              );
            })}
            </div>
          )}
          <div
            id="admission-ueh"
            className="mt-8 space-y-6 rounded-2xl border border-[#E3E8EF] bg-white p-6 dark:border-slate-800 dark:bg-[#11192C]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3E8EF] pb-4 dark:border-slate-800">
              <div>
                <div className="text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
                  {copy.entitiesSection.admissionKicker}
                </div>
                <h3 className="font-display mt-1 text-lg font-extrabold text-[#0F172A] dark:text-white">
                  {copy.entitiesSection.admissionTitle}
                </h3>
                <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                  {copy.entitiesSection.admissionSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => (isAuthenticated ? enterWorkspace() : openLoginScreen('register'))}
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#14307A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <span>
                    {isAuthenticated
                      ? copy.entitiesSection.accessAdmissionsBtn
                      : copy.nav.loginOrRegister}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Explorateur interactif des entités & programmes ouverts */}
            <div>
              <div className="mb-2.5 text-xs font-bold text-[#0F172A] dark:text-white">
                {copy.entitiesSection.explorerLabel}
              </div>
              {entityConfigsList.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-xs text-[#64748B] dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
                  Aucune entité ouverte aux admissions n’est actuellement enregistrée dans la base de données.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {entityConfigsList.map((cfg) => {
                  const code = cfg.id as EntityCode;
                  const isOpen = cfg.inscriptionAdmissionOuverte !== false;
                  const shifts = cfg.horairesAdmission || ['AM', 'PM'];
                  const optList = getAdmissionOptionsForEntity(
                    code,
                    db.programs,
                    cfg.optionsAdmission
                  );
                  const isSelected = selectedAdmissionEntity === code;
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setSelectedAdmissionEntity(code)}
                      className={`flex flex-col justify-between rounded-xl border p-3.5 text-left text-xs transition-colors ${
                        isSelected
                          ? 'border-[#14307A] bg-[#EEF4FF] dark:border-blue-400 dark:bg-blue-950/35'
                          : 'border-[#E3E8EF] bg-[#F8FAFC] hover:border-[#94A3B8] dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="font-display font-bold text-[#0F172A] dark:text-white">
                          {cfg.sigle}
                        </span>
                        <span
                          className={`text-[11px] font-bold ${
                            isOpen
                              ? 'text-[#0E9F6E] dark:text-emerald-400'
                              : 'text-[#C8102E] dark:text-rose-400'
                          }`}
                        >
                          {isOpen ? copy.entitiesSection.openStatus : copy.entitiesSection.closedStatus}
                        </span>
                      </div>
                      <div className="mt-1 line-clamp-1 text-[11px] text-[#475569] dark:text-slate-300">
                        {cfg.nomComplet}
                      </div>
                      <div className="mt-2 flex w-full items-center justify-between text-[11px] text-[#64748B] dark:text-slate-400">
                        <span>
                          {copy.entitiesSection.shiftsLabel} {shifts.join(' / ')}
                        </span>
                        <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-slate-200">
                          {optList.length}{' '}
                          {optList.length > 1
                            ? copy.entitiesSection.programsWord
                            : copy.entitiesSection.programWord}
                        </span>
                      </div>
                    </button>
                  );
                })}
                </div>
              )}

              {(() => {
                const previewCfg = selectedAdmissionEntity ? db.entityConfigs[selectedAdmissionEntity] : undefined;
                if (!previewCfg) return null;
                const previewOptions = getAdmissionOptionsForEntity(
                  selectedAdmissionEntity,
                  db.programs,
                  previewCfg.optionsAdmission
                );
                const previewSubjects = getAdmissionSubjectsForEntity(selectedAdmissionEntity);
                const previewOpen = previewCfg.inscriptionAdmissionOuverte !== false;
                return (
                  <div className="mt-3 flex flex-col justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-4 text-xs md:flex-row md:items-center dark:border-slate-800 dark:bg-slate-900/60">
                    <div className="space-y-1.5">
                      <div className="font-display font-bold text-[#0F172A] dark:text-white">
                        {previewCfg.sigle} — {previewCfg.nomComplet} ({previewCfg.adresse})
                      </div>
                      <div className="text-[#475569] dark:text-slate-300">
                        <strong>{copy.entitiesSection.programsOptionsLabel}</strong>{' '}
                        {previewOptions.join(' · ')}
                      </div>
                      <div className="text-[#64748B] dark:text-slate-400">
                        <strong>{copy.entitiesSection.examSubjectsLabel}</strong>{' '}
                        {previewSubjects.join(' · ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!previewOpen && !isAuthenticated}
                      onClick={() => (isAuthenticated ? enterWorkspace() : openLoginScreen('register'))}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0E9F6E] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>
                        {isAuthenticated
                          ? `${copy.entitiesSection.applyToPrefix} ${previewCfg.sigle}`
                          : copy.nav.createCandidate}
                      </span>
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* 6 étapes du parcours candidat */}
            <div className="border-t border-[#E3E8EF] pt-5 dark:border-slate-800">
              <h4 className="font-display text-sm font-extrabold text-[#0F172A] dark:text-white">
                {copy.entitiesSection.stepsTitle}
              </h4>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {copy.entitiesSection.steps6.map((etape, idx) => {
                  const StepIcon = CANDIDATE_STEP_ICONS[idx] || FileText;
                  return (
                    <div
                      key={etape.num}
                      className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-900/40"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tabular text-xs font-extrabold text-[#14307A] dark:text-blue-400">
                          {copy.entitiesSection.stepWord} {etape.num}
                        </span>
                        <StepIcon className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                      </div>
                      <div className="font-display mt-1.5 text-xs font-bold text-[#0F172A] dark:text-white">
                        {etape.titre}
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#475569] dark:text-slate-300">
                        {etape.texte}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 7 Conseils Pratiques pour votre Inscription */}
            <div className="border-t border-[#E3E8EF] pt-5 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-sm font-extrabold text-[#0F172A] dark:text-white">
                  {copy.entitiesSection.tipsTitle}
                </h4>
                <span className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
                  {copy.entitiesSection.tipsSubtitle}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {copy.entitiesSection.tips7.map((c) => (
                  <div
                    key={c.num}
                    className="rounded-xl border border-[#E3E8EF] bg-white p-3 text-[11px] dark:border-slate-800 dark:bg-[#0F172A]/60"
                  >
                    <div className="flex items-center gap-1.5 font-bold text-[#14307A] dark:text-blue-400">
                      <span className="font-mono-tabular">{c.num}.</span>
                      <span className="text-[#0F172A] dark:text-white">{c.titre}</span>
                    </div>
                    <p className="mt-1 leading-relaxed text-[#475569] dark:text-slate-300">
                      {c.detail}
                    </p>
                  </div>
                ))}
                <div className="flex flex-col justify-between rounded-xl border border-[#CBD5E1] bg-[#EEF4FF] p-3 text-[11px] dark:border-blue-900/60 dark:bg-blue-950/30">
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-[#14307A] dark:text-blue-300">
                      <Printer className="h-3.5 w-3.5" />
                      <span>{copy.entitiesSection.readyTitle}</span>
                    </div>
                    <p className="mt-1 text-[#334155] dark:text-slate-300">
                      {copy.entitiesSection.readyText}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => (isAuthenticated ? enterWorkspace() : openLoginScreen('register'))}
                    className="mt-2.5 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#14307A] px-3 py-1.5 font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600"
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    <span>
                      {isAuthenticated
                        ? copy.entitiesSection.myAdmissionSpace
                        : copy.entitiesSection.createMyAccount}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. COMMENT ÇA MARCHE (5 ÉTAPES) */}
      <section
        id="comment-ca-marche"
        className="scroll-mt-24 border-b border-[#E3E8EF] bg-white py-16 sm:py-20 dark:border-slate-800 dark:bg-[#11192C]"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <div className="text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
              {copy.howItWorks.kicker}
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
              {copy.howItWorks.title}
            </h2>
          </div>

          <ol className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-5">
            {copy.howItWorks.steps.map((st, idx) => (
              <li
                key={st.etape}
                className="relative rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-5 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular flex h-8 w-8 items-center justify-center rounded-lg bg-[#14307A] text-xs font-bold text-white dark:bg-blue-600">
                    {st.etape}
                  </span>
                  {idx < copy.howItWorks.steps.length - 1 && (
                    <ArrowRight className="hidden h-4 w-4 text-[#94A3B8] lg:block" />
                  )}
                </div>
                <h3 className="font-display mt-4 text-sm font-bold text-[#0F172A] dark:text-white">
                  {st.titre}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                  {st.detail}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 9. VÉRIFIER UN ACTE ACADÉMIQUE */}
      <section
        id="verifier-acte"
        className="scroll-mt-24 border-b border-[#E3E8EF] bg-[#F6F8FB] py-16 sm:py-20 dark:border-slate-800 dark:bg-[#0B1120]"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
                <QrCode className="h-3.5 w-3.5" />
                <span>{copy.verifyAct.kicker}</span>
              </div>
              <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
                {copy.verifyAct.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                {copy.verifyAct.subtitle}
              </p>

              {sampleActs.length > 0 ? (
                <div className="mt-5 space-y-2">
                  <div className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                    {copy.verifyAct.examplesLabel}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {sampleActs.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          setActInput(a.numeroSerie);
                          void runVerifyAct(a.numeroSerie);
                        }}
                        className="font-mono-tabular rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#14307A] hover:border-[#14307A] dark:border-slate-700 dark:bg-[#11192C] dark:text-blue-300"
                      >
                        {a.numeroSerie}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-xs text-[#64748B] dark:text-slate-400">
                  {copy.verifyAct.noExamplesText}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[#E3E8EF] bg-white p-6 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-[#11192C]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void runVerifyAct(actInput);
                }}
                className="flex flex-col gap-2.5 sm:flex-row"
              >
                <label htmlFor="public-act-verify" className="sr-only">
                  {copy.verifyAct.inputPlaceholder}
                </label>
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                  <input
                    id="public-act-verify"
                    type="text"
                    value={actInput}
                    onChange={(e) => setActInput(e.target.value)}
                    placeholder={copy.verifyAct.inputPlaceholder}
                    className="font-mono-tabular w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2.5 pl-10 pr-3 text-xs text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={verifyingAct}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#14307A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-60 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <ShieldAlert className="h-4 w-4" />
                  <span>{copy.verifyAct.submitBtn}</span>
                </button>
              </form>

              <div aria-live="polite" className="mt-5">
                {verifyingAct ? (
                  <p className="text-xs font-medium text-[#14307A] dark:text-blue-300">
                    {copy.verifyAct.loadingText}
                  </p>
                ) : verifyActError ? (
                  <div className="rounded-xl border border-[#C8102E]/30 bg-red-50 p-4 text-xs text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                    {verifyActError}
                  </div>
                ) : !verifiedActDisplay ? (
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    {copy.verifyAct.emptyPrompt}
                  </p>
                ) : !verifiedActDisplay.found ? (
                  <div className="rounded-xl border border-[#C8102E]/30 bg-red-50 p-4 text-xs text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                    <div className="flex items-center gap-2 font-bold">
                      <XCircle className="h-4 w-4 shrink-0" />
                      <span>{copy.verifyAct.notFoundTitle(searchedActQuery)}</span>
                    </div>
                    <p className="mt-1">{copy.verifyAct.notFoundHint}</p>
                  </div>
                ) : (
                  <div
                    className={`rounded-xl border p-4 ${
                      verifiedActDisplay.statut === 'VALIDE'
                        ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/25'
                        : 'border-[#C8102E]/40 bg-red-50 dark:border-rose-800 dark:bg-rose-950/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {verifiedActDisplay.statut === 'VALIDE' ? (
                            <CheckCircle2 className="h-5 w-5 text-[#0E9F6E]" />
                          ) : (
                            <XCircle className="h-5 w-5 text-[#C8102E]" />
                          )}
                          <span className="font-display text-sm font-extrabold text-[#0F172A] dark:text-white">
                            {verifiedActDisplay.statut === 'VALIDE'
                              ? copy.verifyAct.validTitle
                              : copy.verifyAct.revokedTitle}
                          </span>
                        </div>

                        <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
                          <div>
                            <dt className="text-[#64748B] dark:text-slate-400">
                              {copy.verifyAct.holderLabel}
                            </dt>
                            <dd className="font-bold text-[#0F172A] dark:text-white">
                              {verifiedActDisplay.holderName}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#64748B] dark:text-slate-400">
                              {copy.verifyAct.studentCodeLabel}
                            </dt>
                            <dd className="font-mono-tabular font-semibold text-[#14307A] dark:text-blue-400">
                              {verifiedActDisplay.studentCode}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#64748B] dark:text-slate-400">
                              {copy.verifyAct.entityProgramLabel}
                            </dt>
                            <dd className="font-semibold text-[#0F172A] dark:text-slate-200">
                              {verifiedActDisplay.entitySigle} · {verifiedActDisplay.programName}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#64748B] dark:text-slate-400">
                              {copy.verifyAct.natureMentionLabel}
                            </dt>
                            <dd className="font-semibold text-[#0F172A] dark:text-slate-200">
                              {verifiedActDisplay.type === 'DIPLOME'
                                ? copy.verifyAct.diplomaLabel
                                : verifiedActDisplay.type === 'ATTESTATION_REUSSITE'
                                  ? copy.verifyAct.attestationLabel
                                  : copy.verifyAct.transcriptLabel}{' '}
                              {verifiedActDisplay.mention ? `(${verifiedActDisplay.mention})` : ''}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#64748B] dark:text-slate-400">
                              {copy.verifyAct.issueDateLabel}
                            </dt>
                            <dd className="font-mono-tabular text-[#0F172A] dark:text-slate-200">
                              {verifiedActDisplay.dateEmission}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#64748B] dark:text-slate-400">
                              {copy.verifyAct.signatoryLabel}
                            </dt>
                            <dd className="text-[#0F172A] dark:text-slate-200">
                              {verifiedActDisplay.signataire}
                            </dd>
                          </div>
                          {verifiedActDisplay.moyenneGenerale !== null &&
                            verifiedActDisplay.moyenneGenerale !== undefined && (
                              <div>
                                <dt className="text-[#64748B] dark:text-slate-400">
                                  {copy.verifyAct.avgLabel}
                                </dt>
                                <dd className="font-mono-tabular font-semibold text-[#0F172A] dark:text-slate-200">
                                  {Number(verifiedActDisplay.moyenneGenerale).toFixed(2)} / 100
                                </dd>
                              </div>
                            )}
                        </dl>
                      </div>

                      <div className="shrink-0 text-center">
                        <QrCodeSvg value={verifiedActDisplay.qrCode} size={76} />
                        <div className="font-mono-tabular mt-1 text-[10px] text-[#64748B] dark:text-slate-400">
                          {verifiedActDisplay.qrCode}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};
