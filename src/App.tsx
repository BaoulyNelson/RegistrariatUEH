/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect, useRef } from 'react';
import { GP7Provider, useGP7 } from './services/gp7Store';
import { AppShell } from './components/layout/AppShell';
import { Student360Drawer } from './components/students/Student360Drawer';
import { observeDomTranslations, translateDomTree } from './i18n/domTranslator';
import { AppLanguage } from './types/academic';
import { DashboardModule } from './modules/DashboardModule';
import { StatisticsModule } from './modules/StatisticsModule';
import { AdmissionsModule } from './modules/AdmissionsModule';
import { StudentsModule } from './modules/StudentsModule';
import { EnrollmentWizardModule } from './modules/EnrollmentWizardModule';
import {
  MovementsModule,
  StatusesModule,
  VerificationModule,
} from './modules/VerificationAndStatusesModules';
import {
  AcademicStructureModule,
  CalendarModule,
  CoursesModule,
  ProfessorsModule,
  TimetableModule,
} from './modules/TeachingModules';
import {
  ExamsModule,
  GradesModule,
} from './modules/GradesAndExamsModules';
import {
  DeliberationsModule,
  ThesesModule,
} from './modules/DeliberationsAndThesesModules';
import {
  ActsGeneratorModule,
  ActsRegistryModule,
  PaymentsModule,
  PrintableSheetsModule,
} from './modules/ActsAndPaymentsModules';
import {
  AuditModule,
  CommunicationModule,
  ConstantsModule,
  ImportsExportsModule,
  SettingsHelpModule,
  UsersModule,
} from './modules/AdminModules';
import { ProfileModule } from './modules/ProfileModule';
import { PlatformConfigModule } from './components/settings/PlatformConfigModule';
import { AssignmentsModule } from './modules/AssignmentsModule';
import { LibraryModule } from './modules/LibraryModule';
import { ArticlesModule } from './modules/ArticlesModule';
import { EmptyState } from './components/ui/CommonUI';
import { LandingPage } from './components/public/LandingPage';
import { LoginScreen } from './components/public/LoginScreen';
import { CandidatePortalModule } from './modules/CandidatePortalModule';
import { OfficialSealSvg } from './components/ui/OfficialGraphics';

const RESTRICTED_COPY: Record<
  AppLanguage,
  { title: string; desc: string; backCandidate: string; backDashboard: string }
> = {
  FR: {
    title: 'Accès restreint à votre profil',
    desc: 'Votre rôle actif ne dispose pas des autorisations requises pour consulter ce module.',
    backCandidate: 'Retour à l’accueil candidat',
    backDashboard: 'Retour au tableau de bord',
  },
  EN: {
    title: 'Access restricted for your profile',
    desc: 'Your active role does not have the required permissions to view this module.',
    backCandidate: 'Back to candidate home',
    backDashboard: 'Back to dashboard',
  },
  HT: {
    title: 'Aksè limite pou pwofil ou',
    desc: 'Wòl aktif ou a pa gen otorizasyon ki nesesè pou konsilte modil sa a.',
    backCandidate: 'Retounen nan akèy kandida a',
    backDashboard: 'Retounen nan tablo bò a',
  },
  ES: {
    title: 'Acceso restringido a su perfil',
    desc: 'Su rol activo no dispone de los permisos necesarios para consultar este módulo.',
    backCandidate: 'Volver al inicio del candidato',
    backDashboard: 'Volver al panel',
  },
};

const ModuleRouter: React.FC = () => {
  const { activeModule, activeRole, language, canAccessModule, setActiveModule } = useGP7();

  if (!canAccessModule(activeModule)) {
    const fallbackModule = activeRole === 'CANDIDAT' ? 'candidat_intro' : 'dashboard';
    const copy = RESTRICTED_COPY[language];
    return (
      <EmptyState
        title={copy.title}
        description={copy.desc}
        action={
          <button
            type="button"
            onClick={() => setActiveModule(fallbackModule)}
            className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white"
          >
            {activeRole === 'CANDIDAT' ? copy.backCandidate : copy.backDashboard}
          </button>
        }
      />
    );
  }

  switch (activeModule) {
    case 'dashboard':
      return <DashboardModule />;
    case 'statistics':
      return <StatisticsModule />;
    case 'admissions':
      return <AdmissionsModule />;
    case 'students':
      return <StudentsModule />;
    case 'enrollment':
      return <EnrollmentWizardModule />;
    case 'verification':
      return <VerificationModule />;
    case 'statuses':
      return <StatusesModule />;
    case 'movements':
      return <MovementsModule />;
    case 'structure':
      return <AcademicStructureModule />;
    case 'courses':
      return <CoursesModule />;
    case 'calendar':
      return <CalendarModule />;
    case 'timetable':
      return <TimetableModule />;
    case 'professors':
      return <ProfessorsModule />;
    case 'assignments':
      return <AssignmentsModule />;
    case 'library':
      return <LibraryModule />;
    case 'articles':
      return <ArticlesModule />;
    case 'exams':
      return <ExamsModule />;
    case 'grades':
      return <GradesModule />;
    case 'deliberations':
      return <DeliberationsModule />;
    case 'theses':
      return <ThesesModule />;
    case 'acts_generator':
      return <ActsGeneratorModule />;
    case 'acts_registry':
      return <ActsRegistryModule />;
    case 'printable_sheets':
      return <PrintableSheetsModule />;
    case 'payments':
      return <PaymentsModule />;
    case 'users':
      return <UsersModule />;
    case 'constants':
      return <ConstantsModule />;
    case 'platform_config':
      return <PlatformConfigModule />;
    case 'audit':
      return <AuditModule />;
    case 'communication':
      return <CommunicationModule />;
    case 'imports_exports':
      return <ImportsExportsModule />;
    case 'profile':
      return <ProfileModule />;
    case 'settings_help':
      return <SettingsHelpModule />;
    case 'candidat_intro':
    case 'candidat_profil':
    case 'candidat_inscriptions':
    case 'candidat_resultats':
      return <CandidatePortalModule activeSection={activeModule} />;
    default:
      return activeRole === 'CANDIDAT' ? (
        <CandidatePortalModule activeSection="candidat_intro" />
      ) : (
        <DashboardModule />
      );
  }
};

const RootRouter: React.FC = () => {
  const {
    isAuthenticated,
    isAuthBootstrapping,
    publicView,
    activeInviteToken,
    activeEmailVerifyToken,
    activeModule,
    activeRole,
    language,
  } = useGP7();

  const languageRef = useRef(language);
  languageRef.current = language;

  useEffect(() => {
    const root = document.getElementById('root') || document.body;
    translateDomTree(root, language);
    return observeDomTranslations(root, () => languageRef.current);
  }, [language, isAuthenticated, publicView, activeModule, activeRole]);

  if (activeInviteToken || activeEmailVerifyToken) {
    return <LoginScreen />;
  }

  if (isAuthBootstrapping) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F6F8FB] px-4 dark:bg-[#0B1120]">
        <OfficialSealSvg className="h-14 w-14 animate-pulse" />
        <p className="mt-4 text-xs font-semibold tracking-wide text-[#475569] dark:text-slate-300">
          Restauration sécurisée de votre session…
        </p>
      </div>
    );
  }

  if (publicView === 'login' && !isAuthenticated) {
    return <LoginScreen />;
  }

  if (!isAuthenticated || publicView === 'landing') {
    return <LandingPage />;
  }

  return (
    <>
      <AppShell>
        <ModuleRouter />
      </AppShell>
      <Student360Drawer />
    </>
  );
};

export default function App() {
  return (
    <GP7Provider>
      <RootRouter />
    </GP7Provider>
  );
}
