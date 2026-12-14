// Coque applicative principale GP7 Web : barre latérale avec groupes, sélecteur d'entité, barre supérieure et palette Ctrl+K
import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BarChart3,
  Bell,
  BookMarked,
  BookOpen,
  Building2,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Cog,
  CreditCard,
  Eye,
  EyeOff,
  FileBadge2,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  FolderSync,
  Globe,
  GraduationCap,
  HelpCircle,
  Home,
  Info,
  KeyRound,
  LayoutDashboard,
  Library,
  Lock,
  Megaphone,
  Moon,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Printer,
  QrCode,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  Sliders,
  Sun,
  Trash2,
  User,
  UserCheck,
  UserCog,
  Users,
  LogOut,
  X,
} from 'lucide-react';
import { useGP7 } from '../../services/gp7Store';
import { FR } from '../../i18n/fr';
import {
  AppLanguage,
  EntityCode,
  ModuleId,
  ScopeEntity,
  UserRole,
} from '../../types/academic';
import { Modal, UserAvatar } from '../ui/CommonUI';
import { LanguageSelector } from '../ui/LanguageSelector';
import { ConfirmDangerModal } from '../ui/ConfirmDangerModal';
import { PrintFallbackModal } from '../ui/PrintFallbackModal';
import { OfficialSealSvg } from '../ui/OfficialGraphics';
import { MobileNavigation } from './MobileNavigation';
import { CreateEntityModal } from '../settings/CreateEntityModal';
import { canUserViewStudent } from '../../services/validationHelper';

const SHELL_COPY: Record<
  AppLanguage,
  {
    unassignedSigle: string;
    unassignedNom: string;
    dregSigle: string;
    noEntityOption: string;
    allEntitiesOption: (count: number) => string;
    activeEntityLabel: string;
    expandMenu: string;
    collapseMenu: string;
    addEntityAria: string;
    goHome: string;
    sessionClosedTitle: string;
    selectActiveAccount: string;
    noActiveAccount: string;
    restoreDemoAccounts: string;
    globalSearchAria: string;
    academicYearAria: string;
    periodCurrent: string;
    periodClosed: string;
    roleSelectorAria: string;
    rolePrefix: string;
    notificationsLabel: string;
    unreadLabel: string;
    markAllRead: string;
    noNotif: string;
    tourAria: string;
    themeAria: string;
    profileMenuAria: string;
    myProfilePhoto: string;
    entitySettings: string;
    globalConfig: string;
    viewPublicLanding: string;
    lockSession: string;
    signOutMenu: string;
    deleteAccount: string;
    candidateSubtitle: string;
    dregTransversalSubtitle: string;
    defaultRegimeSubtitle: string;
    guidedTourLink: string;
    manageBanner: string;
    maintenanceTitle: string;
    maintenanceBadge: string;
    maintenanceConfigure: string;
    maintenanceBlockedTitle: string;
    maintenanceSuperuserBtn: string;
    closeSessionBtn: string;
    cmdTitle: string;
    cmdSubtitle: string;
    cmdPlaceholder: string;
    cmdStudentOwn: string;
    cmdStudentProf: string;
    cmdStudentOther: string;
    cmdModulesHeading: string;
    tourModalTitle: string;
    tourModalSubtitle: string;
    closeGuideBtn: string;
    lockModalTitle: string;
    lockUserPrefix: string;
    lockPinNoticePrefix: string;
    lockPinNoticeSuffix: string;
    lockPinLabel: string;
    lockPinInvalid: () => string;
    closeBtn: string;
    unlockBtn: string;
    lockSignOutLink: string;
    signOutModalTitle: string;
    signOutModalDesc: string;
    signOutImpact1: string;
    signOutImpact2: string;
    deleteModalTitle: string;
    deleteModalDesc: string;
    deleteImpact1: string;
    deleteImpact2: string;
    deleteImpact3: string;
    deleteCheckbox: string;
    deleteConfirmBtn: string;
  }
> = {
  FR: {
    unassignedSigle: 'Non rattaché',
    unassignedNom: 'Aucune entité rattachée pour le moment',
    dregSigle: 'DReg Centrale',
    noEntityOption: 'Aucune entité rattachée',
    allEntitiesOption: (n) => `Vue DReg centrale (${n} entités)`,
    activeEntityLabel: 'Entité active',
    expandMenu: 'Déplier le menu',
    collapseMenu: 'Réduire le menu',
    addEntityAria: 'Ajouter une nouvelle entité UEH',
    goHome: 'Aller à l’accueil',
    sessionClosedTitle: 'Session fermée',
    selectActiveAccount:
      'Sélectionnez un compte actif pour ouvrir une nouvelle session',
    noActiveAccount:
      'Aucun compte actif disponible dans l’instance courante.',
    restoreDemoAccounts: 'Restaurer les comptes de démonstration UEH',
    globalSearchAria: 'Recherche globale',
    academicYearAria: 'Année académique',
    periodCurrent: '2025-2026 (En cours)',
    periodClosed: '2024-2025 (Clôturée)',
    roleSelectorAria: 'Profil de démonstration',
    rolePrefix: 'Rôle',
    notificationsLabel: 'Notifications',
    unreadLabel: 'non lue(s)',
    markAllRead: 'Tout marquer lu',
    noNotif: 'Aucune notification dans votre périmètre.',
    tourAria: 'Guide et visite guidée',
    themeAria: 'Changer le thème clair/sombre',
    profileMenuAria: 'Menu du profil et de la session',
    myProfilePhoto: 'Mon profil & photo',
    entitySettings: 'Paramétrage des entités',
    globalConfig: 'Configuration générale (Superuser)',
    viewPublicLanding: 'Voir l’accueil public',
    lockSession: 'Verrouiller la session',
    signOutMenu: 'Fermer la session / Se déconnecter',
    deleteAccount: 'Supprimer mon compte',
    candidateSubtitle: 'Espace candidat UEH — non rattaché à une entité',
    dregTransversalSubtitle: 'Vue transversale des 4 entités pilotes',
    defaultRegimeSubtitle: 'Régime académique UEH',
    guidedTourLink: 'Parcours guidé & manuel GP7',
    manageBanner: 'Gérer',
    maintenanceTitle: 'Mode maintenance actif :',
    maintenanceBadge:
      'seuls les profils Superuser ont accès à la plateforme.',
    maintenanceConfigure: 'Configurer / Désactiver',
    maintenanceBlockedTitle: 'Plateforme en maintenance programmée',
    maintenanceSuperuserBtn: 'Accès Superuser (démonstration)',
    closeSessionBtn: 'Fermer la session',
    cmdTitle: 'Recherche globale intelligente (Ctrl+K)',
    cmdSubtitle:
      'Recherche instantanée par code étudiant, NIF, CIN, nom complet ou module GP7 Web',
    cmdPlaceholder: 'Ex. UEH-2021-FAMV-00101, NIF, CIN, Délibérations…',
    cmdStudentOwn: 'Mon dossier associé',
    cmdStudentProf: 'Étudiants inscrits à mes cours',
    cmdStudentOther: 'Dossiers étudiants correspondants',
    cmdModulesHeading: 'Modules GP7 Web accessibles',
    tourModalTitle: 'Guide de prise en main rapide — GP7 Web (DReg UEH)',
    tourModalSubtitle:
      'Parcours complet de démonstration conforme au cahier des charges',
    closeGuideBtn: 'Fermer le guide',
    lockModalTitle: 'Session verrouillée — Sécurité GP7 Web',
    lockUserPrefix: 'Utilisateur :',
    lockPinNoticePrefix:
      'La session est protégée. Saisissez votre code PIN personnel',
    lockPinNoticeSuffix: 'pour reprendre ou fermez cette fenêtre pour annuler.',
    lockPinLabel: 'Code de déverrouillage (PIN / 2FA)',
    lockPinInvalid: () =>
      'Code PIN incorrect. Veuillez saisir le code configuré dans votre profil (Sécurité & Session).',
    closeBtn: 'Fermer',
    unlockBtn: 'Déverrouiller la session',
    lockSignOutLink: 'Fermer la session et changer de compte',
    signOutModalTitle: 'Fermer la session et se déconnecter ?',
    signOutModalDesc:
      'Votre session en cours sera fermée et vous serez redirigé vers la page d’accueil publique de GP7 Web.',
    signOutImpact1:
      'La fermeture de session est enregistrée dans le journal d’audit.',
    signOutImpact2:
      'Vous pourrez vous reconnecter immédiatement avec n’importe quel compte actif.',
    deleteModalTitle: 'Supprimer définitivement votre compte ?',
    deleteModalDesc:
      'Cette action supprime irréversiblement votre compte utilisateur de GP7 Web et ferme immédiatement votre session.',
    deleteImpact1:
      'Le compte ne pourra plus ouvrir de session dans GP7 Web.',
    deleteImpact2: 'Votre session active sera fermée immédiatement.',
    deleteImpact3:
      'Les entrées historiques d’audit restent archivées pour conformité UEH.',
    deleteCheckbox:
      'Je confirme vouloir supprimer définitivement ce compte utilisateur.',
    deleteConfirmBtn: 'Supprimer définitivement',
  },
  EN: {
    unassignedSigle: 'Unassigned',
    unassignedNom: 'No entity assigned yet',
    dregSigle: 'Central DReg',
    noEntityOption: 'No entity assigned',
    allEntitiesOption: (n) => `Central DReg View (${n} entities)`,
    activeEntityLabel: 'Active entity',
    expandMenu: 'Expand sidebar',
    collapseMenu: 'Collapse sidebar',
    addEntityAria: 'Add a new UEH entity',
    goHome: 'Go to Home',
    sessionClosedTitle: 'Session Closed',
    selectActiveAccount: 'Select an active account to start a new session',
    noActiveAccount: 'No active account available in this instance.',
    restoreDemoAccounts: 'Restore UEH demo accounts',
    globalSearchAria: 'Global search',
    academicYearAria: 'Academic year',
    periodCurrent: '2025-2026 (Current)',
    periodClosed: '2024-2025 (Closed)',
    roleSelectorAria: 'Demo role selector',
    rolePrefix: 'Role',
    notificationsLabel: 'Notifications',
    unreadLabel: 'unread',
    markAllRead: 'Mark all read',
    noNotif: 'No notifications in your scope.',
    tourAria: 'Guide & walkthrough',
    themeAria: 'Toggle light/dark theme',
    profileMenuAria: 'Profile and session menu',
    myProfilePhoto: 'My Profile & Photo',
    entitySettings: 'Entity Settings',
    globalConfig: 'Platform Settings (Superuser)',
    viewPublicLanding: 'View Public Home',
    lockSession: 'Lock Session',
    signOutMenu: 'Sign Out / Close Session',
    deleteAccount: 'Delete My Account',
    candidateSubtitle: 'UEH Candidate Space — no entity assigned yet',
    dregTransversalSubtitle: 'Cross-entity overview across pilot faculties',
    defaultRegimeSubtitle: 'UEH Academic System',
    guidedTourLink: 'Guided tour & GP7 handbook',
    manageBanner: 'Manage',
    maintenanceTitle: 'Maintenance mode active:',
    maintenanceBadge: 'only Superuser accounts can access the platform.',
    maintenanceConfigure: 'Configure / Disable',
    maintenanceBlockedTitle: 'Platform Under Scheduled Maintenance',
    maintenanceSuperuserBtn: 'Superuser Access (demo)',
    closeSessionBtn: 'Sign Out',
    cmdTitle: 'Smart Global Search (Ctrl+K)',
    cmdSubtitle:
      'Instant lookup by student code, NIF, CIN, full name, or GP7 Web module',
    cmdPlaceholder: 'e.g. UEH-2021-FAMV-00101, NIF, CIN, Deliberations…',
    cmdStudentOwn: 'My linked record',
    cmdStudentProf: 'Students enrolled in my courses',
    cmdStudentOther: 'Matching student records',
    cmdModulesHeading: 'Accessible GP7 Web modules',
    tourModalTitle: 'Quick Start Guide — GP7 Web (DReg UEH)',
    tourModalSubtitle: 'Complete demonstration walkthrough',
    closeGuideBtn: 'Close Guide',
    lockModalTitle: 'Session Locked — GP7 Web Security',
    lockUserPrefix: 'User:',
    lockPinNoticePrefix: 'Session is protected. Enter your personal PIN code',
    lockPinNoticeSuffix: 'to resume or close this dialog to cancel.',
    lockPinLabel: 'Unlock Code (PIN / 2FA)',
    lockPinInvalid: () =>
      'Incorrect PIN code. Please enter the code configured in your profile (Security & Session).',
    closeBtn: 'Close',
    unlockBtn: 'Unlock Session',
    lockSignOutLink: 'Sign out and switch account',
    signOutModalTitle: 'Close session and sign out?',
    signOutModalDesc:
      'Your current session will be closed and you will return to the public GP7 Web landing page.',
    signOutImpact1: 'Session sign-out is recorded in the audit log.',
    signOutImpact2: 'You can sign right back in with any active account.',
    deleteModalTitle: 'Permanently delete your account?',
    deleteModalDesc:
      'This action permanently deletes your GP7 Web user account and closes your session immediately.',
    deleteImpact1: 'The account will no longer be able to sign in to GP7 Web.',
    deleteImpact2: 'Your active session will close immediately.',
    deleteImpact3:
      'Historical audit entries remain archived for UEH compliance.',
    deleteCheckbox: 'I confirm that I want to permanently delete this user account.',
    deleteConfirmBtn: 'Delete Permanently',
  },
  HT: {
    unassignedSigle: 'Pa gen antite',
    unassignedNom: 'Pa gen antite ki atache pou kounye a',
    dregSigle: 'DReg Santral',
    noEntityOption: 'Pa gen antite ki atache',
    allEntitiesOption: (n) => `Vi DReg santral (${n} antite)`,
    activeEntityLabel: 'Antite aktif',
    expandMenu: 'Ouvri meni an',
    collapseMenu: 'Fèmen meni an',
    addEntityAria: 'Ajoute yon nouvo antite UEH',
    goHome: 'Ale lakay',
    sessionClosedTitle: 'Sesyon fèmen',
    selectActiveAccount: 'Chwazi yon kont aktif pou ouvri yon nouvo sesyon',
    noActiveAccount: 'Pa gen okenn kont aktif ki disponib kounye a.',
    restoreDemoAccounts: 'Retabli kont demonstrasyon UEH yo',
    globalSearchAria: 'Rechèch global',
    academicYearAria: 'Ane akademik',
    periodCurrent: '2025-2026 (An kou)',
    periodClosed: '2024-2025 (Klòtire)',
    roleSelectorAria: 'Chwazi wòl demonstrasyon',
    rolePrefix: 'Wòl',
    notificationsLabel: 'Notifikasyon',
    unreadLabel: 'poko li',
    markAllRead: 'Make tout kòm li',
    noNotif: 'Pa gen notifikasyon nan perimèt ou.',
    tourAria: 'Gid ak vizit gide',
    themeAria: 'Chanje tèm klè/fonse',
    profileMenuAria: 'Meni pwofil ak sesyon',
    myProfilePhoto: 'Pwofil mwen & foto',
    entitySettings: 'Paramèt antite yo',
    globalConfig: 'Konfigirasyon jeneral (Sipè-itilizatè)',
    viewPublicLanding: 'Ale nan paj akèy piblik la',
    lockSession: 'Vewouye sesyon an',
    signOutMenu: 'Fèmen sesyon / Dekonekte',
    deleteAccount: 'Efase kont mwen',
    candidateSubtitle: 'Espas kandida UEH — pa gen antite ki atache',
    dregTransversalSubtitle: 'Vi jeneral sou antite pilòt yo',
    defaultRegimeSubtitle: 'Rejim akademik UEH',
    guidedTourLink: 'Pakou gide & manyèl GP7',
    manageBanner: 'Jere',
    maintenanceTitle: 'Mòd antretyen aktif :',
    maintenanceBadge: 'sèlman pwofil Sipè-itilizatè yo gen aksè ak platfòm nan.',
    maintenanceConfigure: 'Konfigire / Dezaktive',
    maintenanceBlockedTitle: 'Platfòm nan an antretyen pwograme',
    maintenanceSuperuserBtn: 'Aksè Sipè-itilizatè (demo)',
    closeSessionBtn: 'Fèmen sesyon an',
    cmdTitle: 'Rechèch entèlijan global (Ctrl+K)',
    cmdSubtitle:
      'Rechèch rapid pa kòd etidyan, NIF, CIN, non konplè oswa modil GP7 Web',
    cmdPlaceholder: 'Egz. UEH-2021-FAMV-00101, NIF, CIN, Deliberasyon…',
    cmdStudentOwn: 'Dosye pèsonèl mwen',
    cmdStudentProf: 'Etidyan ki enskri nan kou mwen yo',
    cmdStudentOther: 'Dosye etidyan ki koresponn',
    cmdModulesHeading: 'Modil GP7 Web ki aksesib',
    tourModalTitle: 'Gid demaraj rapid — GP7 Web (DReg UEH)',
    tourModalSubtitle: 'Pakou demonstrasyon konplè',
    closeGuideBtn: 'Fèmen gid la',
    lockModalTitle: 'Sesyon vewouye — Sekirite GP7 Web',
    lockUserPrefix: 'Itilizatè :',
    lockPinNoticePrefix: 'Sesyon an pwoteje. Antre kòd PIN pèsonèl ou',
    lockPinNoticeSuffix: 'pou kontinye oswa fèmen fenèt la pou anile.',
    lockPinLabel: 'Kòd pou debloke (PIN / 2FA)',
    lockPinInvalid: () =>
      'Kòd PIN la pa bon. Antre kòd ki konfigire nan pwofil ou a.',
    closeBtn: 'Fèmen',
    unlockBtn: 'Debloke sesyon an',
    lockSignOutLink: 'Fèmen sesyon an epi chanje kont',
    signOutModalTitle: 'Fèmen sesyon an epi dekonekte ?',
    signOutModalDesc:
      'Sesyon ou a ap fèmen epi w ap retounen sou paj akèy piblik GP7 Web la.',
    signOutImpact1: 'Fèmti sesyon an anregistre nan jounal odit la.',
    signOutImpact2:
      'Ou ka rekonekte touswit ak nenpòt kont ki aktif.',
    deleteModalTitle: 'Efase kont ou nèt ale ?',
    deleteModalDesc:
      'Aksyon sa a ap efase kont itilizatè ou nan GP7 Web pou tout tan epi l ap fèmen sesyon ou touswit.',
    deleteImpact1: 'Kont lan p ap kapab konekte nan GP7 Web ankò.',
    deleteImpact2: 'Sesyon aktif ou a ap fèmen touswit.',
    deleteImpact3:
      'Istorik odit la rete konsève pou konfòmite UEH.',
    deleteCheckbox: 'Mwen konfime mwen vle efase kont itilizatè sa a nèt ale.',
    deleteConfirmBtn: 'Efase nèt ale',
  },
  ES: {
    unassignedSigle: 'Sin asignar',
    unassignedNom: 'Ninguna entidad asignada por el momento',
    dregSigle: 'DReg Central',
    noEntityOption: 'Sin entidad asignada',
    allEntitiesOption: (n) => `Vista DReg central (${n} entidades)`,
    activeEntityLabel: 'Entidad activa',
    expandMenu: 'Expandir menú',
    collapseMenu: 'Contraer menú',
    addEntityAria: 'Agregar una nueva entidad UEH',
    goHome: 'Ir al inicio',
    sessionClosedTitle: 'Sesión cerrada',
    selectActiveAccount: 'Seleccione una cuenta activa para abrir una nueva sesión',
    noActiveAccount: 'No hay ninguna cuenta activa disponible en esta instancia.',
    restoreDemoAccounts: 'Restaurar cuentas de demostración UEH',
    globalSearchAria: 'Búsqueda global',
    academicYearAria: 'Año académico',
    periodCurrent: '2025-2026 (En curso)',
    periodClosed: '2024-2025 (Cerrado)',
    roleSelectorAria: 'Perfil de demostración',
    rolePrefix: 'Rol',
    notificationsLabel: 'Notificaciones',
    unreadLabel: 'sin leer',
    markAllRead: 'Marcar todo leído',
    noNotif: 'No hay notificaciones en su ámbito.',
    tourAria: 'Guía y visita guiada',
    themeAria: 'Cambiar tema claro/oscuro',
    profileMenuAria: 'Menú de perfil y sesión',
    myProfilePhoto: 'Mi perfil y foto',
    entitySettings: 'Configuración de entidades',
    globalConfig: 'Configuración general (Superusuario)',
    viewPublicLanding: 'Ver inicio público',
    lockSession: 'Bloquear sesión',
    signOutMenu: 'Cerrar sesión / Desconectarse',
    deleteAccount: 'Eliminar mi cuenta',
    candidateSubtitle: 'Espacio de candidato UEH — sin entidad asignada',
    dregTransversalSubtitle: 'Vista transversal de las entidades piloto',
    defaultRegimeSubtitle: 'Régimen académico UEH',
    guidedTourLink: 'Recorrido guiado y manual GP7',
    manageBanner: 'Gestionar',
    maintenanceTitle: 'Modo de mantenimiento activo:',
    maintenanceBadge:
      'solo los perfiles Superusuario tienen acceso a la plataforma.',
    maintenanceConfigure: 'Configurar / Desactivar',
    maintenanceBlockedTitle: 'Plataforma en mantenimiento programado',
    maintenanceSuperuserBtn: 'Acceso Superusuario (demo)',
    closeSessionBtn: 'Cerrar sesión',
    cmdTitle: 'Búsqueda global inteligente (Ctrl+K)',
    cmdSubtitle:
      'Búsqueda instantánea por código estudiantil, NIF, CIN, nombre o módulo GP7 Web',
    cmdPlaceholder: 'Ej. UEH-2021-FAMV-00101, NIF, CIN, Deliberaciones…',
    cmdStudentOwn: 'Mi expediente asociado',
    cmdStudentProf: 'Estudiantes inscritos en mis cursos',
    cmdStudentOther: 'Expedientes estudiantiles coincidentes',
    cmdModulesHeading: 'Módulos GP7 Web accesibles',
    tourModalTitle: 'Guía rápida — GP7 Web (DReg UEH)',
    tourModalSubtitle: 'Recorrido completo de demostración',
    closeGuideBtn: 'Cerrar guía',
    lockModalTitle: 'Sesión bloqueada — Seguridad GP7 Web',
    lockUserPrefix: 'Usuario:',
    lockPinNoticePrefix: 'La sesión está protegida. Ingrese su código PIN personal',
    lockPinNoticeSuffix: 'para reanudar o cierre esta ventana para cancelar.',
    lockPinLabel: 'Código de desbloqueo (PIN / 2FA)',
    lockPinInvalid: () =>
      'Código PIN incorrecto. Ingrese el código configurado en su perfil.',
    closeBtn: 'Cerrar',
    unlockBtn: 'Desbloquear sesión',
    lockSignOutLink: 'Cerrar sesión y cambiar de cuenta',
    signOutModalTitle: '¿Cerrar la sesión y desconectarse?',
    signOutModalDesc:
      'Su sesión actual se cerrará y volverá a la página de inicio pública de GP7 Web.',
    signOutImpact1: 'El cierre de sesión queda registrado en la bitácora de auditoría.',
    signOutImpact2: 'Podrá volver a iniciar sesión inmediatamente con cualquier cuenta activa.',
    deleteModalTitle: '¿Eliminar su cuenta permanentemente?',
    deleteModalDesc:
      'Esta acción elimina de forma irreversible su cuenta de usuario de GP7 Web y cierra su sesión de inmediato.',
    deleteImpact1: 'La cuenta ya no podrá iniciar sesión en GP7 Web.',
    deleteImpact2: 'Su sesión activa se cerrará inmediatamente.',
    deleteImpact3:
      'Los registros históricos de auditoría permanecen archivados por cumplimiento UEH.',
    deleteCheckbox: 'Confirmo que deseo eliminar permanentemente esta cuenta de usuario.',
    deleteConfirmBtn: 'Eliminar permanentemente',
  },
};

interface NavEntry {
  id: ModuleId;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

interface NavGroup {
  key: keyof typeof FR.groupesMenu;
  label: string;
  items: NavEntry[];
}

export const AppShell: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const {
    db,
    language,
    dict,
    activeScope,
    setActiveScope,
    activePeriodCode,
    setActivePeriodCode,
    activeModule,
    setActiveModule,
    activeRole,
    switchRole,
    currentUser,
    isSignedOut,
    openPublicLanding,
    signOut,
    signInAsUser,
    deleteCurrentUserAccount,
    resetDemoData,
    darkMode,
    toggleDarkMode,
    isLocked,
    setIsLocked,
    isCommandOpen,
    setIsCommandOpen,
    isTourOpen,
    setIsTourOpen,
    setSelectedStudentIdForDrawer,
    canAccessModule,
    getModuleMeta,
    getGroupLabel,
    terms,
    markAllNotificationsRead,
    toasts,
    dismissToast,
  } = useGP7();

  const shell = SHELL_COPY[language];

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [confirmSignOutModal, setConfirmSignOutModal] = useState(false);
  const [confirmDeleteAccountModal, setConfirmDeleteAccountModal] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [unlockPin, setUnlockPin] = useState('');
  const [showUnlockPin, setShowUnlockPin] = useState(false);
  const [unlockError, setUnlockError] = useState('');
  const [createEntityOpen, setCreateEntityOpen] = useState(false);

  const canCreateEntity =
    activeRole === 'ADMIN' || activeRole === 'REGISTRAIRE_CENTRAL';

  const scopedNotifications = useMemo(
    () =>
      db.notifications.filter(
        (n) =>
          (activeScope === 'DREG' ||
            n.entityId === 'DREG' ||
            n.entityId === activeScope) &&
          (!n.moduleCible || canAccessModule(n.moduleCible))
      ),
    [db.notifications, activeScope, canAccessModule]
  );
  const unreadNotifs = scopedNotifications.filter((n) => !n.lue).length;
  const pendingAdmissions = useMemo(() => {
    if (
      activeRole === 'CANDIDAT' ||
      activeRole === 'ETUDIANT' ||
      activeRole === 'PROFESSEUR' ||
      activeRole === 'AUDITEUR'
    ) {
      return 0;
    }
    return db.admissions.filter(
      (a) =>
        a.statutImport === 'PRET_IMMATRICULATION' &&
        (activeScope === 'DREG' || a.entityId === activeScope)
    ).length;
  }, [db.admissions, activeRole, activeScope]);

  const pendingAdmissionDossiers = useMemo(() => {
    if (
      activeRole === 'CANDIDAT' ||
      activeRole === 'ETUDIANT' ||
      activeRole === 'PROFESSEUR' ||
      activeRole === 'AUDITEUR'
    ) {
      return 0;
    }
    return db.admissionApplications.filter(
      (a) =>
        a.statut === 'EN_ATTENTE' &&
        (activeScope === 'DREG' || a.entityId === activeScope)
    ).length;
  }, [db.admissionApplications, activeRole, activeScope]);

  const pendingPayments = useMemo(() => {
    if (activeRole === 'ETUDIANT') {
      const ownStudent = db.students.find(
        (s) =>
          (currentUser.linkedStudentId && s.id === currentUser.linkedStudentId) ||
          s.email.toLowerCase() === currentUser.email.toLowerCase()
      );
      return ownStudent && !ownStudent.fraisAcquittes ? 1 : 0;
    }
    if (
      activeRole === 'CANDIDAT' ||
      activeRole === 'PROFESSEUR' ||
      activeRole === 'AUDITEUR'
    ) {
      return 0;
    }
    return db.students.filter(
      (s) =>
        !s.fraisAcquittes &&
        (activeScope === 'DREG' || s.entityId === activeScope)
    ).length;
  }, [db.students, activeRole, activeScope, currentUser]);

  const navGroups: NavGroup[] = useMemo(
    () => [
      {
        key: 'PILOTAGE',
        label: getGroupLabel('PILOTAGE'),
        items: [
          {
            id: 'dashboard',
            label: getModuleMeta('dashboard').navLabel,
            icon: <LayoutDashboard className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'statistics',
            label: getModuleMeta('statistics').navLabel,
            icon: <BarChart3 className="h-4 w-4 shrink-0" />,
          },
        ],
      },
      {
        key: 'SCOLARITE',
        label: getGroupLabel('SCOLARITE'),
        items: [
          {
            id: 'admissions',
            label: getModuleMeta('admissions').navLabel,
            icon: <ClipboardCheck className="h-4 w-4 shrink-0" />,
            badge:
              pendingAdmissionDossiers > 0 ? pendingAdmissionDossiers : undefined,
          },
          {
            id: 'students',
            label: getModuleMeta('students').navLabel,
            icon: <Users className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'enrollment',
            label: getModuleMeta('enrollment').navLabel,
            icon: <CheckSquare className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'verification',
            label: getModuleMeta('verification').navLabel,
            icon: <UserCheck className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'statuses',
            label: getModuleMeta('statuses').navLabel,
            icon: <Activity className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'movements',
            label: getModuleMeta('movements').navLabel,
            icon: <FolderSync className="h-4 w-4 shrink-0" />,
          },
        ],
      },
      {
        key: 'ENSEIGNEMENT',
        label: getGroupLabel('ENSEIGNEMENT'),
        items: [
          {
            id: 'structure',
            label: getModuleMeta('structure').navLabel,
            icon: <Building2 className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'courses',
            label: getModuleMeta('courses').navLabel,
            icon: <BookOpen className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'calendar',
            label: getModuleMeta('calendar').navLabel,
            icon: <CalendarDays className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'timetable',
            label: getModuleMeta('timetable').navLabel,
            icon: <Clock className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'professors',
            label: getModuleMeta('professors').navLabel,
            icon: <GraduationCap className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'library',
            label: getModuleMeta('library').navLabel,
            icon: <Library className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'articles',
            label: getModuleMeta('articles').navLabel,
            icon: <Newspaper className="h-4 w-4 shrink-0" />,
          },
        ],
      },
      {
        key: 'EVALUATIONS',
        label: getGroupLabel('EVALUATIONS'),
        items: [
          {
            id: 'assignments',
            label: getModuleMeta('assignments').navLabel,
            icon: <ClipboardList className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'exams',
            label: getModuleMeta('exams').navLabel,
            icon: <BookMarked className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'grades',
            label: getModuleMeta('grades').navLabel,
            icon: <FileSpreadsheet className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'deliberations',
            label: getModuleMeta('deliberations').navLabel,
            icon: <Scale className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'theses',
            label: getModuleMeta('theses').navLabel,
            icon: <Award className="h-4 w-4 shrink-0" />,
          },
        ],
      },
      {
        key: 'ACTES',
        label: getGroupLabel('ACTES'),
        items: [
          {
            id: 'acts_generator',
            label: getModuleMeta('acts_generator').navLabel,
            icon: <FileBadge2 className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'acts_registry',
            label: getModuleMeta('acts_registry').navLabel,
            icon: <QrCode className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'printable_sheets',
            label: getModuleMeta('printable_sheets').navLabel,
            icon: <Printer className="h-4 w-4 shrink-0" />,
          },
        ],
      },
      {
        key: 'FINANCES',
        label: getGroupLabel('FINANCES'),
        items: [
          {
            id: 'payments',
            label: getModuleMeta('payments').navLabel,
            icon: <CreditCard className="h-4 w-4 shrink-0" />,
            badge: pendingPayments > 0 ? pendingPayments : undefined,
          },
        ],
      },
      {
        key: 'ADMINISTRATION',
        label: getGroupLabel('ADMINISTRATION'),
        items: [
          {
            id: 'users',
            label: getModuleMeta('users').navLabel,
            icon: <UserCog className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'constants',
            label: getModuleMeta('constants').navLabel,
            icon: <Sliders className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'platform_config',
            label: getModuleMeta('platform_config').navLabel,
            icon: <Cog className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'audit',
            label: getModuleMeta('audit').navLabel,
            icon: <ShieldAlert className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'communication',
            label: getModuleMeta('communication').navLabel,
            icon: <Megaphone className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'imports_exports',
            label: getModuleMeta('imports_exports').navLabel,
            icon: <FileCheck2 className="h-4 w-4 shrink-0" />,
            badge: pendingAdmissions > 0 ? pendingAdmissions : undefined,
          },
          {
            id: 'profile',
            label: getModuleMeta('profile').navLabel,
            icon: <User className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'settings_help',
            label: getModuleMeta('settings_help').navLabel,
            icon: <Settings className="h-4 w-4 shrink-0" />,
          },
        ],
      },
    ],
    [
      pendingAdmissions,
      pendingAdmissionDossiers,
      pendingPayments,
      getModuleMeta,
      getGroupLabel,
    ]
  );

  // Filtrage selon les permissions du rôle actif (parcours dédié pour CANDIDAT)
  const visibleGroups = useMemo(() => {
    if (activeRole === 'CANDIDAT') {
      const candidateGroup: NavGroup = {
        key: 'PILOTAGE',
        label: getGroupLabel('PILOTAGE'),
        items: [
          {
            id: 'candidat_intro',
            label: getModuleMeta('candidat_intro').navLabel,
            icon: <Info className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'candidat_profil',
            label: getModuleMeta('candidat_profil').navLabel,
            icon: <User className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'candidat_inscriptions',
            label: getModuleMeta('candidat_inscriptions').navLabel,
            icon: <FilePlus2 className="h-4 w-4 shrink-0" />,
          },
          {
            id: 'candidat_resultats',
            label: getModuleMeta('candidat_resultats').navLabel,
            icon: <Award className="h-4 w-4 shrink-0" />,
          },
        ],
      };
      return [
        {
          ...candidateGroup,
          items: candidateGroup.items.filter((it) => canAccessModule(it.id)),
        },
      ].filter((g) => g.items.length > 0);
    }

    return navGroups
      .map((g) => ({
        ...g,
        items: g.items.filter((it) => canAccessModule(it.id)),
      }))
      .filter((g) => g.items.length > 0);
  }, [activeRole, navGroups, canAccessModule, getGroupLabel, getModuleMeta]);

  const scopeLabel =
    activeScope === 'AUCUNE' || activeRole === 'CANDIDAT'
      ? {
          sigle: shell.unassignedSigle,
          nom: shell.unassignedNom,
          regime: dict.roles.CANDIDAT.toUpperCase(),
        }
      : activeScope === 'DREG' || !db.entityConfigs[activeScope]
        ? {
            sigle: shell.dregSigle,
            nom: dict.app.direction,
            regime: 'TRANSVERSAL',
          }
        : {
            sigle: db.entityConfigs[activeScope].sigle,
            nom: db.entityConfigs[activeScope].nomComplet,
            regime: db.entityConfigs[activeScope].systeme,
          };

  // Recherche globale intelligente Ctrl+K (Code, NIF, CIN, Nom, Acte, Module contextualisé)
  const commandResults = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    const matchedModules = (Object.keys(dict.modules) as ModuleId[])
      .filter((id) => canAccessModule(id))
      .map((id) => ({ id, ...getModuleMeta(id) }))
      .filter(
        (m) =>
          !q ||
          m.titre.toLowerCase().includes(q) ||
          m.navLabel.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q)
      )
      .slice(0, 6);

    if (activeRole === 'CANDIDAT') {
      return { matchedModules, matchedStudents: [] };
    }

    const visibleStudentPool = db.students.filter((s) =>
      canUserViewStudent({
        student: s,
        activeRole,
        activeScope,
        currentUser,
        courses: db.courses,
        enrollments: db.enrollments,
        grades: db.grades,
      })
    );

    const matchedStudents = q
      ? visibleStudentPool
          .filter(
            (s) =>
              s.codeEtudiant.toLowerCase().includes(q) ||
              s.nif.toLowerCase().includes(q) ||
              s.cin.toLowerCase().includes(q) ||
              `${s.prenom} ${s.nom}`.toLowerCase().includes(q) ||
              `${s.nom} ${s.prenom}`.toLowerCase().includes(q)
          )
          .slice(0, 6)
      : visibleStudentPool.slice(0, 4);

    return { matchedModules, matchedStudents };
  }, [
    cmdQuery,
    db.students,
    db.courses,
    db.enrollments,
    db.grades,
    activeRole,
    activeScope,
    currentUser,
    canAccessModule,
    getModuleMeta,
  ]);

  const currentModuleMeta = getModuleMeta(activeModule);

  const handleSelectNav = (id: ModuleId) => {
    setActiveModule(id);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* En-tête marque & sélecteur d'entité */}
      <div className="border-b border-[#E3E8EF] p-3.5 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {db.platformConfig.logoPlateformeDataUrl ? (
              <img
                src={db.platformConfig.logoPlateformeDataUrl}
                alt={db.platformConfig.nomApplication}
                className="h-9 w-9 shrink-0 rounded-lg border border-[#E3E8EF] bg-white object-contain p-0.5 dark:border-slate-700"
              />
            ) : (
              <OfficialSealSvg className="h-9 w-9 shrink-0" />
            )}
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="truncate font-display text-sm font-extrabold tracking-tight text-[#14307A] dark:text-white">
                  {db.platformConfig.nomApplication}
                </div>
                <div className="truncate text-[11px] text-[#64748B] dark:text-slate-400">
                  {db.platformConfig.sousTitrePlateforme}
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={
              sidebarCollapsed ? shell.expandMenu : shell.collapseMenu
            }
            className="hidden rounded-md p-1 text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] lg:inline-flex dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Sélecteur d'entité */}
        {!sidebarCollapsed && (
          <div className="mt-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-2.5 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="entity-switcher"
                className="text-[11px] font-medium text-[#64748B] dark:text-slate-400"
              >
                {shell.activeEntityLabel}
              </label>
              <span className="rounded bg-[#E8EEFB] px-1.5 py-0.5 text-[10px] font-bold text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                {scopeLabel.regime}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <div className="relative flex-1 min-w-0">
                <select
                  id="entity-switcher"
                  data-no-translate="true"
                  value={activeRole === 'CANDIDAT' ? 'AUCUNE' : activeScope}
                  disabled={
                    activeRole === 'CANDIDAT' ||
                    (activeRole === 'ETUDIANT' &&
                      (currentUser.admittedEntities?.length ?? 0) <= 1) ||
                    activeRole === 'PROFESSEUR' ||
                    activeRole === 'SECRETARIAT' ||
                    activeRole === 'DOYEN'
                  }
                  onChange={(e) => setActiveScope(e.target.value as ScopeEntity)}
                  className="w-full appearance-none rounded-md border border-[#E3E8EF] bg-white py-1.5 pl-2.5 pr-7 text-xs font-semibold text-[#0F172A] focus:border-[#14307A] focus:outline-none disabled:opacity-75 dark:border-slate-700 dark:bg-[#11192C] dark:text-white"
                >
                  {activeRole === 'CANDIDAT' || activeScope === 'AUCUNE' ? (
                    <option value="AUCUNE">{shell.noEntityOption}</option>
                  ) : activeRole === 'ETUDIANT' &&
                    (currentUser.admittedEntities?.length ?? 0) > 1 ? (
                    currentUser.admittedEntities!.map((eid) => {
                      const cfg = db.entityConfigs[eid];
                      return (
                        <option key={eid} value={eid}>
                          {cfg ? `${cfg.sigle} — ${cfg.nomComplet}` : eid}
                        </option>
                      );
                    })
                  ) : (
                    <>
                      {Object.values(db.entityConfigs).map((cfg) => (
                        <option key={cfg.id} value={cfg.id}>
                          {cfg.sigle} — {cfg.nomComplet}
                        </option>
                      ))}
                      <option value="DREG">
                        {shell.allEntitiesOption(Object.keys(db.entityConfigs).length)}
                      </option>
                    </>
                  )}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              </div>
              {canCreateEntity && (
                <button
                  type="button"
                  onClick={() => setCreateEntityOpen(true)}
                  title={shell.addEntityAria}
                  aria-label={shell.addEntityAria}
                  className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-md border border-dashed border-[#14307A]/45 bg-[#EEF4FF] text-[#14307A] transition-colors hover:bg-[#DCE8FF] dark:border-blue-500/50 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-950/80"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="mt-1 truncate text-[11px] text-[#64748B] dark:text-slate-400">
              {scopeLabel.nom}
            </div>
          </div>
        )}
      </div>

      {/* Groupes de menus */}
      <nav
        aria-label="Navigation principale"
        data-no-translate="true"
        className="flex-1 space-y-5 overflow-y-auto px-2.5 py-4"
      >
        {visibleGroups.map((group) => (
          <div key={group.key}>
            {!sidebarCollapsed && (
              <div className="mb-1.5 px-2.5 text-[11px] font-semibold tracking-wide text-[#64748B] dark:text-slate-400">
                {group.label}
              </div>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = activeModule === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectNav(item.id)}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium transition-colors ${
                        isActive
                          ? 'bg-[#14307A] text-white dark:bg-blue-600'
                          : 'text-[#334155] hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {item.icon}
                        {!sidebarCollapsed && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </span>
                      {!sidebarCollapsed && item.badge !== undefined && (
                        <span
                          className={`font-mono-tabular rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-[#475569] dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {activeRole === 'CANDIDAT' && (
          <div className="border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
            <button
              type="button"
              onClick={openPublicLanding}
              title={sidebarCollapsed ? shell.goHome : undefined}
              className="flex w-full items-center gap-2.5 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-2.5 py-2 text-left text-[13px] font-medium text-[#14307A] transition-colors hover:bg-[#E8EEFB] dark:border-slate-800 dark:bg-slate-900/60 dark:text-blue-300 dark:hover:bg-blue-950/50"
            >
              <Home className="h-4 w-4 shrink-0" />
              {!sidebarCollapsed && (
                <span className="truncate">{shell.goHome}</span>
              )}
            </button>
          </div>
        )}
      </nav>
    </div>
  );

  if (isSignedOut) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F8FB] p-4 text-[#0F172A] dark:bg-[#0B1120] dark:text-slate-100">
        <div className="w-full max-w-2xl rounded-2xl border border-[#E3E8EF] bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-[#11192C]">
          <div className="flex flex-col items-center border-b border-[#E3E8EF] pb-5 text-center dark:border-slate-800">
            {db.platformConfig.logoPlateformeDataUrl ? (
              <img
                src={db.platformConfig.logoPlateformeDataUrl}
                alt={db.platformConfig.nomApplication}
                className="h-14 w-14 rounded-xl border border-[#E3E8EF] bg-white object-contain p-1"
              />
            ) : (
              <OfficialSealSvg className="h-14 w-14" />
            )}
            <h1 className="font-display mt-3 text-xl font-bold text-[#14307A] dark:text-white">
              {db.platformConfig.nomApplication} — {shell.sessionClosedTitle}
            </h1>
            <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
              {dict.app.direction} · {dict.app.institution}
            </p>
          </div>

          <div className="mt-5 space-y-3">
            <div className="text-xs font-semibold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
              {shell.selectActiveAccount}
            </div>

            {db.users.filter((u) => u.actif).length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center dark:border-slate-700 dark:bg-slate-900/50">
                <p className="text-xs text-[#475569] dark:text-slate-300">
                  {shell.noActiveAccount}
                </p>
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                >
                  {shell.restoreDemoAccounts}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {db.users
                  .filter((u) => u.actif)
                  .map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => signInAsUser(u.id)}
                      className="flex items-center gap-3 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-left transition-colors hover:border-[#14307A] hover:bg-white dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-blue-500 dark:hover:bg-slate-900"
                    >
                      <UserAvatar
                        name={u.nomComplet}
                        photoDataUrl={u.photoDataUrl}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-[#0F172A] dark:text-white">
                          {u.nomComplet}
                        </div>
                        <div className="truncate text-[11px] text-[#14307A] dark:text-blue-400">
                          {dict.roles[u.role]} · {u.entityId}
                        </div>
                        <div className="truncate text-[11px] text-[#64748B] dark:text-slate-400">
                          {u.email}
                        </div>
                      </div>
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F6F8FB] text-[#0F172A] dark:bg-[#0B1120] dark:text-slate-100">
      {/* Sidebar Bureau */}
      <aside
        className={`no-print hidden shrink-0 border-r border-[#E3E8EF] bg-white transition-[width] duration-200 lg:sticky lg:top-0 lg:block lg:h-screen dark:border-slate-800 dark:bg-[#11192C] ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[272px]'
        }`}
      >
        {renderSidebarContent()}
      </aside>

      {/* Colonne principale */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barre supérieure */}
        <header className="no-print sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[#E3E8EF] bg-white/95 px-4 backdrop-blur-sm lg:gap-3 lg:px-5 dark:border-slate-800 dark:bg-[#11192C]/95">
          {/* Mobile (< 1024 px) : Logo + Nom de l'écran */}
          <div className="flex min-w-0 flex-1 items-center gap-2.5 lg:hidden">
            {db.platformConfig.logoPlateformeDataUrl ? (
              <img
                src={db.platformConfig.logoPlateformeDataUrl}
                alt={db.platformConfig.nomApplication}
                className="h-8 w-8 shrink-0 rounded-lg border border-[#E3E8EF] bg-white object-contain p-0.5 dark:border-slate-700"
              />
            ) : (
              <OfficialSealSvg className="h-8 w-8 shrink-0" />
            )}
            <div className="min-w-0" data-no-translate="true">
              <div className="truncate font-display text-sm font-bold text-[#0F172A] dark:text-white">
                {currentModuleMeta.titre}
              </div>
              <div className="truncate text-[11px] font-medium text-[#14307A] dark:text-blue-400">
                {scopeLabel.sigle} · {dict.roles[activeRole]}
              </div>
            </div>
          </div>

          {/* Bureau (>= 1024 px) : Fil d'Ariane borné sans collision */}
          <div className="hidden min-w-0 max-w-[200px] shrink items-center lg:flex xl:max-w-[280px]">
            <nav
              aria-label="Fil d'Ariane"
              data-no-translate="true"
              className="flex min-w-0 items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400"
            >
              <span className="shrink-0 font-semibold text-[#14307A] dark:text-blue-400">
                {scopeLabel.sigle}
              </span>
              <span className="shrink-0">/</span>
              <span className="truncate font-medium text-[#0F172A] dark:text-slate-200">
                {currentModuleMeta.titre}
              </span>
            </nav>
          </div>

          {/* Bureau : Recherche globale Ctrl+K fluide et bornée */}
          <button
            type="button"
            onClick={() => setIsCommandOpen(true)}
            className="hidden min-w-[160px] flex-1 max-w-sm items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#64748B] hover:border-[#14307A]/40 lg:flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {terms.globalSearchPlaceholder}
              </span>
            </span>
            <kbd className="shrink-0 rounded border border-[#E3E8EF] bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Ctrl+K
            </kbd>
          </button>

          {/* Outils barre supérieure */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Mobile : bouton recherche rapide */}
            <button
              type="button"
              onClick={() => setIsCommandOpen(true)}
              aria-label={shell.globalSearchAria}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E3E8EF] bg-white text-[#475569] hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14307A] lg:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:focus-visible:ring-blue-400"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Bureau : Sélecteur année académique */}
            <select
              aria-label={shell.academicYearAria}
              data-no-translate="true"
              value={activePeriodCode}
              onChange={(e) => setActivePeriodCode(e.target.value)}
              className="hidden rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] xl:block dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="2025-2026">{shell.periodCurrent}</option>
              <option value="2024-2025">{shell.periodClosed}</option>
            </select>

            {/* Bureau : Sélecteur de rôle de démonstration */}
            <div className="relative hidden lg:block">
              <select
                aria-label={shell.roleSelectorAria}
                data-no-translate="true"
                value={activeRole}
                onChange={(e) => switchRole(e.target.value as UserRole)}
                className="max-w-[168px] truncate rounded-lg border border-[#14307A]/25 bg-[#E8EEFB] px-2.5 py-1.5 text-xs font-semibold text-[#14307A] focus:outline-none dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
              >
                {(Object.keys(dict.roles) as UserRole[]).map((r) => (
                  <option key={r} value={r}>
                    {shell.rolePrefix} : {dict.roles[r]}
                  </option>
                ))}
              </select>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAccountMenuOpen(false);
                  setNotifOpen((o) => !o);
                }}
                aria-label="Notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-[#E3E8EF] bg-white text-[#475569] hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14307A] lg:h-8 lg:w-8 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:focus-visible:ring-blue-400"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifs > 0 && (
                  <span className="font-mono-tabular absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C8102E] px-1 text-[10px] font-bold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </button>
              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotifOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-[#E3E8EF] bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-[#11192C]">
                    <div className="flex items-center justify-between border-b border-[#E3E8EF] pb-2 dark:border-slate-800">
                      <span className="text-xs font-bold text-[#0F172A] dark:text-white">
                        {shell.notificationsLabel} ({unreadNotifs} {shell.unreadLabel})
                      </span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-medium text-[#14307A] hover:underline dark:text-blue-400"
                      >
                        {shell.markAllRead}
                      </button>
                    </div>
                    <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                      {scopedNotifications.length === 0 ? (
                        <div className="py-4 text-center text-xs text-[#64748B] dark:text-slate-400">
                          {shell.noNotif}
                        </div>
                      ) : (
                        scopedNotifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              if (n.moduleCible && canAccessModule(n.moduleCible)) {
                                setActiveModule(n.moduleCible);
                              }
                              setNotifOpen(false);
                            }}
                            className={`w-full rounded-lg border p-2.5 text-left text-xs transition-colors ${
                              n.lue
                                ? 'border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-slate-900/40'
                                : 'border-[#14307A]/20 bg-[#E8EEFB]/40 dark:border-blue-900 dark:bg-blue-950/30'
                            }`}
                          >
                            <div className="font-semibold text-[#0F172A] dark:text-white">
                              {n.titre}
                            </div>
                            <div className="mt-0.5 text-[#475569] dark:text-slate-400">
                              {n.message}
                            </div>
                            <div className="mt-1 text-[10px] text-[#64748B] dark:text-slate-400">
                              {n.date}
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Sélecteur de langue persistant (Desktop & tablette) */}
            <LanguageSelector
              variant="compact"
              id="app-lang-select"
              className="hidden sm:inline-flex"
            />

            {/* Aide / Visite guidée (Bureau uniquement, disponible dans « Plus » sur mobile) */}
            <button
              type="button"
              onClick={() => setIsTourOpen(true)}
              aria-label={shell.tourAria}
              className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[#E3E8EF] bg-white text-[#475569] hover:bg-slate-50 lg:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            {/* Bascule mode sombre (Bureau uniquement, disponible dans « Plus » sur mobile) */}
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={shell.themeAria}
              className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[#E3E8EF] bg-white text-[#475569] hover:bg-slate-50 lg:inline-flex dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Photo de profil cliquable */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setAccountMenuOpen((o) => !o);
                }}
                aria-expanded={accountMenuOpen}
                aria-label={shell.profileMenuAria}
                className="flex h-10 items-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-white px-1.5 text-left hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14307A] lg:h-8 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
              >
                <UserAvatar
                  name={currentUser.nomComplet}
                  photoDataUrl={currentUser.photoDataUrl}
                  size="xs"
                />
                <ChevronDown className="hidden h-3.5 w-3.5 text-[#64748B] sm:block dark:text-slate-400" />
              </button>

              {accountMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAccountMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-xl border border-[#E3E8EF] bg-white shadow-xl dark:border-slate-700 dark:bg-[#11192C]">
                    <div className="flex items-center gap-3 border-b border-[#E3E8EF] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
                      <UserAvatar
                        name={currentUser.nomComplet}
                        photoDataUrl={currentUser.photoDataUrl}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-[#0F172A] dark:text-white">
                          {currentUser.nomComplet}
                        </div>
                        <div className="truncate text-[11px] font-medium text-[#14307A] dark:text-blue-400">
                          {dict.roles[activeRole]}
                        </div>
                        <div className="truncate text-[11px] text-[#64748B] dark:text-slate-400">
                          {currentUser.email}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-0.5 p-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setActiveModule(
                            activeRole === 'CANDIDAT' ? 'candidat_profil' : 'profile'
                          );
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-[#0F172A] hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                      >
                        <User className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                        <span>{shell.myProfilePhoto}</span>
                      </button>

                      {canAccessModule('constants') && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            setActiveModule('constants');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-[#0F172A] hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                        >
                          <Sliders className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                          <span>{shell.entitySettings}</span>
                        </button>
                      )}

                      {activeRole === 'ADMIN' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            setActiveModule('platform_config');
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-[#0F172A] hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                        >
                          <Cog className="h-4 w-4 text-[#C9971C]" />
                          <span>{shell.globalConfig}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          openPublicLanding();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-[#0F172A] hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                      >
                        <Globe className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                        <span>{shell.viewPublicLanding}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setIsLocked(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-[#0F172A] hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                      >
                        <Lock className="h-4 w-4 text-[#475569] dark:text-slate-400" />
                        <span>{shell.lockSession}</span>
                      </button>

                      <div className="my-1 border-t border-[#E3E8EF] dark:border-slate-800" />

                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setConfirmSignOutModal(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-medium text-[#B45309] hover:bg-amber-50 dark:text-amber-300 dark:hover:bg-amber-950/30"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{shell.signOutMenu}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          setConfirmDeleteAccountModal(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left font-semibold text-[#C8102E] hover:bg-red-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span>{shell.deleteAccount}</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Bandeau info profil actif (Bureau uniquement pour garder la barre supérieure mobile épurée) */}
        <div className="no-print hidden flex-wrap items-center justify-between gap-2 border-b border-[#E3E8EF] bg-white/60 px-4 py-2 text-xs text-[#475569] lg:flex lg:px-6 dark:border-slate-800 dark:bg-[#0F172A]/60 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#0F172A] dark:text-slate-200">
              {currentUser.nomComplet}
            </span>
            <span>·</span>
            <span data-no-translate="true">{dict.roles[activeRole]}</span>
            <span>·</span>
            <span>
              {activeScope === 'AUCUNE' || activeRole === 'CANDIDAT'
                ? shell.candidateSubtitle
                : activeScope === 'DREG'
                  ? shell.dregTransversalSubtitle
                  : db.entityConfigs[activeScope as EntityCode]?.reglementResume ||
                    shell.defaultRegimeSubtitle}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsTourOpen(true)}
            className="text-xs font-medium text-[#14307A] hover:underline dark:text-blue-400"
          >
            {shell.guidedTourLink}
          </button>
        </div>

        {/* Contenu principal avec espace inférieur sécurisé pour la barre mobile */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 pb-24 lg:p-6 lg:pb-6">
          {db.platformConfig.banniereGlobaleActive &&
            db.platformConfig.banniereGlobaleTexte.trim() && (
              <div className="no-print mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#14307A]/20 bg-[#E8EEFB] px-4 py-2.5 text-xs text-[#14307A] dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 shrink-0" />
                  <span className="font-medium">
                    {db.platformConfig.banniereGlobaleTexte}
                  </span>
                </div>
                {activeRole === 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => setActiveModule('platform_config')}
                    className="shrink-0 font-semibold underline"
                  >
                    {shell.manageBanner}
                  </button>
                )}
              </div>
            )}

          {db.platformConfig.modeMaintenance && activeRole === 'ADMIN' && (
            <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-[#92400E] dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  <strong>{shell.maintenanceTitle}</strong> {shell.maintenanceBadge}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('platform_config')}
                className="rounded-md bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
              >
                {shell.maintenanceConfigure}
              </button>
            </div>
          )}

          {db.platformConfig.modeMaintenance && activeRole !== 'ADMIN' ? (
            <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm sm:p-8 dark:border-amber-900/60 dark:bg-[#11192C]">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-[#D97706] dark:bg-amber-950/40 dark:text-amber-300">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h1 className="font-display mt-4 text-lg font-bold text-[#0F172A] dark:text-white">
                {shell.maintenanceBlockedTitle}
              </h1>
              <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                {db.platformConfig.messageMaintenance}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => switchRole('ADMIN')}
                  className="rounded-lg bg-[#14307A] px-4 py-2 font-semibold text-white hover:bg-[#0F2561]"
                >
                  {shell.maintenanceSuperuserBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmSignOutModal(true)}
                  className="rounded-lg border border-[#E3E8EF] bg-white px-4 py-2 font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {shell.closeSessionBtn}
                </button>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Navigation mobile inférieure + panneau « Plus » (< 1024px) */}
      <MobileNavigation onOpenNotifications={() => setNotifOpen(true)} />

      {/* Palette de commandes Ctrl+K */}
      <Modal
        open={isCommandOpen}
        onClose={() => setIsCommandOpen(false)}
        title={shell.cmdTitle}
        subtitle={shell.cmdSubtitle}
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="search"
              autoFocus
              value={cmdQuery}
              onChange={(e) => setCmdQuery(e.target.value)}
              placeholder={shell.cmdPlaceholder}
              className="w-full rounded-lg border border-[#E3E8EF] bg-white py-2.5 pl-9 pr-3 text-sm focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {activeRole !== 'CANDIDAT' && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
                {activeRole === 'ETUDIANT'
                  ? shell.cmdStudentOwn
                  : activeRole === 'PROFESSEUR'
                    ? shell.cmdStudentProf
                    : shell.cmdStudentOther}
              </div>
              <div className="space-y-1">
                {commandResults.matchedStudents.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedStudentIdForDrawer(s.id);
                      setIsCommandOpen(false);
                    }}
                    className="flex w-full items-center justify-between gap-2 rounded-lg border border-transparent px-3 py-2 text-left text-xs hover:border-[#E3E8EF] hover:bg-slate-50 dark:hover:border-slate-800 dark:hover:bg-slate-800/50"
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-semibold text-[#0F172A] dark:text-white">
                        {s.prenom} {s.nom}
                      </span>
                      <span className="ml-2 text-[#64748B] dark:text-slate-400">
                        {s.entityId} · {s.niveauActuel}
                      </span>
                    </div>
                    <span className="font-mono-tabular shrink-0 text-[#14307A] dark:text-blue-400">
                      {s.codeEtudiant}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="mb-1.5 text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
              {shell.cmdModulesHeading}
            </div>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {commandResults.matchedModules.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setActiveModule(m.id);
                    setIsCommandOpen(false);
                  }}
                  className="rounded-lg border border-[#E3E8EF] px-3 py-2 text-left text-xs hover:border-[#14307A] dark:border-slate-800 dark:hover:border-blue-500"
                >
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    {m.titre}
                  </div>
                  <div className="truncate text-[11px] text-[#64748B] dark:text-slate-400">
                    {m.description}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </Modal>

      {/* Visite guidée / Aide rapide */}
      <Modal
        open={isTourOpen}
        onClose={() => setIsTourOpen(false)}
        title={shell.tourModalTitle}
        subtitle={shell.tourModalSubtitle}
        maxWidthClass="max-w-2xl"
        footer={
          <button
            type="button"
            onClick={() => setIsTourOpen(false)}
            className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
          >
            {shell.closeGuideBtn}
          </button>
        }
      >
        <div className="space-y-4 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
          <p>
            Bienvenue sur <strong>GP7 Web</strong>, la plateforme de gestion académique de la Direction du Bureau du Registraire (DReg) de l’Université d’État d’Haïti.
          </p>
          <ol className="list-decimal space-y-2 pl-5">
            <li>
              <strong>Changement d’entité et de régime :</strong> utilisez le sélecteur en haut à gauche pour basculer entre <em>FAMV</em> (Cohorte M ≥ 65), <em>FLA</em> (Cohorte M ≥ 60), <em>IERAH/ISSERS</em> (Crédit), <em>FASCH</em> (Crédit 30 cr. / 3 reprises) ou la <em>Vue DReg centrale</em>.
            </li>
            <li>
              <strong>Changement de rôle :</strong> testez instantanément l’application en tant qu’Administrateur, Registraire central, Doyen, Secrétariat, Professeur, Étudiant ou Auditeur via le sélecteur dans la barre supérieure.
            </li>
            <li>
              <strong>Parcours complet de démonstration :</strong> Imports admission (<code>admission.ueh.edu.ht</code>) → Vérification de dossier (Note 3) → Validation frais (Note 5) → Inscription pédagogique (Note 1 & 2) → Saisie/Import Excel des notes (Note 7) → Délibérations en masse → Acte académique A4 avec QR code → Statistiques mises à jour.
            </li>
          </ol>
        </div>
      </Modal>

      {/* Écran de verrouillage de session */}
      <Modal
        open={isLocked}
        onClose={() => {
          setIsLocked(false);
          setUnlockPin('');
          setShowUnlockPin(false);
          setUnlockError('');
        }}
        title={shell.lockModalTitle}
        subtitle={`${shell.lockUserPrefix} ${currentUser.nomComplet}`}
        maxWidthClass="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const expectedPin = currentUser.pinCode || '2025';
            if (unlockPin.trim() === expectedPin) {
              setIsLocked(false);
              setUnlockPin('');
              setShowUnlockPin(false);
              setUnlockError('');
            } else {
              setUnlockError(shell.lockPinInvalid());
            }
          }}
          className="space-y-4"
        >
          <div className="flex items-center gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
            <KeyRound className="h-5 w-5 shrink-0 text-[#14307A] dark:text-blue-400" />
            <div>
              {shell.lockPinNoticePrefix} {shell.lockPinNoticeSuffix}
            </div>
          </div>
          <div>
            <label
              htmlFor="session-unlock-pin"
              className="mb-1 block text-xs font-medium text-[#0F172A] dark:text-slate-200"
            >
              {shell.lockPinLabel}
            </label>
            <div className="relative">
              <input
                id="session-unlock-pin"
                type={showUnlockPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={8}
                autoFocus
                value={unlockPin}
                onChange={(e) => {
                  setUnlockPin(e.target.value.replace(/\D/g, '').slice(0, 8));
                  if (unlockError) setUnlockError('');
                }}
                placeholder="••••"
                className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 pr-10 text-sm text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowUnlockPin((prev) => !prev)}
                aria-label={showUnlockPin ? 'Masquer le code PIN' : 'Afficher le code PIN'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                {showUnlockPin ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {unlockError && (
              <p className="mt-1 text-xs text-[#C8102E] dark:text-rose-400">{unlockError}</p>
            )}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setIsLocked(false);
                setUnlockPin('');
                setShowUnlockPin(false);
                setUnlockError('');
              }}
              className="w-full rounded-lg border border-[#E3E8EF] bg-white py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50 sm:w-1/3 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              {shell.closeBtn}
            </button>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#14307A] py-2 text-xs font-semibold text-white hover:bg-[#0F2561] sm:w-2/3"
            >
              {shell.unlockBtn}
            </button>
          </div>
          <div className="border-t border-[#E3E8EF] pt-3 text-center dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setIsLocked(false);
                setUnlockPin('');
                setUnlockError('');
                setConfirmSignOutModal(true);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309] hover:underline dark:text-amber-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{shell.lockSignOutLink}</span>
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDangerModal
        open={confirmSignOutModal}
        onClose={() => setConfirmSignOutModal(false)}
        onConfirm={signOut}
        severity="SENSIBLE"
        title={shell.signOutModalTitle}
        description={shell.signOutModalDesc}
        targetSummary={`${currentUser.nomComplet} · ${currentUser.email}`}
        impacts={[shell.signOutImpact1, shell.signOutImpact2]}
        confirmLabel={shell.closeSessionBtn}
      />

      <ConfirmDangerModal
        open={confirmDeleteAccountModal}
        onClose={() => setConfirmDeleteAccountModal(false)}
        onConfirm={deleteCurrentUserAccount}
        severity="CRITIQUE"
        title={shell.deleteModalTitle}
        description={shell.deleteModalDesc}
        targetSummary={`${currentUser.nomComplet} (${currentUser.email})`}
        impacts={[shell.deleteImpact1, shell.deleteImpact2, shell.deleteImpact3]}
        requireCheckbox={shell.deleteCheckbox}
        requirePhrase="SUPPRIMER"
        confirmLabel={shell.deleteConfirmBtn}
      />

      <CreateEntityModal
        open={createEntityOpen}
        onClose={() => setCreateEntityOpen(false)}
        onCreated={(entityId) => setActiveScope(entityId)}
      />

      {/* Modale d'aperçu & export d'impression si window.print() est bloqué par l'iframe */}
      <PrintFallbackModal />

      {/* Notifications Toasts */}
      <div className="no-print fixed bottom-20 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0 lg:bottom-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-start justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-white p-3.5 shadow-lg dark:border-slate-700 dark:bg-[#11192C]"
          >
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F172A] dark:text-white">
                {t.titre}
              </div>
              {t.message && (
                <div className="mt-0.5 text-xs text-[#475569] dark:text-slate-300">
                  {t.message}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Fermer la notification"
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
