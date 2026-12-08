// Page d'accueil publique complète de GP7 Web (DReg — Université d'État d'Haïti)
import React from 'react';
import { LandingNavbar } from './LandingNavbar';
import { LandingInteractiveSections } from './LandingInteractiveSections';
import { LandingInfoAndFooter } from './LandingInfoAndFooter';

export const LandingPage: React.FC = () => {
  return (
    <div
      data-no-translate="true"
      className="min-h-screen overflow-x-clip bg-[#F6F8FB] text-[#0F172A] dark:bg-[#0B1120] dark:text-slate-100"
    >
      <LandingNavbar />
      <main>
        <LandingInteractiveSections />
        <LandingInfoAndFooter />
      </main>
    </div>
  );
};
