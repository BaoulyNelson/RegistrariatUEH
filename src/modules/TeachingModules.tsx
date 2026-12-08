// Modules 8, 9, 10, 11, 12 : Enseignement (Structure académique, Cours, Calendrier, Emplois du temps, Professeurs)
import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  Plus,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import {
  getProfessorCourseIds,
  isValidCourseCode,
  isValidProgramCode,
  isValidTimeHHMM,
  resolveStudentForUser,
} from '../services/validationHelper';
import { FR } from '../i18n/fr';
import { EntityCode } from '../types/academic';
import { EmptyState, Modal, PageHeader, StatusBadge } from '../components/ui/CommonUI';
import { DataColumn, DataTable } from '../components/ui/DataTable';

/* ============================================================================
 * MODULE 8 : STRUCTURE ACADÉMIQUE
 * ==========================================================================*/
export const AcademicStructureModule: React.FC = () => {
  const { db, activeScope, activeRole, addProgram, getModuleMeta } = useGP7();
  const structureMeta = getModuleMeta('structure');
  const [modalOpen, setModalOpen] = useState(false);

  const canManageStructure =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    activeRole === 'SECRETARIAT';

  const firstEntityId: EntityCode =
    Object.keys(db.entityConfigs)[0] || 'FAMV';
  const defaultEntity: EntityCode =
    activeScope === 'DREG' ? firstEntityId : activeScope;

  const [entityId, setEntityId] = useState<EntityCode>(defaultEntity);
  const [departement, setDepartement] = useState('');
  const [code, setCode] = useState('');
  const [nom, setNom] = useState('');
  const [type, setType] = useState<'PROPEDEUTIQUE' | 'SPECIALITE'>('SPECIALITE');
  const [duree, setDuree] = useState(2);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setEntityId(defaultEntity);
  }, [defaultEntity]);

  const programs = db.programs.filter(
    (p) => activeScope === 'DREG' || p.entityId === activeScope
  );

  const entitiesList = (
    activeScope === 'DREG'
      ? Object.keys(db.entityConfigs)
      : [activeScope]
  )
    .map((id) => db.entityConfigs[id])
    .filter(Boolean);

  return (
    <div className="space-y-6">
      <PageHeader
        title={structureMeta.titre}
        description={structureMeta.description}
        actions={
          canManageStructure ? (
            <button
              type="button"
              onClick={() => {
                setEntityId(defaultEntity);
                setDepartement('');
                setCode('');
                setNom('');
                setType('SPECIALITE');
                setDuree(2);
                setFormError('');
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Nouveau programme
            </button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {entitiesList.map((cfg) => (
          <div
            key={cfg.id}
            className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Building2 className="h-5 w-5 text-[#14307A] dark:text-blue-400" />
                <div>
                  <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    {cfg.sigle} — {cfg.nomComplet}
                  </h2>
                  <p className="text-xs text-[#64748B]">{cfg.adresse}</p>
                </div>
              </div>
              <span className="rounded bg-[#E8EEFB] px-2 py-0.5 text-[11px] font-bold text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                {cfg.systeme}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#E3E8EF] pt-3 text-xs text-[#475569] sm:grid-cols-2 dark:border-slate-800 dark:text-slate-300">
              <div>Propédeutique : <strong>{cfg.propedeutiqueDuree}</strong></div>
              <div>Spécialités : <strong>{cfg.specialiteOptionsCount} options ({cfg.specialiteDuree})</strong></div>
              <div>Doyen : <strong>{cfg.doyen}</strong></div>
              <div>Registraire : <strong>{cfg.registraireEntite}</strong></div>
            </div>
          </div>
        ))}
      </div>

      {programs.length === 0 ? (
        <EmptyState
          title="Aucun programme configuré"
          description="Ajoutez un programme propédeutique ou de spécialité pour cette entité."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
          <div className="border-b border-[#E3E8EF] px-5 py-3.5 dark:border-slate-800">
            <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              Programmes, propédeutiques et options ({programs.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-2.5">Entité</th>
                  <th className="px-4 py-2.5">Code</th>
                  <th className="px-4 py-2.5">Département</th>
                  <th className="px-4 py-2.5">Intitulé du programme</th>
                  <th className="px-4 py-2.5">Cycle</th>
                  <th className="px-4 py-2.5 text-right">Durée / Crédits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                {programs.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 font-semibold text-[#14307A] dark:text-blue-400">
                      {p.entityId}
                    </td>
                    <td className="font-mono-tabular px-4 py-2.5">{p.code}</td>
                    <td className="px-4 py-2.5">{p.departement}</td>
                    <td className="px-4 py-2.5 font-medium text-[#0F172A] dark:text-white">
                      {p.nom}
                    </td>
                    <td className="px-4 py-2.5">
                      {p.type === 'PROPEDEUTIQUE' ? 'Propédeutique' : 'Spécialité'}
                    </td>
                    <td className="font-mono-tabular px-4 py-2.5 text-right whitespace-nowrap">
                      {p.dureeAnnees} an(s) · {p.creditsTotalRequis} cr.
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Créer un programme académique"
        footer={
          <button
            type="button"
            onClick={() => {
              if (!isValidProgramCode(code)) {
                setFormError(
                  'Code programme invalide (3 à 20 caractères alphanumériques ou tiret).'
                );
                return;
              }
              if (nom.trim().length < 3) {
                setFormError('L’intitulé complet du programme doit comporter au moins 3 caractères.');
                return;
              }
              if (!Number.isFinite(duree) || duree < 1 || duree > 6) {
                setFormError('La durée du programme doit être comprise entre 1 et 6 ans.');
                return;
              }
              addProgram({
                entityId,
                departement: departement.trim() || 'Général',
                code: code.trim().toUpperCase(),
                nom: nom.trim(),
                type,
                niveau: type === 'PROPEDEUTIQUE' ? 'Niveau 1' : 'Spécialité 1re année',
                dureeAnnees: duree,
                creditsTotalRequis: duree * 30,
                actif: true,
              });
              setModalOpen(false);
              setCode('');
              setNom('');
              setFormError('');
            }}
            className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white"
          >
            Enregistrer le programme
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
            <label className="mb-1 block font-semibold">Entité</label>
            <select
              value={entityId}
              disabled={activeScope !== 'DREG'}
              onChange={(e) => setEntityId(e.target.value as EntityCode)}
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] disabled:opacity-75 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {Object.values(db.entityConfigs).map((cfg) => (
                <option key={cfg.id} value={cfg.id}>
                  {cfg.sigle}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Code programme</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ex. FAMV-AGRO"
                className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Type</label>
              <select
                value={type}
                onChange={(e) =>
                  setType(e.target.value as 'PROPEDEUTIQUE' | 'SPECIALITE')
                }
                className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="PROPEDEUTIQUE">Propédeutique</option>
                <option value="SPECIALITE">Spécialité</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Département</label>
            <input
              value={departement}
              onChange={(e) => setDepartement(e.target.value)}
              placeholder="Ex. Sciences Agronomiques"
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Intitulé complet</label>
            <input
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder="Intitulé officiel du programme"
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold">Durée (années)</label>
            <input
              type="number"
              min={1}
              max={6}
              value={duree}
              onChange={(e) => setDuree(Number(e.target.value))}
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

/* ============================================================================
 * MODULE 9 : COURS ET UNITÉS D'ENSEIGNEMENT
 * ==========================================================================*/
export const CoursesModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    addCourse,
    getModuleMeta,
  } = useGP7();
  const coursesMeta = getModuleMeta('courses');
  const [modalOpen, setModalOpen] = useState(false);

  const canCreateCourse =
    activeRole !== 'PROFESSEUR' &&
    activeRole !== 'ETUDIANT' &&
    activeRole !== 'AUDITEUR';
  const firstEntityId: EntityCode =
    Object.keys(db.entityConfigs)[0] || 'FAMV';
  const defaultEntity: EntityCode =
    activeScope === 'DREG' ? firstEntityId : activeScope;

  const [formEntityId, setFormEntityId] = useState<EntityCode>(defaultEntity);
  const [formProgramId, setFormProgramId] = useState<string>(
    () => db.programs.find((p) => p.entityId === defaultEntity)?.id || ''
  );
  const [formProfesseurId, setFormProfesseurId] = useState<string>(
    () =>
      (
        db.professors.find((p) => p.entityId === defaultEntity) ||
        db.professors[0]
      )?.id || ''
  );
  const [code, setCode] = useState('');
  const [titre, setTitre] = useState('');
  const [type, setType] = useState<'OBLIGATOIRE' | 'OPTIONNEL'>('OBLIGATOIRE');
  const [credits, setCredits] = useState(3);
  const [coef, setCoef] = useState(2);
  const [courseError, setCourseError] = useState('');

  const entityProgramsForForm = useMemo(
    () => db.programs.filter((p) => p.entityId === formEntityId),
    [db.programs, formEntityId]
  );

  const entityProfessorsForForm = useMemo(() => {
    const scoped = db.professors.filter((p) => p.entityId === formEntityId);
    return scoped.length > 0 ? scoped : db.professors;
  }, [db.professors, formEntityId]);

  useEffect(() => {
    setFormEntityId(defaultEntity);
    setFormProgramId(
      db.programs.find((p) => p.entityId === defaultEntity)?.id || ''
    );
    setFormProfesseurId(
      (
        db.professors.find((p) => p.entityId === defaultEntity) ||
        db.professors[0]
      )?.id || ''
    );
  }, [defaultEntity, db.programs, db.professors]);

  const openCreateCourseModal = () => {
    setFormEntityId(defaultEntity);
    setFormProgramId(
      db.programs.find((p) => p.entityId === defaultEntity)?.id || ''
    );
    setFormProfesseurId(
      (
        db.professors.find((p) => p.entityId === defaultEntity) ||
        db.professors[0]
      )?.id || ''
    );
    setCode('');
    setTitre('');
    setType('OBLIGATOIRE');
    setCredits(3);
    setCoef(2);
    setCourseError('');
    setModalOpen(true);
  };

  const courses = useMemo(() => {
    if (activeRole === 'PROFESSEUR') {
      const profCourseIds = getProfessorCourseIds(db.courses, currentUser);
      return db.courses.filter((c) => profCourseIds.has(c.id));
    }
    if (activeRole === 'ETUDIANT') {
      const me = resolveStudentForUser(db.students, currentUser);
      if (!me) return [];
      const enrolledIds = new Set<string>();
      db.enrollments
        .filter((e) => e.studentId === me.id)
        .forEach((e) => {
          e.coursObligatoiresIds.forEach((id) => enrolledIds.add(id));
          e.coursOptionnelsIds.forEach((id) => enrolledIds.add(id));
        });
      return db.courses.filter(
        (c) =>
          c.entityId === me.entityId &&
          (c.programId === me.programId || enrolledIds.has(c.id))
      );
    }
    return db.courses.filter(
      (c) => activeScope === 'DREG' || c.entityId === activeScope
    );
  }, [db.courses, db.students, db.enrollments, activeScope, activeRole, currentUser]);

  const columns: DataColumn<(typeof courses)[number]>[] = [
    {
      key: 'code',
      header: 'Code UE',
      sortValue: (c) => c.code,
      render: (c) => (
        <span className="font-mono-tabular font-bold text-[#14307A] dark:text-blue-400">
          {c.code}
        </span>
      ),
    },
    {
      key: 'titre',
      header: 'Intitulé du cours',
      sortValue: (c) => c.titre,
      render: (c) => (
        <div>
          <div className="font-medium text-[#0F172A] dark:text-white">
            {c.titre}
          </div>
          <div className="text-[11px] text-[#64748B] dark:text-slate-400">
            {c.entityId} · {c.niveau}
            {c.prerequisCodes.length > 0
              ? ` · Prérequis : ${c.prerequisCodes.join(', ')}`
              : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'nature',
      header: 'Nature',
      sortValue: (c) => c.type,
      render: (c) => (
        <span
          className={`text-xs font-semibold ${
            c.type === 'OBLIGATOIRE' ? 'text-[#14307A] dark:text-blue-300' : 'text-[#B45309] dark:text-amber-300'
          }`}
        >
          {c.type === 'OBLIGATOIRE' ? 'Obligatoire' : 'Optionnel'}
        </span>
      ),
    },
    {
      key: 'credits',
      header: 'Crédits / Coef.',
      align: 'right',
      sortValue: (c) => c.credits,
      render: (c) => (
        <span className="font-mono-tabular text-xs">
          {c.credits} cr. · Coef. {c.coefficient}
        </span>
      ),
    },
    {
      key: 'prof',
      header: 'Titulaire',
      render: (c) => {
        const prof = db.professors.find((p) => p.id === c.professeurId);
        return (
          <span className="text-xs text-[#475569] dark:text-slate-300">
            {prof ? `${prof.prenom} ${prof.nom}` : 'Non affecté'}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={coursesMeta.titre}
        description={coursesMeta.description}
        actions={
          canCreateCourse ? (
            <button
              type="button"
              onClick={openCreateCourseModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Ajouter un cours
            </button>
          ) : undefined
        }
      />

      <DataTable
        data={courses}
        columns={columns}
        getRowId={(c) => c.id}
        searchPlaceholder="Rechercher par code UE, intitulé ou niveau…"
        searchFilter={(c, q) =>
          c.code.toLowerCase().includes(q) ||
          c.titre.toLowerCase().includes(q)
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nouvelle unité d’enseignement"
        footer={
          <button
            type="button"
            onClick={() => {
              if (!isValidCourseCode(code)) {
                setCourseError('Code UE invalide (format attendu : ex. AGR-510 ou LING201).');
                return;
              }
              if (titre.trim().length < 3) {
                setCourseError('L’intitulé du cours doit comporter au moins 3 caractères.');
                return;
              }
              if (!Number.isFinite(credits) || credits < 1 || credits > 12) {
                setCourseError('Les crédits doivent être compris entre 1 et 12.');
                return;
              }
              if (!Number.isFinite(coef) || coef < 1 || coef > 10) {
                setCourseError('Le coefficient doit être compris entre 1 et 10.');
                return;
              }
              const prg =
                db.programs.find(
                  (p) => p.id === formProgramId && p.entityId === formEntityId
                ) || db.programs.find((p) => p.entityId === formEntityId);
              const prof =
                db.professors.find((p) => p.id === formProfesseurId) ||
                db.professors.find((p) => p.entityId === formEntityId) ||
                db.professors[0];
              if (!prg) {
                setCourseError(
                  `Créez d’abord un programme d’études pour l’entité ${formEntityId}.`
                );
                return;
              }
              if (!prof) return;
              const isQuad = db.entityConfigs[formEntityId]?.periodesDescription
                ?.toLowerCase()
                .includes('quadrimestre');
              addCourse({
                entityId: formEntityId,
                programId: prg.id,
                code: code.trim().toUpperCase(),
                titre: titre.trim(),
                type,
                credits,
                coefficient: coef,
                niveau: prg.niveau,
                periodeType: isQuad ? 'Quadrimestre' : 'Session',
                prerequisCodes: [],
                professeurId: prof.id,
                heuresTotal: credits * 15,
                actif: true,
              });
              setModalOpen(false);
              setCode('');
              setTitre('');
              setCourseError('');
            }}
            className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white"
          >
            Créer le cours
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          {courseError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {courseError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold">Entité</label>
              <select
                value={formEntityId}
                disabled={activeScope !== 'DREG'}
                onChange={(e) => {
                  const nextEnt = e.target.value as EntityCode;
                  setFormEntityId(nextEnt);
                  setFormProgramId(
                    db.programs.find((p) => p.entityId === nextEnt)?.id || ''
                  );
                  setFormProfesseurId(
                    (
                      db.professors.find((p) => p.entityId === nextEnt) ||
                      db.professors[0]
                    )?.id || ''
                  );
                }}
                className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] disabled:opacity-75 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {Object.values(db.entityConfigs).map((cfg) => (
                  <option key={cfg.id} value={cfg.id}>
                    {cfg.sigle} — {cfg.nomComplet}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Programme d’études</label>
              <select
                value={formProgramId}
                onChange={(e) => setFormProgramId(e.target.value)}
                className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {entityProgramsForForm.length === 0 ? (
                  <option value="">Aucun programme configuré</option>
                ) : (
                  entityProgramsForForm.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} — {p.nom}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Professeur titulaire</label>
            <select
              value={formProfesseurId}
              onChange={(e) => setFormProfesseurId(e.target.value)}
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {entityProfessorsForForm.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.prenom} {p.nom} ({p.entityId})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Code cours</label>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ex. AGR-510"
                className="w-full rounded-lg border border-[#E3E8EF] px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Nature</label>
              <select
                value={type}
                onChange={(e) =>
                  setType(e.target.value as 'OBLIGATOIRE' | 'OPTIONNEL')
                }
                className="w-full rounded-lg border border-[#E3E8EF] px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="OBLIGATOIRE">Obligatoire</option>
                <option value="OPTIONNEL">Optionnel</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold">Intitulé du cours</label>
            <input
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="Intitulé officiel"
              className="w-full rounded-lg border border-[#E3E8EF] px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold">Crédits</label>
              <input
                type="number"
                min={1}
                max={8}
                value={credits}
                onChange={(e) => setCredits(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E3E8EF] px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Coefficient</label>
              <input
                type="number"
                min={1}
                max={6}
                value={coef}
                onChange={(e) => setCoef(Number(e.target.value))}
                className="w-full rounded-lg border border-[#E3E8EF] px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

/* ============================================================================
 * MODULE 10 : CALENDRIER ACADÉMIQUE ET PÉRIODES (NOTE 2)
 * ==========================================================================*/
export const CalendarModule: React.FC = () => {
  const { db, activeScope, activeRole, togglePeriodFlags, getModuleMeta } = useGP7();
  const calendarMeta = getModuleMeta('calendar');

  const canManageCalendar =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    activeRole === 'SECRETARIAT';

  const periods = db.periods.filter(
    (p) => activeScope === 'DREG' || p.entityId === activeScope
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={calendarMeta.titre}
        description={calendarMeta.description}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {periods.map((p) => (
          <div
            key={p.id}
            className="flex flex-col justify-between rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular text-xs font-bold text-[#14307A] dark:text-blue-400">
                  {p.entityId} · {p.code}
                </span>
                <StatusBadge
                  status={
                    p.statut === 'EN_COURS'
                      ? 'EN_COURS'
                      : p.statut === 'CLOTUREE'
                        ? 'VALIDE'
                        : 'EN_ATTENTE'
                  }
                />
              </div>
              <h3 className="mt-2 font-display text-sm font-bold text-[#0F172A] dark:text-white">
                {p.nom}
              </h3>
              <div className="font-mono-tabular mt-1 flex items-center gap-1.5 text-xs text-[#64748B]">
                <CalendarDays className="h-3.5 w-3.5" />
                <span>
                  Du {p.dateDebut} au {p.dateFin}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2 border-t border-[#E3E8EF] pt-3 text-xs dark:border-slate-800">
              <label className="flex cursor-pointer items-center justify-between">
                <span>Inscriptions pédagogiques ouvertes</span>
                <input
                  type="checkbox"
                  disabled={!canManageCalendar}
                  checked={p.inscriptionOuverte}
                  onChange={(e) =>
                    togglePeriodFlags(p.id, {
                      inscriptionOuverte: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#14307A] disabled:opacity-50"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between">
                <span>Modification choix de cours (Note 2)</span>
                <input
                  type="checkbox"
                  disabled={!canManageCalendar}
                  checked={p.modificationChoixOuverte}
                  onChange={(e) =>
                    togglePeriodFlags(p.id, {
                      modificationChoixOuverte: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#14307A] disabled:opacity-50"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between">
                <span>Notes publiées aux étudiants</span>
                <input
                  type="checkbox"
                  disabled={!canManageCalendar}
                  checked={p.notesPubliees}
                  onChange={(e) =>
                    togglePeriodFlags(p.id, {
                      notesPubliees: e.target.checked,
                    })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#14307A] disabled:opacity-50"
                />
              </label>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
 * MODULE 11 : EMPLOIS DU TEMPS ET SALLES
 * ==========================================================================*/
export const TimetableModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    addTimetableEntry,
    getModuleMeta,
    terms,
  } = useGP7();
  const timetableMeta = getModuleMeta('timetable');
  const [selectedDay, setSelectedDay] = useState<string>('TOUS');
  const [modalOpen, setModalOpen] = useState(false);

  const canManageTimetable =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    activeRole === 'SECRETARIAT';

  const firstEntityId: EntityCode =
    Object.keys(db.entityConfigs)[0] || 'FAMV';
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
  const [jour, setJour] = useState<'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi' | 'Samedi'>('Lundi');
  const [heureDebut, setHeureDebut] = useState('08:00');
  const [heureFin, setHeureFin] = useState('10:00');
  const [salle, setSalle] = useState(
    `Salle ${entCourses[0]?.entityId || defaultEntity}-101`
  );
  const [timetableError, setTimetableError] = useState('');

  useEffect(() => {
    const first = entCourses[0];
    setCourseId(first?.id || '');
    setSalle(`Salle ${first?.entityId || defaultEntity}-101`);
  }, [activeScope, defaultEntity, entCourses]);

  const entries = useMemo(() => {
    let base = db.timetables;
    if (activeRole === 'PROFESSEUR') {
      const profCourseIds = getProfessorCourseIds(db.courses, currentUser);
      base = base.filter((t) => profCourseIds.has(t.courseId));
    } else if (activeRole === 'ETUDIANT') {
      const me = resolveStudentForUser(db.students, currentUser);
      if (!me) {
        base = [];
      } else {
        const enrolledCourseIds = new Set<string>();
        db.enrollments
          .filter((e) => e.studentId === me.id)
          .forEach((e) => {
            e.coursObligatoiresIds.forEach((id) => enrolledCourseIds.add(id));
            e.coursOptionnelsIds.forEach((id) => enrolledCourseIds.add(id));
          });
        base = base.filter(
          (t) =>
            t.entityId === me.entityId &&
            (enrolledCourseIds.size > 0
              ? enrolledCourseIds.has(t.courseId)
              : t.programId === me.programId)
        );
      }
    } else if (activeScope !== 'DREG') {
      base = base.filter((t) => t.entityId === activeScope);
    }
    return base.filter(
      (t) => selectedDay === 'TOUS' || t.jour === selectedDay
    );
  }, [
    db.timetables,
    db.courses,
    db.students,
    db.enrollments,
    activeScope,
    activeRole,
    currentUser,
    selectedDay,
  ]);

  const jours = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

  return (
    <div className="space-y-5">
      <PageHeader
        title={timetableMeta.titre}
        description={timetableMeta.description}
        actions={
          canManageTimetable ? (
            <button
              type="button"
              onClick={() => {
                const first = entCourses[0];
                setCourseId(first?.id || '');
                setSalle(`Salle ${first?.entityId || defaultEntity}-101`);
                setTimetableError('');
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Clock className="h-3.5 w-3.5" />
              Ajouter une séance
            </button>
          ) : undefined
        }
      />

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedDay('TOUS')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
            selectedDay === 'TOUS'
              ? 'bg-[#14307A] text-white'
              : 'border border-[#E3E8EF] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          Toute la semaine
        </button>
        {jours.map((j) => (
          <button
            key={j}
            type="button"
            onClick={() => setSelectedDay(j)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              selectedDay === j
                ? 'bg-[#14307A] text-white'
                : 'border border-[#E3E8EF] bg-white text-[#475569] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {j}
          </button>
        ))}
      </div>

      {entries.length === 0 ? (
        <EmptyState
          title={terms.timetableEmptyTitle}
          description={terms.timetableEmptyDescription}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {entries.map((e) => {
            const crs = db.courses.find((c) => c.id === e.courseId);
            const prof = db.professors.find((p) => p.id === crs?.professeurId);
            return (
              <div
                key={e.id}
                className="rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-[#11192C]"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#14307A] dark:text-blue-400">
                    {e.jour} · {e.heureDebut}–{e.heureFin}
                  </span>
                  <span className="font-mono-tabular text-[#64748B] dark:text-slate-400">
                    {e.salle} ({e.capacite} pl.)
                  </span>
                </div>
                <div className="mt-2 font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  {crs?.code} — {crs?.titre}
                </div>
                <div className="mt-1 text-xs text-[#475569] dark:text-slate-400">
                  {e.entityId} · {prof ? `Prof. ${prof.prenom} ${prof.nom}` : ''}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Planifier une séance hebdomadaire"
        footer={
          <button
            type="button"
            onClick={() => {
              const crs = db.courses.find((c) => c.id === courseId);
              if (!crs) {
                setTimetableError('Veuillez sélectionner un cours.');
                return;
              }
              if (!isValidTimeHHMM(heureDebut) || !isValidTimeHHMM(heureFin)) {
                setTimetableError('Format d’heure invalide (utilisez HH:MM, ex. 08:00).');
                return;
              }
              if (heureDebut >= heureFin) {
                setTimetableError('L’heure de fin doit être postérieure à l’heure de début.');
                return;
              }
              if (!salle.trim()) {
                setTimetableError('Veuillez indiquer une salle.');
                return;
              }
              addTimetableEntry({
                entityId: crs.entityId,
                programId: crs.programId,
                courseId: crs.id,
                jour,
                heureDebut: heureDebut.trim(),
                heureFin: heureFin.trim(),
                salle: salle.trim(),
                capacite: 60,
              });
              setModalOpen(false);
              setTimetableError('');
            }}
            className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white"
          >
            Enregistrer la séance
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          {timetableError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {timetableError}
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
                if (nextCourse && salle.startsWith('Salle ')) {
                  setSalle(`Salle ${nextCourse.entityId}-101`);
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
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block font-semibold">Jour</label>
              <select
                value={jour}
                onChange={(e) => setJour(e.target.value as typeof jour)}
                className="w-full rounded-lg border border-[#E3E8EF] px-2 py-2 dark:border-slate-700 dark:bg-slate-900"
              >
                {jours.map((j) => (
                  <option key={j} value={j}>{j}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold">Début</label>
              <input
                value={heureDebut}
                onChange={(e) => setHeureDebut(e.target.value)}
                className="w-full rounded-lg border border-[#E3E8EF] px-2 py-2 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold">Fin</label>
              <input
                value={heureFin}
                onChange={(e) => setHeureFin(e.target.value)}
                className="w-full rounded-lg border border-[#E3E8EF] px-2 py-2 dark:border-slate-700 dark:bg-slate-900"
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
 * MODULE 12 : AFFECTATION DES PROFESSEURS
 * ==========================================================================*/
export const ProfessorsModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    assignProfessorToCourse,
    getModuleMeta,
  } = useGP7();
  const professorsMeta = getModuleMeta('professors');
  const [assignCourseId, setAssignCourseId] = useState<string>('');
  const [assignProfId, setAssignProfId] = useState<string>('');

  const canAssignProfessors =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    activeRole === 'SECRETARIAT';

  const professors = db.professors.filter(
    (p) => activeScope === 'DREG' || p.entityId === activeScope
  );
  const courses = db.courses.filter(
    (c) => activeScope === 'DREG' || c.entityId === activeScope
  );

  useEffect(() => {
    setAssignCourseId(courses[0]?.id || '');
    setAssignProfId(professors[0]?.id || '');
  }, [activeScope]);

  const effectiveCourseId = courses.some((c) => c.id === assignCourseId)
    ? assignCourseId
    : courses[0]?.id || '';
  const effectiveProfId = professors.some((p) => p.id === assignProfId)
    ? assignProfId
    : professors[0]?.id || '';

  return (
    <div className="space-y-6">
      <PageHeader
        title={professorsMeta.titre}
        description={professorsMeta.description}
      />

      {/* Affectation rapide */}
      {canAssignProfessors && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:flex-row sm:items-end dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200">Unité d’enseignement</label>
            <select
              value={effectiveCourseId}
              onChange={(e) => setAssignCourseId(e.target.value)}
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.entityId} · {c.code} — {c.titre}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200">Professeur affecté</label>
            <select
              value={effectiveProfId}
              onChange={(e) => setAssignProfId(e.target.value)}
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {professors.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.prenom} {p.nom} ({p.grade})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={!effectiveCourseId || !effectiveProfId}
            onClick={() => {
              if (!effectiveCourseId || !effectiveProfId) return;
              assignProfessorToCourse(effectiveCourseId, effectiveProfId);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-45"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Affecter au cours
          </button>
        </div>
      )}

      {professors.length === 0 ? (
        <EmptyState
          title="Aucun professeur dans ce périmètre"
          description="Changez d'entité active pour consulter le corps professoral."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {professors.map((p) => {
            const assigned = db.courses.filter((c) => c.professeurId === p.id);
            const totalHeures = assigned.reduce((s, c) => s + c.heuresTotal, 0);
            return (
              <div
                key={p.id}
                className="rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-[#11192C]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E8EEFB] text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                      <GraduationCap className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#0F172A] dark:text-white">
                        {p.prenom} {p.nom}
                      </div>
                      <div className="text-xs text-[#64748B] dark:text-slate-400">
                        {p.grade} · {p.entityId}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold text-[#14307A] dark:text-blue-400">
                    {totalHeures} h
                  </span>
                </div>
                <div className="mt-3 text-xs text-[#475569] dark:text-slate-300">
                  Spécialité : {p.specialite} · {p.statut}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {assigned.map((c) => (
                    <span
                      key={c.id}
                      className="font-mono-tabular rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-[#0F172A] dark:bg-slate-800 dark:text-slate-200"
                    >
                      {c.code}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
