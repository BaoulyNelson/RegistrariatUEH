// Module 1 : Tableau de bord adapté au rôle actif (DReg centrale, Secrétariat, Doyen, Professeur, Étudiant, Auditeur)
import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  GraduationCap,
  MailCheck,
  Printer,
  Send,
  ShieldAlert,
  Upload,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGP7 } from '../services/gp7Store';
import { evaluateStudentAcademicStanding } from '../services/rulesEngine';
import {
  classifyNifIdentityGroups,
  getProfessorStudentIds,
  normalizeNifDigits,
  resolveStudentForUser,
} from '../services/validationHelper';
import {
  ADMISSION_MAX_CANDIDATURES,
  evaluateAdmissionProfileCompleteness,
} from '../data/admissionRefData';
import { FR } from '../i18n/fr';
import {
  EmptyState,
  KpiCard,
  PageHeader,
  StatusBadge,
  StudentAvatar,
} from '../components/ui/CommonUI';
import { EntityCode } from '../types/academic';

const PIE_COLORS = ['#14307A', '#0E9F6E', '#D97706', '#C8102E', '#64748B'];

export const DashboardModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    setActiveModule,
    setSelectedStudentIdForDrawer,
    darkMode,
    getModuleMeta,
    terms,
  } = useGP7();
  const dashboardMeta = getModuleMeta('dashboard');

  const chartAxisTick = { fontSize: 12, fill: darkMode ? '#94A3B8' : '#475569' };
  const chartGridColor = darkMode ? '#1E293B' : '#E3E8EF';
  const chartTooltipStyle = darkMode
    ? {
        backgroundColor: '#0F172A',
        borderColor: '#334155',
        color: '#F8FAFC',
        borderRadius: '8px',
        fontSize: '12px',
      }
    : {
        backgroundColor: '#FFFFFF',
        borderColor: '#E3E8EF',
        color: '#0F172A',
        borderRadius: '8px',
        fontSize: '12px',
      };

  const scopedStudents = useMemo(() => {
    if (activeRole === 'ETUDIANT') {
      const me = resolveStudentForUser(db.students, currentUser);
      return me ? [me] : [];
    }
    if (activeRole === 'PROFESSEUR') {
      const allowedIds = getProfessorStudentIds(
        db.courses,
        db.enrollments,
        db.grades,
        currentUser
      );
      return db.students.filter(
        (s) =>
          allowedIds.has(s.id) &&
          (currentUser.entityId === 'DREG' || s.entityId === currentUser.entityId)
      );
    }
    return activeScope === 'DREG'
      ? db.students
      : db.students.filter((s) => s.entityId === activeScope);
  }, [
    db.students,
    db.courses,
    db.enrollments,
    db.grades,
    activeScope,
    activeRole,
    currentUser,
  ]);

  const coursesById = useMemo(() => {
    const map: Record<string, (typeof db.courses)[number]> = {};
    db.courses.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [db.courses]);

  // Comparateur dynamique des entités pour la vue DReg / Admin
  const entityComparisonData = useMemo(() => {
    const ents: EntityCode[] = Object.keys(db.entityConfigs);
    return ents.map((e) => {
      const list = db.students.filter((s) => s.entityId === e);
      const reussites = list.filter(
        (s) => s.statut === 'EN_COURS' || s.statut === 'DIPLOME'
      ).length;
      const reprises = list.filter((s) => s.statut === 'REPRISE').length;
      const echecs = list.filter(
        (s) => s.statut === 'ECHEC' || s.statut === 'DOSSIER_FERME'
      ).length;
      return {
        entite: db.entityConfigs[e]?.sigle || e,
        Effectif: list.length,
        Réussites: reussites,
        Reprises: reprises,
        Échecs: echecs,
      };
    });
  }, [db.students, db.entityConfigs]);

  const statusDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    scopedStudents.forEach((s) => {
      const lbl = FR.statutsEtudiant[s.statut];
      counts[lbl] = (counts[lbl] || 0) + 1;
    });
    return Object.entries(counts)
      .slice(0, 5)
      .map(([name, value]) => ({ name, value }));
  }, [scopedStudents]);

  // Doublons NIF détectés (conflits même entité ou campagnes incompatibles)
  const duplicateNifStudents = useMemo(() => {
    const { duplicateNifs } = classifyNifIdentityGroups(db.students);
    return scopedStudents.filter((s) => {
      const key = normalizeNifDigits(s.nif) || s.nif.trim();
      return Boolean(key && duplicateNifs.has(key));
    });
  }, [db.students, scopedStudents]);

  const edgeCaseStudents = useMemo(
    () => scopedStudents.filter((s) => Boolean(s.casLimiteTag)),
    [scopedStudents]
  );

  // Vue dédiée Étudiant (Note 8 — ne jamais exposer les KPI globaux)
  if (activeRole === 'ETUDIANT') {
    const me = scopedStudents[0];
    const myAdmProfile =
      db.admissionProfiles.find((p) => p.userId === currentUser.id) ||
      db.admissionProfiles.find(
        (p) => p.email.toLowerCase() === currentUser.email.toLowerCase()
      ) ||
      null;
    const myAdmApps = myAdmProfile
      ? db.admissionApplications.filter((a) => a.candidatId === myAdmProfile.id)
      : [];
    const myPublishedResults = myAdmApps.filter((a) => a.resultat?.publie).length;

    if (!me) {
      const completeness = myAdmProfile
        ? evaluateAdmissionProfileCompleteness(myAdmProfile)
        : { percent: 0, isComplete: false, missingFields: [], missingDocuments: [] };
      const docsCount = myAdmProfile?.documents.length || 0;
      const hasDrafts = myAdmProfile
        ? db.admissionDrafts.some((d) => d.candidatId === myAdmProfile.id)
        : false;
      const emailConfirmed = currentUser.emailVerifie !== false;
      const candidateSteps = [
        {
          num: '1',
          titre: 'Compte créé & vérifié',
          statut: emailConfirmed ? 'Confirmé' : 'À confirmer',
          done: emailConfirmed,
          detail: currentUser.email,
          Icon: MailCheck,
        },
        {
          num: '2',
          titre: 'Profil candidat',
          statut: `${completeness.percent}%`,
          done: completeness.percent >= 80,
          detail: completeness.isComplete
            ? 'Profil complet'
            : `${completeness.missingFields.length + completeness.missingDocuments.length} élément(s) restant(s)`,
          Icon: CheckCircle2,
        },
        {
          num: '3',
          titre: 'Documents téléversés',
          statut: `${docsCount} pièce${docsCount > 1 ? 's' : ''}`,
          done: docsCount >= 3,
          detail: 'Naissance, photo, Bacc II, NIF/NINU',
          Icon: Upload,
        },
        {
          num: '4',
          titre: 'Entité & programme',
          statut: myAdmApps.length > 0 ? 'Sélectionné' : hasDrafts ? 'Brouillon' : 'À choisir',
          done: myAdmApps.length > 0 || hasDrafts,
          detail: myAdmApps[0]
            ? `${myAdmApps[0].entityId} — ${myAdmApps[0].optionNom}`
            : 'Entités & vacations AM/PM',
          Icon: Building2,
        },
        {
          num: '5',
          titre: 'Candidatures soumises',
          statut: `${myAdmApps.length} / ${ADMISSION_MAX_CANDIDATURES}`,
          done: myAdmApps.length > 0,
          detail:
            myAdmApps.length > 0
              ? `Dernier # ${myAdmApps[0].numeroDossier}`
              : 'E-mail de confirmation envoyé au dépôt',
          Icon: Send,
        },
        {
          num: '6',
          titre: 'Suivi & résultats',
          statut:
            myPublishedResults > 0
              ? `${myPublishedResults} publié(s)`
              : myAdmApps.some((a) => a.statut === 'VALIDE')
                ? 'Validé'
                : 'En attente',
          done: myPublishedResults > 0,
          detail:
            myPublishedResults > 0
              ? 'Consultez vos notes et décisions'
              : 'Salle & délibération concours',
          Icon: Award,
        },
      ];

      return (
        <div className="space-y-6">
          <PageHeader
            title={`Espace Candidat UEH — ${currentUser.nomComplet}`}
            description="Suivez les 6 étapes de votre candidature au concours d’admission et consultez les conseils pratiques."
            actions={
              <button
                type="button"
                onClick={() => setActiveModule('admissions')}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <span>
                  {myAdmApps.length > 0 ? 'Gérer mes candidatures' : 'Compléter mon profil & postuler'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            }
          />

          {/* Parcours candidat en 6 étapes */}
          <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
              <div>
                <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  Avancement de votre parcours d&apos;admission (6 étapes)
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Complétez votre profil, déposez vos pièces justificatives et conservez votre numéro de dossier.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('admissions')}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-300"
              >
                <span>Ouvrir Concours &amp; Admissions</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {candidateSteps.map((st) => {
                const Icon = st.Icon;
                return (
                  <button
                    key={st.num}
                    type="button"
                    onClick={() => setActiveModule('admissions')}
                    className="flex flex-col justify-between rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-left transition-colors hover:border-[#14307A] dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-blue-400"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-xs font-bold text-[#14307A] dark:text-blue-400">
                        Étape {st.num}
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          st.done
                            ? 'text-[#0E9F6E] dark:text-emerald-400'
                            : 'text-[#B45309] dark:text-amber-300'
                        }`}
                      >
                        {st.statut}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Icon className="h-4 w-4 shrink-0 text-[#14307A] dark:text-blue-300" />
                      <span className="font-display text-xs font-bold text-[#0F172A] dark:text-white">
                        {st.titre}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-[11px] text-[#64748B] dark:text-slate-400">
                      {st.detail}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {myAdmApps.length > 0 && (
            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    Mes dossiers de candidature ({myAdmApps.length} / {ADMISSION_MAX_CANDIDATURES})
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Consultez vos reçus, votre salle d&apos;examen et vos résultats publiés.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModule('admissions')}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0E9F6E] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Imprimer fiche &amp; suivre résultats</span>
                </button>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {myAdmApps.map((app) => (
                  <div
                    key={app.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50"
                  >
                    <div className="min-w-0">
                      <div className="font-mono-tabular font-bold text-[#14307A] dark:text-blue-400">
                        #{app.numeroDossier} · {app.entityId}
                      </div>
                      <div className="truncate font-semibold text-[#0F172A] dark:text-white">
                        {app.optionNom} ({app.horaire})
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                        {app.salleNom || 'Salle en attente'}
                      </div>
                    </div>
                    <StatusBadge status={app.statut} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7 Conseils pratiques pour votre inscription */}
          <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
            <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              Conseils pratiques pour votre inscription
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {[
                '1. Lire attentivement toutes les instructions avant de commencer.',
                '2. Utiliser une adresse e-mail valide et active régulièrement consultée.',
                '3. Préparer à l’avance tous les documents requis (PDF/JPG/PNG ≤ 2 MB).',
                '4. Respecter les délais et soumettre bien avant la date limite.',
                '5. Vérifier attentivement toutes les informations saisies avant l’envoi.',
                '6. Imprimer et conserver votre fiche de préinscription avec le n° de dossier.',
                '7. Surveiller régulièrement votre boîte mail (et les spams) pour les résultats.',
              ].map((tip) => (
                <div
                  key={tip}
                  className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-[11px] leading-relaxed text-[#334155] dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-300"
                >
                  {tip}
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }
    const cfg = db.entityConfigs[me.entityId];
    const prg = db.programs.find((p) => p.id === me.programId);
    const myGrades = db.grades.filter((g) => g.studentId === me.id);
    const decision = evaluateStudentAcademicStanding(
      me,
      cfg,
      prg,
      myGrades,
      coursesById
    );
    const myActs = db.acts.filter((a) => a.studentId === me.id);

    return (
      <div className="space-y-6">
        <PageHeader
          title={`${dashboardMeta.titre} — ${me.prenom} ${me.nom}`}
          description={`${me.codeEtudiant} · ${cfg?.nomComplet || me.entityId} · ${prg?.nom || ''}`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveModule('admissions')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                Concours &amp; Admissions ({myAdmApps.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('enrollment')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
              >
                Mon inscription pédagogique
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            label="Moyenne période précédente"
            value={`${decision.moyenneGenerale.toFixed(2)} / 100`}
            subtext={`Seuil succès ${cfg.sigle} : ${cfg.seuilSucces}`}
            icon={<GraduationCap className="h-5 w-5" />}
          />
          <KpiCard
            label="Crédits validés"
            value={`${decision.creditsValides} / ${decision.creditsInscrits}`}
            subtext={`${decision.coursReussis} cours réussis`}
            icon={<BookOpen className="h-5 w-5" />}
          />
          <KpiCard
            label="Frais de scolarité"
            value={me.fraisAcquittes ? 'Acquittés' : 'À régulariser'}
            subtext={`Tarif ${cfg.sigle} : ${cfg.fraisScolariteAnnuelHTG.toLocaleString('fr-FR')} HTG`}
            icon={<CreditCard className="h-5 w-5" />}
          />
          <KpiCard
            label="Actes académiques émis"
            value={myActs.length}
            subtext="Consultables dans le registre QR"
            icon={<Award className="h-5 w-5" />}
          />
        </div>

        <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
              Votre situation académique et éligibilité
            </h2>
            <StatusBadge status={decision.decision} />
          </div>
          <p className="mt-2 text-sm text-[#475569] dark:text-slate-300">
            {decision.explicationDetaillee}
          </p>
          <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400">
            {FR.reglesNotes.note4} · {FR.reglesNotes.note8}
          </p>
        </div>

        {myAdmApps.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-[#11192C]">
            <div className="text-xs">
              <div className="font-bold text-[#0F172A] dark:text-white">
                Suivi Concours &amp; Admissions ({myAdmApps.length} dossier{myAdmApps.length > 1 ? 's' : ''})
              </div>
              <div className="mt-0.5 text-[#64748B] dark:text-slate-400">
                Consultez vos reçus, affectations de salle et résultats publiés directement dans GP7 Web.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('admissions')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8EEFB] px-3 py-1.5 text-xs font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300"
            >
              Ouvrir mes dossiers
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  }

  // Vue dédiée Professeur (Note 6 — ne jamais basculer sur la vue DReg)
  if (activeRole === 'PROFESSEUR') {
    const myCourses = currentUser.linkedProfessorId
      ? db.courses.filter((c) => c.professeurId === currentUser.linkedProfessorId)
      : [];
    return (
      <div className="space-y-6">
        <PageHeader
          title={dashboardMeta.titre}
          description={`${currentUser.nomComplet} · ${dashboardMeta.description}`}
          actions={
            <button
              type="button"
              onClick={() => setActiveModule('grades')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
            >
              Saisir les notes d’examens
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiCard
            label="Cours affectés"
            value={myCourses.length}
            subtext="Période 2025-2026"
            icon={<BookOpen className="h-5 w-5" />}
          />
          <KpiCard
            label="Étudiants dans vos cours"
            value={scopedStudents.length}
            subtext="Périmètre strict Note 6"
            icon={<Users className="h-5 w-5" />}
          />
          <KpiCard
            label="Examens programmés"
            value={
              db.exams.filter((ex) =>
                myCourses.some((c) => c.id === ex.courseId)
              ).length
            }
            subtext="Sessions ordinaires & reprises"
            icon={<FileCheck2 className="h-5 w-5" />}
          />
        </div>

        <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
            Vos unités d’enseignement actives
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {myCourses.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-lg border border-[#E3E8EF] p-3.5 dark:border-slate-800"
              >
                <div>
                  <div className="font-mono-tabular text-xs font-bold text-[#14307A] dark:text-blue-400">
                    {c.code} · {c.credits} crédits
                  </div>
                  <div className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    {c.titre}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveModule('grades')}
                  className="rounded-lg border border-[#E3E8EF] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Notes
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Vue Pilotage (Admin, DReg Centrale, Doyen, Secrétariat, Auditeur)
  const totalPaid = scopedStudents.filter((s) => s.fraisAcquittes).length;
  const totalUnpaid = scopedStudents.length - totalPaid;
  const unverifiedCount = scopedStudents.filter(
    (s) => !s.verificationDossierEffectuee
  ).length;
  const repriseOrEchec = scopedStudents.filter(
    (s) => s.statut === 'REPRISE' || s.statut === 'ECHEC'
  ).length;
  const pendingAdmissions = db.admissions.filter(
    (a) =>
      a.statutImport === 'PRET_IMMATRICULATION' &&
      (activeScope === 'DREG' || a.entityId === activeScope)
  ).length;
  const pendingAdmissionApps = db.admissionApplications.filter(
    (a) =>
      a.statut === 'EN_ATTENTE' &&
      (activeScope === 'DREG' || a.entityId === activeScope)
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          activeScope === 'DREG'
            ? dashboardMeta.titre
            : `${dashboardMeta.titre} — ${db.entityConfigs[activeScope]?.sigle || activeScope}`
        }
        description={
          activeScope === 'DREG'
            ? dashboardMeta.description
            : db.entityConfigs[activeScope]
              ? `${db.entityConfigs[activeScope].nomComplet} · ${db.entityConfigs[activeScope].reglementResume}`
              : dashboardMeta.description
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => setActiveModule('verification')}
              className="rounded-lg border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              Vérifier un dossier
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('enrollment')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
            >
              Nouvelle inscription
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </>
        }
      />

      {/* Bandeau KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Effectif étudiant suivi"
          value={scopedStudents.length}
          subtext={`${totalPaid} acquittés · ${totalUnpaid} en attente`}
          trend={{ label: '+6,4 % vs 2024', positive: true }}
          icon={<Users className="h-5 w-5" />}
        />
        <KpiCard
          label="Dossiers en reprise / échec"
          value={repriseOrEchec}
          subtext={`${edgeCaseStudents.length} cas limite(s) détecté(s)`}
          icon={<AlertTriangle className="h-5 w-5" />}
        />
        <KpiCard
          label="Actes académiques émis"
          value={
            activeScope === 'DREG'
              ? db.acts.length
              : db.acts.filter((a) => a.entityId === activeScope).length
          }
          subtext="Relevés, attestations, diplômes QR"
          icon={<Award className="h-5 w-5" />}
        />
        <KpiCard
          label="Admissions prêtes à immatriculer"
          value={pendingAdmissions}
          subtext="Concours & Admissions GP7 Web"
          icon={<FileCheck2 className="h-5 w-5" />}
        />
      </div>

      {/* Centre de tâches & Alertes intelligentes */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-2 dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                Comparatif par entité pilote (Réussites, Reprises, Échecs)
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Calculé selon les constantes réglementaires configurées dans GP7 Web
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('statistics')}
              className="text-xs font-semibold text-[#14307A] hover:underline dark:text-blue-400"
            >
              Rapports détaillés
            </button>
          </div>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={entityComparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis dataKey="entite" tick={chartAxisTick} />
                <YAxis tick={chartAxisTick} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="Réussites" fill="#0E9F6E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Reprises" fill="#D97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Échecs" fill="#C8102E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Centre de tâches "À faire aujourd'hui" */}
        <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
            {terms.dashboardTasksTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
            {terms.dashboardTasksSubtitle}
          </p>
          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              onClick={() => setActiveModule('verification')}
              className="flex w-full items-center justify-between rounded-lg border border-[#E3E8EF] p-3 text-left text-xs hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
            >
              <div>
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  Dossiers à vérifier (Note 3)
                </div>
                <div className="text-[#64748B] dark:text-slate-400">
                  Contrôle préalable avant paiement
                </div>
              </div>
              <span className="font-mono-tabular font-bold text-[#14307A] dark:text-blue-400">
                {unverifiedCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('payments')}
              className="flex w-full items-center justify-between rounded-lg border border-[#E3E8EF] p-3 text-left text-xs hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
            >
              <div>
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  Paiements en attente de validation
                </div>
                <div className="text-[#64748B] dark:text-slate-400">
                  Bordereaux BNC / Sogebank
                </div>
              </div>
              <span className="font-mono-tabular font-bold text-[#D97706] dark:text-amber-400">
                {totalUnpaid}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('admissions')}
              className="flex w-full items-center justify-between rounded-lg border border-[#E3E8EF] p-3 text-left text-xs hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
            >
              <div>
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  Candidatures concours à valider
                </div>
                <div className="text-[#64748B] dark:text-slate-400">
                  Contrôle SEQ/TILL, pièces &amp; affectation salle
                </div>
              </div>
              <span className="font-mono-tabular font-bold text-[#14307A] dark:text-blue-400">
                {pendingAdmissionApps}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('imports_exports')}
              className="flex w-full items-center justify-between rounded-lg border border-[#E3E8EF] p-3 text-left text-xs hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
            >
              <div>
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  Nouveaux admis à immatriculer
                </div>
                <div className="text-[#64748B] dark:text-slate-400">
                  Source : Concours &amp; Admissions GP7 Web
                </div>
              </div>
              <span className="font-mono-tabular font-bold text-[#0E9F6E] dark:text-emerald-400">
                {pendingAdmissions}
              </span>
            </button>

            {duplicateNifStudents.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveModule('students')}
                className="flex w-full items-center justify-between rounded-lg border border-red-200 bg-red-50/50 p-3 text-left text-xs hover:bg-red-50 dark:border-rose-900 dark:bg-rose-950/30 dark:hover:bg-rose-950/50"
              >
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-[#C8102E] dark:text-rose-400" />
                  <div>
                    <div className="font-semibold text-[#C8102E] dark:text-rose-400">
                      Doublon NIF détecté
                    </div>
                    <div className="text-[#475569] dark:text-slate-300">
                      {duplicateNifStudents.length} dossiers concernés
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#C8102E] dark:text-rose-400" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Répartition des statuts & Cas limites du moteur de règles */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
            Répartition des statuts
          </h2>
          <div className="mt-3 h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={2}
                >
                  {statusDistribution.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip contentStyle={chartTooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1 text-xs">
            {statusDistribution.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#475569] dark:text-slate-300">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  {item.name}
                </span>
                <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-2 dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                Cas limites détectés par le moteur de règles
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Cliquez sur un étudiant pour inspecter l’explication détaillée du calcul dans son Dossier 360°
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('deliberations')}
              className="text-xs font-semibold text-[#14307A] hover:underline dark:text-blue-400"
            >
              Ouvrir délibérations
            </button>
          </div>
          <div className="mt-4 divide-y divide-[#E3E8EF] dark:divide-slate-800">
            {edgeCaseStudents.slice(0, 5).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedStudentIdForDrawer(s.id)}
                className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <StudentAvatar
                    nom={s.nom}
                    prenom={s.prenom}
                    color={s.avatarCouleur}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#0F172A] dark:text-white">
                      {s.prenom} {s.nom}{' '}
                      <span className="font-mono-tabular text-xs font-normal text-[#64748B] dark:text-slate-400">
                        ({s.codeEtudiant})
                      </span>
                    </div>
                    <div className="truncate text-xs text-[#B45309] dark:text-amber-300">
                      {s.casLimiteTag}
                    </div>
                  </div>
                </div>
                <StatusBadge status={s.statut} />
              </button>
            ))}
            {edgeCaseStudents.length === 0 && (
              <div className="flex items-center gap-2 py-6 text-xs text-[#64748B] dark:text-slate-400">
                <CheckCircle2 className="h-4 w-4 text-[#0E9F6E] dark:text-emerald-400" />
                <span>Aucun cas limite critique dans cette sélection.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
