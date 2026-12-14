// Tiroir latéral Dossier Étudiant 360° avec Assistant de décision de passage intégré
import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  CreditCard,
  FileText,
  ShieldCheck,
  UserCheck,
  AlertTriangle,
} from 'lucide-react';
import { useGP7 } from '../../services/gp7Store';
import { evaluateStudentAcademicStanding } from '../../services/rulesEngine';
import {
  canUserViewStudent,
  getProfessorCourseIds,
} from '../../services/validationHelper';
import { FR } from '../../i18n/fr';
import { Drawer, StatusBadge, StudentAvatar, Timeline } from '../ui/CommonUI';

export const Student360Drawer: React.FC = () => {
  const {
    db,
    selectedStudentIdForDrawer,
    setSelectedStudentIdForDrawer,
    verifyStudentDossier,
    validateStudentPayment,
    setActiveModule,
    activeRole,
    activeScope,
    currentUser,
    pushToast,
  } = useGP7();

  const [tab, setTab] = useState<'parcours' | 'notes' | 'paiements' | 'actes'>('parcours');

  const student = useMemo(
    () => db.students.find((s) => s.id === selectedStudentIdForDrawer) || null,
    [db.students, selectedStudentIdForDrawer]
  );

  const coursesById = useMemo(() => {
    const map: Record<string, (typeof db.courses)[number]> = {};
    db.courses.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, [db.courses]);

  const data = useMemo(() => {
    if (!student) return null;
    const cfg = db.entityConfigs[student.entityId];
    const program = db.programs.find((p) => p.id === student.programId);
    const grades = db.grades.filter((g) => g.studentId === student.id);
    const payments = db.payments.filter((p) => p.studentId === student.id);
    const enrollments = db.enrollments.filter((e) => e.studentId === student.id);
    const acts = db.acts.filter((a) => a.studentId === student.id);
    const movements = db.movements.filter((m) => m.studentId === student.id);
    const decision = evaluateStudentAcademicStanding(
      student,
      cfg,
      program,
      grades,
      coursesById
    );
    return {
      cfg,
      program,
      grades,
      payments,
      enrollments,
      acts,
      movements,
      decision,
    };
  }, [student, db, coursesById]);

  const canView = useMemo(() => {
    if (!student) return false;
    return canUserViewStudent({
      student,
      activeRole,
      activeScope,
      currentUser,
      courses: db.courses,
      enrollments: db.enrollments,
      grades: db.grades,
    });
  }, [
    student,
    activeRole,
    activeScope,
    currentUser,
    db.courses,
    db.enrollments,
    db.grades,
  ]);

  const profCourseIds = useMemo(
    () => getProfessorCourseIds(db.courses, currentUser),
    [db.courses, currentUser]
  );

  const visibleGrades = useMemo(() => {
    if (!data) return [];
    if (activeRole === 'PROFESSEUR') {
      return data.grades.filter((g) => profCourseIds.has(g.courseId));
    }
    return data.grades;
  }, [data, activeRole, profCourseIds]);

  if (!student || !data || !canView) return null;

  const isStaff =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    activeRole === 'SECRETARIAT';

  const isProfessor = activeRole === 'PROFESSEUR';

  const carriedOverGrades = data.grades.filter((g) => g.noteReportee);
  const timelineItems = [
    {
      id: 'tl-entry',
      date: student.dateEntree,
      title: `Admission & immatriculation (${student.entityId})`,
      detail: `Importé depuis ${student.sourceAdmission} · Code ${student.codeEtudiant}`,
      tone: 'primary' as const,
    },
    ...(carriedOverGrades.length > 0
      ? [
          {
            id: 'tl-carryover',
            date: carriedOverGrades[0].dateSaisie,
            title: `Report propédeutique UEH (${carriedOverGrades.length} matière(s) conservée(s))`,
            detail: carriedOverGrades
              .map(
                (g) =>
                  `${coursesById[g.courseId]?.code || g.courseId} (${g.moyenneCours.toFixed(2)}/100)`
              )
              .join(' · '),
            tone: 'success' as const,
          },
        ]
      : []),
    ...(isProfessor
      ? []
      : data.payments.map((p) => ({
          id: p.id,
          date: p.datePaiement,
          title: `Scolarité : ${p.montantHTG.toLocaleString('fr-FR')} HTG (${p.statut === 'ACQUITTE' ? 'Acquitté' : 'En attente'})`,
          detail: `Bordereau ${p.referenceBordereau} · ${p.modePaiement}`,
          tone: p.statut === 'ACQUITTE' ? ('success' as const) : ('warning' as const),
        }))),
    ...data.enrollments.map((e) => ({
      id: e.id,
      date: e.dateInscription,
      title: `Inscription pédagogique ${e.numeroFiche}`,
      detail: `${e.coursObligatoiresIds.length + e.coursOptionnelsIds.length} cours · ${e.creditsInscrits} crédits`,
      tone: 'primary' as const,
    })),
    ...data.acts.map((a) => ({
      id: a.id,
      date: a.dateEmission,
      title: FR.actes[a.type],
      detail: `N° ${a.numeroSerie} · Statut ${a.statut}`,
      tone: 'success' as const,
    })),
  ];

  return (
    <Drawer
      open={Boolean(student)}
      onClose={() => setSelectedStudentIdForDrawer(null)}
      title={`${student.prenom} ${student.nom}`}
      subtitle={`${student.codeEtudiant} · ${data.cfg.sigle} (${data.cfg.systeme})`}
      widthClass="max-w-2xl"
    >
      <div className="space-y-6">
        {/* Identité & Statut */}
        <div className="flex flex-col gap-4 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900/50">
          <StudentAvatar
            nom={student.nom}
            prenom={student.prenom}
            color={student.avatarCouleur}
            size="lg"
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={student.statut} />
              <StatusBadge status={data.decision.decision} />
              {student.fraisAcquittes ? (
                <StatusBadge status="ACQUITTE" />
              ) : (
                <span className="text-xs font-medium text-[#C8102E] dark:text-rose-400">
                  Frais non acquittés
                </span>
              )}
            </div>
            <div className="text-xs text-[#475569] dark:text-slate-300">
              <span>{data.program?.nom}</span>
              <span aria-hidden="true"> · </span>
              <span>{student.niveauActuel}</span>
              <span aria-hidden="true"> · </span>
              <span>{student.promotion}</span>
            </div>
            <div className="font-mono-tabular flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#64748B] dark:text-slate-400">
              <span>NIF : {student.nif}</span>
              <span>CIN : {student.cin}</span>
              <span>Né(e) le : {student.dateNaissance}</span>
            </div>
            {student.casLimiteTag && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#B45309] dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{student.casLimiteTag}</span>
              </div>
            )}
          </div>
        </div>

        {/* Assistant de décision de passage */}
        <div className="rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              Assistant de décision de passage ({data.cfg.sigle})
            </h3>
            <span className="font-mono-tabular text-xs font-semibold text-[#14307A] dark:text-blue-400">
              Moyenne : {data.decision.moyenneGenerale.toFixed(2)}/100 · GPA {data.decision.gpa.toFixed(2)}/4.00 · {data.decision.creditsValides}/{data.decision.creditsInscrits} cr.
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
            {data.decision.explicationDetaillee}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#64748B] dark:text-slate-400">
            <span>Cours réussis : {data.decision.coursReussis}/{data.decision.coursTotaux}</span>
            <span>·</span>
            <span>Mention estimée : {data.decision.mention}</span>
            <span>·</span>
            <span>Vérification dossier : {student.verificationDossierEffectuee ? 'Oui' : 'En attente'}</span>
          </div>
        </div>

        {/* Actions rapides autorisées */}
        {isStaff && (
          <div className="flex flex-wrap items-center gap-2">
            {!student.verificationDossierEffectuee && (
              <button
                type="button"
                onClick={() => verifyStudentDossier(student.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#14307A] bg-[#14307A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#0F2561]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Vérifier le dossier (Note 3)
              </button>
            )}
            {!student.fraisAcquittes && (
              <button
                type="button"
                onClick={async () => {
                  const res = await validateStudentPayment(student.id);
                  if (!res.ok) {
                    pushToast({
                      titre: 'Contrôle réglementaire (Note 5)',
                      message: res.message,
                      type: 'ALERTE',
                    });
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0E9F6E] bg-[#0E9F6E] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
              >
                <CreditCard className="h-3.5 w-3.5" />
                Valider acquittement frais
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedStudentIdForDrawer(null);
                setActiveModule('enrollment');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <UserCheck className="h-3.5 w-3.5" />
              Ouvrir inscription pédagogique
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedStudentIdForDrawer(null);
                setActiveModule('acts_generator');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <FileText className="h-3.5 w-3.5" />
              Émettre un acte
            </button>
          </div>
        )}

        {/* Onglets */}
        <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 dark:bg-slate-800/80">
          {(
            [
              { id: 'parcours', label: 'Parcours & chronologie' },
              { id: 'notes', label: `Notes (${visibleGrades.length})` },
              ...(!isProfessor
                ? [{ id: 'paiements' as const, label: `Paiements (${data.payments.length})` }]
                : []),
              { id: 'actes', label: `Actes (${data.acts.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#11192C] dark:text-white'
                  : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'parcours' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-lg border border-[#E3E8EF] p-3 dark:border-slate-800">
                <span className="text-[#64748B] dark:text-slate-400">Courriel institutionnel</span>
                <div className="mt-0.5 break-all font-medium text-[#0F172A] dark:text-white">
                  {student.email}
                </div>
              </div>
              <div className="rounded-lg border border-[#E3E8EF] p-3 dark:border-slate-800">
                <span className="text-[#64748B] dark:text-slate-400">Téléphone & Adresse</span>
                <div className="mt-0.5 font-medium text-[#0F172A] dark:text-white">
                  {student.telephone} · {student.adresse}
                </div>
              </div>
            </div>
            <Timeline items={timelineItems} />
          </div>
        )}

        {tab === 'notes' && (
          <div className="overflow-x-auto rounded-xl border border-[#E3E8EF] dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2">Cours</th>
                  <th className="px-3 py-2 text-right">Intra</th>
                  <th className="px-3 py-2 text-right">Final</th>
                  <th className="px-3 py-2 text-right">Moyenne</th>
                  <th className="px-3 py-2 text-center">Résultat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                {visibleGrades.map((g) => {
                  const crs = coursesById[g.courseId];
                  const pass = g.moyenneCours >= data.cfg.seuilSucces;
                  return (
                    <tr key={g.id}>
                      <td className="px-3 py-2">
                        <div className="font-semibold text-[#0F172A] dark:text-white">
                          {crs?.code}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-slate-400">{crs?.titre}</div>
                        {g.noteReportee && (
                          <div className="text-[11px] font-medium text-[#0E9F6E] dark:text-emerald-400">
                            Report propédeutique{g.reporteDepuisCode ? ` (${g.reporteDepuisCode})` : ''}
                          </div>
                        )}
                      </td>
                      <td className="font-mono-tabular px-3 py-2 text-right">
                        {g.noteIntra.toFixed(1)}
                      </td>
                      <td className="font-mono-tabular px-3 py-2 text-right">
                        {g.noteFinal.toFixed(1)}
                      </td>
                      <td className="font-mono-tabular px-3 py-2 text-right font-bold">
                        {g.moyenneCours.toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            pass ? 'text-[#0E9F6E] dark:text-emerald-400' : 'text-[#C8102E] dark:text-rose-400'
                          }`}
                        >
                          {pass ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <BookOpen className="h-3.5 w-3.5" />
                          )}
                          {pass ? (g.noteReportee ? 'Validé (Report)' : 'Validé') : 'Reprise'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'paiements' && !isProfessor && (
          <div className="space-y-2.5">
            {data.payments.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-lg border border-[#E3E8EF] p-3 text-xs dark:border-slate-800"
              >
                <div>
                  <div className="font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                    {p.referenceBordereau} · {p.montantHTG.toLocaleString('fr-FR')} HTG
                  </div>
                  <div className="text-[#64748B] dark:text-slate-400">
                    {p.modePaiement} · Payé le {p.datePaiement}
                    {p.validePar ? ` · Validé par ${p.validePar}` : ''}
                  </div>
                </div>
                <StatusBadge status={p.statut} />
              </div>
            ))}
          </div>
        )}

        {tab === 'actes' && (
          <div className="space-y-2.5">
            {data.acts.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Aucun acte académique émis pour cet étudiant pour le moment.
              </p>
            ) : (
              data.acts.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-lg border border-[#E3E8EF] p-3 text-xs dark:border-slate-800"
                >
                  <div className="flex items-center gap-2.5">
                    <Award className="h-4 w-4 text-[#C9971C]" />
                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-white">
                        {FR.actes[a.type]}
                      </div>
                      <div className="font-mono-tabular text-[#64748B] dark:text-slate-400">
                        {a.numeroSerie} · Émis le {a.dateEmission}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={a.statut} />
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </Drawer>
  );
};
