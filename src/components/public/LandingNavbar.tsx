// Barre de navigation publique collante de GP7 Web avec bandeau d'annonce fermable et menu mobile plein écran
import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  LogIn,
  Megaphone,
  Menu,
  Moon,
  QrCode,
  Sun,
  UserPlus,
  X,
} from 'lucide-react';
import { useGP7 } from '../../services/gp7Store';
import { OfficialSealSvg } from '../ui/OfficialGraphics';

interface NavAnchor {
  id: string;
  label: string;
}

const NAV_ANCHORS: NavAnchor[] = [
  { id: 'fonctionnalites', label: 'Fonctionnalités' },
  { id: 'profils', label: 'Espaces par profil' },
  { id: 'entites', label: 'Entités' },
  { id: 'comment-ca-marche', label: 'Comment ça marche' },
  { id: 'verifier-acte', label: 'Vérifier un acte' },
  { id: 'actualites', label: 'Actualités' },
  { id: 'faq', label: 'FAQ' },
  { id: 'contact', label: 'Contact' },
];

export const LandingNavbar: React.FC = () => {
  const {
    db,
    isAuthenticated,
    openLoginScreen,
    enterWorkspace,
    darkMode,
    toggleDarkMode,
  } = useGP7();

  const [bannerOpen, setBannerOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const scrollToAnchor = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const announcementText =
    db.platformConfig.banniereGlobaleActive &&
    db.platformConfig.banniereGlobaleTexte.trim()
      ? db.platformConfig.banniereGlobaleTexte
      : 'Ouverture des inscriptions pédagogiques 2025-2026 : consultez le calendrier académique et vérifiez votre dossier.';

  return (
    <div className="sticky top-0 z-40">
      {/* Bandeau d'annonce fermable */}
      {bannerOpen && (
        <div className="border-b border-[#14307A]/20 bg-[#14307A] px-4 py-2 text-white dark:border-slate-800 dark:bg-[#0D2159]">
          <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <Megaphone className="h-3.5 w-3.5 shrink-0 text-[#F3D37A]" />
              <span className="truncate font-medium">{announcementText}</span>
              <button
                type="button"
                onClick={() => scrollToAnchor('calendrier')}
                className="hidden shrink-0 font-semibold text-[#F3D37A] underline underline-offset-2 hover:text-white sm:inline"
              >
                Voir le calendrier
              </button>
            </div>
            <button
              type="button"
              onClick={() => setBannerOpen(false)}
              aria-label="Fermer le bandeau d'annonce"
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-blue-100 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* En-tête principal collant avec effet de flou */}
      <header className="border-b border-[#E3E8EF]/90 bg-white/90 backdrop-blur-md dark:border-slate-800/90 dark:bg-[#0B1120]/90">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-2 px-4 sm:px-6 xl:gap-4">
          {/* Gauche : Logo UEH + GP7 Web + sous-titre DReg */}
          <a
            href="#accueil"
            onClick={(e) => {
              e.preventDefault();
              scrollToAnchor('accueil');
            }}
            className="flex shrink-0 items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14307A]"
          >
            {db.platformConfig.logoPlateformeDataUrl ? (
              <img
                src={db.platformConfig.logoPlateformeDataUrl}
                alt={db.platformConfig.nomApplication}
                className="h-8 w-8 rounded-lg border border-[#E3E8EF] bg-white object-contain p-0.5 xl:h-9 xl:w-9 dark:border-slate-700"
              />
            ) : (
              <OfficialSealSvg className="h-8 w-8 xl:h-9 xl:w-9" />
            )}
            <div className="leading-tight">
              <div className="font-display text-sm font-extrabold tracking-tight text-[#14307A] xl:text-base dark:text-white">
                {db.platformConfig.nomApplication}
              </div>
              <div className="text-[10px] font-medium text-[#475569] xl:text-[11px] dark:text-slate-400">
                <span className="hidden 2xl:inline">Direction du Bureau du Registraire</span>
                <span className="2xl:hidden">DReg · UEH</span>
              </div>
            </div>
          </a>

          {/* Centre : liens d'ancres alignés horizontalement sur ordinateur (lg et +) */}
          <nav
            aria-label="Navigation publique"
            className="hidden items-center gap-0.5 lg:flex xl:gap-1"
          >
            {NAV_ANCHORS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToAnchor(item.id);
                }}
                className="whitespace-nowrap rounded-lg px-1.5 py-1.5 text-[11.5px] font-medium text-[#334155] transition-colors hover:bg-slate-100 hover:text-[#14307A] xl:px-2.5 xl:text-[13px] dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Droite : Thème + CTA */}
          <div className="flex shrink-0 items-center gap-1.5 xl:gap-2">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label="Changer le thème clair ou sombre"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E3E8EF] bg-white text-[#475569] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => scrollToAnchor('verifier-acte')}
              className="hidden items-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#14307A] hover:text-[#14307A] xl:inline-flex dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-100 dark:hover:border-blue-400"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Vérifier un acte</span>
            </button>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={enterWorkspace}
                className="hidden items-center gap-1.5 rounded-lg bg-[#14307A] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F2561] sm:inline-flex xl:px-3.5 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <span>Accéder à mon espace</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openLoginScreen('login')}
                className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#14307A] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0F2561] sm:inline-flex xl:px-3.5 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Se connecter ou Créer un compte</span>
              </button>
            )}

            {/* Bouton Burger uniquement sur mobile / petite tablette (< 1024px) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E3E8EF] bg-white text-[#0F172A] hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:bg-[#11192C] dark:text-white"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Panneau plein écran mobile/tablette */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navigation publique"
          className="fixed inset-0 z-50 flex flex-col bg-white dark:bg-[#0B1120]"
        >
          <div className="flex h-16 items-center justify-between border-b border-[#E3E8EF] px-4 dark:border-slate-800">
            <div className="flex items-center gap-2.5">
              <OfficialSealSvg className="h-8 w-8" />
              <div>
                <div className="font-display text-sm font-extrabold text-[#14307A] dark:text-white">
                  {db.platformConfig.nomApplication}
                </div>
                <div className="text-[11px] text-[#475569] dark:text-slate-400">
                  Direction du Bureau du Registraire
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Fermer le menu"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E3E8EF] text-[#0F172A] dark:border-slate-700 dark:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-4 py-6">
            <ul className="space-y-1">
              {NAV_ANCHORS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToAnchor(item.id);
                    }}
                    className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-semibold text-[#0F172A] hover:bg-[#E8EEFB]/60 hover:text-[#14307A] dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-4 w-4 text-[#94A3B8]" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-2.5 border-t border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-[#11192C]">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  enterWorkspace();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#14307A] px-4 py-3 text-sm font-semibold text-white dark:bg-blue-600"
              >
                <span>Accéder à mon espace</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openLoginScreen('login');
                  }}
                  className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#14307A] px-4 py-3 text-sm font-semibold text-white dark:bg-blue-600"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Se connecter</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openLoginScreen('register');
                  }}
                  className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#14307A] bg-white px-4 py-3 text-sm font-semibold text-[#14307A] dark:border-blue-400 dark:bg-slate-900 dark:text-blue-300"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Créer un compte candidat</span>
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => scrollToAnchor('verifier-acte')}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E3E8EF] bg-white px-4 py-3 text-sm font-semibold text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <QrCode className="h-4 w-4" />
              <span>Vérifier un acte académique</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
