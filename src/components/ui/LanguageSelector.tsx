// Sélecteur de langue global GP7 Web (FR, EN, HT, ES — Français par défaut)
import React from 'react';
import { ChevronDown, Globe } from 'lucide-react';
import { useGP7 } from '../../services/gp7Store';
import { LANGUAGE_OPTIONS } from '../../i18n/translations';
import { AppLanguage } from '../../types/academic';

const SELECTOR_ARIA: Record<AppLanguage, string> = {
  FR: 'Choisir la langue du site',
  EN: 'Select site language',
  HT: 'Chwazi lang sit la',
  ES: 'Seleccionar idioma del sitio',
};

interface LanguageSelectorProps {
  variant?: 'compact' | 'full' | 'footer';
  id?: string;
  className?: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  variant = 'compact',
  id,
  className = '',
}) => {
  const { language, setLanguage } = useGP7();

  if (variant === 'footer') {
    return (
      <div
        data-no-translate="true"
        className={`relative inline-flex shrink-0 items-center ${className}`}
      >
        <Globe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-300" />
        <select
          id={id}
          aria-label={SELECTOR_ARIA[language]}
          value={language}
          onChange={(e) => setLanguage(e.target.value as AppLanguage)}
          className="h-8 appearance-none rounded-lg border border-white/15 bg-white/5 py-1 pl-8 pr-7 text-xs font-semibold text-slate-100 transition-colors hover:bg-white/10 focus:border-blue-400 focus:outline-none"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <option
              key={opt.code}
              value={opt.code}
              className="bg-[#091538] text-white"
            >
              {opt.shortLabel} — {opt.nativeName}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-300" />
      </div>
    );
  }

  if (variant === 'full') {
    return (
      <div
        data-no-translate="true"
        className={`relative inline-flex w-full items-center ${className}`}
      >
        <Globe className="pointer-events-none absolute left-3 h-4 w-4 text-[#14307A] dark:text-blue-400" />
        <select
          id={id}
          aria-label={SELECTOR_ARIA[language]}
          value={language}
          onChange={(e) => setLanguage(e.target.value as AppLanguage)}
          className="w-full appearance-none rounded-lg border border-[#E3E8EF] bg-white py-2 pl-9 pr-8 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#14307A]/50 focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-[#11192C] dark:text-white"
        >
          {LANGUAGE_OPTIONS.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.shortLabel} · {opt.nativeName}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-400" />
      </div>
    );
  }

  return (
    <div
      data-no-translate="true"
      className={`relative inline-flex shrink-0 items-center ${className}`}
    >
      <Globe className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-[#14307A] dark:text-blue-400" />
      <select
        id={id}
        aria-label={SELECTOR_ARIA[language]}
        value={language}
        onChange={(e) => setLanguage(e.target.value as AppLanguage)}
        className="h-9 appearance-none rounded-lg border border-[#E3E8EF] bg-white py-1.5 pl-6.5 pr-5.5 text-xs font-bold text-[#0F172A] transition-colors hover:border-[#14307A]/40 focus:border-[#14307A] focus:outline-none lg:h-8 dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-100"
      >
        {LANGUAGE_OPTIONS.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {opt.shortLabel}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-1.5 h-3 w-3 text-[#64748B] dark:text-slate-400" />
    </div>
  );
};
