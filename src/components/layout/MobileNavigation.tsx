// Navigation mobile & petite tablette (< 1024px) : Barre inférieure fixe (5 emplacements) + Panneau latéral « Plus »
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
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
  LayoutDashboard,
  LayoutGrid,
  Library,
  Lock,
  LogOut,
  Megaphone,
  Moon,
  Newspaper,
  Plus,
  Printer,
  QrCode,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  Sliders,
  Sun,
  User,
  UserCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useGP7 } from '../../services/gp7Store';
import { MOBILE_BOTTOM_NAV_BY_ROLE } from '../../config/mobileNavConfig';
import { LocaleDictionary } from '../../i18n/translations';
import {
  AppLanguage,
  ModuleId,
  ScopeEntity,
  UserRole,
} from '../../types/academic';
import { UserAvatar } from '../ui/CommonUI';
import { ConfirmDangerModal } from '../ui/ConfirmDangerModal';
import { LanguageSelector } from '../ui/LanguageSelector';
import { CreateEntityModal } from '../settings/CreateEntityModal';

export const MODULE_ICON_MAP: Record<ModuleId, React.ReactNode> = {
  dashboard: <LayoutDashboard className="h-[22px] w-[22px] shrink-0" />,
  statistics: <BarChart3 className="h-[22px] w-[22px] shrink-0" />,
  admissions: <ClipboardCheck className="h-[22px] w-[22px] shrink-0" />,
  students: <Users className="h-[22px] w-[22px] shrink-0" />,
  enrollment: <CheckSquare className="h-[22px] w-[22px] shrink-0" />,
  verification: <UserCheck className="h-[22px] w-[22px] shrink-0" />,
  statuses: <Activity className="h-[22px] w-[22px] shrink-0" />,
  movements: <FolderSync className="h-[22px] w-[22px] shrink-0" />,
  structure: <Building2 className="h-[22px] w-[22px] shrink-0" />,
  courses: <BookOpen className="h-[22px] w-[22px] shrink-0" />,
  calendar: <CalendarDays className="h-[22px] w-[22px] shrink-0" />,
  timetable: <Clock className="h-[22px] w-[22px] shrink-0" />,
  professors: <GraduationCap className="h-[22px] w-[22px] shrink-0" />,
  assignments: <ClipboardList className="h-[22px] w-[22px] shrink-0" />,
  library: <Library className="h-[22px] w-[22px] shrink-0" />,
  articles: <Newspaper className="h-[22px] w-[22px] shrink-0" />,
  exams: <BookMarked className="h-[22px] w-[22px] shrink-0" />,
  grades: <FileSpreadsheet className="h-[22px] w-[22px] shrink-0" />,
  deliberations: <Scale className="h-[22px] w-[22px] shrink-0" />,
  theses: <Award className="h-[22px] w-[22px] shrink-0" />,
  acts_generator: <FileBadge2 className="h-[22px] w-[22px] shrink-0" />,
  acts_registry: <QrCode className="h-[22px] w-[22px] shrink-0" />,
  printable_sheets: <Printer className="h-[22px] w-[22px] shrink-0" />,
  payments: <CreditCard className="h-[22px] w-[22px] shrink-0" />,
  users: <UserCog className="h-[22px] w-[22px] shrink-0" />,
  constants: <Sliders className="h-[22px] w-[22px] shrink-0" />,
  platform_config: <Cog className="h-[22px] w-[22px] shrink-0" />,
  audit: <ShieldAlert className="h-[22px] w-[22px] shrink-0" />,
  communication: <Megaphone className="h-[22px] w-[22px] shrink-0" />,
  imports_exports: <FileCheck2 className="h-[22px] w-[22px] shrink-0" />,
  profile: <User className="h-[22px] w-[22px] shrink-0" />,
  settings_help: <Settings className="h-[22px] w-[22px] shrink-0" />,
  candidat_intro: <Info className="h-[22px] w-[22px] shrink-0" />,
  candidat_profil: <User className="h-[22px] w-[22px] shrink-0" />,
  candidat_inscriptions: <FilePlus2 className="h-[22px] w-[22px] shrink-0" />,
  candidat_resultats: <Award className="h-[22px] w-[22px] shrink-0" />,
};

export interface NavGroupMeta {
  key: keyof LocaleDictionary['groupesMenu'];
  moduleIds: ModuleId[];
}

export const NAV_GROUPS_STRUCTURE: NavGroupMeta[] = [
  { key: 'PILOTAGE', moduleIds: ['dashboard', 'statistics'] },
  {
    key: 'SCOLARITE',
    moduleIds: ['admissions', 'students', 'enrollment', 'verification', 'statuses', 'movements'],
  },
  {
    key: 'ENSEIGNEMENT',
    moduleIds: ['structure', 'courses', 'calendar', 'timetable', 'professors', 'library', 'articles'],
  },
  {
    key: 'EVALUATIONS',
    moduleIds: ['assignments', 'exams', 'grades', 'deliberations', 'theses'],
  },
  {
    key: 'ACTES',
    moduleIds: ['acts_generator', 'acts_registry', 'printable_sheets'],
  },
  { key: 'FINANCES', moduleIds: ['payments'] },
  {
    key: 'ADMINISTRATION',
    moduleIds: [
      'users',
      'constants',
      'platform_config',
      'audit',
      'communication',
      'imports_exports',
      'profile',
      'settings_help',
    ],
  },
];

const MOBILE_COPY: Record<
  AppLanguage,
  {
    navAria: string;
    secondaryActiveAria: string;
    more: string;
    drawerAria: string;
    unassigned: string;
    dregCentral: string;
    noEntity: string;
    dregCentralView: (count: number) => string;
    viewProfile: string;
    closePanel: string;
    goHome: string;
    viewPublicLanding: string;
    activeEntity: string;
    addEntity: string;
    demoRole: string;
    languageLabel: string;
    filterPlaceholder: string;
    recentlyViewed: string;
    noMatch: (q: string) => string;
    theme: string;
    alerts: string;
    help: string;
    lock: string;
    exit: string;
    signOutTitle: string;
    signOutDesc: string;
    signOutBtn: string;
    slotLabels: Record<string, string>;
  }
> = {
  FR: {
    navAria: 'Navigation principale mobile',
    secondaryActiveAria: 'Module secondaire actif',
    more: 'Plus',
    drawerAria: 'Menu complet GP7 Web',
    unassigned: 'Non rattaché',
    dregCentral: 'DReg Centrale',
    noEntity: 'Aucune entité rattachée',
    dregCentralView: (n) => `Vue DReg centrale (${n} entités)`,
    viewProfile: 'Voir mon profil',
    closePanel: 'Fermer le panneau',
    goHome: 'Aller à l’accueil',
    viewPublicLanding: 'Voir l’accueil public GP7 Web',
    activeEntity: 'Entité active',
    addEntity: 'Ajouter une nouvelle entité UEH',
    demoRole: 'Rôle de démonstration',
    languageLabel: 'Langue de l’interface',
    filterPlaceholder: 'Filtrer les modules autorisés…',
    recentlyViewed: 'Récemment consultés',
    noMatch: (q) => `Aucun module ne correspond à « ${q} ».`,
    theme: 'Thème',
    alerts: 'Alertes',
    help: 'Aide',
    lock: 'Verrou',
    exit: 'Sortir',
    signOutTitle: 'Fermer la session GP7 Web ?',
    signOutDesc:
      'Vous allez être déconnecté de votre session active et redirigé vers la page d’accueil publique.',
    signOutBtn: 'Fermer la session',
    slotLabels: {},
  },
  EN: {
    navAria: 'Mobile primary navigation',
    secondaryActiveAria: 'Secondary module active',
    more: 'More',
    drawerAria: 'Full GP7 Web menu',
    unassigned: 'Unassigned',
    dregCentral: 'Central DReg',
    noEntity: 'No entity assigned',
    dregCentralView: (n) => `Central DReg view (${n} entities)`,
    viewProfile: 'View my profile',
    closePanel: 'Close panel',
    goHome: 'Go to homepage',
    viewPublicLanding: 'View GP7 Web public homepage',
    activeEntity: 'Active entity',
    addEntity: 'Add new UEH entity',
    demoRole: 'Demo role',
    languageLabel: 'Interface language',
    filterPlaceholder: 'Filter authorized modules…',
    recentlyViewed: 'Recently viewed',
    noMatch: (q) => `No module matches "${q}".`,
    theme: 'Theme',
    alerts: 'Alerts',
    help: 'Help',
    lock: 'Lock',
    exit: 'Sign out',
    signOutTitle: 'Sign out of GP7 Web?',
    signOutDesc:
      'You will be signed out of your active session and redirected to the public homepage.',
    signOutBtn: 'Sign out',
    slotLabels: {
      Accueil: 'Home',
      Étudiants: 'Students',
      Utilisateurs: 'Users',
      Audit: 'Audit',
      Actes: 'Records',
      Rapports: 'Reports',
      Délibérations: 'Deliberations',
      Inscriptions: 'Applications',
      Paiements: 'Payments',
      'Mes cours': 'Courses',
      Notes: 'Grades',
      'Mes étudiants': 'Students',
      'Mes notes': 'My grades',
      Inscription: 'Enroll',
      'Mon dossier': 'My record',
      Intro: 'Intro',
      'Mon Profil': 'My Profile',
      Résultats: 'Results',
    },
  },
  HT: {
    navAria: 'Navigasyon prensipal mobil',
    secondaryActiveAria: 'Modil segondè aktif',
    more: 'Plis',
    drawerAria: 'Meni konplè GP7 Web',
    unassigned: 'San antite',
    dregCentral: 'DReg Santral',
    noEntity: 'Okenn antite atache',
    dregCentralView: (n) => `Vi DReg santral (${n} antite)`,
    viewProfile: 'Wè pwofil mwen',
    closePanel: 'Fèmen pano a',
    goHome: 'Ale nan akèy la',
    viewPublicLanding: 'Wè paj akèy piblik GP7 Web',
    activeEntity: 'Antite aktif',
    addEntity: 'Ajoute yon nouvo antite UEH',
    demoRole: 'Wòl demonstrasyon',
    languageLabel: 'Lang entèfas la',
    filterPlaceholder: 'Filtre modil otorize yo…',
    recentlyViewed: 'Konsilte dènyèman',
    noMatch: (q) => `Okenn modil pa koresponn ak « ${q} ».`,
    theme: 'Tèm',
    alerts: 'Alèt',
    help: 'Èd',
    lock: 'Kadna',
    exit: 'Soti',
    signOutTitle: 'Fèmen sesyon GP7 Web la ?',
    signOutDesc:
      'Ou pral dekonekte ak sesyon aktif ou a epi retounen sou paj akèy piblik la.',
    signOutBtn: 'Fèmen sesyon an',
    slotLabels: {
      Accueil: 'Akèy',
      Étudiants: 'Etidyan',
      Utilisateurs: 'Itilizatè',
      Audit: 'Odit',
      Actes: 'Ak',
      Rapports: 'Rapò',
      Délibérations: 'Deliberasyon',
      Inscriptions: 'Enskripsyon',
      Paiements: 'Pèman',
      'Mes cours': 'Kou mwen',
      Notes: 'Nòt',
      'Mes étudiants': 'Etidyan m',
      'Mes notes': 'Nòt mwen',
      Inscription: 'Enskripsyon',
      'Mon dossier': 'Dosye mwen',
      Intro: 'Entwo',
      'Mon Profil': 'Pwofil mwen',
      Résultats: 'Rezilta',
    },
  },
  ES: {
    navAria: 'Navegación principal móvil',
    secondaryActiveAria: 'Módulo secundario activo',
    more: 'Más',
    drawerAria: 'Menú completo GP7 Web',
    unassigned: 'Sin asignar',
    dregCentral: 'DReg Central',
    noEntity: 'Ninguna entidad asignada',
    dregCentralView: (n) => `Vista DReg central (${n} entidades)`,
    viewProfile: 'Ver mi perfil',
    closePanel: 'Cerrar el panel',
    goHome: 'Ir al inicio',
    viewPublicLanding: 'Ver inicio público de GP7 Web',
    activeEntity: 'Entidad activa',
    addEntity: 'Agregar nueva entidad UEH',
    demoRole: 'Rol de demostración',
    languageLabel: 'Idioma de la interfaz',
    filterPlaceholder: 'Filtrar módulos autorizados…',
    recentlyViewed: 'Consultados recientemente',
    noMatch: (q) => `Ningún módulo coincide con « ${q} ».`,
    theme: 'Tema',
    alerts: 'Alertas',
    help: 'Ayuda',
    lock: 'Bloquear',
    exit: 'Salir',
    signOutTitle: '¿Cerrar la sesión de GP7 Web?',
    signOutDesc:
      'Se cerrará su sesión activa y será redirigido a la página de inicio pública.',
    signOutBtn: 'Cerrar sesión',
    slotLabels: {
      Accueil: 'Inicio',
      Étudiants: 'Estudiantes',
      Utilisateurs: 'Usuarios',
      Audit: 'Auditoría',
      Actes: 'Actas',
      Rapports: 'Informes',
      Délibérations: 'Deliberaciones',
      Inscriptions: 'Inscripciones',
      Paiements: 'Pagos',
      'Mes cours': 'Mis cursos',
      Notes: 'Notas',
      'Mes étudiants': 'Estudiantes',
      'Mes notes': 'Mis notas',
      Inscription: 'Matrícula',
      'Mon dossier': 'Mi expediente',
      Intro: 'Intro',
      'Mon Profil': 'Mi Perfil',
      Résultats: 'Resultados',
    },
  },
};

const FORM_MODULES: ModuleId[] = [
  'admissions',
  'enrollment',
  'assignments',
  'grades',
  'constants',
  'platform_config',
  'users',
  'verification',
  'acts_generator',
];

interface MobileNavigationProps {
  onOpenNotifications: () => void;
}

export const MobileNavigation: React.FC<MobileNavigationProps> = ({
  onOpenNotifications,
}) => {
  const {
    db,
    activeScope,
    setActiveScope,
    activeModule,
    setActiveModule,
    recentModules,
    activeRole,
    switchRole,
    currentUser,
    openPublicLanding,
    signOut,
    darkMode,
    toggleDarkMode,
    setIsLocked,
    setIsTourOpen,
    canAccessModule,
    getModuleMeta,
    getGroupLabel,
    language,
    dict,
  } = useGP7();

  const copy = MOBILE_COPY[language];

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [moduleSearch, setModuleSearch] = useState('');
  const [barHiddenByScroll, setBarHiddenByScroll] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [createEntityOpen, setCreateEntityOpen] = useState(false);

  const canCreateEntity =
    activeRole === 'ADMIN' || activeRole === 'REGISTRAIRE_CENTRAL';

  const lastScrollY = useRef(0);
  const touchStartX = useRef<number | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const unreadNotifs = useMemo(
    () =>
      db.notifications.filter(
        (n) =>
          !n.lue &&
          (activeScope === 'DREG' ||
            n.entityId === 'DREG' ||
            n.entityId === activeScope) &&
          (!n.moduleCible || canAccessModule(n.moduleCible))
      ).length,
    [db.notifications, activeScope, canAccessModule]
  );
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

  // 4 liens principaux autorisés selon le rôle actif
  const primarySlots = useMemo(() => {
    const raw = MOBILE_BOTTOM_NAV_BY_ROLE[activeRole] || [];
    return raw.filter((slot) => canAccessModule(slot.moduleId)).slice(0, 4);
  }, [activeRole, canAccessModule]);

  const primaryModuleIds = useMemo(
    () => new Set(primarySlots.map((s) => s.moduleId)),
    [primarySlots]
  );

  // Le bouton « Plus » est actif si le panneau est ouvert ou si le module courant n'est pas dans les 4 liens principaux
  const isPlusActive = drawerOpen || !primaryModuleIds.has(activeModule);

  // Tous les autres modules autorisés (strictement sans duplication avec la barre inférieure)
  const groupedOtherModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    const groups: NavGroupMeta[] =
      activeRole === 'CANDIDAT'
        ? [
            {
              key: 'PILOTAGE',
              moduleIds: [
                'candidat_intro',
                'candidat_profil',
                'candidat_inscriptions',
                'candidat_resultats',
              ],
            },
          ]
        : NAV_GROUPS_STRUCTURE;

    return groups
      .map((group) => {
        const items = group.moduleIds
          .filter((modId) => {
            if (!canAccessModule(modId)) return false;
            // Lors d'une recherche, on cherche dans tous les modules autorisés ; sinon uniquement ceux absents de la barre inférieure
            if (!q && primaryModuleIds.has(modId)) return false;
            if (q) {
              const meta = getModuleMeta(modId);
              return (
                meta.titre.toLowerCase().includes(q) ||
                meta.navLabel.toLowerCase().includes(q) ||
                meta.description.toLowerCase().includes(q)
              );
            }
            return true;
          })
          .map((modId) => ({
            id: modId,
            ...getModuleMeta(modId),
          }));
        return { ...group, label: getGroupLabel(group.key), items };
      })
      .filter((g) => g.items.length > 0);
  }, [activeRole, canAccessModule, primaryModuleIds, moduleSearch, getModuleMeta, getGroupLabel]);

  const visibleRecentModules = useMemo(
    () =>
      recentModules
        .filter((m) => canAccessModule(m))
        .slice(0, 3),
    [recentModules, canAccessModule]
  );

  // Gestion du défilement intelligent (longues listes vs formulaires)
  useEffect(() => {
    const handleScroll = () => {
      const currY = window.scrollY;
      const delta = currY - lastScrollY.current;
      lastScrollY.current = currY;

      if (FORM_MODULES.includes(activeModule) || currY < 80) {
        setBarHiddenByScroll(false);
        return;
      }
      if (delta > 16 && currY > 140) {
        setBarHiddenByScroll(true);
      } else if (delta < -10) {
        setBarHiddenByScroll(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeModule]);

  // Détection clavier virtuel mobile via visualViewport
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => {
      const isKb = vv.height < window.innerHeight * 0.76;
      setKeyboardOpen(isKb);
    };
    vv.addEventListener('resize', onResize);
    return () => vv.removeEventListener('resize', onResize);
  }, []);

  // Blocage du scroll du fond, touche Échap et gestion du focus lorsque le panneau « Plus » est ouvert
  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const timer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const getBadgeCount = (
    source?: 'pendingPayments' | 'pendingAdmissions' | 'unreadNotifs'
  ): number => {
    if (source === 'pendingPayments') return pendingPayments;
    if (source === 'pendingAdmissions') return pendingAdmissions;
    if (source === 'unreadNotifs') return unreadNotifs;
    return 0;
  };

  const scopeMeta =
    activeScope === 'AUCUNE' || activeRole === 'CANDIDAT'
      ? { sigle: copy.unassigned, regime: dict.roles.CANDIDAT.toUpperCase() }
      : activeScope === 'DREG' || !db.entityConfigs[activeScope]
        ? { sigle: copy.dregCentral, regime: 'TRANSVERSAL' }
        : {
            sigle: db.entityConfigs[activeScope].sigle,
            regime: db.entityConfigs[activeScope].systeme,
          };

  const hideBottomBar = !drawerOpen && (keyboardOpen || barHiddenByScroll);

  return (
    <>
      {/* 1. Barre inférieure fixe (< 1024 px uniquement) */}
      <nav
        aria-label={copy.navAria}
        data-no-translate="true"
        className={`no-print fixed inset-x-0 bottom-0 z-40 border-t border-[#E3E8EF] bg-white/95 shadow-[0_-4px_20px_rgba(15,23,42,0.07)] backdrop-blur-md transition-transform duration-200 lg:hidden dark:border-slate-800 dark:bg-[#11192C]/95 dark:shadow-[0_-4px_20px_rgba(0,0,0,0.4)] ${
          hideBottomBar ? 'translate-y-full' : 'translate-y-0'
        }`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto grid h-[64px] max-w-lg grid-cols-5 items-center px-1">
          {primarySlots.map((slot) => {
            const isActive = activeModule === slot.moduleId && !drawerOpen;
            const badge = getBadgeCount(slot.badgeSource);
            const localizedSlotLabel = copy.slotLabels[slot.label] || slot.label;
            return (
              <button
                key={slot.moduleId}
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setActiveModule(slot.moduleId);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex min-h-[48px] min-w-[48px] flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14307A] ${
                  isActive
                    ? 'text-[#14307A] dark:text-blue-300'
                    : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <span
                  className={`relative flex h-7 w-11 items-center justify-center rounded-full transition-all duration-150 ${
                    isActive
                      ? 'bg-[#E8EEFB] scale-105 dark:bg-blue-950/80'
                      : 'group-active:scale-95'
                  }`}
                >
                  {MODULE_ICON_MAP[slot.moduleId]}
                  {badge > 0 && (
                    <span className="font-mono-tabular absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C8102E] px-1 text-[10px] font-bold text-white">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </span>
                <span
                  className={`max-w-full truncate text-[11px] leading-tight ${
                    isActive ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {localizedSlotLabel}
                </span>
              </button>
            );
          })}

          {/* Emplacement 5 : Toujours le bouton « Plus » */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-expanded={drawerOpen}
            aria-controls="mobile-more-drawer"
            className={`group flex min-h-[48px] min-w-[48px] flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14307A] ${
              isPlusActive
                ? 'text-[#14307A] dark:text-blue-300'
                : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <span
              className={`relative flex h-7 w-11 items-center justify-center rounded-full transition-all duration-150 ${
                isPlusActive
                  ? 'bg-[#E8EEFB] scale-105 dark:bg-blue-950/80'
                  : 'group-active:scale-95'
              }`}
            >
              <LayoutGrid className="h-[22px] w-[22px] shrink-0" />
              {unreadNotifs > 0 && (
                <span className="font-mono-tabular absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C8102E] px-1 text-[10px] font-bold text-white">
                  {unreadNotifs}
                </span>
              )}
              {!drawerOpen && !primaryModuleIds.has(activeModule) && (
                <span
                  aria-label={copy.secondaryActiveAria}
                  className="absolute bottom-0.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#14307A] dark:bg-blue-300"
                />
              )}
            </span>
            <span
              className={`text-[11px] leading-tight ${
                isPlusActive ? 'font-bold' : 'font-medium'
              }`}
            >
              {copy.more}
            </span>
          </button>
        </div>
      </nav>

      {/* 2. Panneau latéral « Plus » depuis la droite (85 % de largeur, max 380 px) */}
      <div
        id="mobile-more-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={copy.drawerAria}
        className={`no-print fixed inset-0 z-50 transition-opacity duration-[250ms] lg:hidden ${
          drawerOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      >
        {/* Fond assombri */}
        <div
          className="fixed inset-0 bg-slate-950/55 backdrop-blur-[1px]"
          onClick={() => setDrawerOpen(false)}
        />

        {/* Panneau coulissant depuis la droite */}
        <aside
          data-no-translate="true"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
            if (endX - touchStartX.current > 65) {
              setDrawerOpen(false);
            }
            touchStartX.current = null;
          }}
          className={`fixed inset-y-0 right-0 flex w-[85vw] max-w-[380px] flex-col overflow-x-hidden border-l border-[#E3E8EF] bg-white shadow-2xl transition-transform duration-[250ms] ease-out dark:border-slate-800 dark:bg-[#11192C] ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          {/* 1. En-tête : avatar cliquable, nom, rôle actif, entité active */}
          <div className="flex items-start justify-between gap-3 border-b border-[#E3E8EF] p-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                setActiveModule(
                  activeRole === 'CANDIDAT' ? 'candidat_profil' : 'profile'
                );
              }}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60"
            >
              <UserAvatar
                name={currentUser.nomComplet}
                photoDataUrl={currentUser.photoDataUrl}
                size="md"
              />
              <div className="min-w-0">
                <div className="truncate font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  {currentUser.nomComplet}
                </div>
                <div className="truncate text-xs text-[#475569] dark:text-slate-300">
                  {dict.roles[activeRole]}
                </div>
                <div className="mt-0.5 text-[11px] font-semibold text-[#14307A] dark:text-blue-400">
                  {scopeMeta.sigle} · {copy.viewProfile}
                </div>
              </div>
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label={copy.closePanel}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#475569] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="border-b border-[#E3E8EF] bg-[#F8FAFC]/70 px-4 py-2 dark:border-slate-800 dark:bg-slate-900/50">
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                openPublicLanding();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E3E8EF] bg-white px-3 py-1.5 text-xs font-semibold text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
            >
              {activeRole === 'CANDIDAT' ? (
                <>
                  <Home className="h-3.5 w-3.5" />
                  <span>{copy.goHome}</span>
                </>
              ) : (
                <>
                  <Globe className="h-3.5 w-3.5" />
                  <span>{copy.viewPublicLanding}</span>
                </>
              )}
            </button>
          </div>

          {/* Contenu scrollable du panneau */}
          <div className="flex-1 space-y-5 overflow-y-auto p-4">
            {/* 2. Sélecteur d'entité + Sélecteur de rôle + Langue */}
            <div className="space-y-2.5 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/60">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[#475569] dark:text-slate-400">
                  <label htmlFor="mobile-entity-select">{copy.activeEntity}</label>
                  <span className="rounded bg-[#E8EEFB] px-1.5 py-0.5 text-[10px] font-bold text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                    {scopeMeta.regime}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1 min-w-0">
                    <select
                      id="mobile-entity-select"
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
                      className="w-full appearance-none rounded-lg border border-[#E3E8EF] bg-white py-2 pl-3 pr-8 text-xs font-semibold text-[#0F172A] disabled:opacity-70 dark:border-slate-700 dark:bg-[#11192C] dark:text-white"
                    >
                      {activeRole === 'CANDIDAT' || activeScope === 'AUCUNE' ? (
                        <option value="AUCUNE">{copy.noEntity}</option>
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
                            {copy.dregCentralView(Object.keys(db.entityConfigs).length)}
                          </option>
                        </>
                      )}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  </div>
                  {canCreateEntity && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        setCreateEntityOpen(true);
                      }}
                      title={copy.addEntity}
                      aria-label={copy.addEntity}
                      className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-lg border border-dashed border-[#14307A]/45 bg-[#EEF4FF] text-[#14307A] transition-colors hover:bg-[#DCE8FF] dark:border-blue-500/50 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-950/80"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="mobile-role-select"
                  className="mb-1 block text-[11px] font-semibold text-[#475569] dark:text-slate-400"
                >
                  {copy.demoRole}
                </label>
                <div className="relative">
                  <select
                    id="mobile-role-select"
                    value={activeRole}
                    onChange={(e) => switchRole(e.target.value as UserRole)}
                    className="w-full appearance-none rounded-lg border border-[#14307A]/25 bg-[#E8EEFB] py-2 pl-3 pr-8 text-xs font-semibold text-[#14307A] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    {(Object.keys(dict.roles) as UserRole[]).map((r) => (
                      <option key={r} value={r}>
                        {dict.roles[r]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#14307A] dark:text-blue-300" />
                </div>
              </div>

              <div>
                <label
                  htmlFor="mobile-lang-select"
                  className="mb-1 block text-[11px] font-semibold text-[#475569] dark:text-slate-400"
                >
                  {copy.languageLabel}
                </label>
                <LanguageSelector variant="full" id="mobile-lang-select" className="w-full" />
              </div>
            </div>

            {/* 3. Champ de recherche instantanée des modules */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="search"
                value={moduleSearch}
                onChange={(e) => setModuleSearch(e.target.value)}
                placeholder={copy.filterPlaceholder}
                className="w-full rounded-lg border border-[#E3E8EF] bg-white py-2 pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            {/* 5. Section « Récemment consultés » (3 derniers modules) */}
            {!moduleSearch.trim() && visibleRecentModules.length > 0 && (
              <div>
                <div className="mb-2 text-[11px] font-semibold tracking-wide text-[#64748B] dark:text-slate-400">
                  {copy.recentlyViewed}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {visibleRecentModules.map((modId) => {
                    const isCurrent = activeModule === modId;
                    return (
                      <button
                        key={modId}
                        type="button"
                        onClick={() => {
                          setActiveModule(modId);
                          setDrawerOpen(false);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                          isCurrent
                            ? 'border-[#14307A] bg-[#E8EEFB] text-[#14307A] dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                            : 'border-[#E3E8EF] bg-white text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        <span className="scale-75">{MODULE_ICON_MAP[modId]}</span>
                        <span className="truncate">{getModuleMeta(modId).navLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. Tous les autres modules autorisés groupés comme la barre latérale */}
            <div className="space-y-4">
              {groupedOtherModules.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#64748B] dark:text-slate-400">
                  {copy.noMatch(moduleSearch)}
                </p>
              ) : (
                groupedOtherModules.map((group) => (
                  <div key={group.key}>
                    <div className="mb-1.5 text-[11px] font-semibold tracking-wide text-[#64748B] dark:text-slate-400">
                      {group.label}
                    </div>
                    <div className="space-y-1">
                      {group.items.map((item) => {
                        const isActive = activeModule === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setActiveModule(item.id);
                              setDrawerOpen(false);
                            }}
                            className={`flex w-full items-start gap-3 rounded-xl border p-2.5 text-left transition-colors ${
                              isActive
                                ? 'border-[#14307A] bg-[#E8EEFB]/70 text-[#14307A] dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-200'
                                : 'border-transparent hover:border-[#E3E8EF] hover:bg-slate-50 dark:hover:border-slate-800 dark:hover:bg-slate-800/40'
                            }`}
                          >
                            <span
                              className={`mt-0.5 shrink-0 scale-90 ${
                                isActive
                                  ? 'text-[#14307A] dark:text-blue-300'
                                  : 'text-[#475569] dark:text-slate-400'
                              }`}
                            >
                              {MODULE_ICON_MAP[item.id]}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold text-[#0F172A] dark:text-white">
                                {item.titre}
                              </div>
                              <div className="line-clamp-1 text-[11px] text-[#64748B] dark:text-slate-400">
                                {item.description}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 6. Pied de panneau : mode sombre, notifications, aide, verrouillage, déconnexion */}
          <div className="grid grid-cols-5 gap-1 border-t border-[#E3E8EF] bg-[#F8FAFC] p-2.5 dark:border-slate-800 dark:bg-slate-900/80">
            <button
              type="button"
              onClick={toggleDarkMode}
              className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium text-[#475569] hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
              <span>{copy.theme}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                onOpenNotifications();
              }}
              className="relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium text-[#475569] hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifs > 0 && (
                <span className="absolute right-3 top-1.5 h-2 w-2 rounded-full bg-[#C8102E]" />
              )}
              <span>{copy.alerts}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                setIsTourOpen(true);
              }}
              className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium text-[#475569] hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <HelpCircle className="h-4 w-4" />
              <span>{copy.help}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                setIsLocked(true);
              }}
              className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium text-[#475569] hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Lock className="h-4 w-4" />
              <span>{copy.lock}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                setConfirmSignOut(true);
              }}
              className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-medium text-[#C8102E] hover:bg-red-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
            >
              <LogOut className="h-4 w-4" />
              <span>{copy.exit}</span>
            </button>
          </div>
        </aside>
      </div>

      <ConfirmDangerModal
        open={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        onConfirm={signOut}
        severity="SENSIBLE"
        title={copy.signOutTitle}
        description={copy.signOutDesc}
        targetSummary={`${currentUser.nomComplet} · ${currentUser.email}`}
        confirmLabel={copy.signOutBtn}
      />

      <CreateEntityModal
        open={createEntityOpen}
        onClose={() => setCreateEntityOpen(false)}
        onCreated={(entityId) => setActiveScope(entityId)}
      />
    </>
  );
};
