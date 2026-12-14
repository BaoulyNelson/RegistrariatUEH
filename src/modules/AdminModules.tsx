// Modules 21 à 26 : Administration (Utilisateurs & permissions, Constantes, Audit, Communication, Imports admission, Paramètres & Guide)
import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Copy,
  FileCheck2,
  FileSpreadsheet,
  KeyRound,
  Link2,
  Lock,
  Mail,
  Megaphone,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import { ALL_MODULES } from '../data/seedData';
import {
  downloadSampleCoursesTemplate,
  downloadSampleStudentsTemplate,
  downloadSampleTimetableTemplate,
  downloadSampleUserInvitesTemplate,
  exportRowsToExcel,
  parseCoursesExcelFile,
  ParsedCourseImportRow,
  ParsedStudentImportRow,
  ParsedTimetableImportRow,
  ParsedUserInviteRow,
  parseStudentsExcelFile,
  parseTimetableExcelFile,
  parseUserInvitesExcelFile,
  parseUserInvitesTextLines,
} from '../services/excelHelper';
import { isValidEmail, isValidPersonName } from '../services/validationHelper';
import { FR } from '../i18n/fr';
import {
  EditorialRole,
  ModuleId,
  ScopeEntity,
  UserAccount,
  UserInvitation,
  UserInvitationStatus,
  UserRole,
} from '../types/academic';
import { EmptyState, Modal, PageHeader, StatusBadge } from '../components/ui/CommonUI';
import { ConfirmDangerModal } from '../components/ui/ConfirmDangerModal';
import { EntitySettingsPanel } from '../components/settings/EntitySettingsPanel';

/* ============================================================================
 * MODULE 21 : UTILISATEURS, RÔLES ET PERMISSIONS
 * ==========================================================================*/
export const UsersModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    toggleUserActive,
    toggleUserForcePasswordChange,
    updateUserEditorialRole,
    createUser,
    updateUserRolePermissions,
    hydrateInvitationsFromApi,
    inviteUser,
    bulkInviteUsers,
    resendUserInvitation,
    revokeUserInvitation,
    openInviteActivation,
    pushToast,
    getModuleMeta,
  } = useGP7();
  const usersMeta = getModuleMeta('users');

  const firstEntityId: ScopeEntity =
    Object.keys(db.entityConfigs)[0] || 'FAMV';
  const defaultScopeEntity: ScopeEntity =
    activeScope === 'DREG' ? 'DREG' : activeScope;

  const isCentralRole = (r: UserRole) =>
    r === 'ADMIN' || r === 'REGISTRAIRE_CENTRAL' || r === 'AUDITEUR';

  const allowedInviteRoles = useMemo<UserRole[]>(() => {
    if (activeRole === 'ADMIN') {
      return Object.keys(FR.roles) as UserRole[];
    }
    if (activeRole === 'REGISTRAIRE_CENTRAL') {
      return (Object.keys(FR.roles) as UserRole[]).filter((r) => r !== 'ADMIN');
    }
    if (activeRole === 'DOYEN') {
      return ['SECRETARIAT', 'PROFESSEUR', 'ETUDIANT'];
    }
    if (activeRole === 'SECRETARIAT') {
      return ['PROFESSEUR', 'ETUDIANT'];
    }
    return [];
  }, [activeRole]);

  const canSendInvitations = allowedInviteRoles.length > 0;

  const [tab, setTab] = useState<'comptes' | 'invitations' | 'matrice'>('comptes');
  const [createOpen, setCreateOpen] = useState(false);
  const [userToSuspend, setUserToSuspend] = useState<UserAccount | null>(null);
  const [nomComplet, setNomComplet] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('SECRETARIAT');
  const [entityId, setEntityId] = useState<ScopeEntity>(defaultScopeEntity);
  const [editorialRole, setEditorialRole] = useState<EditorialRole>('LECTEUR');
  const [forceChangeFirstLogin, setForceChangeFirstLogin] = useState(true);
  const [formError, setFormError] = useState('');
  const [matrixRole, setMatrixRole] = useState<UserRole>('SECRETARIAT');

  // États pour l'invitation (individuelle ou groupée)
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteMode, setInviteMode] = useState<'individuel' | 'groupe'>('individuel');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('PROFESSEUR');
  const [inviteEntityId, setInviteEntityId] = useState<ScopeEntity>(
    activeScope === 'DREG' ? firstEntityId : activeScope
  );
  const [inviteNomComplet, setInviteNomComplet] = useState('');
  const [inviteTitrePoste, setInviteTitrePoste] = useState('');
  const [inviteDays, setInviteDays] = useState<number>(14);
  const [inviteSending, setInviteSending] = useState(false);
  const [inviteError, setInviteError] = useState('');
  const [lastCreatedLink, setLastCreatedLink] = useState<{
    email: string;
    link: string;
    token?: string;
  } | null>(null);

  // États pour l'invitation en groupe
  const [bulkDefaultRole, setBulkDefaultRole] = useState<UserRole>('PROFESSEUR');
  const [bulkDefaultEntity, setBulkDefaultEntity] = useState<ScopeEntity>(
    activeScope === 'DREG' ? firstEntityId : activeScope
  );
  const [bulkRawText, setBulkRawText] = useState('');
  const [bulkParsedRows, setBulkParsedRows] = useState<ParsedUserInviteRow[]>([]);
  const [bulkSource, setBulkSource] = useState<'texte' | 'excel'>('texte');
  const [bulkSummary, setBulkSummary] = useState<{
    sentCount: number;
    errorCount: number;
    errors: Array<{ email: string; detail: string }>;
  } | null>(null);

  // Filtres de l'onglet Invitations
  const [inviteSearch, setInviteSearch] = useState('');
  const [inviteStatusFilter, setInviteStatusFilter] = useState<'TOUTES' | UserInvitationStatus>('TOUTES');

  useEffect(() => {
    setEntityId(activeScope);
    const nonCentralTarget = activeScope === 'DREG' ? firstEntityId : activeScope;
    setInviteEntityId(nonCentralTarget);
    setBulkDefaultEntity(nonCentralTarget);
  }, [activeScope, firstEntityId]);

  useEffect(() => {
    void hydrateInvitationsFromApi();
  }, []);

  useEffect(() => {
    if (inviteOpen && inviteMode === 'groupe' && bulkSource === 'texte') {
      const entityPool = Object.keys(db.entityConfigs);
      setBulkParsedRows(
        parseUserInvitesTextLines(bulkRawText, bulkDefaultRole, bulkDefaultEntity, entityPool)
      );
    }
  }, [bulkRawText, bulkDefaultRole, bulkDefaultEntity, bulkSource, inviteOpen, inviteMode, db.entityConfigs]);

  const openCreateModal = () => {
    setFormError('');
    setNomComplet('');
    setEmail('');
    setRole('SECRETARIAT');
    setEntityId(activeScope);
    setEditorialRole('LECTEUR');
    setForceChangeFirstLogin(true);
    setCreateOpen(true);
  };

  const openInviteModal = (initialMode: 'individuel' | 'groupe' = 'individuel') => {
    const defaultRole = allowedInviteRoles.includes('PROFESSEUR')
      ? 'PROFESSEUR'
      : allowedInviteRoles[0] || 'ETUDIANT';
    const contextualEnt: ScopeEntity =
      activeScope !== 'DREG'
        ? activeScope
        : isCentralRole(defaultRole)
          ? 'DREG'
          : firstEntityId;
    setInviteMode(initialMode);
    setInviteEmail('');
    setInviteRole(defaultRole);
    setInviteEntityId(
      currentUser.entityId !== 'DREG' && activeRole !== 'ADMIN' && activeRole !== 'REGISTRAIRE_CENTRAL'
        ? currentUser.entityId
        : contextualEnt
    );
    setInviteNomComplet('');
    setInviteTitrePoste('');
    setInviteDays(14);
    setInviteError('');
    setLastCreatedLink(null);
    setBulkDefaultRole(defaultRole);
    setBulkDefaultEntity(
      currentUser.entityId !== 'DREG' && activeRole !== 'ADMIN' && activeRole !== 'REGISTRAIRE_CENTRAL'
        ? currentUser.entityId
        : activeScope === 'DREG'
          ? firstEntityId
          : activeScope
    );
    setBulkRawText('');
    setBulkParsedRows([]);
    setBulkSource('texte');
    setBulkSummary(null);
    setInviteOpen(true);
  };

  const handleCopyText = async (text: string, label = 'Lien copié') => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast({
        titre: label,
        message: 'Le lien d’activation est prêt à être collé.',
        type: 'SUCCES',
      });
    } catch {
      pushToast({
        titre: 'Copie manuelle requise',
        message: text,
        type: 'INFO',
      });
    }
  };

  const getInvitationEffectiveStatus = (inv: UserInvitation): UserInvitationStatus => {
    if (inv.status === 'EN_ATTENTE' && new Date(inv.expiresAt).getTime() <= Date.now()) {
      return 'EXPIREE';
    }
    return inv.status;
  };

  const visibleUsers = useMemo(
    () =>
      activeScope === 'DREG'
        ? db.users
        : db.users.filter((u) => u.entityId === activeScope),
    [db.users, activeScope]
  );

  const visibleInvitations = useMemo(() => {
    const q = inviteSearch.trim().toLowerCase();
    return db.invitations.filter((inv) => {
      if (activeScope !== 'DREG' && inv.entityId !== activeScope) return false;
      const eff = getInvitationEffectiveStatus(inv);
      if (inviteStatusFilter !== 'TOUTES' && eff !== inviteStatusFilter) return false;
      if (
        q &&
        !`${inv.email} ${inv.nomComplet || ''} ${FR.roles[inv.role]} ${inv.titrePoste || ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [db.invitations, activeScope, inviteSearch, inviteStatusFilter]);

  const roleModules = db.rolePermissions[matrixRole] || [];

  const toggleModulePermission = (mod: ModuleId) => {
    const next = roleModules.includes(mod)
      ? roleModules.filter((m) => m !== mod)
      : [...roleModules, mod];
    updateUserRolePermissions(matrixRole, next);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={usersMeta.titre}
        description={usersMeta.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex max-w-full flex-wrap rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setTab('comptes')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  tab === 'comptes'
                    ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#11192C] dark:text-white'
                    : 'text-[#475569] dark:text-slate-400'
                }`}
              >
                Comptes ({visibleUsers.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('invitations')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  tab === 'invitations'
                    ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#11192C] dark:text-white'
                    : 'text-[#475569] dark:text-slate-400'
                }`}
              >
                Invitations ({db.invitations.filter((i) => activeScope === 'DREG' || i.entityId === activeScope).length})
              </button>
              <button
                type="button"
                onClick={() => setTab('matrice')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                  tab === 'matrice'
                    ? 'bg-white text-[#0F172A] shadow-sm dark:bg-[#11192C] dark:text-white'
                    : 'text-[#475569] dark:text-slate-400'
                }`}
              >
                Matrice des permissions
              </button>
            </div>
            {canSendInvitations && (
              <button
                type="button"
                onClick={() => openInviteModal('individuel')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] whitespace-nowrap shrink-0"
              >
                <Mail className="h-3.5 w-3.5" />
                Inviter (individuel / groupe)
              </button>
            )}
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#11192C] dark:text-white dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Création directe
            </button>
          </div>
        }
      />

      {tab === 'comptes' ? (
        <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
          {visibleUsers.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={<UserPlus className="h-6 w-6" />}
                title="Aucun utilisateur dans ce périmètre"
                description={`Aucun compte utilisateur n’est encore rattaché à ${activeScope === 'DREG' ? 'la DReg Centrale' : activeScope}.`}
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                  <tr>
                    <th className="px-4 py-3 whitespace-nowrap">Nom & Courriel</th>
                    <th className="px-4 py-3 whitespace-nowrap">Rôle attribué</th>
                    <th className="px-4 py-3 whitespace-nowrap">Rôle éditorial</th>
                    <th className="px-4 py-3 whitespace-nowrap">Entité</th>
                    <th className="px-4 py-3 whitespace-nowrap">2FA / 1re conn.</th>
                    <th className="px-4 py-3 whitespace-nowrap">Dernier accès</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">État</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                  {visibleUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0F172A] dark:text-white">
                          {u.nomComplet}
                        </div>
                        <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                          {u.email}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-[#14307A] dark:text-blue-400 whitespace-nowrap">
                        {FR.roles[u.role]}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <select
                          aria-label={`Rôle éditorial de ${u.nomComplet}`}
                          value={u.roleEditorial || 'LECTEUR'}
                          onChange={(e) =>
                            updateUserEditorialRole(
                              u.id,
                              e.target.value as EditorialRole
                            )
                          }
                          className="rounded-md border border-[#E3E8EF] bg-white px-2 py-1 text-[11px] font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          {(['LECTEUR', 'AUTEUR', 'EDITEUR'] as EditorialRole[]).map(
                            (er) => (
                              <option key={er} value={er}>
                                {FR.rolesEditoriaux[er]}
                              </option>
                            )
                          )}
                        </select>
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#0F172A] dark:text-white whitespace-nowrap">
                        {u.entityId}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-[#334155] dark:text-slate-300">
                          {u.doubleFacteurActive ? '2FA active' : 'Standard'}
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleUserForcePasswordChange(u.id)}
                          className={`mt-0.5 text-[11px] font-semibold underline-offset-2 hover:underline ${
                            u.doitChangerMotDePasse
                              ? 'text-[#B45309] dark:text-amber-300'
                              : 'text-[#64748B] dark:text-slate-400'
                          }`}
                        >
                          {u.doitChangerMotDePasse
                            ? 'Changement MDP requis'
                            : 'MDP validé (forcer)'}
                        </button>
                      </td>
                      <td className="font-mono-tabular px-4 py-3 text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                        {u.dernierAcces}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => {
                            if (u.actif) {
                              setUserToSuspend(u);
                            } else {
                              toggleUserActive(u.id);
                            }
                          }}
                          className={`rounded-md px-2.5 py-1 font-semibold ${
                            u.actif
                              ? 'bg-emerald-50 text-[#0E9F6E] dark:bg-emerald-950/40 dark:text-emerald-400'
                              : 'bg-red-50 text-[#C8102E] dark:bg-rose-950/40 dark:text-rose-400'
                          }`}
                        >
                          {u.actif ? 'Actif' : 'Suspendu'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : tab === 'invitations' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-[#11192C]">
            <input
              type="search"
              value={inviteSearch}
              onChange={(e) => setInviteSearch(e.target.value)}
              placeholder="Rechercher par courriel, nom ou fonction…"
              className="w-full min-w-[220px] rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] sm:flex-1 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {(
                [
                  { id: 'TOUTES', label: 'Toutes' },
                  { id: 'EN_ATTENTE', label: 'En attente' },
                  { id: 'ACCEPTEE', label: 'Activées' },
                  { id: 'REVOQUEE', label: 'Révoquées' },
                  { id: 'EXPIREE', label: 'Expirées' },
                ] as Array<{ id: 'TOUTES' | UserInvitationStatus; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setInviteStatusFilter(f.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                    inviteStatusFilter === f.id
                      ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#11192C] dark:text-white'
                      : 'text-[#475569] dark:text-slate-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
            {visibleInvitations.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<Mail className="h-6 w-6" />}
                  title="Aucune invitation enregistrée"
                  description="Invitez un utilisateur seul ou importez un groupe par courriel et fonction. Chaque destinataire recevra un lien sécurisé pour créer son mot de passe quand il le souhaite."
                  action={
                    canSendInvitations ? (
                      <div className="flex flex-wrap justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openInviteModal('individuel')}
                          className="rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                        >
                          Invitation individuelle
                        </button>
                        <button
                          type="button"
                          onClick={() => openInviteModal('groupe')}
                          className="rounded-lg border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        >
                          Inviter en groupe
                        </button>
                      </div>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                    <tr>
                      <th className="px-4 py-3 whitespace-nowrap">Destinataire</th>
                      <th className="px-4 py-3 whitespace-nowrap">Fonction & Poste</th>
                      <th className="px-4 py-3 whitespace-nowrap">Entité</th>
                      <th className="px-4 py-3 whitespace-nowrap">Expiration</th>
                      <th className="px-4 py-3 whitespace-nowrap">Statut</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                    {visibleInvitations.map((inv) => {
                      const eff = getInvitationEffectiveStatus(inv);
                      return (
                        <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#0F172A] dark:text-white">
                              {inv.nomComplet || inv.email.split('@')[0]}
                            </div>
                            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                              {inv.email}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#14307A] dark:text-blue-400 whitespace-nowrap">
                              {FR.roles[inv.role]}
                            </div>
                            {inv.titrePoste && (
                              <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                                {inv.titrePoste}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 font-semibold text-[#0F172A] dark:text-white whitespace-nowrap">
                            {inv.entityId}
                          </td>
                          <td className="font-mono-tabular px-4 py-3 text-[#475569] dark:text-slate-300 whitespace-nowrap">
                            {inv.expiresAt.slice(0, 10)}
                            <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                              {inv.emailSent ? 'Courriel notifié' : 'Lien manuel'}
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <StatusBadge status={eff} />
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {inv.activationLink && eff === 'EN_ATTENTE' && (
                                <button
                                  type="button"
                                  onClick={() => void handleCopyText(inv.activationLink!)}
                                  title="Copier le lien d’activation"
                                  className="inline-flex items-center gap-1 rounded-md border border-[#E3E8EF] bg-white px-2 py-1 text-[11px] font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap shrink-0"
                                >
                                  <Copy className="h-3 w-3" />
                                  Copier lien
                                </button>
                              )}
                              {inv.previewToken && eff === 'EN_ATTENTE' && (
                                <button
                                  type="button"
                                  onClick={() => openInviteActivation(inv.previewToken!)}
                                  title="Simuler l’ouverture du lien reçu par courriel"
                                  className="inline-flex items-center gap-1 rounded-md bg-[#E8EEFB] px-2 py-1 text-[11px] font-semibold text-[#14307A] hover:bg-[#dce6f9] dark:bg-blue-950/60 dark:text-blue-300 whitespace-nowrap shrink-0"
                                >
                                  <Link2 className="h-3 w-3" />
                                  Ouvrir lien
                                </button>
                              )}
                              {eff !== 'ACCEPTEE' && canSendInvitations && (
                                <button
                                  type="button"
                                  onClick={() => void resendUserInvitation(inv.id)}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#E3E8EF] bg-white px-2 py-1 text-[11px] font-semibold text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400 whitespace-nowrap shrink-0"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Renvoyer
                                </button>
                              )}
                              {eff === 'EN_ATTENTE' && canSendInvitations && (
                                <button
                                  type="button"
                                  onClick={() => void revokeUserInvitation(inv.id)}
                                  className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-semibold text-[#C8102E] hover:bg-red-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300 whitespace-nowrap shrink-0"
                                >
                                  <XCircle className="h-3 w-3" />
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
        </div>
      ) : (
        <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                Droits d’accès par rôle aux modules GP7 Web
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Les modifications s’appliquent instantanément au menu et aux écrans.
              </p>
            </div>
            <select
              value={matrixRole}
              onChange={(e) => setMatrixRole(e.target.value as UserRole)}
              className="rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {(Object.keys(FR.roles) as UserRole[]).map((r) => (
                <option key={r} value={r}>
                  {FR.roles[r]}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ALL_MODULES.map((mod) => {
              const checked = roleModules.includes(mod);
              const roleMeta = getModuleMeta(mod, matrixRole);
              return (
                <label
                  key={mod}
                  title={`${roleMeta.titre} — ${roleMeta.description}`}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E3E8EF] p-3 text-xs hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40"
                >
                  <span className="font-medium text-[#0F172A] dark:text-white">
                    {roleMeta.navLabel}
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleModulePermission(mod)}
                    className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
                  />
                </label>
              );
            })}
          </div>
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => {
          setCreateOpen(false);
          setFormError('');
        }}
        title="Créer un compte utilisateur GP7 Web"
        footer={
          <button
            type="button"
            onClick={() => {
              const trimmedName = nomComplet.trim();
              const trimmedEmail = email.trim().toLowerCase();
              if (!isValidPersonName(trimmedName, true)) {
                setFormError(
                  'Nom complet invalide : utilisez entre 2 et 80 caractères alphabétiques sans chiffres.'
                );
                return;
              }
              if (!isValidEmail(trimmedEmail)) {
                setFormError('Veuillez saisir un courriel institutionnel valide.');
                return;
              }
              if (
                db.users.some(
                  (u) => u.email.trim().toLowerCase() === trimmedEmail
                )
              ) {
                setFormError('Un compte utilisateur existe déjà avec ce courriel.');
                return;
              }
              setFormError('');
              createUser({
                nomComplet: trimmedName,
                email: trimmedEmail,
                role,
                entityId,
                actif: true,
                doubleFacteurActive: true,
                roleEditorial: editorialRole,
                doitChangerMotDePasse: forceChangeFirstLogin,
              });
              setCreateOpen(false);
              setNomComplet('');
              setEmail('');
              setEditorialRole('LECTEUR');
              setForceChangeFirstLogin(true);
            }}
            className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white"
          >
            Créer le compte
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {formError}
            </div>
          )}
          <div>
            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
              Nom complet
            </label>
            <input
              maxLength={80}
              value={nomComplet}
              onChange={(e) => {
                setNomComplet(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Ex. Mme Guerline Joseph"
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
              Courriel institutionnel UEH
            </label>
            <input
              type="email"
              maxLength={120}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="nom@ueh.edu.ht"
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                Rôle
              </label>
              <select
                value={role}
                onChange={(e) => {
                  const nextRole = e.target.value as UserRole;
                  setRole(nextRole);
                  if (activeScope === 'DREG') {
                    if (isCentralRole(nextRole)) {
                      setEntityId('DREG');
                    } else if (entityId === 'DREG') {
                      setEntityId(firstEntityId);
                    }
                  }
                }}
                className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {(Object.keys(FR.roles) as UserRole[]).map((r) => (
                  <option key={r} value={r}>{FR.roles[r]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                Périmètre entité
              </label>
              <select
                value={entityId}
                onChange={(e) => setEntityId(e.target.value as ScopeEntity)}
                className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="DREG">DReg Centrale</option>
                {Object.values(db.entityConfigs).map((cfg) => (
                  <option key={cfg.id} value={cfg.id}>
                    {cfg.sigle} — {cfg.nomComplet}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                Rôle éditorial (Publications)
              </label>
              <select
                value={editorialRole}
                onChange={(e) => setEditorialRole(e.target.value as EditorialRole)}
                className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                {(['LECTEUR', 'AUTEUR', 'EDITEUR'] as EditorialRole[]).map((er) => (
                  <option key={er} value={er}>
                    {FR.rolesEditoriaux[er]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end pb-1">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#334155] dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={forceChangeFirstLogin}
                  onChange={(e) => setForceChangeFirstLogin(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
                />
                <span>Changement MDP à la 1re connexion</span>
              </label>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDangerModal
        open={Boolean(userToSuspend)}
        onClose={() => setUserToSuspend(null)}
        onConfirm={() => {
          if (userToSuspend) toggleUserActive(userToSuspend.id);
        }}
        severity="SENSIBLE"
        title="Suspendre ce compte utilisateur ?"
        description="L’utilisateur ne pourra plus ouvrir de session ni exécuter d’actions académiques tant que le compte restera suspendu."
        targetSummary={
          userToSuspend
            ? `${userToSuspend.nomComplet} (${FR.roles[userToSuspend.role]} · ${userToSuspend.entityId})`
            : undefined
        }
        impacts={[
          'Blocage immédiat de la connexion pour cet utilisateur.',
          'Réactivation possible ultérieurement depuis l’annuaire des comptes.',
        ]}
        confirmLabel="Suspendre le compte"
      />

      {/* Modal d'invitation individuelle ou en groupe par courriel */}
      <Modal
        open={inviteOpen}
        onClose={() => {
          if (!inviteSending) setInviteOpen(false);
        }}
        title="Inviter des utilisateurs par courriel"
        maxWidthClass="max-w-3xl"
        footer={
          inviteMode === 'individuel' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-lg border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#334155] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Fermer
              </button>
              <button
                type="button"
                disabled={inviteSending}
                onClick={async () => {
                  setInviteError('');
                  const cleanMail = inviteEmail.trim().toLowerCase();
                  if (!isValidEmail(cleanMail)) {
                    setInviteError('Veuillez saisir une adresse courriel valide.');
                    return;
                  }
                  if (inviteNomComplet.trim() && !isValidPersonName(inviteNomComplet.trim(), true)) {
                    setInviteError('Nom complet invalide (lettres uniquement, 2 à 80 caractères).');
                    return;
                  }
                  setInviteSending(true);
                  try {
                    const res = await inviteUser({
                      email: cleanMail,
                      role: inviteRole,
                      entityId: inviteEntityId,
                      nomComplet: inviteNomComplet.trim(),
                      titrePoste: inviteTitrePoste.trim(),
                      expiresInDays: inviteDays,
                    });
                    if (!res.ok) {
                      setInviteError(res.message);
                      return;
                    }
                    setLastCreatedLink({
                      email: cleanMail,
                      link: res.activationLink || res.invitation?.activationLink || '',
                      token: res.invitation?.previewToken,
                    });
                    setInviteEmail('');
                    setInviteNomComplet('');
                    setInviteTitrePoste('');
                  } finally {
                    setInviteSending(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Send className="h-3.5 w-3.5" />
                {inviteSending ? 'Envoi en cours…' : 'Envoyer l’invitation'}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-lg border border-[#E3E8EF] bg-white px-3.5 py-2 text-xs font-semibold text-[#334155] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Fermer
              </button>
              <button
                type="button"
                disabled={
                  inviteSending || bulkParsedRows.filter((r) => r.valide).length === 0
                }
                onClick={async () => {
                  const validRows = bulkParsedRows.filter((r) => r.valide);
                  if (validRows.length === 0) return;
                  setInviteSending(true);
                  setBulkSummary(null);
                  try {
                    const res = await bulkInviteUsers(
                      validRows.map((r) => ({
                        email: r.email,
                        role: r.role,
                        entityId: r.entityId,
                        nomComplet: r.nomComplet,
                        titrePoste: r.titrePoste,
                        expiresInDays: inviteDays,
                      }))
                    );
                    setBulkSummary({
                      sentCount: res.sentCount,
                      errorCount: res.errorCount,
                      errors: res.errors,
                    });
                    if (res.sentCount > 0) {
                      setBulkRawText('');
                      if (bulkSource === 'excel') setBulkParsedRows([]);
                    }
                  } finally {
                    setInviteSending(false);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <Users className="h-3.5 w-3.5" />
                {inviteSending
                  ? 'Envoi groupé…'
                  : `Envoyer les invitations valides (${bulkParsedRows.filter((r) => r.valide).length})`}
              </button>
            </div>
          )
        }
      >
        <div className="space-y-4 text-xs">
          <div className="flex items-center justify-between gap-3 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
            <div className="inline-flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setInviteMode('individuel');
                  setInviteError('');
                }}
                className={`rounded-md px-3 py-1.5 font-semibold whitespace-nowrap shrink-0 ${
                  inviteMode === 'individuel'
                    ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#11192C] dark:text-white'
                    : 'text-[#475569] dark:text-slate-400'
                }`}
              >
                Invitation individuelle
              </button>
              <button
                type="button"
                onClick={() => {
                  setInviteMode('groupe');
                  setInviteError('');
                }}
                className={`rounded-md px-3 py-1.5 font-semibold whitespace-nowrap shrink-0 ${
                  inviteMode === 'groupe'
                    ? 'bg-white text-[#0F172A] shadow-xs dark:bg-[#11192C] dark:text-white'
                    : 'text-[#475569] dark:text-slate-400'
                }`}
              >
                Invitation en groupe
              </button>
            </div>
            <span className="text-[11px] text-[#64748B] dark:text-slate-400">
              Chaque destinataire crée son mot de passe via le lien reçu par courriel.
            </span>
          </div>

          {inviteMode === 'individuel' ? (
            <div className="space-y-3">
              {inviteError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                  {inviteError}
                </div>
              )}

              {lastCreatedLink && (
                <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <div className="font-bold">
                    Invitation envoyée à {lastCreatedLink.email}
                  </div>
                  {lastCreatedLink.link && (
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="max-w-full flex-1 truncate rounded bg-white/80 px-2 py-1 font-mono text-[11px] text-[#0F172A] dark:bg-slate-900 dark:text-slate-200">
                        {lastCreatedLink.link}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopyText(lastCreatedLink.link)}
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300 whitespace-nowrap shrink-0"
                      >
                        <Copy className="h-3 w-3" />
                        Copier
                      </button>
                      {lastCreatedLink.token && (
                        <button
                          type="button"
                          onClick={() => {
                            setInviteOpen(false);
                            openInviteActivation(lastCreatedLink.token!);
                          }}
                          className="inline-flex items-center gap-1 rounded-md bg-[#14307A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0F2561] whitespace-nowrap shrink-0"
                        >
                          <Link2 className="h-3 w-3" />
                          Tester ce lien
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                    Courriel du destinataire *
                  </label>
                  <input
                    type="email"
                    maxLength={120}
                    value={inviteEmail}
                    onChange={(e) => {
                      setInviteEmail(e.target.value);
                      if (inviteError) setInviteError('');
                    }}
                    placeholder="prenom.nom@ueh.edu.ht"
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                    Fonction / Rôle système *
                  </label>
                  <select
                    value={inviteRole}
                    onChange={(e) => {
                      const nextRole = e.target.value as UserRole;
                      setInviteRole(nextRole);
                      if (isCentralRole(nextRole)) {
                        setInviteEntityId('DREG');
                      } else if (inviteEntityId === 'DREG') {
                        setInviteEntityId(activeScope === 'DREG' ? firstEntityId : activeScope);
                      }
                    }}
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {allowedInviteRoles.map((r) => (
                      <option key={r} value={r}>
                        {FR.roles[r]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                    Périmètre entité
                  </label>
                  <select
                    value={inviteEntityId}
                    disabled={
                      isCentralRole(inviteRole) ||
                      (activeRole !== 'ADMIN' && activeRole !== 'REGISTRAIRE_CENTRAL')
                    }
                    onChange={(e) => setInviteEntityId(e.target.value as ScopeEntity)}
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:disabled:bg-slate-800"
                  >
                    {isCentralRole(inviteRole) && <option value="DREG">DReg Centrale</option>}
                    {Object.values(db.entityConfigs).map((cfg) => (
                      <option key={cfg.id} value={cfg.id}>
                        {cfg.sigle} — {cfg.nomComplet}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                    Intitulé de fonction / poste (optionnel)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={inviteTitrePoste}
                    onChange={(e) => setInviteTitrePoste(e.target.value)}
                    placeholder="Ex. Secrétaire académique adjoint"
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                    Nom complet (optionnel)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={inviteNomComplet}
                    onChange={(e) => setInviteNomComplet(e.target.value)}
                    placeholder="L’utilisateur pourra le confirmer à l’activation"
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                    Validité du lien d’activation
                  </label>
                  <select
                    value={inviteDays}
                    onChange={(e) => setInviteDays(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value={7}>7 jours</option>
                    <option value={14}>14 jours (recommandé)</option>
                    <option value={30}>30 jours</option>
                    <option value={60}>60 jours</option>
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {bulkSummary && (
                <div className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-xs dark:border-slate-700 dark:bg-slate-900">
                  <div className="font-bold text-[#0F172A] dark:text-white">
                    Résultat de l’envoi groupé : {bulkSummary.sentCount} envoyé(s), {bulkSummary.errorCount} erreur(s)
                  </div>
                  {bulkSummary.errors.length > 0 && (
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[11px] text-[#C8102E] dark:text-rose-300">
                      {bulkSummary.errors.slice(0, 5).map((e, i) => (
                        <li key={`${e.email}-${i}`}>
                          <strong>{e.email}</strong> : {e.detail}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                    Fonction par défaut
                  </label>
                  <select
                    value={bulkDefaultRole}
                    onChange={(e) => {
                      const next = e.target.value as UserRole;
                      setBulkDefaultRole(next);
                      if (isCentralRole(next)) {
                        setBulkDefaultEntity('DREG');
                      } else if (bulkDefaultEntity === 'DREG') {
                        setBulkDefaultEntity(activeScope === 'DREG' ? firstEntityId : activeScope);
                      }
                    }}
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {allowedInviteRoles.map((r) => (
                      <option key={r} value={r}>
                        {FR.roles[r]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                    Entité par défaut
                  </label>
                  <select
                    value={bulkDefaultEntity}
                    disabled={
                      isCentralRole(bulkDefaultRole) ||
                      (activeRole !== 'ADMIN' && activeRole !== 'REGISTRAIRE_CENTRAL')
                    }
                    onChange={(e) => setBulkDefaultEntity(e.target.value as ScopeEntity)}
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:disabled:bg-slate-800"
                  >
                    {isCentralRole(bulkDefaultRole) && <option value="DREG">DReg Centrale</option>}
                    {Object.values(db.entityConfigs).map((cfg) => (
                      <option key={cfg.id} value={cfg.id}>
                        {cfg.sigle} — {cfg.nomComplet}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                    Validité du lien
                  </label>
                  <select
                    value={inviteDays}
                    onChange={(e) => setInviteDays(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value={7}>7 jours</option>
                    <option value={14}>14 jours</option>
                    <option value={30}>30 jours</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-2.5 dark:border-slate-700 dark:bg-slate-900/70">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkSource('texte')}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      bulkSource === 'texte'
                        ? 'bg-white text-[#14307A] shadow-xs dark:bg-slate-800 dark:text-blue-300'
                        : 'text-[#475569] dark:text-slate-400'
                    }`}
                  >
                    Saisie / collage multiple
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkSource('excel')}
                    className={`rounded-md px-2.5 py-1 font-semibold ${
                      bulkSource === 'excel'
                        ? 'bg-white text-[#14307A] shadow-xs dark:bg-slate-800 dark:text-blue-300'
                        : 'text-[#475569] dark:text-slate-400'
                    }`}
                  >
                    Fichier Excel (.xlsx)
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => downloadSampleUserInvitesTemplate(bulkDefaultEntity)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E3E8EF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-300"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  Télécharger modèle .xlsx
                </button>
              </div>

              {bulkSource === 'texte' ? (
                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                    Liste (1 personne par ligne : <code className="font-mono">email</code> ou <code className="font-mono">email; fonction; nom complet; entité</code>)
                  </label>
                  <textarea
                    rows={5}
                    value={bulkRawText}
                    onChange={(e) => setBulkRawText(e.target.value)}
                    placeholder={`prof.jean@ueh.edu.ht; PROFESSEUR; Prof. Jean Louis; ${bulkDefaultEntity}\nsec.marie@ueh.edu.ht; SECRETARIAT; Mme Marie Pierre; ${bulkDefaultEntity}\netudiant.paul@etu.ueh.edu.ht`}
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white p-3 font-mono text-[11px] text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-center hover:border-[#14307A] dark:border-slate-700 dark:bg-slate-900/50">
                  <Upload className="h-5 w-5 text-[#14307A] dark:text-blue-400" />
                  <span className="font-semibold text-[#0F172A] dark:text-white">
                    Importer un fichier Excel (.xlsx / .csv) d’invitations
                  </span>
                  <span className="text-[11px] text-[#64748B] dark:text-slate-400">
                    Colonnes reconnues : Email, Fonction, NomComplet, TitrePoste, Entite
                  </span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const rows = await parseUserInvitesExcelFile(
                        file,
                        bulkDefaultRole,
                        bulkDefaultEntity,
                        Object.keys(db.entityConfigs)
                      );
                      setBulkParsedRows(rows);
                    }}
                  />
                </label>
              )}

              {bulkParsedRows.length > 0 && (
                <div className="max-h-52 overflow-auto rounded-lg border border-[#E3E8EF] dark:border-slate-700">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                      <tr>
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2">Courriel</th>
                        <th className="px-3 py-2">Fonction</th>
                        <th className="px-3 py-2">Entité</th>
                        <th className="px-3 py-2">Validation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                      {bulkParsedRows.map((row) => (
                        <tr key={`${row.ligne}-${row.email}`}>
                          <td className="font-mono-tabular px-3 py-1.5 text-[#64748B]">{row.ligne}</td>
                          <td className="px-3 py-1.5 font-medium text-[#0F172A] dark:text-white">
                            {row.email || '—'}
                          </td>
                          <td className="px-3 py-1.5 text-[#14307A] dark:text-blue-300">
                            {FR.roles[row.role]}
                          </td>
                          <td className="px-3 py-1.5">{row.entityId}</td>
                          <td className="px-3 py-1.5">
                            {row.valide ? (
                              <span className="font-semibold text-[#0E9F6E]">Prêt</span>
                            ) : (
                              <span className="font-semibold text-[#C8102E]">{row.erreur}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
};

/* ============================================================================
 * MODULE 22 : PARAMÉTRAGE DES ENTITÉS ET RÈGLEMENTS (ONGLETS)
 * ==========================================================================*/
export const ConstantsModule: React.FC = () => {
  const { getModuleMeta } = useGP7();
  const constantsMeta = getModuleMeta('constants');
  return (
    <div className="space-y-6">
      <PageHeader
        title={constantsMeta.titre}
        description={constantsMeta.description}
      />
      <EntitySettingsPanel />
    </div>
  );
};

/* ============================================================================
 * MODULE 23 : JOURNAL D'AUDIT ET TRAÇABILITÉ
 * ==========================================================================*/
export const AuditModule: React.FC = () => {
  const { db, activeScope, getModuleMeta } = useGP7();
  const auditMeta = getModuleMeta('audit');
  const [levelFilter, setLevelFilter] = useState<string>('TOUS');
  const [search, setSearch] = useState('');

  const logs = useMemo(() => {
    return db.auditLogs.filter((l) => {
      if (
        activeScope !== 'DREG' &&
        l.entityId !== 'DREG' &&
        l.entityId !== activeScope
      ) {
        return false;
      }
      if (levelFilter !== 'TOUS' && l.niveau !== levelFilter) return false;
      if (
        search.trim() &&
        !`${l.utilisateur} ${l.action} ${l.cible}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [db.auditLogs, activeScope, levelFilter, search]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={auditMeta.titre}
        description={auditMeta.description}
        actions={
          <button
            type="button"
            onClick={() =>
              exportRowsToExcel(
                logs.map((l) => ({
                  Horodatage: l.horodatage,
                  Utilisateur: l.utilisateur,
                  Role: FR.roles[l.role],
                  Entite: l.entityId,
                  Action: l.action,
                  Cible: l.cible,
                  Avant: l.avant || '',
                  Apres: l.apres || '',
                  Niveau: l.niveau,
                })),
                'Journal_Audit',
                'GP7_Journal_Audit.xlsx'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Exporter les traces
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-[#11192C]">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filtrer par utilisateur, action ou code cible…"
          className="w-full min-w-[200px] rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] sm:flex-1 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs text-[#0F172A] sm:w-auto dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        >
          <option value="TOUS">Tous les niveaux</option>
          <option value="INFO">Information</option>
          <option value="SENSIBLE">Action sensible</option>
          <option value="CRITIQUE">Action critique</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
        {logs.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={<ShieldAlert className="h-6 w-6" />}
              title="Aucune trace correspondante"
              description="Aucun événement d’audit ne correspond aux critères sélectionnés."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Horodatage</th>
                  <th className="px-4 py-3 whitespace-nowrap">Acteur</th>
                  <th className="px-4 py-3 whitespace-nowrap">Action</th>
                  <th className="px-4 py-3 whitespace-nowrap">Cible</th>
                  <th className="px-4 py-3 whitespace-nowrap">Avant → Après</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Criticité</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="font-mono-tabular px-4 py-3 text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                      {l.horodatage}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#0F172A] dark:text-white">
                        {l.utilisateur}
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                        {FR.roles[l.role]} · {l.entityId}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-[#0F172A] dark:text-white">
                      {l.action}
                    </td>
                    <td className="font-mono-tabular px-4 py-3 text-[#334155] dark:text-slate-300 whitespace-nowrap">
                      {l.cible}
                    </td>
                    <td className="px-4 py-3 text-[#475569] dark:text-slate-300">
                      {l.avant ? `${l.avant} → ` : ''}
                      {l.apres || '—'}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          l.niveau === 'CRITIQUE'
                            ? 'text-[#C8102E] dark:text-rose-400'
                            : l.niveau === 'SENSIBLE'
                              ? 'text-[#D97706] dark:text-amber-400'
                              : 'text-[#0E9F6E] dark:text-emerald-400'
                        }`}
                      >
                        {l.niveau}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * MODULE 24 : COMMUNICATION
 * ==========================================================================*/
export const CommunicationModule: React.FC = () => {
  const { db, activeScope, activeRole, currentUser, addAnnouncement, getModuleMeta } = useGP7();
  const commMeta = getModuleMeta('communication');
  const [modalOpen, setModalOpen] = useState(false);
  const [targetEntity, setTargetEntity] = useState<ScopeEntity>(activeScope);
  const [titre, setTitre] = useState('');
  const [contenu, setContenu] = useState('');
  const [destinataires, setDestinataires] = useState<'TOUS' | 'ETUDIANTS' | 'PROFESSEURS'>('TOUS');
  const [commError, setCommError] = useState('');

  useEffect(() => {
    setTargetEntity(activeScope);
  }, [activeScope]);

  const items = db.announcements.filter(
    (a) =>
      activeScope === 'DREG' ||
      a.entityId === 'DREG' ||
      a.entityId === activeScope
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title={commMeta.titre}
        description={commMeta.description}
        actions={
          activeRole !== 'ETUDIANT' && activeRole !== 'AUDITEUR' ? (
            <button
              type="button"
              onClick={() => {
                setCommError('');
                setTargetEntity(activeScope);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Megaphone className="h-3.5 w-3.5" />
              Publier une annonce
            </button>
          ) : undefined
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-6 w-6" />}
          title="Aucune annonce publiée"
          description="Aucun communiqué officiel n’est encore diffusé pour ce périmètre."
        />
      ) : (
        <div className="space-y-3">
          {items.map((a) => (
            <article
              key={a.id}
              className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-slate-400">
                <span>
                  <strong className="text-[#14307A] dark:text-blue-400">{a.entityId}</strong> · Destinataires : {a.destinataires} · Publié le {a.datePublication}
                </span>
                <span
                  className={`font-semibold ${
                    a.priorite === 'URGENTE'
                      ? 'text-[#C8102E] dark:text-rose-400'
                      : a.priorite === 'IMPORTANTE'
                        ? 'text-[#D97706] dark:text-amber-400'
                        : 'text-[#0E9F6E] dark:text-emerald-400'
                  }`}
                >
                  Priorité {a.priorite.toLowerCase()}
                </span>
              </div>
              <h2 className="mt-1.5 font-display text-base font-bold text-[#0F172A] dark:text-white">
                {a.titre}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                {a.contenu}
              </p>
              <div className="mt-2 text-xs text-[#64748B] dark:text-slate-400">
                Auteur : {a.auteur}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setCommError('');
        }}
        title="Diffuser une annonce officielle"
        footer={
          <button
            type="button"
            onClick={() => {
              const trimmedTitle = titre.trim();
              const trimmedContent = contenu.trim();
              if (trimmedTitle.length < 3) {
                setCommError('L’objet de l’annonce doit comporter au moins 3 caractères.');
                return;
              }
              if (trimmedContent.length < 10) {
                setCommError('Le message officiel doit comporter au moins 10 caractères.');
                return;
              }
              setCommError('');
              addAnnouncement({
                titre: trimmedTitle,
                contenu: trimmedContent,
                entityId: targetEntity,
                destinataires,
                auteur: currentUser.nomComplet,
                priorite: 'IMPORTANTE',
              });
              setModalOpen(false);
              setTitre('');
              setContenu('');
            }}
            className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
          >
            Diffuser maintenant
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          {commError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {commError}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                Entité destinataire
              </label>
              <select
                value={targetEntity}
                disabled={activeScope !== 'DREG'}
                onChange={(e) => setTargetEntity(e.target.value as ScopeEntity)}
                className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] disabled:opacity-75 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="DREG">DReg Centrale (Toute l’UEH)</option>
                {Object.values(db.entityConfigs).map((cfg) => (
                  <option key={cfg.id} value={cfg.id}>
                    {cfg.sigle} — {cfg.nomComplet}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
                Public cible
              </label>
              <select
                value={destinataires}
                onChange={(e) =>
                  setDestinataires(e.target.value as typeof destinataires)
                }
                className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="TOUS">Toute la communauté</option>
                <option value="ETUDIANTS">Étudiants uniquement</option>
                <option value="PROFESSEURS">Corps professoral</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
              Objet
            </label>
            <input
              maxLength={140}
              value={titre}
              onChange={(e) => {
                setTitre(e.target.value);
                if (commError) setCommError('');
              }}
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-200">
              Message
            </label>
            <textarea
              rows={4}
              maxLength={1500}
              value={contenu}
              onChange={(e) => {
                setContenu(e.target.value);
                if (commError) setCommError('');
              }}
              className="w-full rounded-lg border border-[#E3E8EF] bg-white p-3 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

/* ============================================================================
 * MODULE 25 : IMPORTS / EXPORTS ET INTÉGRATION ADMISSION.UEH.EDU.HT
 * ==========================================================================*/
export const ImportsExportsModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    importAdmissionAsStudent,
    bulkImportStudents,
    bulkImportCourses,
    bulkImportTimetables,
    pushToast,
    setSelectedStudentIdForDrawer,
    setActiveModule,
    getModuleMeta,
  } = useGP7();
  const importsMeta = getModuleMeta('imports_exports');

  const canImport = activeRole !== 'AUDITEUR';
  const [importTab, setImportTab] = useState<
    'admissions' | 'students_xlsx' | 'courses_xlsx' | 'timetable_xlsx'
  >('admissions');

  const [parsedStudents, setParsedStudents] = useState<ParsedStudentImportRow[]>([]);
  const [parsedCourses, setParsedCourses] = useState<ParsedCourseImportRow[]>([]);
  const [parsedTimetables, setParsedTimetables] = useState<ParsedTimetableImportRow[]>([]);
  const [parseBusy, setParseBusy] = useState(false);

  const admissions = db.admissions.filter(
    (a) => activeScope === 'DREG' || a.entityId === activeScope
  );

  const scopedStudents = db.students.filter(
    (s) => activeScope === 'DREG' || s.entityId === activeScope
  );

  const handleExcelUpload = async (
    file: File | undefined,
    kind: 'students' | 'courses' | 'timetable'
  ) => {
    if (!file) return;
    setParseBusy(true);
    try {
      const validEnts = Object.keys(db.entityConfigs);
      if (kind === 'students') {
        const rows = await parseStudentsExcelFile(file, validEnts);
        setParsedStudents(rows);
      } else if (kind === 'courses') {
        const rows = await parseCoursesExcelFile(file, validEnts);
        setParsedCourses(rows);
      } else {
        const rows = await parseTimetableExcelFile(file, validEnts);
        setParsedTimetables(rows);
      }
    } catch {
      pushToast({
        titre: 'Lecture Excel impossible',
        message: 'Vérifiez que le fichier est bien au format .xlsx ou .xls valide.',
        type: 'ERREUR',
      });
    } finally {
      setParseBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={importsMeta.titre}
        description={importsMeta.description}
        actions={
          <button
            type="button"
            onClick={() =>
              exportRowsToExcel(
                scopedStudents.map((s) => ({
                  Code: s.codeEtudiant,
                  Nom: s.nom,
                  Prenom: s.prenom,
                  NIF: s.nif,
                  CIN: s.cin,
                  Entite: s.entityId,
                  Statut: FR.statutsEtudiant[s.statut],
                })),
                `Base_${activeScope}`,
                `GP7_Export_${activeScope}.xlsx`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export annuaire ({activeScope === 'DREG' ? 'UEH' : activeScope})
          </button>
        }
      />

      {/* Onglets segmentés */}
      <div className="flex overflow-x-auto border-b border-[#E3E8EF] dark:border-slate-800">
        <div className="flex min-w-max gap-1">
          {(
            [
              ['admissions', `Admis à immatriculer (${admissions.length})`],
              ['students_xlsx', 'Import Étudiants (.xlsx)'],
              ['courses_xlsx', 'Import Cours (.xlsx)'],
              ['timetable_xlsx', 'Import Emplois du temps (.xlsx)'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setImportTab(id)}
              className={`border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap ${
                importTab === id
                  ? 'border-[#14307A] text-[#14307A] dark:border-blue-400 dark:text-blue-300'
                  : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {importTab === 'admissions' && (
        <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                Passerelle d’immatriculation — Concours &amp; Admissions GP7 Web
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Candidatures validées et reçues au concours ({db.admissionApplications.filter((a) => (activeScope === 'DREG' || a.entityId === activeScope) && a.statut === 'EN_ATTENTE').length} en attente · {db.admissionApplications.filter((a) => (activeScope === 'DREG' || a.entityId === activeScope) && a.statut === 'VALIDE').length} validées). Immatriculez pour attribuer le code unique UEH.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('admissions')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              Ouvrir Concours &amp; Admissions (dossiers, salles &amp; résultats)
            </button>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-[#E3E8EF] dark:border-slate-800">
            {admissions.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={<FileCheck2 className="h-6 w-6" />}
                  title="Aucune admission en attente"
                  description="Aucun dossier d’admission à immatriculer n’est présent dans ce périmètre."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                    <tr>
                      <th className="px-4 py-2.5 whitespace-nowrap">Réf. Admission</th>
                      <th className="px-4 py-2.5 whitespace-nowrap">Postulant(e)</th>
                      <th className="px-4 py-2.5 whitespace-nowrap">NIF / CIN</th>
                      <th className="px-4 py-2.5 whitespace-nowrap">Entité d’affectation</th>
                      <th className="px-4 py-2.5 whitespace-nowrap">Statut</th>
                      <th className="px-4 py-2.5 text-right whitespace-nowrap">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                    {admissions.map((adm) => (
                      <tr key={adm.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="font-mono-tabular px-4 py-2.5 font-semibold text-[#14307A] dark:text-blue-400 whitespace-nowrap">
                          {adm.referenceAdmission}
                        </td>
                        <td className="px-4 py-2.5 font-medium text-[#0F172A] dark:text-white whitespace-nowrap">
                          {adm.prenom} {adm.nom} ({adm.sexe})
                        </td>
                        <td className="font-mono-tabular px-4 py-2.5 text-[#64748B] dark:text-slate-400 whitespace-nowrap">
                          {adm.nif} · {adm.cin}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-[#0F172A] dark:text-white whitespace-nowrap">
                          {adm.entityId}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge
                            status={
                              adm.statutImport === 'IMMATRICULE'
                                ? 'VALIDE'
                                : 'EN_ATTENTE'
                            }
                          />
                        </td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          {adm.statutImport === 'PRET_IMMATRICULATION' ? (
                            canImport ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  const created = await importAdmissionAsStudent(adm.id);
                                  if (created) setSelectedStudentIdForDrawer(created.id);
                                }}
                                className="inline-flex items-center gap-1 rounded-md bg-[#0E9F6E] px-3 py-1.5 font-semibold text-white hover:opacity-90"
                              >
                                <FileCheck2 className="h-3.5 w-3.5" />
                                Immatriculer dans GP7
                              </button>
                            ) : (
                              <span className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                                Consultation seule
                              </span>
                            )
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#0E9F6E] dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Immatriculé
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
        </div>
      )}

      {importTab === 'students_xlsx' && (
        <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                Import en masse des dossiers étudiants (.xlsx)
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Téléchargez le modèle Excel, renseignez vos lignes (NIF, CIN, date de naissance, entité, programme), puis prévisualisez avant validation.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={downloadSampleStudentsTemplate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Télécharger le modèle (.xlsx)
              </button>
              {canImport && (
                <label className="cursor-pointer rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]">
                  <span>{parseBusy ? 'Analyse…' : 'Charger un fichier Excel'}</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    className="sr-only"
                    onChange={(e) => handleExcelUpload(e.target.files?.[0], 'students')}
                  />
                </label>
              )}
            </div>
          </div>

          {parsedStudents.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono-tabular text-[#475569] dark:text-slate-300">
                  {parsedStudents.filter((r) => r.valide).length} valide(s) ·{' '}
                  {parsedStudents.filter((r) => !r.valide).length} erreur(s)
                </span>
                {canImport && (
                  <button
                    type="button"
                    disabled={parsedStudents.every((r) => !r.valide)}
                    onClick={async () => {
                      await bulkImportStudents(parsedStudents);
                      setParsedStudents([]);
                    }}
                    className="rounded-lg bg-[#0E9F6E] px-4 py-2 font-semibold text-white hover:opacity-90 disabled:opacity-40"
                  >
                    Importer les lignes valides ({parsedStudents.filter((r) => r.valide).length})
                  </button>
                )}
              </div>
              <div className="overflow-x-auto rounded-lg border border-[#E3E8EF] dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2">Ligne</th>
                      <th className="px-3 py-2">Nom & Prénom</th>
                      <th className="px-3 py-2">NIF / CIN</th>
                      <th className="px-3 py-2">Entité / Prog.</th>
                      <th className="px-3 py-2">Validation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                    {parsedStudents.map((r) => (
                      <tr key={r.ligne}>
                        <td className="font-mono-tabular px-3 py-2">#{r.ligne}</td>
                        <td className="px-3 py-2 font-medium">{r.nom} {r.prenom}</td>
                        <td className="font-mono-tabular px-3 py-2">{r.nif} · {r.cin}</td>
                        <td className="font-mono-tabular px-3 py-2">{r.entityId} / {r.programCode}</td>
                        <td className="px-3 py-2">
                          {r.valide ? (
                            <span className="font-semibold text-[#0E9F6E]">Valide</span>
                          ) : (
                            <span className="font-medium text-[#C8102E]">{r.erreur}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {importTab === 'courses_xlsx' && (
        <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                Import en masse des cours & unités d’enseignement (.xlsx)
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Ajoutez rapidement les cours obligatoires et optionnels par programme avec crédits, coefficients et volume horaire.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={downloadSampleCoursesTemplate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Télécharger le modèle (.xlsx)
              </button>
              {canImport && (
                <label className="cursor-pointer rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]">
                  <span>{parseBusy ? 'Analyse…' : 'Charger un fichier Excel'}</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    className="sr-only"
                    onChange={(e) => handleExcelUpload(e.target.files?.[0], 'courses')}
                  />
                </label>
              )}
            </div>
          </div>

          {parsedCourses.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono-tabular text-[#475569] dark:text-slate-300">
                  {parsedCourses.filter((r) => r.valide).length} valide(s) ·{' '}
                  {parsedCourses.filter((r) => !r.valide).length} erreur(s)
                </span>
                {canImport && (
                  <button
                    type="button"
                    disabled={parsedCourses.every((r) => !r.valide)}
                    onClick={async () => {
                      await bulkImportCourses(parsedCourses);
                      setParsedCourses([]);
                    }}
                    className="rounded-lg bg-[#0E9F6E] px-4 py-2 font-semibold text-white hover:opacity-90 disabled:opacity-40"
                  >
                    Importer les lignes valides ({parsedCourses.filter((r) => r.valide).length})
                  </button>
                )}
              </div>
              <div className="overflow-x-auto rounded-lg border border-[#E3E8EF] dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2">Ligne</th>
                      <th className="px-3 py-2">Code & Intitulé</th>
                      <th className="px-3 py-2">Entité / Prog.</th>
                      <th className="px-3 py-2">Crédits / Coef.</th>
                      <th className="px-3 py-2">Validation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                    {parsedCourses.map((r) => (
                      <tr key={r.ligne}>
                        <td className="font-mono-tabular px-3 py-2">#{r.ligne}</td>
                        <td className="px-3 py-2 font-medium">{r.code} — {r.titre}</td>
                        <td className="font-mono-tabular px-3 py-2">{r.entityId} / {r.programCode}</td>
                        <td className="font-mono-tabular px-3 py-2">{r.credits} cr. · coef. {r.coefficient}</td>
                        <td className="px-3 py-2">
                          {r.valide ? (
                            <span className="font-semibold text-[#0E9F6E]">Valide</span>
                          ) : (
                            <span className="font-medium text-[#C8102E]">{r.erreur}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {importTab === 'timetable_xlsx' && (
        <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                Import en masse des emplois du temps & salles (.xlsx)
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Importez les créneaux hebdomadaires (Jour, HH:MM, Salle, Capacité) rattachés aux codes de cours existants.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={downloadSampleTimetableTemplate}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Télécharger le modèle (.xlsx)
              </button>
              {canImport && (
                <label className="cursor-pointer rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]">
                  <span>{parseBusy ? 'Analyse…' : 'Charger un fichier Excel'}</span>
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    className="sr-only"
                    onChange={(e) => handleExcelUpload(e.target.files?.[0], 'timetable')}
                  />
                </label>
              )}
            </div>
          </div>

          {parsedTimetables.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono-tabular text-[#475569] dark:text-slate-300">
                  {parsedTimetables.filter((r) => r.valide).length} valide(s) ·{' '}
                  {parsedTimetables.filter((r) => !r.valide).length} erreur(s)
                </span>
                {canImport && (
                  <button
                    type="button"
                    disabled={parsedTimetables.every((r) => !r.valide)}
                    onClick={async () => {
                      await bulkImportTimetables(parsedTimetables);
                      setParsedTimetables([]);
                    }}
                    className="rounded-lg bg-[#0E9F6E] px-4 py-2 font-semibold text-white hover:opacity-90 disabled:opacity-40"
                  >
                    Importer les lignes valides ({parsedTimetables.filter((r) => r.valide).length})
                  </button>
                )}
              </div>
              <div className="overflow-x-auto rounded-lg border border-[#E3E8EF] dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2">Ligne</th>
                      <th className="px-3 py-2">Cours</th>
                      <th className="px-3 py-2">Jour & Horaire</th>
                      <th className="px-3 py-2">Salle & Capacité</th>
                      <th className="px-3 py-2">Validation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                    {parsedTimetables.map((r) => (
                      <tr key={r.ligne}>
                        <td className="font-mono-tabular px-3 py-2">#{r.ligne}</td>
                        <td className="font-mono-tabular px-3 py-2 font-medium">{r.entityId} · {r.courseCode}</td>
                        <td className="font-mono-tabular px-3 py-2">{r.jour} {r.heureDebut}–{r.heureFin}</td>
                        <td className="px-3 py-2">{r.salle} ({r.capacite} pl.)</td>
                        <td className="px-3 py-2">
                          {r.valide ? (
                            <span className="font-semibold text-[#0E9F6E]">Valide</span>
                          ) : (
                            <span className="font-medium text-[#C8102E]">{r.erreur}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
 * MODULE 26 : PARAMÈTRES, PERSONNALISATION DES ENTITÉS ET GUIDE INTÉGRÉ
 * ==========================================================================*/
export const SettingsHelpModule: React.FC = () => {
  const {
    currentUser,
    activeRole,
    canAccessModule,
    setIsLocked,
    setIsTourOpen,
    updateCurrentUserProfile,
    resetDemoData,
    setActiveModule,
    getModuleMeta,
  } = useGP7();
  const settingsMeta = getModuleMeta('settings_help');

  const canCustomizeEntities = canAccessModule('constants');
  const [settingsTab, setSettingsTab] = useState<
    'securite' | 'entites' | 'guide'
  >(canCustomizeEntities ? 'entites' : 'securite');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        title={settingsMeta.titre}
        description={settingsMeta.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {activeRole === 'ADMIN' && (
              <button
                type="button"
                onClick={() => setActiveModule('platform_config')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Configuration générale (Superuser)
              </button>
            )}
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-3.5 py-2 text-xs font-semibold text-[#C8102E] hover:bg-red-100/80 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Réinitialiser données de démonstration
            </button>
          </div>
        }
      />

      {/* Onglets */}
      <div className="flex overflow-x-auto border-b border-[#E3E8EF] dark:border-slate-800">
        <div className="flex min-w-max gap-1">
          {canCustomizeEntities && (
            <button
              type="button"
              onClick={() => setSettingsTab('entites')}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap ${
                settingsTab === 'entites'
                  ? 'border-[#14307A] text-[#14307A] dark:border-blue-400 dark:text-blue-300'
                  : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Building2 className="h-4 w-4" />
              <span>Personnalisation des entités</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSettingsTab('securite')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap ${
              settingsTab === 'securite'
                ? 'border-[#14307A] text-[#14307A] dark:border-blue-400 dark:text-blue-300'
                : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Sécurité & session</span>
          </button>
          <button
            type="button"
            onClick={() => setSettingsTab('guide')}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap ${
              settingsTab === 'guide'
                ? 'border-[#14307A] text-[#14307A] dark:border-blue-400 dark:text-blue-300'
                : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Guide officiel GP7 Web</span>
          </button>
        </div>
      </div>

      {settingsTab === 'entites' && canCustomizeEntities && <EntitySettingsPanel />}

      {settingsTab === 'securite' && (
        <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#14307A] dark:text-blue-400" />
              <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                Sécurité du compte et confidentialité
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('profile')}
              className="text-xs font-semibold text-[#14307A] hover:underline dark:text-blue-400"
            >
              Ouvrir mon profil complet
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div className="rounded-lg border border-[#E3E8EF] p-3 dark:border-slate-800">
              <div className="font-semibold text-[#0F172A] dark:text-white">
                {currentUser.nomComplet}
              </div>
              <div className="text-[#64748B] dark:text-slate-400">
                {currentUser.email} · {FR.roles[currentUser.role]}
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] p-3 dark:border-slate-800">
              <div>
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  Authentification à deux facteurs (2FA)
                </div>
                <div className="text-[#64748B] dark:text-slate-400">
                  Code temporaire requis pour la validation de notes
                </div>
              </div>
              <input
                type="checkbox"
                checked={currentUser.doubleFacteurActive}
                onChange={(e) => {
                  updateCurrentUserProfile({
                    doubleFacteurActive: e.target.checked,
                  });
                }}
                className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setIsLocked(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 font-semibold text-white hover:bg-[#0F2561]"
              >
                <Lock className="h-3.5 w-3.5" />
                Verrouiller la session maintenant
              </button>
              <button
                type="button"
                onClick={() => setIsTourOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-white px-3.5 py-2 font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <KeyRound className="h-3.5 w-3.5" />
                Lancer la visite guidée
              </button>
            </div>
          </div>
        </div>
      )}

      {settingsTab === 'guide' && (
        <div className="space-y-3 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#14307A] dark:text-blue-400" />
            <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              Guide d’utilisation officiel GP7 Web (DReg UEH)
            </h2>
          </div>
          <div className="space-y-2.5 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
            <p>
              <strong>1. Immatriculation & Vérification (Notes 3 & 5) :</strong> Tout nouveau dossier issu d’<em>admission.ueh.edu.ht</em> est immatriculé avec un code unique. Avant d’autoriser l’acquittement des frais ou l’inscription pédagogique, le personnel vérifie l’état du dossier par Code, NIF ou CIN.
            </p>
            <p>
              <strong>2. Inscription pédagogique (Notes 1 & 2) :</strong> L’assistant en 5 étapes bloque automatiquement le choix du programme et des cours si les conditions de passage ou le paiement ne sont pas validés. Les cours obligatoires sont pré-cochés ; les cours optionnels respectent le plafond de crédits.
            </p>
            <p>
              <strong>3. Notes & Délibérations (Notes 6, 7 & 8) :</strong> Les enseignants saisissent les notes uniquement pour leurs cours. Toute modification ultérieure d’une note validée exige un motif officiel tracé dans le journal d’audit.
            </p>
            <p>
              <strong>4. Actes académiques & QR Code (Notes 4, 9 & 10) :</strong> Les relevés, attestations, certificats et diplômes sont générés au format A4 avec le logo de l’entité et un numéro de série unique vérifiable instantanément par QR code.
            </p>
          </div>
        </div>
      )}

      <ConfirmDangerModal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={resetDemoData}
        severity="CRITIQUE"
        title="Réinitialiser toutes les données de démonstration ?"
        description="Cette opération efface l’ensemble de vos modifications locales (logos, photos de profil, notes saisies, actes émis, statuts modifiés) et restaure le jeu de données initial de l’UEH."
        targetSummary="Stockage local GP7 Web (toutes entités pilotes)"
        impacts={[
          'Toutes les personnalisations d’entités et photos de profil seront réinitialisées.',
          'Les nouveaux comptes créés ou suppressions effectuées seront annulés.',
          'Cette action ne peut pas être annulée.',
        ]}
        requireCheckbox="Je confirme vouloir écraser les données locales actuelles et restaurer l’état initial."
        requirePhrase="REINITIALISER"
        confirmLabel="Réinitialiser l’instance"
      />
    </div>
  );
};
