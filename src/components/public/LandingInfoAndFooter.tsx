// Sections 10 à 16 et Pied de page complet de GP7 Web (Sécurité, Actualités, Calendrier, Aide, FAQ, Contact, CTA final, Footer + Modales)
import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Compass,
  FileCheck2,
  Headphones,
  HelpCircle,
  KeyRound,
  LifeBuoy,
  Lock,
  LogIn,
  Mail,
  MapPin,
  Moon,
  Newspaper,
  Phone,
  PlayCircle,
  Send,
  ShieldCheck,
  Sun,
  UserCheck,
} from 'lucide-react';
import { getLandingCopy } from '../../i18n/landingTranslations';
import { useGP7 } from '../../services/gp7Store';
import { LandingNewsItem, LegalDocItem } from '../../data/landingData';
import { LanguageSelector } from '../ui/LanguageSelector';
import { Modal } from '../ui/CommonUI';
import { OfficialSealSvg } from '../ui/OfficialGraphics';

const SECURITY_ICONS = [
  UserCheck,
  KeyRound,
  FileCheck2,
  ShieldCheck,
  Lock,
  ShieldCheck,
];

export const LandingInfoAndFooter: React.FC = () => {
  const {
    db,
    isAuthenticated,
    openLoginScreen,
    enterWorkspace,
    darkMode,
    toggleDarkMode,
    language,
  } = useGP7();

  const copy = getLandingCopy(language);

  // FAQ accordéon
  const [openFaqId, setOpenFaqId] = useState<string | null>(
    copy.faq.items[0]?.id || null
  );

  // Modales d'actualités, d'aide et de pages légales
  const [allNewsOpen, setAllNewsOpen] = useState(false);
  const [selectedNewsId, setSelectedNewsId] = useState<string | null>(null);
  const [activeHelpId, setActiveHelpId] = useState<string | null>(null);
  const [activeLegalId, setActiveLegalId] = useState<LegalDocItem['id'] | null>(
    null
  );

  // Accordéon footer mobile
  const [openFooterCol, setOpenFooterCol] = useState<string | null>('plateforme');

  // Formulaire de contact validé
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactEntity, setContactEntity] = useState('DREG');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const featuredNews = useMemo(() => copy.news.items.slice(0, 3), [copy.news.items]);
  const selectedNews: LandingNewsItem | null = useMemo(
    () => copy.news.items.find((n) => n.id === selectedNewsId) || null,
    [copy.news.items, selectedNewsId]
  );

  const calendarMilestones = useMemo(() => copy.calendar.milestones, [copy.calendar.milestones]);

  const activeHelpGuide = useMemo(
    () => copy.help.guides.find((g) => g.id === activeHelpId) || null,
    [copy.help.guides, activeHelpId]
  );
  const activeLegalDoc = activeLegalId ? copy.footer.legalDocs[activeLegalId] : null;

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactError('');

    if (contactName.trim().length < 2) {
      setContactError(copy.contact.errName);
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(contactEmail.trim())) {
      setContactError(copy.contact.errEmail);
      return;
    }
    if (contactSubject.trim().length < 3) {
      setContactError(copy.contact.errSubject);
      return;
    }
    if (contactMessage.trim().length < 10) {
      setContactError(copy.contact.errMessage);
      return;
    }

    setContactSubmitted(true);
  };

  const currentYear = new Date().getFullYear();

  return (
    <>
      {/* 10. SÉCURITÉ ET CONFIDENTIALITÉ */}
      <section
        id="securite"
        className="scroll-mt-24 border-b border-[#E3E8EF] bg-white py-16 sm:py-20 dark:border-slate-800 dark:bg-[#11192C]"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <div className="text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
              {copy.security.kicker}
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
              {copy.security.title}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
              {copy.security.subtitle}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {copy.security.items.map((item, idx) => {
              const Icon = SECURITY_ICONS[idx] || ShieldCheck;
              return (
                <div
                  key={item.titre}
                  className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E8EEFB] text-[#14307A] dark:bg-blue-950 dark:text-blue-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="font-display mt-3.5 text-sm font-bold text-[#0F172A] dark:text-white">
                    {item.titre}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 11. ACTUALITÉS ET ANNONCES */}
      <section
        id="actualites"
        className="scroll-mt-24 border-b border-[#E3E8EF] bg-[#F6F8FB] py-16 sm:py-20 dark:border-slate-800 dark:bg-[#0B1120]"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
                <Newspaper className="h-3.5 w-3.5" />
                <span>{copy.news.kicker}</span>
              </div>
              <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
                {copy.news.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setAllNewsOpen(true)}
              className="inline-flex items-center gap-1.5 self-start rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-semibold text-[#14307A] hover:border-[#14307A] sm:self-auto dark:border-slate-700 dark:bg-[#11192C] dark:text-blue-300"
            >
              <span>{copy.news.viewAllBtn}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {featuredNews.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E3E8EF] bg-white p-6 transition-colors hover:border-[#14307A]/40 dark:border-slate-800 dark:bg-[#11192C]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[#14307A] dark:text-blue-400">
                      {item.categorie} · {item.entite}
                    </span>
                    <span className="text-[#64748B] dark:text-slate-400">
                      {item.date}
                    </span>
                  </div>
                  <h3 className="font-display mt-3 text-base font-bold leading-snug text-[#0F172A] dark:text-white">
                    {item.titre}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                    {item.resume}
                  </p>
                </div>

                <div className="mt-5 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSelectedNewsId(item.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#14307A] hover:underline dark:text-blue-400"
                  >
                    <span>{copy.news.readMoreBtn}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 12. CALENDRIER ACADÉMIQUE */}
      <section
        id="calendrier"
        className="scroll-mt-24 border-b border-[#E3E8EF] bg-white py-16 sm:py-20 dark:border-slate-800 dark:bg-[#11192C]"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
              <CalendarDays className="h-3.5 w-3.5" />
              <span>
                {copy.calendar.yearPrefix} {db.platformConfig.anneeAcademiqueActive}
              </span>
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
              {copy.calendar.title}
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {calendarMilestones.map((m) => (
              <div
                key={m.titre}
                className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-5 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-[11px] font-semibold text-[#14307A] dark:text-blue-400">
                    {m.periode}
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-[#475569] border border-[#E3E8EF] dark:border-slate-700 dark:bg-[#11192C] dark:text-slate-300">
                    {m.etat}
                  </span>
                </div>
                <h3 className="font-display mt-3 text-sm font-bold text-[#0F172A] dark:text-white">
                  {m.titre}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                  {m.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 13. AIDE ET ACCOMPAGNEMENT */}
      <section
        id="aide"
        className="scroll-mt-24 border-b border-[#E3E8EF] bg-[#F6F8FB] py-16 sm:py-20 dark:border-slate-800 dark:bg-[#0B1120]"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="max-w-2xl">
            <div className="text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
              {copy.help.kicker}
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
              {copy.help.title}
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <button
              type="button"
              onClick={() => setActiveHelpId('guide')}
              className="flex flex-col items-start rounded-xl border border-[#E3E8EF] bg-white p-5 text-left transition-colors hover:border-[#14307A] dark:border-slate-800 dark:bg-[#11192C] dark:hover:border-blue-500"
            >
              <BookOpen className="h-5 w-5 text-[#14307A] dark:text-blue-400" />
              <div className="font-display mt-3 text-sm font-bold text-[#0F172A] dark:text-white">
                {copy.help.cards.guideTitle}
              </div>
              <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
                {copy.help.cards.guideDesc}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveHelpId('visite')}
              className="flex flex-col items-start rounded-xl border border-[#E3E8EF] bg-white p-5 text-left transition-colors hover:border-[#14307A] dark:border-slate-800 dark:bg-[#11192C] dark:hover:border-blue-500"
            >
              <Compass className="h-5 w-5 text-[#0E9F6E]" />
              <div className="font-display mt-3 text-sm font-bold text-[#0F172A] dark:text-white">
                {copy.help.cards.tourTitle}
              </div>
              <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
                {copy.help.cards.tourDesc}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveHelpId('tutoriels')}
              className="flex flex-col items-start rounded-xl border border-[#E3E8EF] bg-white p-5 text-left transition-colors hover:border-[#14307A] dark:border-slate-800 dark:bg-[#11192C] dark:hover:border-blue-500"
            >
              <PlayCircle className="h-5 w-5 text-[#C9971C]" />
              <div className="font-display mt-3 text-sm font-bold text-[#0F172A] dark:text-white">
                {copy.help.cards.tutorialsTitle}
              </div>
              <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
                {copy.help.cards.tutorialsDesc}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveHelpId('centre_aide')}
              className="flex flex-col items-start rounded-xl border border-[#E3E8EF] bg-white p-5 text-left transition-colors hover:border-[#14307A] dark:border-slate-800 dark:bg-[#11192C] dark:hover:border-blue-500"
            >
              <LifeBuoy className="h-5 w-5 text-[#14307A] dark:text-blue-400" />
              <div className="font-display mt-3 text-sm font-bold text-[#0F172A] dark:text-white">
                {copy.help.cards.helpCenterTitle}
              </div>
              <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
                {copy.help.cards.helpCenterDesc}
              </p>
            </button>

            <button
              type="button"
              onClick={() => scrollTo('contact')}
              className="flex flex-col items-start rounded-xl border border-[#E3E8EF] bg-white p-5 text-left transition-colors hover:border-[#14307A] dark:border-slate-800 dark:bg-[#11192C] dark:hover:border-blue-500"
            >
              <Headphones className="h-5 w-5 text-[#C8102E] dark:text-rose-400" />
              <div className="font-display mt-3 text-sm font-bold text-[#0F172A] dark:text-white">
                {copy.help.cards.supportTitle}
              </div>
              <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
                {copy.help.cards.supportDesc}
              </p>
            </button>
          </div>
        </div>
      </section>

      {/* 14. FAQ (8 QUESTIONS EN ACCORDÉON) */}
      <section
        id="faq"
        className="scroll-mt-24 border-b border-[#E3E8EF] bg-white py-16 sm:py-20 dark:border-slate-800 dark:bg-[#11192C]"
      >
        <div className="mx-auto max-w-[960px] px-4 sm:px-6">
          <div className="text-center">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
              <HelpCircle className="h-3.5 w-3.5" />
              <span>{copy.faq.kicker}</span>
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
              {copy.faq.title}
            </h2>
          </div>

          <div className="mt-10 divide-y divide-[#E3E8EF] rounded-2xl border border-[#E3E8EF] bg-[#F8FAFC] dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900/50">
            {copy.faq.items.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-[#0F172A] hover:text-[#14307A] dark:text-white dark:hover:text-blue-300"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#64748B] transition-transform ${
                        isOpen ? 'rotate-180 text-[#14307A]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs leading-relaxed text-[#475569] sm:text-[13px] dark:text-slate-300">
                      {faq.reponse}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 15. CONTACT */}
      <section
        id="contact"
        className="scroll-mt-24 border-b border-[#E3E8EF] bg-[#F6F8FB] py-16 sm:py-20 dark:border-slate-800 dark:bg-[#0B1120]"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Coordonnées DReg clairement marquées de démonstration */}
            <div className="lg:col-span-5">
              <div className="text-xs font-bold tracking-wider text-[#14307A] uppercase dark:text-blue-400">
                {copy.contact.kicker}
              </div>
              <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl dark:text-white">
                {copy.contact.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                {copy.contact.subtitle}
              </p>

              <div className="mt-6 space-y-4 rounded-2xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
                <div className="flex items-start gap-3 text-xs">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#14307A] dark:text-blue-400" />
                  <div>
                    <div className="font-bold text-[#0F172A] dark:text-white">
                      {copy.contact.addressLabel}
                    </div>
                    <div className="mt-0.5 text-[#475569] dark:text-slate-300">
                      {copy.contact.info.adresse} · {copy.contact.info.boitePostale}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-xs">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#14307A] dark:text-blue-400" />
                  <div>
                    <div className="font-bold text-[#0F172A] dark:text-white">
                      {copy.contact.phoneHoursLabel}
                    </div>
                    <div className="font-mono-tabular mt-0.5 text-[#475569] dark:text-slate-300">
                      {copy.contact.info.telephone}
                    </div>
                    <div className="mt-0.5 text-[#64748B] dark:text-slate-400">
                      {copy.contact.info.horaires}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-xs">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#14307A] dark:text-blue-400" />
                  <div>
                    <div className="font-bold text-[#0F172A] dark:text-white">
                      {copy.contact.emailsLabel}
                    </div>
                    <div className="mt-0.5 text-[#475569] dark:text-slate-300">
                      {copy.contact.info.emailRegistraire} ·{' '}
                      {copy.contact.info.emailSupport}
                    </div>
                  </div>
                </div>

                <p className="border-t border-[#E3E8EF] pt-3 text-[11px] text-[#64748B] dark:border-slate-800 dark:text-slate-400">
                  {copy.contact.info.noteDemonstration}
                </p>
              </div>
            </div>

            {/* Formulaire de contact validé */}
            <div className="rounded-2xl border border-[#E3E8EF] bg-white p-6 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-[#11192C]">
              {contactSubmitted ? (
                <div className="flex flex-col items-start justify-center py-8">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#0E9F6E] dark:bg-emerald-950/60">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="font-display mt-4 text-lg font-bold text-[#0F172A] dark:text-white">
                    {copy.contact.sentTitle}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                    {copy.contact.sentText(contactName, contactSubject, contactEmail)}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setContactSubmitted(false);
                      setContactSubject('');
                      setContactMessage('');
                    }}
                    className="mt-5 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-4 py-2 text-xs font-semibold text-[#14307A] hover:border-[#14307A] dark:border-slate-700 dark:bg-slate-900 dark:text-blue-300"
                  >
                    {copy.contact.sendAnotherBtn}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4" noValidate>
                  {contactError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#C8102E]/30 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#991B1B] dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200"
                    >
                      {contactError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        {copy.contact.nameLabel}
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder={copy.contact.namePlaceholder}
                        className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        {copy.contact.emailLabel}
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder={copy.contact.emailPlaceholder}
                        className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-entity"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        {copy.contact.entityLabel}
                      </label>
                      <select
                        id="contact-entity"
                        value={contactEntity}
                        onChange={(e) => setContactEntity(e.target.value)}
                        className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      >
                        <option value="DREG">{copy.nav.dregFull} (DReg)</option>
                        <option value="FAMV">FAMV — Damien</option>
                        <option value="FLA">FLA — Bois-Verna</option>
                        <option value="IERAH">IERAH/ISSERS</option>
                        <option value="FASCH">FASCH — Avenue Christophe</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="contact-subject"
                        className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                      >
                        {copy.contact.subjectLabel}
                      </label>
                      <input
                        id="contact-subject"
                        type="text"
                        value={contactSubject}
                        onChange={(e) => setContactSubject(e.target.value)}
                        placeholder={copy.contact.subjectPlaceholder}
                        className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="mb-1 block text-xs font-semibold text-[#0F172A] dark:text-slate-200"
                    >
                      {copy.contact.messageLabel}
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder={copy.contact.messagePlaceholder}
                      className="w-full rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#14307A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{copy.contact.submitBtn}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 16. BANNIÈRE D'APPEL À L'ACTION FINALE */}
      <section className="bg-gradient-to-r from-[#0F2561] via-[#14307A] to-[#1A3B94] py-14 text-white">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              {copy.finalCta.title}
            </h2>
            <p className="mt-1.5 text-sm text-blue-100/90">
              {copy.finalCta.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={enterWorkspace}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-white px-5 py-3 text-xs font-bold text-[#14307A] shadow-sm hover:bg-blue-50"
              >
                <span>{copy.nav.enterWorkspace}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openLoginScreen('login')}
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-white px-5 py-3 text-xs font-bold text-[#14307A] shadow-sm hover:bg-blue-50"
              >
                <LogIn className="h-4 w-4" />
                <span>{copy.nav.loginOrRegister}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => scrollTo('contact')}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-xs font-semibold text-white hover:bg-white/20"
            >
              <span>{copy.finalCta.contactBtn}</span>
            </button>
          </div>
        </div>
      </section>

      {/* PIED DE PAGE COMPLET (5 COLONNES DESKTOP, ACCORDÉON MOBILE) */}
      <footer className="bg-[#091538] text-slate-300">
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-12">
            {/* Colonne 1 : Identité */}
            <div className="lg:col-span-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white p-1">
                  <OfficialSealSvg className="h-8 w-8" />
                </div>
                <div>
                  <div className="font-display text-base font-extrabold text-white">
                    {db.platformConfig.nomApplication}
                  </div>
                  <div className="text-xs text-blue-200/80">
                    {copy.nav.dregFull}
                  </div>
                </div>
              </div>
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-slate-300/90">
                {copy.footer.desc}
              </p>
              <div className="mt-4 text-[11px] font-medium text-[#F3D37A]">
                {db.platformConfig.republiqueIntitule} · {db.platformConfig.deviseNationale}
              </div>
            </div>

            {/* Colonnes 2 à 4 (Accordéon sur mobile, colonnes sur md+) */}
            {[
              {
                key: 'plateforme',
                title: copy.footer.colPlatform,
                span: 'lg:col-span-2',
                links: [
                  { label: copy.features.kicker ? copy.nav.anchors[0].label : 'Fonctionnalités', onClick: () => scrollTo('fonctionnalites') },
                  { label: copy.nav.anchors[1].label, onClick: () => scrollTo('profils') },
                  { label: copy.footer.linkEngine, onClick: () => scrollTo('moteur-regles') },
                  { label: copy.footer.linkEntities, onClick: () => scrollTo('entites') },
                  { label: copy.footer.linkSecurity, onClick: () => scrollTo('securite') },
                ],
              },
              {
                key: 'services',
                title: copy.footer.colServices,
                span: 'lg:col-span-2',
                links: [
                  { label: copy.nav.verifyAct, onClick: () => scrollTo('verifier-acte') },
                  { label: copy.nav.anchors[3].label, onClick: () => scrollTo('comment-ca-marche') },
                  { label: copy.nav.viewCalendar, onClick: () => scrollTo('calendrier') },
                  { label: copy.nav.anchors[5].label, onClick: () => scrollTo('actualites') },
                  {
                    label: isAuthenticated
                      ? copy.nav.enterWorkspace
                      : copy.nav.loginOrRegister,
                    onClick: isAuthenticated ? enterWorkspace : () => openLoginScreen('login'),
                  },
                ],
              },
              {
                key: 'aide_legal',
                title: copy.footer.colHelpLegal,
                span: 'lg:col-span-2',
                links: [
                  { label: copy.footer.linkHelpCenter, onClick: () => setActiveHelpId('centre_aide') },
                  { label: 'FAQ', onClick: () => scrollTo('faq') },
                  { label: copy.footer.linkLegal, onClick: () => setActiveLegalId('mentions') },
                  { label: copy.footer.linkPrivacy, onClick: () => setActiveLegalId('confidentialite') },
                  { label: copy.footer.linkTerms, onClick: () => setActiveLegalId('conditions') },
                  { label: copy.footer.linkAccessibility, onClick: () => setActiveLegalId('accessibilite') },
                  { label: copy.footer.linkSitemap, onClick: () => setActiveLegalId('plan') },
                ],
              },
            ].map((col) => {
              const mobileOpen = openFooterCol === col.key;
              return (
                <div key={col.key} className={`${col.span}`}>
                  <button
                    type="button"
                    onClick={() => setOpenFooterCol(mobileOpen ? null : col.key)}
                    className="flex w-full items-center justify-between border-b border-white/10 py-2 text-left text-xs font-bold tracking-wider text-white uppercase md:pointer-events-none md:border-none md:py-0"
                  >
                    <span>{col.title}</span>
                    <ChevronDown
                      className={`h-4 w-4 md:hidden ${mobileOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  <ul
                    className={`mt-3 space-y-2 text-xs ${
                      mobileOpen ? 'block' : 'hidden md:block'
                    }`}
                  >
                    {col.links.map((lnk) => (
                      <li key={lnk.label}>
                        <button
                          type="button"
                          onClick={lnk.onClick}
                          className="text-left text-slate-300 transition-colors hover:text-white"
                        >
                          {lnk.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}

            {/* Colonne 5 : Contact */}
            <div className="lg:col-span-2">
              <div className="text-xs font-bold tracking-wider text-white uppercase">
                {copy.footer.colContact}
              </div>
              <ul className="mt-3 space-y-2 text-xs text-slate-300">
                <li>{copy.contact.info.adresse}</li>
                <li className="font-mono-tabular">{copy.contact.info.telephone}</li>
                <li>{copy.contact.info.emailRegistraire}</li>
                <li>{copy.contact.info.horaires}</li>
              </ul>
            </div>
          </div>

          {/* Barre inférieure du footer */}
          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span>
                © {currentYear} {db.platformConfig.nomInstitution} — DReg
              </span>
              <span className="font-mono-tabular text-slate-300">GP7 Web v1.0</span>
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span>{copy.footer.statusOk}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <LanguageSelector variant="footer" id="footer-lang-select" />

              <button
                type="button"
                onClick={toggleDarkMode}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                {darkMode ? (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-300" />
                    <span>{copy.footer.lightMode}</span>
                  </>
                ) : (
                  <>
                    <Moon className="h-3.5 w-3.5" />
                    <span>{copy.footer.darkMode}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span>{copy.footer.backToTop}</span>
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* MODALE : TOUTES LES ANNONCES */}
      <Modal
        open={allNewsOpen}
        onClose={() => setAllNewsOpen(false)}
        title={copy.news.allModalTitle}
        subtitle={copy.news.allModalSubtitle}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          {copy.news.items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/60"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-[#14307A] dark:text-blue-400">
                  {item.categorie} · {item.entite}
                </span>
                <span className="text-[#64748B] dark:text-slate-400">{item.date}</span>
              </div>
              <h4 className="font-display mt-1.5 text-sm font-bold text-[#0F172A] dark:text-white">
                {item.titre}
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                {item.contenuComplet}
              </p>
              <div className="mt-2 text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                {copy.news.publishedBy} {item.auteur}
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* MODALE : DÉTAIL D'UNE ACTUALITÉ */}
      <Modal
        open={Boolean(selectedNews)}
        onClose={() => setSelectedNewsId(null)}
        title={selectedNews?.titre || copy.news.detailFallbackTitle}
        subtitle={
          selectedNews
            ? `${selectedNews.categorie} · ${selectedNews.entite} · ${selectedNews.date}`
            : ''
        }
        maxWidthClass="max-w-xl"
      >
        {selectedNews && (
          <div className="space-y-4 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
            <p className="text-sm">{selectedNews.contenuComplet}</p>
            <div className="border-t border-[#E3E8EF] pt-3 text-[11px] text-[#64748B] dark:border-slate-800 dark:text-slate-400">
              {copy.news.sourceLabel} {selectedNews.auteur}
            </div>
          </div>
        )}
      </Modal>

      {/* MODALE : AIDE / VISITE GUIDÉE / TUTORIELS / CENTRE D'AIDE */}
      <Modal
        open={Boolean(activeHelpId)}
        onClose={() => setActiveHelpId(null)}
        title={
          activeHelpId === 'visite'
            ? copy.help.tourModalTitle
            : activeHelpGuide?.titre || copy.help.title
        }
        subtitle={
          activeHelpId === 'visite'
            ? copy.help.tourModalSubtitle
            : activeHelpGuide?.resume || ''
        }
        maxWidthClass="max-w-xl"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setActiveHelpId(null)}
              className="rounded-lg border border-[#E3E8EF] bg-white px-4 py-2 text-xs font-semibold text-[#334155] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {copy.help.closeBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveHelpId(null);
                isAuthenticated ? enterWorkspace() : openLoginScreen('login');
              }}
              className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
            >
              {isAuthenticated ? copy.nav.enterWorkspace : copy.nav.loginOrRegister}
            </button>
          </div>
        }
      >
        {activeHelpId === 'visite' ? (
          <ol className="space-y-3 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
            {copy.help.tourSteps.map((stepText, idx) => (
              <li
                key={idx}
                className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/60"
              >
                {stepText}
              </li>
            ))}
          </ol>
        ) : (
          activeHelpGuide && (
            <ul className="space-y-2.5 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
              {activeHelpGuide.etapes.map((step, i) => (
                <li
                  key={i}
                  className="rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  {step}
                </li>
              ))}
            </ul>
          )
        )}
      </Modal>

      {/* MODALE : MENTIONS LÉGALES / CONFIDENTIALITÉ / CONDITIONS / ACCESSIBILITÉ / PLAN */}
      <Modal
        open={Boolean(activeLegalDoc)}
        onClose={() => setActiveLegalId(null)}
        title={activeLegalDoc?.titre || ''}
        subtitle={activeLegalDoc?.sousTitre || ''}
        maxWidthClass="max-w-xl"
      >
        {activeLegalDoc && (
          <div className="space-y-4">
            {activeLegalDoc.sections.map((sec) => (
              <div key={sec.titre}>
                <h4 className="font-display text-xs font-bold text-[#0F172A] dark:text-white">
                  {sec.titre}
                </h4>
                <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                  {sec.contenu}
                </p>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
};
