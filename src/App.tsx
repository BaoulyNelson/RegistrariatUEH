/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { GP7Provider, useGP7 } from './services/gp7Store';
import { AppShell } from './components/layout/AppShell';
import { Student360Drawer } from './components/students/Student360Drawer';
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

const ModuleRouter: React.FC = () => {
  const { activeModule, activeRole, canAccessModule, setActiveModule } = useGP7();

  if (!canAccessModule(activeModule)) {
    const fallbackModule = activeRole === 'CANDIDAT' ? 'candidat_intro' : 'dashboard';
    return (
      <EmptyState
        title="Accès restreint à votre profil"
        description="Votre rôle actif ne dispose pas des autorisations requises pour consulter ce module."
        action={
          <button
            type="button"
            onClick={() => setActiveModule(fallbackModule)}
            className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white"
          >
            {activeRole === 'CANDIDAT'
              ? 'Retour à l’accueil candidat'
              : 'Retour au tableau de bord'}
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
  const { isAuthenticated, publicView, activeInviteToken, activeEmailVerifyToken } = useGP7();

  if (activeInviteToken || activeEmailVerifyToken) {
    return <LoginScreen />;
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
