// Sections 1 à 9 de la landing page GP7 Web : Hero, Bande de confiance, Chiffres clés, Fonctionnalités, Profils, Simulateur, Entités, Étapes, Vérificateur d'acte
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BellRing,
  BookOpen,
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
  getAdmissionOptionsForEntity,
  getAdmissionSubjectsForEntity,
} from '../../data/admissionRefData';
import { computeMention } from '../../services/rulesEngine';
import {
  LANDING_FEATURES,
  LANDING_PROFILES_SHOWCASE,
  LANDING_STEPS,
} from '../../data/landingData';
import { AcademicDecision, EntityCode, UserRole } from '../../types/academic';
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
  const { db, isAuthenticated, openLoginScreen, enterWorkspace, quickDemoLogin } =
    useGP7();

  // Stats calculées en direct depuis la base GP7
  const liveStats = useMemo(() => {
    const totalStudents = db.students.length;
    const activeOrGrad = db.students.filter(
      (s) =>
        s.statut === 'EN_COURS' ||
        s.statut === 'DOSSIER_OUVERT' ||
        s.statut === 'DIPLOME'
    ).length;
    const passRate =
      totalStudents > 0 ? Math.round((activeOrGrad / totalStudents) * 100) : 78;
    return {
      students: totalStudents,
      courses: db.courses.length,
      acts: db.acts.length,
      entities: Object.keys(db.entityConfigs).length,
      passRate,
    };
  }, [db.students, db.courses, db.acts, db.entityConfigs]);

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
      LANDING_PROFILES_SHOWCASE.find((p) => p.id === activeProfileTab) ||
      LANDING_PROFILES_SHOWCASE[0],
    [activeProfileTab]
  );

  // Simulateur « Moteur de règles académiques »
  const [simEntity, setSimEntity] = useState<EntityCode>('FAMV');
  const [simCycle, setSimCycle] = useState<'PROPEDEUTIQUE' | 'SPECIALITE'>(
    'PROPEDEUTIQUE'
  );
  const [simMoyenne, setSimMoyenne] = useState<number>(64.5);
  const [simCredits, setSimCredits] = useState<number>(30);
  const [simCoursReussis, setSimCoursReussis] = useState<number>(6);
  const [simReprisesCours, setSimReprisesCours] = useState<number>(1);

  const simResult = useMemo(() => {
    const cfg = db.entityConfigs[simEntity];
    let decision: AcademicDecision = 'EN_ATTENTE';
    let raison = '';
    const mention = computeMention(simMoyenne, cfg);

    if (simEntity === 'FAMV' || simEntity === 'FLA') {
      if (simMoyenne >= cfg.seuilSucces) {
        decision = 'SUCCES';
        raison = `Moyenne ${simMoyenne.toFixed(2)} ≥ ${cfg.seuilSucces}/100 (seuil ${cfg.sigle}) → Passage au niveau supérieur autorisé.`;
      } else if (simMoyenne >= cfg.seuilRepriseMin) {
        decision = 'REPRISE';
        raison = `Moyenne ${simMoyenne.toFixed(2)} comprise entre ${cfg.seuilRepriseMin} et ${cfg.seuilRepriseMax} → Reprise obligatoire lors de la session Juillet–Septembre.`;
      } else {
        decision = 'ECHEC';
        raison = `Moyenne ${simMoyenne.toFixed(2)} < ${cfg.seuilEchec}/100 → Échec réglementaire en régime Cohorte (${cfg.sigle}).`;
      }
    } else if (simEntity === 'IERAH') {
      if (simCycle === 'PROPEDEUTIQUE') {
        if (simMoyenne >= cfg.seuilSucces) {
          decision = 'SUCCES';
          raison = `Niveau 1 validé avec M = ${simMoyenne.toFixed(2)} ≥ ${cfg.seuilSucces} → Accès aux options de spécialité.`;
        } else if (simMoyenne >= cfg.seuilRepriseMin) {
          decision = 'REPRISE';
          raison = `M = ${simMoyenne.toFixed(2)} dans l’intervalle [${cfg.seuilRepriseMin} ; ${cfg.seuilRepriseMax}[ → Reprise requise sur les cours non validés.`;
        } else {
          decision = 'ECHEC';
          raison = `M = ${simMoyenne.toFixed(2)} < ${cfg.seuilRepriseMin} et taux de validation insuffisant (< ${cfg.tauxReussiteApresRepriseMin} %) → Échec.`;
        }
      } else {
        if (
          simCoursReussis >= cfg.coursMinSpecialite &&
          simCoursReussis <= cfg.coursMaxSpecialite &&
          simMoyenne >= cfg.seuilSucces
        ) {
          decision = 'SUCCES';
          raison = `${simCoursReussis} cours réussis (norme ${cfg.coursMinSpecialite} à ${cfg.coursMaxSpecialite} cours) et M = ${simMoyenne.toFixed(2)} → Succès en spécialité.`;
        } else if (simCoursReussis < Math.ceil(cfg.coursMinSpecialite * 0.5)) {
          decision = 'ECHEC';
          raison = `Moins de ${cfg.tauxReussiteApresRepriseMin} % des cours requis validés (${simCoursReussis} cours réussis) → Échec en spécialité.`;
        } else {
          decision = 'REPRISE';
          raison = `${simCoursReussis} cours réussis / ${cfg.coursMinSpecialite} requis (M = ${simMoyenne.toFixed(2)}) → Reprise requise sur les unités ajournées.`;
        }
      }
    } else {
      // FASCH
      if (simReprisesCours >= cfg.maxReprisesParCours) {
        decision = 'DOSSIER_FERME';
        raison = `Plafond atteint : ${simReprisesCours} reprises échouées sur un même cours (max ${cfg.maxReprisesParCours} selon règlement FASCH) → Fermeture réglementaire du dossier.`;
      } else if (simCycle === 'PROPEDEUTIQUE') {
        if (simCoursReussis >= cfg.coursReussisNiveau1 && simMoyenne >= cfg.seuilSucces) {
          decision = 'SUCCES';
          raison = `${simCoursReussis} cours validés (≥ ${cfg.coursReussisNiveau1} requis en préparatoire) avec M = ${simMoyenne.toFixed(2)} → Passage en spécialité.`;
        } else if (simCoursReussis >= Math.max(4, cfg.coursReussisNiveau1 - 3)) {
          decision = 'REPRISE';
          raison = `${simCoursReussis}/${cfg.coursReussisNiveau1} cours réussis → Reprise requise (dans la limite de ${cfg.maxReprisesParCours} tentatives par cours).`;
        } else {
          decision = 'ECHEC';
          raison = `Seulement ${simCoursReussis}/${cfg.coursReussisNiveau1} cours validés → Critères du niveau préparatoire FASCH non atteints.`;
        }
      } else {
        if (simCredits >= cfg.creditsRequisNiveau && simMoyenne >= cfg.seuilSucces) {
          decision = 'SUCCES';
          raison = `${simCredits} crédits acquis (≥ ${cfg.creditsRequisNiveau} requis) et M = ${simMoyenne.toFixed(2)} → Niveau de spécialité validé.`;
        } else if (simCredits >= 18) {
          decision = 'REPRISE';
          raison = `${simCredits}/${cfg.creditsRequisNiveau} crédits cumulés → Reprise requise pour atteindre les ${cfg.creditsRequisNiveau} crédits réglementaires.`;
        } else {
          decision = 'ECHEC';
          raison = `${simCredits} crédits cumulés (< ${cfg.creditsRequisNiveau} requis) → Échec au niveau de spécialité FASCH.`;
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
  ]);

  // Vérificateur public d'acte académique
  const sampleActs = useMemo(() => db.acts.slice(0, 3), [db.acts]);
  const [actInput, setActInput] = useState(
    () => db.acts[0]?.numeroSerie || 'UEH-DREG-FAMV-2025-00101'
  );
  const [searchedActQuery, setSearchedActQuery] = useState(
    () => db.acts[0]?.numeroSerie || 'UEH-DREG-FAMV-2025-00101'
  );

  const verifiedActMatch = useMemo(() => {
    const q = searchedActQuery.trim().toLowerCase();
    if (!q) return null;
    const act = db.acts.find(
      (a) =>
        a.numeroSerie.toLowerCase() === q ||
        a.codeVerificationQR.toLowerCase() === q
    );
    if (!act) return { found: false as const };
    const student = db.students.find((s) => s.id === act.studentId);
    const program = db.programs.find((p) => p.id === act.programId);
    const entity = db.entityConfigs[act.entityId];
    return { found: true as const, act, student, program, entity };
  }, [db.acts, db.students, db.programs, db.entityConfigs, searchedActQuery]);

  const [selectedAdmissionEntity, setSelectedAdmissionEntity] = useState<EntityCode>('FAMV');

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
              La gestion académique officielle, rigoureuse et unifiée.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#475569] sm:text-lg dark:text-slate-300">
              GP7 Web centralise les dossiers étudiants, les admissions UEH, les inscriptions pédagogiques, les délibérations multi-entités et la délivrance d’actes vérifiables par QR code.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={enterWorkspace}
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#14307A] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <span>Accéder à mon espace</span>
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
                    <span>Se connecter ou Créer un compte</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openLoginScreen('register')}
                    className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#14307A] bg-white px-5 py-3 text-sm font-semibold text-[#14307A] transition-colors hover:bg-[#EEF4FF] dark:border-blue-400 dark:bg-[#11192C] dark:text-blue-300 dark:hover:bg-slate-800"
                  >
                    <UserPlus className="h-4 w-4" />
                    <span>Créer un compte candidat</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => scrollToSection('entites')}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#CBD5E1] bg-white px-4 py-3 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#14307A] hover:text-[#14307A] dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-100 dark:hover:border-blue-400"
              >
                <span>Admission UEH</span>
              </button>
            </div>

            <div className="mt-5">
              <button
                type="button"
                onClick={() => scrollToSection('verifier-acte')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#14307A] hover:underline dark:text-blue-400"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>Vérifier l’authenticité d’un diplôme ou relevé</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Repères factuels sans empilement de badges */}
            <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-[#E3E8EF] pt-6 text-xs dark:border-slate-800">
              <div>
                <dt className="text-[#64748B] dark:text-slate-400">Régimes gérés</dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A] dark:text-white">
                  Cohorte & Crédit
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B] dark:text-slate-400">Contrôles natifs</dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A] dark:text-white">
                  Notes 3 & 5 actives
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B] dark:text-slate-400">Traçabilité</dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A] dark:text-white">
                  Audit & QR officiel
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
                    GP7 Web · Cockpit Registraire DReg
                  </span>
                </div>
                <span className="font-mono-tabular text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                  Année {db.platformConfig.anneeAcademiqueActive}
                </span>
              </div>

              {/* Aperçu Tableau de bord + KPIs */}
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/70">
                  <div className="text-[10px] font-semibold text-[#64748B] uppercase dark:text-slate-400">
                    Étudiants
                  </div>
                  <div className="font-mono-tabular mt-1 text-lg font-extrabold text-[#0F172A] dark:text-white">
                    {liveStats.students}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/70">
                  <div className="text-[10px] font-semibold text-[#64748B] uppercase dark:text-slate-400">
                    Unités d’ens.
                  </div>
                  <div className="font-mono-tabular mt-1 text-lg font-extrabold text-[#14307A] dark:text-blue-400">
                    {liveStats.courses}
                  </div>
                </div>
                <div className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/70">
                  <div className="text-[10px] font-semibold text-[#64748B] uppercase dark:text-slate-400">
                    Actes QR
                  </div>
                  <div className="font-mono-tabular mt-1 text-lg font-extrabold text-[#0E9F6E]">
                    {liveStats.acts}
                  </div>
                </div>
              </div>

              {/* Carte Fiche Étudiant 360° + Carte Diplôme QR */}
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
                <div className="rounded-xl border border-[#E3E8EF] bg-white p-3.5 sm:col-span-7 dark:border-slate-800 dark:bg-slate-900/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#14307A] dark:text-blue-300">
                      Aperçu dossier type (fictif)
                    </span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#0E9F6E] dark:bg-emerald-950/60">
                      Note 3 & 5 OK
                    </span>
                  </div>
                  <div className="mt-2 font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    Jean-Luc Exemple
                  </div>
                  <div className="font-mono-tabular mt-0.5 text-[11px] text-[#475569] dark:text-slate-400">
                    UEH-2025-FAMV-00000
                  </div>
                  <div className="mt-3 space-y-1.5 border-t border-[#E3E8EF] pt-2.5 text-[11px] dark:border-slate-800">
                    <div className="flex justify-between">
                      <span className="text-[#64748B] dark:text-slate-400">Entité :</span>
                      <span className="font-semibold text-[#0F172A] dark:text-slate-200">
                        FAMV (Cohorte)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B] dark:text-slate-400">Niveau :</span>
                      <span className="font-semibold text-[#0F172A] dark:text-slate-200">
                        Propédeutique
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B] dark:text-slate-400">Décision :</span>
                      <span className="font-semibold text-[#0E9F6E]">
                        Passage autorisé
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-[#C9971C]/40 bg-gradient-to-br from-[#FFFDF7] to-white p-3.5 sm:col-span-5 dark:border-[#C9971C]/30 dark:from-slate-900 dark:to-[#11192C]">
                  <div>
                    <div className="text-[10px] font-bold tracking-wider text-[#9A7010] uppercase dark:text-[#F3D37A]">
                      Acte officiel A4
                    </div>
                    <div className="font-serif-official mt-1 text-xs font-bold text-[#0F172A] dark:text-white">
                      Diplôme & Relevé sécurisés
                    </div>
                    <div className="font-mono-tabular mt-1 truncate text-[10px] text-[#475569] dark:text-slate-400">
                      UEH-DREG-FAMV-2025-00000
                    </div>
                  </div>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <QrCodeSvg value="SPECIMEN-DREG-UEH-GP7" size={58} />
                    <span className="text-[10px] font-semibold text-[#0E9F6E]">
                      Spécimen QR
                    </span>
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
            Déployé en phase pilote dans 4 entités de l’Université d’État d’Haïti
          </p>
          <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4 lg:w-auto lg:gap-6">
            {(['FAMV', 'FLA', 'IERAH', 'FASCH'] as EntityCode[]).map((code) => {
              const cfg = db.entityConfigs[code];
              return (
                <div
                  key={code}
                  className="flex items-center justify-center gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#14307A] dark:text-blue-400" />
                  <span className="font-display text-xs font-bold text-[#0F172A] dark:text-white">
                    {cfg.sigle}
                  </span>
                </div>
              );
            })}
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
                Dossiers étudiants
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                Immatriculés sur 4 entités
              </div>
            </div>

            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="font-mono-tabular text-3xl font-extrabold text-[#0F172A] dark:text-white">
                {animCourses}
              </div>
              <div className="mt-1 text-xs font-semibold text-[#0F172A] dark:text-white">
                Cours référencés
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                Obligatoires & optionnels
              </div>
            </div>

            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="font-mono-tabular text-3xl font-extrabold text-[#0E9F6E]">
                {animActs}
              </div>
              <div className="mt-1 text-xs font-semibold text-[#0F172A] dark:text-white">
                Actes académiques
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                Vérifiables par code QR
              </div>
            </div>

            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="font-mono-tabular text-3xl font-extrabold text-[#C9971C]">
                {animEntities}
              </div>
              <div className="mt-1 text-xs font-semibold text-[#0F172A] dark:text-white">
                Entités pilotes
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                Règlements propres actifs
              </div>
            </div>

            <div className="col-span-2 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:col-span-1 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="font-mono-tabular text-3xl font-extrabold text-[#0F172A] dark:text-white">
                {animPassRate} %
              </div>
              <div className="mt-1 text-xs font-semibold text-[#0F172A] dark:text-white">
                Parcours réguliers
              </div>
              <div className="mt-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                En cours ou diplômés
              </div>
            </div>
          </div>

          <p className="mt-4 text-center text-[11px] text-[#64748B] dark:text-slate-400">
            Données de démonstration calculées en direct depuis la base pilote de GP7 Web.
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
              Couverture fonctionnelle complète
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
              Dix modules intégrés de l’admission jusqu’au diplôme
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
              Chaque étape de la vie universitaire est encadrée par les règles de l’UEH afin d’éliminer les doubles saisies et de sécuriser les décisions académiques.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {LANDING_FEATURES.map((feat, idx) => {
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
                Ergonomie adaptée au rôle
              </div>
              <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
                Un espace conçu pour chaque profil universitaire
              </h2>
            </div>
            <p className="max-w-md text-xs leading-relaxed text-[#475569] dark:text-slate-400">
              Sélectionnez un profil ci-dessous pour découvrir son interface dédiée et ses outils quotidiens.
            </p>
          </div>

          {/* Onglets interactifs */}
          <div
            role="tablist"
            aria-label="Profils GP7 Web"
            className="mt-8 flex flex-wrap gap-2"
          >
            {LANDING_PROFILES_SHOWCASE.map((prof) => {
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
                  onClick={() => quickDemoLogin(currentProfile.id as UserRole, true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#14307A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <span>Tester l’espace {currentProfile.onglet}</span>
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
                    Vue {currentProfile.onglet}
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
                <span>Moteur de règles académiques</span>
              </div>
              <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
                Simulez les décisions selon chaque règlement d’entité
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                GP7 Web intègre les seuils propres aux systèmes Cohorte (FAMV, FLA) et Crédit (IERAH/ISSERS, FASCH). Testez en direct l’évaluation d’un dossier.
              </p>
              <div className="mt-6 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-4 text-xs text-[#475569] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
                <div className="font-bold text-[#0F172A] dark:text-white">
                  Règlement actif : {simResult.cfg.sigle} ({simResult.cfg.systeme})
                </div>
                <p className="mt-1 leading-relaxed">{simResult.cfg.reglementResume}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E3E8EF] bg-[#F8FAFC] p-5 sm:p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sim-entity"
                    className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Entité universitaire
                  </label>
                  <select
                    id="sim-entity"
                    value={simEntity}
                    onChange={(e) => setSimEntity(e.target.value as EntityCode)}
                    className="w-full rounded-xl border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-[#11192C] dark:text-white"
                  >
                    <option value="FAMV">FAMV — Agronomie & Médecine Vétérinaire (Cohorte)</option>
                    <option value="FLA">FLA — Linguistique Appliquée (Cohorte)</option>
                    <option value="IERAH">IERAH/ISSERS — Études Africaines (Crédit)</option>
                    <option value="FASCH">FASCH — Sciences Humaines (Crédit)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sim-cycle"
                    className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                  >
                    Cycle / Niveau évalué
                  </label>
                  <select
                    id="sim-cycle"
                    value={simCycle}
                    onChange={(e) =>
                      setSimCycle(e.target.value as 'PROPEDEUTIQUE' | 'SPECIALITE')
                    }
                    className="w-full rounded-xl border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-[#11192C] dark:text-white"
                  >
                    <option value="PROPEDEUTIQUE">Propédeutique / Niveau 1</option>
                    <option value="SPECIALITE">Spécialité / Licence</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label
                      htmlFor="sim-moyenne"
                      className="font-semibold text-[#0F172A] dark:text-slate-200"
                    >
                      Moyenne générale obtenue (sur 100)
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

                {(simEntity === 'IERAH' || simEntity === 'FASCH') && (
                  <>
                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <label
                          htmlFor="sim-cours"
                          className="font-semibold text-[#0F172A] dark:text-slate-200"
                        >
                          Cours réussis
                        </label>
                        <span className="font-mono-tabular font-bold text-[#0F172A] dark:text-white">
                          {simCoursReussis} cours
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

                    {simEntity === 'FASCH' && (
                      <>
                        <div>
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <label
                              htmlFor="sim-credits"
                              className="font-semibold text-[#0F172A] dark:text-slate-200"
                            >
                              Crédits cumulés
                            </label>
                            <span className="font-mono-tabular font-bold text-[#0F172A] dark:text-white">
                              {simCredits} cr.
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
                              Nombre d’échecs/reprises sur un même cours
                            </label>
                            <span className="font-mono-tabular font-bold text-[#C8102E] dark:text-rose-400">
                              {simReprisesCours} / 3 max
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
                        ? 'Décision : Succès / Admis'
                        : simResult.decision === 'REPRISE'
                          ? 'Décision : Reprise requise'
                          : simResult.decision === 'DOSSIER_FERME'
                            ? 'Décision : Dossier fermé (règlement)'
                            : 'Décision : Échec'}
                    </span>
                  </div>
                  <span className="rounded-lg bg-[#E8EEFB] px-2.5 py-1 text-xs font-semibold text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                    Mention : {simResult.mention}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                  {simResult.raison}
                </p>
              </div>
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
              Périmètre pilote UEH
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
              Quatre entités académiques configurées dans GP7 Web
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {(['FAMV', 'FLA', 'IERAH', 'FASCH'] as EntityCode[]).map((code) => {
              const cfg = db.entityConfigs[code];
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
                        Régime {cfg.systeme === 'COHORTE' ? 'Cohorte' : 'Crédit'}
                      </span>
                    </div>

                    <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#E3E8EF] pt-4 text-xs dark:border-slate-800">
                      <div>
                        <dt className="text-[#64748B] dark:text-slate-400">Propédeutique</dt>
                        <dd className="mt-0.5 font-semibold text-[#0F172A] dark:text-slate-200">
                          {cfg.propedeutiqueDuree}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B] dark:text-slate-400">Spécialités</dt>
                        <dd className="mt-0.5 font-semibold text-[#0F172A] dark:text-slate-200">
                          {cfg.specialiteOptionsCount} options · {cfg.specialiteDuree}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B] dark:text-slate-400">Périodes</dt>
                        <dd className="mt-0.5 font-semibold text-[#0F172A] dark:text-slate-200">
                          {cfg.periodesDescription}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#64748B] dark:text-slate-400">Seuil de succès</dt>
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
          <div id="admission-ueh" className="mt-8 space-y-6 rounded-2xl border border-[#E3E8EF] bg-white p-6 dark:border-slate-800 dark:bg-[#11192C]">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3E8EF] pb-4 dark:border-slate-800">
              <div>
                <div className="text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
                  Portail unifié Concours &amp; Admissions UEH
                </div>
                <h3 className="font-display mt-1 text-lg font-extrabold text-[#0F172A] dark:text-white">
                  Entités ouvertes, parcours candidat en 6 étapes &amp; conseils pratiques
                </h3>
                <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                  Créez votre compte candidat, vérifiez votre courriel, complétez votre dossier (max 3 choix) et suivez vos résultats directement dans GP7 Web.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => (isAuthenticated ? enterWorkspace() : openLoginScreen('register'))}
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-[#14307A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <span>{isAuthenticated ? 'Accéder aux admissions' : 'Se connecter ou Créer un compte'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Explorateur interactif des entités & programmes ouverts */}
            <div>
              <div className="mb-2.5 text-xs font-bold text-[#0F172A] dark:text-white">
                Entités et programmes disponibles (cliquez sur une entité pour voir ses options et épreuves)
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {(['FAMV', 'FLA', 'IERAH', 'FASCH'] as EntityCode[]).map((code) => {
                  const cfg = db.entityConfigs[code];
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
                          {isOpen ? 'Inscriptions ouvertes' : 'Fermées'}
                        </span>
                      </div>
                      <div className="mt-1 line-clamp-1 text-[11px] text-[#475569] dark:text-slate-300">
                        {cfg.nomComplet}
                      </div>
                      <div className="mt-2 flex w-full items-center justify-between text-[11px] text-[#64748B] dark:text-slate-400">
                        <span>Vacations : {shifts.join(' / ')}</span>
                        <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-slate-200">
                          {optList.length} programme{optList.length > 1 ? 's' : ''}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {(() => {
                const previewCfg = db.entityConfigs[selectedAdmissionEntity];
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
                        <strong>Programmes / options :</strong> {previewOptions.join(' · ')}
                      </div>
                      <div className="text-[#64748B] dark:text-slate-400">
                        <strong>Épreuves d’admission :</strong> {previewSubjects.join(' · ')}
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
                          ? `Postuler à ${previewCfg.sigle}`
                          : `Créer mon compte pour ${previewCfg.sigle}`}
                      </span>
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* 6 étapes du parcours candidat */}
            <div className="border-t border-[#E3E8EF] pt-5 dark:border-slate-800">
              <h4 className="font-display text-sm font-extrabold text-[#0F172A] dark:text-white">
                6 étapes pour soumettre votre candidature à l’UEH
              </h4>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    num: '1',
                    titre: 'Créez votre compte',
                    texte:
                      'Utilisez « Se connecter ou Créer un compte » avec un e-mail valide et un mot de passe sécurisé. Confirmez votre adresse via le lien envoyé automatiquement.',
                    Icon: MailCheck,
                  },
                  {
                    num: '2',
                    titre: 'Complétez votre profil',
                    texte:
                      'Renseignez vos informations personnelles, adresse (département et commune) et détails de scolarité secondaire et universitaire.',
                    Icon: UserCheck,
                  },
                  {
                    num: '3',
                    titre: 'Téléchargez vos documents',
                    texte:
                      'Préparez et importez acte de naissance, photo d’identité, diplôme Bacc II et NIF/NINU aux formats PDF, JPG ou PNG (≤ 1,5 Mo).',
                    Icon: Upload,
                  },
                  {
                    num: '4',
                    titre: 'Choisissez votre entité et programme',
                    texte:
                      'Consultez les entités disponibles, sélectionnez la filière souhaitée et votre vacation (AM/PM) avec vos références SEQ/TILL.',
                    Icon: Building2,
                  },
                  {
                    num: '5',
                    titre: 'Soumettez votre candidature',
                    texte:
                      'Vérifiez toutes vos données puis validez l’envoi. Un e-mail avec votre numéro de dossier officiel à conserver vous est envoyé.',
                    Icon: FileText,
                  },
                  {
                    num: '6',
                    titre: 'Suivez votre candidature',
                    texte:
                      'Connectez-vous régulièrement pour suivre la validation, votre affectation de salle et la publication des résultats d’admission.',
                    Icon: Award,
                  },
                ].map((etape) => {
                  const StepIcon = etape.Icon;
                  return (
                    <div
                      key={etape.num}
                      className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-900/40"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tabular text-xs font-extrabold text-[#14307A] dark:text-blue-400">
                          Étape {etape.num}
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
                  Conseils pratiques pour votre inscription
                </h4>
                <span className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
                  7 recommandations officielles à suivre avant et après validation
                </span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    num: '1',
                    titre: 'Lire attentivement les instructions',
                    detail: 'Prenez le temps de lire toutes les consignes avant de commencer pour éviter toute erreur.',
                  },
                  {
                    num: '2',
                    titre: 'Utiliser une adresse e-mail valide',
                    detail: 'Renseignez une boîte consultée régulièrement pour recevoir confirmations et résultats.',
                  },
                  {
                    num: '3',
                    titre: 'Préparer les documents nécessaires',
                    detail: 'Rassemblez actes, diplômes, photos et reçu bancaire à l’avance sans retard.',
                  },
                  {
                    num: '4',
                    titre: 'Respecter les délais',
                    detail: 'Soumettez votre dossier bien avant la date limite pour éviter les blocages de dernière minute.',
                  },
                  {
                    num: '5',
                    titre: 'Vérifier les informations',
                    detail: 'Relisez attentivement chaque champ saisi afin d’assurer leur exactitude complète.',
                  },
                  {
                    num: '6',
                    titre: 'Imprimer et conserver la fiche',
                    detail: 'Imprimez votre fiche de préinscription avec votre numéro de dossier immédiatement après l’envoi.',
                  },
                  {
                    num: '7',
                    titre: 'Rester attentif aux communications',
                    detail: 'Surveillez régulièrement votre boîte mail (et les spams) pour convocations et résultats.',
                  },
                ].map((c) => (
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
                      <span>Prêt à démarrer ?</span>
                    </div>
                    <p className="mt-1 text-[#334155] dark:text-slate-300">
                      Créez votre compte candidat, confirmez votre e-mail et imprimez votre fiche dès la soumission.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => (isAuthenticated ? enterWorkspace() : openLoginScreen('register'))}
                    className="mt-2.5 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#14307A] px-3 py-1.5 font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600"
                  >
                    <BellRing className="h-3.5 w-3.5" />
                    <span>{isAuthenticated ? 'Mon espace admission' : 'Créer mon compte'}</span>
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
              Chaîne académique maîtrisée
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
              Comment fonctionne le cycle complet dans GP7 Web
            </h2>
          </div>

          <ol className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-5">
            {LANDING_STEPS.map((st, idx) => (
              <li
                key={st.etape}
                className="relative rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-5 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular flex h-8 w-8 items-center justify-center rounded-lg bg-[#14307A] text-xs font-bold text-white dark:bg-blue-600">
                    {st.etape}
                  </span>
                  {idx < LANDING_STEPS.length - 1 && (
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
                <span>Service public de vérification</span>
              </div>
              <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
                Vérifier l’authenticité d’un acte académique
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                Employeurs, institutions partenaires et étudiants peuvent contrôler instantanément un diplôme, un relevé de notes ou une attestation à partir de son numéro de série ou de son code QR.
              </p>

              <div className="mt-5 space-y-2">
                <div className="text-xs font-semibold text-[#64748B] dark:text-slate-400">
                  Exemples de numéros de série à tester :
                </div>
                <div className="flex flex-wrap gap-2">
                  {sampleActs.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        setActInput(a.numeroSerie);
                        setSearchedActQuery(a.numeroSerie);
                      }}
                      className="font-mono-tabular rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#14307A] hover:border-[#14307A] dark:border-slate-700 dark:bg-[#11192C] dark:text-blue-300"
                    >
                      {a.numeroSerie}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setActInput('UEH-DREG-INCONNU-99999');
                      setSearchedActQuery('UEH-DREG-INCONNU-99999');
                    }}
                    className="font-mono-tabular rounded-lg border border-dashed border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#64748B] hover:border-[#C8102E] hover:text-[#C8102E] dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-400"
                  >
                    Tester code inexistant
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E3E8EF] bg-white p-6 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-[#11192C]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearchedActQuery(actInput);
                }}
                className="flex flex-col gap-2.5 sm:flex-row"
              >
                <label htmlFor="public-act-verify" className="sr-only">
                  Numéro de série ou code QR de l’acte
                </label>
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                  <input
                    id="public-act-verify"
                    type="text"
                    value={actInput}
                    onChange={(e) => setActInput(e.target.value)}
                    placeholder="Ex. UEH-DREG-FAMV-2025-00101 ou VERIF-FAMV-00101-UEH"
                    className="font-mono-tabular w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] py-2.5 pl-10 pr-3 text-xs text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#14307A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <ShieldAlert className="h-4 w-4" />
                  <span>Vérifier l’acte</span>
                </button>
              </form>

              <div aria-live="polite" className="mt-5">
                {!verifiedActMatch ? (
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Saisissez un numéro de série ci-dessus pour consulter le registre officiel de la DReg.
                  </p>
                ) : !verifiedActMatch.found ? (
                  <div className="rounded-xl border border-[#C8102E]/30 bg-red-50 p-4 text-xs text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                    <div className="flex items-center gap-2 font-bold">
                      <XCircle className="h-4 w-4 shrink-0" />
                      <span>Aucun acte enregistré sous la référence « {searchedActQuery} »</span>
                    </div>
                    <p className="mt-1">
                      Vérifiez l’orthographe du numéro de série ou contactez la Direction du Bureau du Registraire pour authentification manuelle.
                    </p>
                  </div>
                ) : (
                  <div
                    className={`rounded-xl border p-4 ${
                      verifiedActMatch.act.statut === 'VALIDE'
                        ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/25'
                        : 'border-[#C8102E]/40 bg-red-50 dark:border-rose-800 dark:bg-rose-950/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {verifiedActMatch.act.statut === 'VALIDE' ? (
                            <CheckCircle2 className="h-5 w-5 text-[#0E9F6E]" />
                          ) : (
                            <XCircle className="h-5 w-5 text-[#C8102E]" />
                          )}
                          <span className="font-display text-sm font-extrabold text-[#0F172A] dark:text-white">
                            {verifiedActMatch.act.statut === 'VALIDE'
                              ? 'Acte authentique et valide'
                              : 'Acte révoqué — Non valide'}
                          </span>
                        </div>

                        <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
                          <div>
                            <dt className="text-[#64748B] dark:text-slate-400">Titulaire</dt>
                            <dd className="font-bold text-[#0F172A] dark:text-white">
                              {verifiedActMatch.student
                                ? `${verifiedActMatch.student.prenom} ${verifiedActMatch.student.nom}`
                                : 'Dossier archivé'}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#64748B] dark:text-slate-400">Matricule UEH</dt>
                            <dd className="font-mono-tabular font-semibold text-[#14307A] dark:text-blue-400">
                              {verifiedActMatch.student?.codeEtudiant || '—'}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#64748B] dark:text-slate-400">Entité & Programme</dt>
                            <dd className="font-semibold text-[#0F172A] dark:text-slate-200">
                              {verifiedActMatch.entity?.sigle} · {verifiedActMatch.program?.nom || '—'}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#64748B] dark:text-slate-400">Nature & Mention</dt>
                            <dd className="font-semibold text-[#0F172A] dark:text-slate-200">
                              {verifiedActMatch.act.type === 'DIPLOME'
                                ? 'Diplôme universitaire'
                                : verifiedActMatch.act.type === 'ATTESTATION_REUSSITE'
                                  ? 'Attestation de réussite'
                                  : 'Relevé de notes officiel'}{' '}
                              {verifiedActMatch.act.mention
                                ? `(${verifiedActMatch.act.mention})`
                                : ''}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#64748B] dark:text-slate-400">Date d’émission</dt>
                            <dd className="font-mono-tabular text-[#0F172A] dark:text-slate-200">
                              {verifiedActMatch.act.dateEmission}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#64748B] dark:text-slate-400">Signataire</dt>
                            <dd className="text-[#0F172A] dark:text-slate-200">
                              {verifiedActMatch.act.signataire}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="shrink-0 text-center">
                        <QrCodeSvg value={verifiedActMatch.act.codeVerificationQR} size={76} />
                        <div className="font-mono-tabular mt-1 text-[10px] text-[#64748B] dark:text-slate-400">
                          {verifiedActMatch.act.codeVerificationQR}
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
