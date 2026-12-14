// Module 3 : Dossiers étudiants (annuaire complet, détection de doublons, filtres, ouverture Dossier 360°)
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  FileSpreadsheet,
  Filter,
  UserPlus,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import { exportRowsToExcel } from '../services/excelHelper';
import {
  classifyNifIdentityGroups,
  formatHaitiNifLive,
  getProfessorCourseIds,
  getProfessorStudentIds,
  normalizeNifDigits,
  resolveStudentForUser,
} from '../services/validationHelper';
import { FR } from '../i18n/fr';
import { EntityCode, Student, StudentStatus } from '../types/academic';
import {
  EmptyState,
  Modal,
  PageHeader,
  StatusBadge,
  StudentAvatar,
} from '../components/ui/CommonUI';
import { HaitiPhoneInput } from '../components/ui/HaitiFormFields';
import { DataColumn, DataTable } from '../components/ui/DataTable';

export const StudentsModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    setSelectedStudentIdForDrawer,
    addManualStudent,
    pushToast,
    getModuleMeta,
    terms,
  } = useGP7();
  const studentsMeta = getModuleMeta('students');

  const [statusFilter, setStatusFilter] = useState<string>('TOUS');
  const [programFilter, setProgramFilter] = useState<string>('TOUS');
  const [showDuplicatesOnly, setShowDuplicatesOnly] = useState(false);

  const canCreateStudent =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    activeRole === 'SECRETARIAT';

  const firstEntityId: EntityCode =
    Object.keys(db.entityConfigs)[0] || '';
  const defaultEntity: EntityCode =
    activeScope === 'DREG' ? firstEntityId : activeScope;

  const [createOpen, setCreateOpen] = useState(false);
  const [formEntityId, setFormEntityId] = useState<EntityCode>(defaultEntity);
  const [formProgramId, setFormProgramId] = useState<string>(
    () =>
      db.programs.find((p) => p.entityId === defaultEntity)?.id ||
      db.programs[0]?.id ||
      ''
  );
  const [formNom, setFormNom] = useState('');
  const [formPrenom, setFormPrenom] = useState('');
  const [formSexe, setFormSexe] = useState<'F' | 'M'>('F');
  const [formNif, setFormNif] = useState('');
  const [formCin, setFormCin] = useState('');
  const [formDateNaissance, setFormDateNaissance] = useState('2004-05-12');
  const [formLieuNaissance, setFormLieuNaissance] = useState('Port-au-Prince');
  const [formEmail, setFormEmail] = useState('');
  const [formTelephone, setFormTelephone] = useState('+509 ');
  const [formAdresse, setFormAdresse] = useState('');
  const [formNiveau, setFormNiveau] = useState('Propédeutique');
  const [formPromotion, setFormPromotion] = useState('Promo 2025');
  const [formStatut, setFormStatut] = useState<StudentStatus>('DOSSIER_OUVERT');
  const [formSource, setFormSource] = useState('Saisie manuelle DReg');
  const [formVerified, setFormVerified] = useState(true);
  const [formPaid, setFormPaid] = useState(false);
  const [formOpenDrawer, setFormOpenDrawer] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setProgramFilter('TOUS');
    setFormEntityId(defaultEntity);
    const firstPrg = db.programs.find((p) => p.entityId === defaultEntity);
    setFormProgramId(firstPrg?.id || '');
    if (firstPrg) setFormNiveau(firstPrg.niveau);
  }, [activeScope, defaultEntity, db.programs]);

  const openCreateModal = () => {
    const ent: EntityCode = defaultEntity;
    const firstPrg = db.programs.find((p) => p.entityId === ent);
    setFormEntityId(ent);
    setFormProgramId(firstPrg?.id || '');
    setFormNiveau(firstPrg?.niveau || 'Niveau 1');
    setFormNom('');
    setFormPrenom('');
    setFormSexe('F');
    setFormNif('');
    setFormCin('');
    setFormDateNaissance('2004-05-12');
    setFormLieuNaissance('Port-au-Prince');
    setFormEmail('');
    setFormTelephone('+509 ');
    setFormAdresse('');
    setFormPromotion('Promo 2025');
    setFormStatut('DOSSIER_OUVERT');
    setFormSource('Saisie manuelle DReg');
    setFormVerified(true);
    setFormPaid(false);
    setFormError('');
    setCreateOpen(true);
  };

  const handleEntityChange = (ent: EntityCode) => {
    setFormEntityId(ent);
    const firstPrg = db.programs.find((p) => p.entityId === ent);
    setFormProgramId(firstPrg?.id || '');
    if (firstPrg) setFormNiveau(firstPrg.niveau);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addManualStudent({
      nom: formNom,
      prenom: formPrenom,
      sexe: formSexe,
      nif: formNif,
      cin: formCin,
      dateNaissance: formDateNaissance,
      lieuNaissance: formLieuNaissance,
      email: formEmail,
      telephone: formTelephone,
      adresse: formAdresse,
      entityId: formEntityId,
      programId: formProgramId,
      niveauActuel: formNiveau,
      promotion: formPromotion,
      statut: formStatut,
      fraisAcquittes: formPaid,
      verificationDossierEffectuee: formVerified,
      sourceAdmission: formSource,
    });
    if (!res.ok) {
      setFormError(res.message);
      return;
    }
    setCreateOpen(false);
    if (formOpenDrawer && res.student) {
      setSelectedStudentIdForDrawer(res.student.id);
    }
  };

  const { duplicateNifs, multiEntitySameCampaignNifs } = useMemo(
    () => classifyNifIdentityGroups(db.students),
    [db.students]
  );

  const profCourseIds = useMemo(
    () => getProfessorCourseIds(db.courses, currentUser),
    [db.courses, currentUser]
  );

  const profProgramIds = useMemo(() => {
    const ids = new Set<string>();
    db.courses.forEach((c) => {
      if (profCourseIds.has(c.id)) ids.add(c.programId);
    });
    return ids;
  }, [db.courses, profCourseIds]);

  const students = useMemo(() => {
    let base = db.students;
    if (activeRole === 'PROFESSEUR') {
      const allowedIds = getProfessorStudentIds(
        db.courses,
        db.enrollments,
        db.grades,
        currentUser
      );
      base = base.filter(
        (s) =>
          allowedIds.has(s.id) &&
          (currentUser.entityId === 'DREG' || s.entityId === currentUser.entityId)
      );
    } else if (activeScope !== 'DREG') {
      base = base.filter((s) => s.entityId === activeScope);
    }

    return base.filter((s) => {
      if (statusFilter !== 'TOUS' && s.statut !== statusFilter) return false;
      if (programFilter !== 'TOUS' && s.programId !== programFilter) return false;
      const nifKey = normalizeNifDigits(s.nif) || s.nif;
      if (showDuplicatesOnly && !duplicateNifs.has(nifKey)) return false;
      return true;
    });
  }, [
    db.students,
    db.courses,
    db.enrollments,
    db.grades,
    activeScope,
    activeRole,
    currentUser,
    statusFilter,
    programFilter,
    showDuplicatesOnly,
    duplicateNifs,
  ]);

  const programsById = useMemo(() => {
    const map: Record<string, string> = {};
    db.programs.forEach((p) => {
      map[p.id] = p.nom;
    });
    return map;
  }, [db.programs]);

  // Vue personnelle stricte pour le rôle Étudiant (Note 8 — « Mon dossier »)
  if (activeRole === 'ETUDIANT') {
    const me = resolveStudentForUser(db.students, currentUser);
    if (!me) {
      return (
        <div className="space-y-5">
          <PageHeader
            title={studentsMeta.titre}
            description={studentsMeta.description}
          />
          <EmptyState
            title="Dossier étudiant introuvable"
            description="Aucun dossier académique n’est associé à ce compte. Contactez le Bureau du Registraire."
          />
        </div>
      );
    }
    const cfg = db.entityConfigs[me.entityId];
    return (
        <div className="space-y-5">
          <PageHeader
            title={studentsMeta.titre}
            description={`${me.codeEtudiant} · ${studentsMeta.description}`}
            actions={
              <button
                type="button"
                onClick={() => setSelectedStudentIdForDrawer(me.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
              >
                <Eye className="h-3.5 w-3.5" />
                Ouvrir mon Dossier 360°
              </button>
            }
          />

          <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                <StudentAvatar
                  nom={me.nom}
                  prenom={me.prenom}
                  color={me.avatarCouleur}
                  size="lg"
                />
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold text-[#0F172A] dark:text-white">
                    {me.prenom} {me.nom}
                  </h2>
                  <div className="font-mono-tabular text-xs text-[#64748B] dark:text-slate-400">
                    {me.codeEtudiant} · {cfg?.sigle || me.entityId} ({cfg?.systeme || '—'})
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <StatusBadge status={me.statut} />
                    <StatusBadge status={me.fraisAcquittes ? 'ACQUITTE' : 'EN_ATTENTE'} />
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudentIdForDrawer(me.id)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                <Eye className="h-3.5 w-3.5" />
                Consulter parcours, notes & actes
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#E3E8EF] pt-4 text-xs sm:grid-cols-2 lg:grid-cols-3 dark:border-slate-800">
              <div>
                <span className="text-[#64748B] dark:text-slate-400">Programme</span>
                <div className="mt-0.5 font-semibold text-[#0F172A] dark:text-white">
                  {programsById[me.programId] || '—'}
                </div>
              </div>
              <div>
                <span className="text-[#64748B] dark:text-slate-400">Niveau & Promotion</span>
                <div className="mt-0.5 font-semibold text-[#0F172A] dark:text-white">
                  {me.niveauActuel} · {me.promotion}
                </div>
              </div>
              <div>
                <span className="text-[#64748B] dark:text-slate-400">NIF / CIN</span>
                <div className="font-mono-tabular mt-0.5 font-semibold text-[#0F172A] dark:text-white">
                  {me.nif} · {me.cin}
                </div>
              </div>
              <div>
                <span className="text-[#64748B] dark:text-slate-400">Courriel UEH</span>
                <div className="mt-0.5 break-all font-medium text-[#0F172A] dark:text-white">
                  {me.email}
                </div>
              </div>
              <div>
                <span className="text-[#64748B] dark:text-slate-400">Téléphone & Adresse</span>
                <div className="mt-0.5 font-medium text-[#0F172A] dark:text-white">
                  {me.telephone} · {me.adresse}
                </div>
              </div>
              <div>
                <span className="text-[#64748B] dark:text-slate-400">Vérification dossier (Note 3)</span>
                <div className="mt-0.5 font-semibold text-[#0E9F6E] dark:text-emerald-400">
                  {me.verificationDossierEffectuee ? 'Dossier vérifié' : 'En attente de vérification'}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
  }

  const columns: DataColumn<Student>[] = [
    {
      key: 'nom',
      header: 'Étudiant',
      sortValue: (s) => `${s.nom} ${s.prenom}`,
      render: (s) => (
        <div className="flex items-center gap-2.5">
          <StudentAvatar
            nom={s.nom}
            prenom={s.prenom}
            color={s.avatarCouleur}
            size="sm"
          />
          <div className="min-w-0">
            <div className="truncate font-semibold text-[#0F172A] dark:text-white">
              {s.nom} {s.prenom}
            </div>
            <div className="font-mono-tabular text-xs text-[#64748B] dark:text-slate-400">
              {s.codeEtudiant}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'identite',
      header: 'NIF / CIN',
      sortValue: (s) => s.nif,
      render: (s) => {
        const nifKey = normalizeNifDigits(s.nif) || s.nif.trim();
        return (
          <div className="font-mono-tabular text-xs">
            <div className="flex items-center gap-1">
              <span>{s.nif}</span>
              {duplicateNifs.has(nifKey) && (
                <span
                  title="Doublon NIF détecté"
                  className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#C8102E] dark:text-rose-400"
                >
                  <AlertTriangle className="h-3 w-3" /> Doublon
                </span>
              )}
              {!duplicateNifs.has(nifKey) && multiEntitySameCampaignNifs.has(nifKey) && (
                <span
                  title="Multi-immatriculation autorisée sur plusieurs entités"
                  className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#14307A] dark:text-blue-400"
                >
                  Multi-entités
                </span>
              )}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-slate-400">{s.cin}</div>
          </div>
        );
      },
    },
    {
      key: 'programme',
      header: 'Entité · Programme',
      sortValue: (s) => `${s.entityId} ${programsById[s.programId] || ''}`,
      render: (s) => (
        <div className="max-w-[220px]">
          <div className="truncate text-xs font-semibold text-[#14307A] dark:text-blue-400">
            {s.entityId} · {s.niveauActuel}
          </div>
          <div className="truncate text-xs text-[#475569] dark:text-slate-400">
            {programsById[s.programId]}
          </div>
        </div>
      ),
    },
    {
      key: 'frais',
      header: 'Scolarité',
      sortValue: (s) => (s.fraisAcquittes ? '1' : '0'),
      render: (s) =>
        s.fraisAcquittes ? (
          <span className="text-xs font-medium text-[#0E9F6E] dark:text-emerald-400">Acquittés</span>
        ) : (
          <span className="text-xs font-medium text-[#C8102E] dark:text-rose-400">En attente</span>
        ),
    },
    {
      key: 'statut',
      header: 'Statut',
      sortValue: (s) => s.statut,
      render: (s) => <StatusBadge status={s.statut} />,
    },
    {
      key: 'actions',
      header: 'Dossier',
      align: 'right',
      render: (s) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedStudentIdForDrawer(s.id);
          }}
          className="inline-flex items-center gap-1 rounded-md border border-[#E3E8EF] bg-white px-2.5 py-1 text-xs font-medium text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <Eye className="h-3.5 w-3.5" />
          360°
        </button>
      ),
    },
  ];

  const handleExport = () => {
    exportRowsToExcel(
      students.map((s) => ({
        CodeEtudiant: s.codeEtudiant,
        Nom: s.nom,
        Prenom: s.prenom,
        Sexe: s.sexe,
        NIF: s.nif,
        CIN: s.cin,
        Entite: s.entityId,
        Programme: programsById[s.programId] || '',
        Niveau: s.niveauActuel,
        Statut: FR.statutsEtudiant[s.statut],
        FraisAcquittes: s.fraisAcquittes ? 'Oui' : 'Non',
      })),
      'Annuaire_Etudiants',
      `GP7_Etudiants_${activeScope}.xlsx`
    );
    pushToast({
      titre: 'Annuaire exporté en Excel',
      message: `${students.length} dossier(s) exporté(s).`,
      type: 'SUCCES',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={studentsMeta.titre}
        description={studentsMeta.description}
        actions={
          <>
            {canCreateStudent && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B855C]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Nouvel étudiant
              </button>
            )}
            {activeRole !== 'PROFESSEUR' && (
              <button
                type="button"
                onClick={() => setShowDuplicatesOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  showDuplicatesOnly
                    ? 'border-[#C8102E] bg-red-50 text-[#C8102E] dark:bg-rose-950/50 dark:text-rose-300'
                    : 'border-[#E3E8EF] bg-white text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700'
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                Doublons NIF ({duplicateNifs.size})
              </button>
            )}
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              {terms.studentsExportLabel}
            </button>
          </>
        }
      />

      <DataTable
        data={students}
        columns={columns}
        getRowId={(s) => s.id}
        searchPlaceholder="Filtrer par code étudiant, NIF, CIN, nom ou prénom…"
        searchFilter={(s, q) =>
          s.codeEtudiant.toLowerCase().includes(q) ||
          s.nif.toLowerCase().includes(q) ||
          s.cin.toLowerCase().includes(q) ||
          `${s.nom} ${s.prenom}`.toLowerCase().includes(q) ||
          `${s.prenom} ${s.nom}`.toLowerCase().includes(q)
        }
        onRowClick={(s) => setSelectedStudentIdForDrawer(s.id)}
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-[#64748B] dark:text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="TOUS">Tous les statuts</option>
              {(Object.keys(FR.statutsEtudiant) as StudentStatus[]).map((st) => (
                <option key={st} value={st}>
                  {FR.statutsEtudiant[st]}
                </option>
              ))}
            </select>
            <select
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className="max-w-[220px] rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="TOUS">Tous les programmes</option>
              {db.programs
                .filter((p) => {
                  if (activeRole === 'PROFESSEUR') {
                    return profProgramIds.has(p.id);
                  }
                  return activeScope === 'DREG' || p.entityId === activeScope;
                })
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.entityId} · {p.nom}
                  </option>
                ))}
            </select>
          </div>
        }
      />

      {/* Modale d'ajout manuel d'un étudiant */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Ajouter un nouvel étudiant"
        subtitle="Création manuelle et immatriculation immédiate dans le registre DReg UEH"
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-5">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {formError}
            </div>
          )}

          {/* Section 1 : Identité */}
          <div className="space-y-3">
            <div className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
              1. Identité & état civil
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Prénom *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={formPrenom}
                  onChange={(e) => {
                    setFormPrenom(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="Ex. Wideline"
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Nom de famille *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={formNom}
                  onChange={(e) => {
                    setFormNom(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="Ex. JEAN-LOUIS"
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Sexe *
                </label>
                <select
                  value={formSexe}
                  onChange={(e) => setFormSexe(e.target.value as 'F' | 'M')}
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="F">Féminin (F)</option>
                  <option value="M">Masculin (M)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  NIF *
                </label>
                <input
                  type="text"
                  required
                  maxLength={13}
                  value={formNif}
                  onChange={(e) => {
                    setFormNif(formatHaitiNifLive(e.target.value, formNif));
                    if (formError) setFormError('');
                  }}
                  placeholder="004-812-339-1"
                  className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  CIN *
                </label>
                <input
                  type="text"
                  required
                  maxLength={25}
                  value={formCin}
                  onChange={(e) => {
                    setFormCin(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="01-02-99-2004-08-00142"
                  className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Date de naissance *
                </label>
                <input
                  type="date"
                  required
                  max={new Date().toISOString().slice(0, 10)}
                  value={formDateNaissance}
                  onChange={(e) => {
                    setFormDateNaissance(e.target.value);
                    if (formError) setFormError('');
                  }}
                  className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Lieu de naissance *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={formLieuNaissance}
                  onChange={(e) => {
                    setFormLieuNaissance(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="Ex. Cap-Haïtien"
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Section 2 : Coordonnées */}
          <div className="space-y-3 border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
            <div className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
              2. Coordonnées de contact
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Courriel (optionnel)
                </label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="Auto : prenom.nom@etu.ueh.edu.ht"
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Téléphone
                </label>
                <HaitiPhoneInput
                  value={formTelephone}
                  onChange={setFormTelephone}
                  inputClassName="text-xs"
                  className="text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Adresse
                </label>
                <input
                  type="text"
                  value={formAdresse}
                  onChange={(e) => setFormAdresse(e.target.value)}
                  placeholder="Delmas 33, Port-au-Prince"
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Section 3 : Affectation académique */}
          <div className="space-y-3 border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
            <div className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
              3. Affectation académique & statut initial
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Entité UEH *
                </label>
                <select
                  value={formEntityId}
                  disabled={activeScope !== 'DREG'}
                  onChange={(e) => handleEntityChange(e.target.value as EntityCode)}
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] disabled:opacity-75 focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {Object.values(db.entityConfigs).map((cfg) => (
                    <option key={cfg.id} value={cfg.id}>
                      {cfg.sigle} — {cfg.nomComplet}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Programme d’études *
                </label>
                <select
                  value={formProgramId}
                  onChange={(e) => {
                    const prg = db.programs.find((p) => p.id === e.target.value);
                    setFormProgramId(e.target.value);
                    if (prg) setFormNiveau(prg.niveau);
                  }}
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  {db.programs
                    .filter((p) => p.entityId === formEntityId)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.nom}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Niveau actuel *
                </label>
                <input
                  type="text"
                  required
                  value={formNiveau}
                  onChange={(e) => setFormNiveau(e.target.value)}
                  placeholder="Ex. Propédeutique, Niveau 1"
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Promotion / Cohorte *
                </label>
                <input
                  type="text"
                  required
                  value={formPromotion}
                  onChange={(e) => setFormPromotion(e.target.value)}
                  placeholder="Promo 2025"
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Statut du dossier
                </label>
                <select
                  value={formStatut}
                  onChange={(e) => setFormStatut(e.target.value as StudentStatus)}
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="DOSSIER_OUVERT">Dossier ouvert</option>
                  <option value="EN_COURS">En cours</option>
                  <option value="EN_ATTENTE">En attente</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#334155] dark:text-slate-300">
                  Origine d’admission
                </label>
                <select
                  value={formSource}
                  onChange={(e) => setFormSource(e.target.value)}
                  className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="Saisie manuelle DReg">Saisie manuelle DReg</option>
                  <option value="admission.ueh.edu.ht">admission.ueh.edu.ht</option>
                  <option value="Transfert / Équivalence UEH">Transfert / Équivalence UEH</option>
                  <option value="Régularisation d’archive">Régularisation d’archive</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <input
                  type="checkbox"
                  checked={formVerified}
                  onChange={(e) => setFormVerified(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
                />
                <span className="font-medium text-[#0F172A] dark:text-slate-200">
                  Dossier physique vérifié (Note 3)
                </span>
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-2.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <input
                  type="checkbox"
                  checked={formPaid}
                  onChange={(e) => setFormPaid(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
                />
                <span className="font-medium text-[#0F172A] dark:text-slate-200">
                  Frais de scolarité acquittés (Note 5)
                </span>
              </label>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-[#475569] dark:text-slate-400">
              <input
                type="checkbox"
                checked={formOpenDrawer}
                onChange={(e) => setFormOpenDrawer(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-[#14307A]"
              />
              <span>Ouvrir immédiatement le Dossier 360° après l’enregistrement</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg border border-[#E3E8EF] bg-white px-4 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Créer & immatriculer l’étudiant
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
