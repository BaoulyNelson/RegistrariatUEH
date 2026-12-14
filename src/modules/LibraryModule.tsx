// Module Bibliothèque & Ressources Pédagogiques (GP7 Web - UEH)
import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  BookMarked,
  CheckCircle2,
  Plus,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import { EntityCode, LibraryResource } from '../types/academic';
import {
  EmptyState,
  KpiCard,
  Modal,
  PageHeader,
  StatusBadge,
} from '../components/ui/CommonUI';
import { resolveStudentForUser } from '../services/validationHelper';

const RESOURCE_TYPE_LABELS: Record<LibraryResource['type'], string> = {
  LIVRE: 'Ouvrage imprimé',
  SUPPORT_COURS: 'Support de cours',
  MEMOIRE: 'Mémoire / Thèse',
  ARTICLE_REF: 'Article de référence',
};

export const LibraryModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    getModuleMeta,
    addLibraryResource,
    borrowLibraryResource,
    returnBookLoan,
  } = useGP7();

  const meta = getModuleMeta('library');
  const isStudent = activeRole === 'ETUDIANT';
  const isAuditor = activeRole === 'AUDITEUR';
  const canManageCatalog =
    !isStudent &&
    !isAuditor &&
    ['ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN', 'SECRETARIAT', 'PROFESSEUR'].includes(
      activeRole
    );
  const canManageLoans =
    !isStudent &&
    !isAuditor &&
    ['ADMIN', 'REGISTRAIRE_CENTRAL', 'DOYEN', 'SECRETARIAT'].includes(activeRole);

  const me = useMemo(
    () => (isStudent ? resolveStudentForUser(db.students, currentUser) : null),
    [isStudent, db.students, currentUser]
  );

  const [tab, setTab] = useState<'catalogue' | 'emprunts'>('catalogue');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'TOUS' | LibraryResource['type']>('TOUS');

  const firstEntityId: EntityCode =
    Object.keys(db.entityConfigs)[0] || 'FAMV';

  // Modale ajout ressource
  const [addOpen, setAddOpen] = useState(false);
  const [resEntity, setResEntity] = useState<EntityCode>(
    activeScope === 'DREG' ? firstEntityId : activeScope
  );
  const [resType, setResType] = useState<LibraryResource['type']>('LIVRE');
  const [resTitle, setResTitle] = useState('');
  const [resAuthor, setResAuthor] = useState('');
  const [resCode, setResCode] = useState('');
  const [resYear, setResYear] = useState('2024');
  const [resDept, setResDept] = useState('Général');
  const [resCopies, setResCopies] = useState('3');
  const [resLocation, setResLocation] = useState('Rayon A-01');
  const [resSummary, setResSummary] = useState('');

  // Modale emprunt (personnel)
  const [borrowTarget, setBorrowTarget] = useState<LibraryResource | null>(null);
  const [borrowStudentId, setBorrowStudentId] = useState('');

  const scopedResources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return db.libraryResources.filter((r) => {
      if (isStudent && me && r.entityId !== me.entityId) return false;
      if (
        !isStudent &&
        currentUser.entityId !== 'DREG' &&
        r.entityId !== currentUser.entityId
      ) {
        return false;
      }
      if (!isStudent && activeScope !== 'DREG' && r.entityId !== activeScope) {
        return false;
      }
      if (typeFilter !== 'TOUS' && r.type !== typeFilter) return false;
      if (q) {
        const hay = `${r.titre} ${r.auteur} ${r.isbnOuCode} ${r.departement} ${r.resume}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    db.libraryResources,
    isStudent,
    me,
    currentUser.entityId,
    activeScope,
    typeFilter,
    searchQuery,
  ]);

  const studentsById = useMemo(
    () => Object.fromEntries(db.students.map((s) => [s.id, s])),
    [db.students]
  );
  const resourcesById = useMemo(
    () => Object.fromEntries(db.libraryResources.map((r) => [r.id, r])),
    [db.libraryResources]
  );

  const scopedStudentsForBorrow = useMemo(() => {
    if (!borrowTarget) return [];
    return db.students.filter(
      (s) =>
        s.entityId === borrowTarget.entityId &&
        s.statut !== 'DOSSIER_FERME' &&
        s.statut !== 'ABANDON'
    );
  }, [db.students, borrowTarget]);

  const visibleLoans = useMemo(() => {
    return db.bookLoans
      .filter((l) => {
        if (isStudent) {
          return me ? l.studentId === me.id : false;
        }
        if (
          currentUser.entityId !== 'DREG' &&
          l.entityId !== currentUser.entityId
        ) {
          return false;
        }
        if (activeScope !== 'DREG' && l.entityId !== activeScope) return false;
        return true;
      })
      .sort((a, b) => b.dateEmprunt.localeCompare(a.dateEmprunt));
  }, [db.bookLoans, isStudent, me, currentUser.entityId, activeScope]);

  const stats = useMemo(() => {
    const totalTitles = scopedResources.length;
    const availableCopies = scopedResources.reduce(
      (acc, r) => acc + r.exemplairesDisponibles,
      0
    );
    const activeLoans = visibleLoans.filter((l) => l.statut !== 'RENDU').length;
    const lateLoans = visibleLoans.filter((l) => l.statut === 'EN_RETARD').length;
    return { totalTitles, availableCopies, activeLoans, lateLoans };
  }, [scopedResources, visibleLoans]);

  const openAddResource = () => {
    const defaultEnt: EntityCode =
      currentUser.entityId !== 'DREG'
        ? currentUser.entityId
        : activeScope !== 'DREG'
          ? activeScope
          : firstEntityId;
    setResEntity(defaultEnt);
    setResType('LIVRE');
    setResTitle('');
    setResAuthor('');
    setResCode('');
    setResYear('2025');
    setResDept('Sciences & Méthodologie');
    setResCopies('3');
    setResLocation('Rayon B-12');
    setResSummary('');
    setAddOpen(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addLibraryResource({
      entityId: resEntity,
      type: resType,
      titre: resTitle,
      auteur: resAuthor,
      isbnOuCode: resCode,
      annee: Number(resYear) || 2025,
      departement: resDept,
      resume: resSummary || 'Ressource ajoutée au catalogue académique GP7 Web.',
      exemplairesTotal: Math.max(1, Number(resCopies) || 1),
      emplacement: resLocation,
    });
    if (res.ok) {
      setAddOpen(false);
    }
  };

  const handleBorrowAction = (resource: LibraryResource) => {
    if (isStudent) {
      if (!me) return;
      borrowLibraryResource(resource.id, me.id);
      return;
    }
    const candidates = db.students.filter(
      (s) =>
        s.entityId === resource.entityId &&
        s.statut !== 'DOSSIER_FERME' &&
        s.statut !== 'ABANDON'
    );
    setBorrowTarget(resource);
    setBorrowStudentId(candidates[0]?.id || '');
  };

  const handleStaffBorrowSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!borrowTarget || !borrowStudentId) return;
    const res = await borrowLibraryResource(borrowTarget.id, borrowStudentId);
    if (res.ok) {
      setBorrowTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={meta.titre}
        description={meta.description}
        actions={
          canManageCatalog ? (
            <button
              type="button"
              onClick={openAddResource}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
            >
              <Plus className="h-3.5 w-3.5" />
              Ajouter une ressource
            </button>
          ) : undefined
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Titres au catalogue"
          value={stats.totalTitles}
          subtext="Ouvrages, supports et mémoires"
          icon={<BookOpen className="h-4 w-4" />}
        />
        <KpiCard
          label="Exemplaires disponibles"
          value={stats.availableCopies}
          subtext="Prêts en rayon immédiats"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <KpiCard
          label={isStudent ? 'Mes emprunts actifs' : 'Emprunts en cours'}
          value={stats.activeLoans}
          subtext="Durée réglementaire 14 jours"
          icon={<BookMarked className="h-4 w-4" />}
        />
        <KpiCard
          label="Retours en retard"
          value={stats.lateLoans}
          subtext="Relances de restitution"
          icon={<RotateCcw className="h-4 w-4" />}
        />
      </div>

      {/* Onglets */}
      <div className="flex overflow-x-auto border-b border-[#E3E8EF] dark:border-slate-800">
        <div className="flex min-w-max gap-1">
          <button
            type="button"
            onClick={() => setTab('catalogue')}
            className={`border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap ${
              tab === 'catalogue'
                ? 'border-[#14307A] text-[#14307A] dark:border-blue-400 dark:text-blue-300'
                : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-slate-400'
            }`}
          >
            Catalogue ({scopedResources.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('emprunts')}
            className={`border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap ${
              tab === 'emprunts'
                ? 'border-[#14307A] text-[#14307A] dark:border-blue-400 dark:text-blue-300'
                : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-slate-400'
            }`}
          >
            {isStudent ? `Mes emprunts (${visibleLoans.length})` : `Registre des emprunts (${visibleLoans.length})`}
          </button>
        </div>
      </div>

      {tab === 'catalogue' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#11192C]">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher par titre, auteur, ISBN ou département..."
                className="w-full rounded-lg border border-[#CBD5E1] bg-white py-2 pr-3 pl-9 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              />
            </div>
            <div className="flex items-center gap-2">
              <label
                htmlFor="lib-type-filter"
                className="text-xs font-medium text-[#475569] dark:text-slate-400"
              >
                Type :
              </label>
              <select
                id="lib-type-filter"
                value={typeFilter}
                onChange={(e) =>
                  setTypeFilter(e.target.value as 'TOUS' | LibraryResource['type'])
                }
                className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              >
                <option value="TOUS">Toutes les ressources</option>
                <option value="LIVRE">Ouvrages imprimés</option>
                <option value="SUPPORT_COURS">Supports de cours</option>
                <option value="MEMOIRE">Mémoires & Thèses</option>
                <option value="ARTICLE_REF">Articles de référence</option>
              </select>
            </div>
          </div>

          {scopedResources.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" />}
              title="Aucune ressource trouvée"
              description="Ajustez votre recherche ou changez le filtre de type documentaire."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {scopedResources.map((res) => (
                <div
                  key={res.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-[#11192C]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#14307A] uppercase dark:text-blue-400">
                      <span>
                        {res.entityId} · {RESOURCE_TYPE_LABELS[res.type]}
                      </span>
                      <span className="font-mono-tabular text-[#64748B] dark:text-slate-400">
                        {res.annee}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-sm font-bold text-[#0F172A] dark:text-white">
                      {res.titre}
                    </h3>
                    <div className="mt-1 text-xs font-medium text-[#334155] dark:text-slate-300">
                      {res.auteur}
                    </div>
                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#475569] dark:text-slate-400">
                      {res.resume}
                    </p>
                  </div>

                  <div className="mt-4 space-y-3 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
                    <div className="flex items-center justify-between text-[11px] text-[#64748B] dark:text-slate-400">
                      <span className="font-mono-tabular">{res.isbnOuCode}</span>
                      <span>{res.emplacement}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono-tabular text-xs font-semibold ${
                          res.exemplairesDisponibles > 0
                            ? 'text-[#0E9F6E] dark:text-emerald-400'
                            : 'text-[#C8102E] dark:text-rose-400'
                        }`}
                      >
                        {res.exemplairesDisponibles} / {res.exemplairesTotal} disponible(s)
                      </span>
                      {!isAuditor && (isStudent || canManageLoans) && (
                        <button
                          type="button"
                          disabled={res.exemplairesDisponibles <= 0 || (isStudent && !me)}
                          onClick={() => handleBorrowAction(res)}
                          className="rounded-lg bg-[#14307A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {isStudent ? 'Emprunter' : 'Enregistrer un prêt'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'emprunts' && (
        <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
          {visibleLoans.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<BookMarked className="h-5 w-5" />}
                title="Aucun emprunt enregistré"
                description="Les prêts d’ouvrages et retours enregistrés apparaîtront ici."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E3E8EF] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-wide text-[#475569] dark:border-slate-800 dark:bg-[#0B1222] dark:text-slate-400">
                    <th className="px-4 py-3">Ressource</th>
                    <th className="px-4 py-3">Emprunteur</th>
                    <th className="px-4 py-3">Date d’emprunt</th>
                    <th className="px-4 py-3">Retour prévu</th>
                    <th className="px-4 py-3">Statut</th>
                    {canManageLoans && <th className="px-4 py-3 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                  {visibleLoans.map((loan) => {
                    const res = resourcesById[loan.resourceId];
                    const stu = studentsById[loan.studentId];
                    return (
                      <tr key={loan.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/30">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#0F172A] dark:text-slate-100">
                            {res?.titre || loan.resourceId}
                          </div>
                          <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                            {loan.entityId} · {res?.isbnOuCode || ''}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#0F172A] dark:text-slate-200">
                            {stu ? `${stu.prenom} ${stu.nom}` : loan.studentId}
                          </div>
                          <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                            {stu?.codeEtudiant || ''}
                          </div>
                        </td>
                        <td className="font-mono-tabular px-4 py-3 text-[#334155] dark:text-slate-300">
                          {loan.dateEmprunt}
                        </td>
                        <td className="font-mono-tabular px-4 py-3 text-[#334155] dark:text-slate-300">
                          {loan.dateRetourPrevue}
                          {loan.dateRetourEffectif && (
                            <div className="text-[11px] text-[#0E9F6E] dark:text-emerald-400">
                              Rendu le {loan.dateRetourEffectif}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={loan.statut} />
                        </td>
                        {canManageLoans && (
                          <td className="px-4 py-3 text-right">
                            {loan.statut !== 'RENDU' ? (
                              <button
                                type="button"
                                onClick={() => returnBookLoan(loan.id)}
                                className="inline-flex items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-200"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Enregistrer le retour
                              </button>
                            ) : (
                              <span className="text-[11px] text-[#64748B] dark:text-slate-500">
                                Clôturé
                              </span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modale ajout ressource */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Ajouter une ressource au catalogue"
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Entité *
              </label>
              <select
                value={resEntity}
                disabled={currentUser.entityId !== 'DREG' || activeScope !== 'DREG'}
                onChange={(e) => setResEntity(e.target.value as EntityCode)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] disabled:opacity-60 dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              >
                {Object.values(db.entityConfigs).map((cfg) => (
                  <option key={cfg.id} value={cfg.id}>
                    {cfg.sigle}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Type documentaire *
              </label>
              <select
                value={resType}
                onChange={(e) => setResType(e.target.value as LibraryResource['type'])}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              >
                <option value="LIVRE">Ouvrage imprimé</option>
                <option value="SUPPORT_COURS">Support de cours</option>
                <option value="MEMOIRE">Mémoire / Thèse</option>
                <option value="ARTICLE_REF">Article de référence</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
              Titre complet *
            </label>
            <input
              type="text"
              required
              value={resTitle}
              onChange={(e) => setResTitle(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Auteur(s) *
              </label>
              <input
                type="text"
                required
                value={resAuthor}
                onChange={(e) => setResAuthor(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Code ISBN / Cote *
              </label>
              <input
                type="text"
                required
                value={resCode}
                onChange={(e) => setResCode(e.target.value)}
                placeholder="ISBN 978-... ou COTE-UEH"
                className="font-mono-tabular w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Année
              </label>
              <input
                type="number"
                value={resYear}
                onChange={(e) => setResYear(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Exemplaires
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={resCopies}
                onChange={(e) => setResCopies(e.target.value)}
                className="font-mono-tabular w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
                Emplacement
              </label>
              <input
                type="text"
                value={resLocation}
                onChange={(e) => setResLocation(e.target.value)}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
              Département / Discipline
            </label>
            <input
              type="text"
              value={resDept}
              onChange={(e) => setResDept(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
              Résumé / notice
            </label>
            <textarea
              rows={2}
              value={resSummary}
              onChange={(e) => setResSummary(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-xs font-medium text-[#334155] dark:border-slate-700 dark:text-slate-300"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
            >
              Enregistrer
            </button>
          </div>
        </form>
      </Modal>

      {/* Modale emprunt par le personnel */}
      <Modal
        open={Boolean(borrowTarget)}
        onClose={() => setBorrowTarget(null)}
        title={`Enregistrer un emprunt — ${borrowTarget?.titre || ''}`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleStaffBorrowSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#334155] dark:text-slate-300">
              Sélectionner l’étudiant ({borrowTarget?.entityId}) *
            </label>
            <select
              required
              value={borrowStudentId}
              onChange={(e) => setBorrowStudentId(e.target.value)}
              className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-[#0B1222] dark:text-slate-100"
            >
              {scopedStudentsForBorrow.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.codeEtudiant} — {s.prenom} {s.nom}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setBorrowTarget(null)}
              className="rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-xs font-medium text-[#334155] dark:border-slate-700 dark:text-slate-300"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!borrowStudentId}
              className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-50"
            >
              Confirmer le prêt (14 jours)
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
