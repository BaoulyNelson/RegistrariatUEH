// Module exclusif Superuser (ADMIN) : Configuration générale de la plateforme GP7 Web
import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building,
  Cog,
  Globe,
  Megaphone,
  RotateCcw,
  Save,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useGP7 } from '../../services/gp7Store';
import { FR } from '../../i18n/fr';
import { PlatformConfig } from '../../types/academic';
import { EmptyState, PageHeader } from '../ui/CommonUI';
import { ConfirmDangerModal } from '../ui/ConfirmDangerModal';
import { OfficialSealSvg } from '../ui/OfficialGraphics';
import { readAndOptimizeImageFile } from '../../services/imageHelper';
import {
  isValidEmail,
  isValidPhone,
  isValidUrl,
} from '../../services/validationHelper';

type PlatformTab = 'identite' | 'gouvernance' | 'securite' | 'maintenance';

const PRIMARY_SWATCHES = [
  { label: 'Bleu UEH', hex: '#14307A' },
  { label: 'Bleu Royal', hex: '#1D4ED8' },
  { label: 'Émeraude', hex: '#0E9F6E' },
  { label: 'Ardoise', hex: '#1E293B' },
  { label: 'Rouge Haïti', hex: '#C8102E' },
];

export const PlatformConfigModule: React.FC = () => {
  const {
    db,
    activeRole,
    signOut,
    openLoginScreen,
    setActiveModule,
    updatePlatformConfig,
    resetPlatformConfig,
    pushToast,
    getModuleMeta,
  } = useGP7();
  const platformMeta = getModuleMeta('platform_config');

  const [tab, setTab] = useState<PlatformTab>('identite');
  const [draft, setDraft] = useState<PlatformConfig>(db.platformConfig);
  const [confirmRemoveLogo, setConfirmRemoveLogo] = useState(false);
  const [confirmEnableMaintenance, setConfirmEnableMaintenance] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(db.platformConfig);
    setFormError('');
  }, [db.platformConfig]);

  if (activeRole !== 'ADMIN') {
    return (
      <div className="space-y-6">
        <PageHeader
          title={platformMeta.titre}
          description={platformMeta.description}
        />
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6 text-[#C8102E]" />}
          title="Accès strictement réservé au Superuser"
          description={`Votre profil actuel (${FR.roles[activeRole]}) ne dispose pas des privilèges Superuser requis pour modifier la configuration générale de la plateforme GP7 Web.`}
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  signOut();
                  openLoginScreen('login');
                }}
                className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
              >
                Se connecter avec un compte Superuser
              </button>
              <button
                type="button"
                onClick={() => setActiveModule('dashboard')}
                className="rounded-lg border border-[#E3E8EF] bg-white px-4 py-2 text-xs font-semibold text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Retour au tableau de bord
              </button>
            </div>
          }
        />
      </div>
    );
  }

  const updateField = <K extends keyof PlatformConfig>(
    key: K,
    value: PlatformConfig[K]
  ) => {
    if (formError) setFormError('');
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await readAndOptimizeImageFile(file, 360);
    if (!res.ok || !res.dataUrl) {
      pushToast({
        titre: 'Logo non importé',
        message: res.error || 'Format image invalide.',
        type: 'ERREUR',
      });
      return;
    }
    updateField('logoPlateformeDataUrl', res.dataUrl);
    updatePlatformConfig({ logoPlateformeDataUrl: res.dataUrl });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    let err = '';
    const portal = draft.portailAdmissionUrl.trim();
    const isValidDomainOrUrl =
      !portal ||
      isValidUrl(portal) ||
      /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(portal);

    if (!draft.nomApplication.trim() || !draft.nomInstitution.trim()) {
      err = 'Le nom de l’application et celui de l’institution sont obligatoires.';
    } else if (!isValidDomainOrUrl) {
      err = 'Le portail d’admission doit être un nom de domaine ou une URL valide.';
    } else if (!isValidEmail(draft.emailSupportDReg)) {
      err = 'Le courriel du support DReg n’est pas valide.';
    } else if (
      draft.telephoneSupportDReg.trim() &&
      !isValidPhone(draft.telephoneSupportDReg)
    ) {
      err = 'Le numéro de téléphone du support DReg est invalide.';
    } else if (
      !Number.isFinite(draft.dureeExpirationSessionMin) ||
      draft.dureeExpirationSessionMin < 5 ||
      draft.dureeExpirationSessionMin > 240
    ) {
      err = 'L’expiration de session doit être comprise entre 5 et 240 minutes.';
    } else if (
      !Number.isFinite(draft.tailleMaxImportMo) ||
      draft.tailleMaxImportMo < 1 ||
      draft.tailleMaxImportMo > 50
    ) {
      err = 'La taille maximale des fichiers importés doit être comprise entre 1 et 50 Mo.';
    }

    if (err) {
      setFormError(err);
      pushToast({
        titre: 'Configuration invalide',
        message: err,
        type: 'ERREUR',
      });
      return;
    }
    setFormError('');
    updatePlatformConfig(draft);
  };

  const tabs: Array<{ id: PlatformTab; label: string; icon: React.ReactNode }> = [
    {
      id: 'identite',
      label: 'Identité & Marque UEH',
      icon: <Building className="h-4 w-4" />,
    },
    {
      id: 'gouvernance',
      label: 'Gouvernance académique',
      icon: <Scale className="h-4 w-4" />,
    },
    {
      id: 'securite',
      label: 'Sécurité & Session',
      icon: <ShieldCheck className="h-4 w-4" />,
    },
    {
      id: 'maintenance',
      label: 'Maintenance & Bannière',
      icon: <Megaphone className="h-4 w-4" />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={platformMeta.titre}
        description={platformMeta.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#C9971C]/40 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-[#926B0B] dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
              <Cog className="h-3.5 w-3.5" />
              Contrôle Superuser actif
            </span>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-semibold text-[#C8102E] hover:bg-red-100/80 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Valeurs par défaut
            </button>
          </div>
        }
      />

      {/* Onglets */}
      <div className="flex overflow-x-auto border-b border-[#E3E8EF] dark:border-slate-800">
        <div className="flex min-w-max gap-1">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'border-[#14307A] text-[#14307A] dark:border-blue-400 dark:text-blue-300'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {formError && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}
        {tab === 'identite' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                Emblème global de la plateforme
              </h2>
              <div className="flex items-center gap-4">
                {draft.logoPlateformeDataUrl ? (
                  <img
                    src={draft.logoPlateformeDataUrl}
                    alt="Logo plateforme GP7"
                    className="h-20 w-20 rounded-xl border border-[#E3E8EF] bg-white object-contain p-1.5 dark:border-slate-700"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-2 dark:border-slate-700 dark:bg-slate-900">
                    <OfficialSealSvg className="h-14 w-14" />
                  </div>
                )}
                <div className="space-y-2">
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {draft.logoPlateformeDataUrl ? 'Changer le logo' : 'Importer un logo'}
                  </button>
                  {draft.logoPlateformeDataUrl && (
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveLogo(true)}
                      className="flex items-center gap-1 text-xs font-semibold text-[#C8102E] hover:underline dark:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Revenir au sceau UEH par défaut
                    </button>
                  )}
                </div>
              </div>

              <div className="border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Couleur institutionnelle principale
                </label>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {PRIMARY_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      onClick={() => updateField('couleurPrimaire', sw.hex)}
                      title={sw.label}
                      className={`h-7 w-7 rounded-lg border-2 transition-transform ${
                        draft.couleurPrimaire === sw.hex
                          ? 'scale-110 border-[#0F172A] dark:border-white'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  ))}
                  <input
                    type="color"
                    aria-label="Couleur hexadécimale"
                    value={draft.couleurPrimaire}
                    onChange={(e) => updateField('couleurPrimaire', e.target.value)}
                    className="h-7 w-10 cursor-pointer rounded border border-[#E3E8EF] bg-transparent p-0.5 dark:border-slate-700"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-2 dark:border-slate-800 dark:bg-[#11192C]">
              <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                En-tête institutionnel et coordonnées centrales
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Nom de l’application *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.nomApplication}
                    onChange={(e) => updateField('nomApplication', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Sous-titre barre latérale
                  </label>
                  <input
                    type="text"
                    value={draft.sousTitrePlateforme}
                    onChange={(e) =>
                      updateField('sousTitrePlateforme', e.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Institution officielle *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.nomInstitution}
                    onChange={(e) => updateField('nomInstitution', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Direction centrale
                  </label>
                  <input
                    type="text"
                    value={draft.directionCentrale}
                    onChange={(e) => updateField('directionCentrale', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Intitulé République (Actes A4)
                  </label>
                  <input
                    type="text"
                    value={draft.republiqueIntitule}
                    onChange={(e) =>
                      updateField('republiqueIntitule', e.target.value)
                    }
                    className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Devise nationale (Actes A4)
                  </label>
                  <input
                    type="text"
                    value={draft.deviseNationale}
                    onChange={(e) => updateField('deviseNationale', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Portail d’admission source
                  </label>
                  <div className="relative mt-1">
                    <Globe className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                    <input
                      type="text"
                      value={draft.portailAdmissionUrl}
                      onChange={(e) =>
                        updateField('portailAdmissionUrl', e.target.value)
                      }
                      className="w-full rounded-lg border border-[#E3E8EF] bg-white py-2 pl-8 pr-3 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Courriel support DReg
                  </label>
                  <input
                    type="email"
                    value={draft.emailSupportDReg}
                    onChange={(e) => updateField('emailSupportDReg', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Téléphone support DReg
                  </label>
                  <input
                    type="text"
                    value={draft.telephoneSupportDReg}
                    onChange={(e) =>
                      updateField('telephoneSupportDReg', e.target.value)
                    }
                    className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Adresse du Rectorat / DReg
                  </label>
                  <input
                    type="text"
                    value={draft.adresseRecteur}
                    onChange={(e) => updateField('adresseRecteur', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'gouvernance' && (
          <div className="space-y-5 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]">
            <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              Cycles académiques, codification et règles transversales DReg
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Année académique active par défaut
                </label>
                <select
                  value={draft.anneeAcademiqueActive}
                  onChange={(e) =>
                    updateField('anneeAcademiqueActive', e.target.value)
                  }
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="2025-2026">2025-2026 (En cours)</option>
                  <option value="2024-2025">2024-2025 (Clôturée)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Format matricule étudiant
                </label>
                <input
                  type="text"
                  value={draft.formatMatriculeGlobal}
                  onChange={(e) =>
                    updateField('formatMatriculeGlobal', e.target.value)
                  }
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Préfixe des séries d’actes A4
                </label>
                <input
                  type="text"
                  value={draft.prefixeActesOfficiels}
                  onChange={(e) =>
                    updateField('prefixeActesOfficiels', e.target.value)
                  }
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div>
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    Contrôle obligatoire du dossier avant paiement (Notes 3 & 5)
                  </div>
                  <div className="text-[#475569] dark:text-slate-400">
                    Empêche la validation financière tant que le dossier physique n’est pas vérifié.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.validationDossierNote3Obligatoire}
                  onChange={(e) =>
                    updateField('validationDossierNote3Obligatoire', e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div>
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    Blocage d’inscription sans acquittement des frais (Note 1)
                  </div>
                  <div className="text-[#475569] dark:text-slate-400">
                    Exige l’état « Frais acquittés » pour accéder à l’étape de choix des cours.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.controlePaiementNote5Obligatoire}
                  onChange={(e) =>
                    updateField('controlePaiementNote5Obligatoire', e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div>
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    Validation décanale / DReg avant publication des notes
                  </div>
                  <div className="text-[#475569] dark:text-slate-400">
                    Verrouille les notes publiées aux étudiants tant que le Décanat ne les a pas approuvées.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.verrouillagePublicationNotesParDoyen}
                  onChange={(e) =>
                    updateField('verrouillagePublicationNotesParDoyen', e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
                />
              </label>
            </div>
          </div>
        )}

        {tab === 'securite' && (
          <div className="space-y-5 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]">
            <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              Politiques globales de sécurité, d’audit et de quotas
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Expiration automatique des sessions inactives (minutes)
                </label>
                <input
                  type="number"
                  min={5}
                  max={240}
                  value={
                    Number.isNaN(draft.dureeExpirationSessionMin)
                      ? ''
                      : draft.dureeExpirationSessionMin
                  }
                  onChange={(e) =>
                    updateField(
                      'dureeExpirationSessionMin',
                      e.target.value === '' ? Number.NaN : Number(e.target.value)
                    )
                  }
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Taille maximale des fichiers importés (Mo)
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={
                    Number.isNaN(draft.tailleMaxImportMo)
                      ? ''
                      : draft.tailleMaxImportMo
                  }
                  onChange={(e) =>
                    updateField(
                      'tailleMaxImportMo',
                      e.target.value === '' ? Number.NaN : Number(e.target.value)
                    )
                  }
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div>
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    Motif obligatoire pour toute modification de note (Note 7)
                  </div>
                  <div className="text-[#475569] dark:text-slate-400">
                    Consigne l’auteur, l’ancienne valeur, la nouvelle valeur et la justification dans le journal d’audit.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.exigerMotifModificationNote}
                  onChange={(e) =>
                    updateField('exigerMotifModificationNote', e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div>
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    Exiger la double authentification (2FA) pour le personnel DReg
                  </div>
                  <div className="text-[#475569] dark:text-slate-400">
                    Applique la vérification 2FA aux rôles Superuser, Registraire central, Doyens et Auditeurs.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.exiger2FAPourPersonnel}
                  onChange={(e) =>
                    updateField('exiger2FAPourPersonnel', e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div>
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    Exiger le changement de mot de passe à la première connexion
                  </div>
                  <div className="text-[#475569] dark:text-slate-400">
                    Invite tout nouvel utilisateur doté d’un mot de passe provisoire à définir son mot de passe personnel dès l’ouverture de session.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.exigerChangementMdpPremiereConnexion}
                  onChange={(e) =>
                    updateField('exigerChangementMdpPremiereConnexion', e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
                />
              </label>
            </div>
          </div>
        )}

        {tab === 'maintenance' && (
          <div className="space-y-5">
            <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    Bannière d’information globale
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-slate-400">
                    Affiche un message officiel en haut de toutes les pages pour tous les utilisateurs connectés.
                  </p>
                </div>
                <input
                  type="checkbox"
                  aria-label="Activer la bannière globale"
                  checked={draft.banniereGlobaleActive}
                  onChange={(e) =>
                    updateField('banniereGlobaleActive', e.target.checked)
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Texte de la bannière globale
                </label>
                <input
                  type="text"
                  value={draft.banniereGlobaleTexte}
                  onChange={(e) =>
                    updateField('banniereGlobaleTexte', e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-red-200 bg-white p-5 sm:p-6 dark:border-rose-900/60 dark:bg-[#11192C]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#C8102E] uppercase dark:text-rose-400">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Zone critique · Disponibilité de la plateforme
                  </div>
                  <h2 className="font-display mt-1 text-sm font-bold text-[#0F172A] dark:text-white">
                    Mode maintenance de la plateforme GP7 Web
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-slate-400">
                    Lorsqu’il est activé, seuls les comptes Superuser conservent l’accès complet ; les autres rôles voient l’avis de maintenance.
                  </p>
                </div>
                {draft.modeMaintenance ? (
                  <button
                    type="button"
                    onClick={() => {
                      updateField('modeMaintenance', false);
                      updatePlatformConfig({ modeMaintenance: false });
                    }}
                    className="shrink-0 rounded-lg bg-[#0E9F6E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B855C]"
                  >
                    Désactiver la maintenance
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmEnableMaintenance(true)}
                    className="shrink-0 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A60D26]"
                  >
                    Activer le mode maintenance
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Message affiché aux utilisateurs pendant la maintenance
                </label>
                <textarea
                  rows={2}
                  value={draft.messageMaintenance}
                  onChange={(e) =>
                    updateField('messageMaintenance', e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-[#14307A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Save className="h-3.5 w-3.5" />
            Enregistrer la configuration générale
          </button>
        </div>
      </form>

      <ConfirmDangerModal
        open={confirmRemoveLogo}
        onClose={() => setConfirmRemoveLogo(false)}
        onConfirm={() => {
          updateField('logoPlateformeDataUrl', undefined);
          updatePlatformConfig({ logoPlateformeDataUrl: undefined });
        }}
        severity="SENSIBLE"
        title="Supprimer le logo global de la plateforme ?"
        description="L’emblème personnalisé sera retiré de la barre de navigation et des actes officiels au profit du sceau UEH par défaut."
        targetSummary={draft.nomApplication}
        confirmLabel="Supprimer le logo"
      />

      <ConfirmDangerModal
        open={confirmEnableMaintenance}
        onClose={() => setConfirmEnableMaintenance(false)}
        onConfirm={() => {
          updateField('modeMaintenance', true);
          updatePlatformConfig({
            modeMaintenance: true,
            messageMaintenance: draft.messageMaintenance,
          });
        }}
        severity="CRITIQUE"
        title="Activer le mode maintenance sur toute la plateforme ?"
        description="Tous les profils non-Superuser (Registraire central, Doyens, Secrétariats, Professeurs, Étudiants, Auditeurs) seront temporairement mis en attente sur l’écran de maintenance."
        targetSummary={`${draft.nomApplication} — ${draft.nomInstitution}`}
        impacts={[
          'Les saisies et consultations des autres utilisateurs seront suspendues.',
          'Le profil Superuser reste connecté pour administrer et désactiver la maintenance.',
        ]}
        requireCheckbox="Je confirme vouloir basculer la plateforme GP7 Web en mode maintenance."
        confirmLabel="Activer la maintenance"
      />

      <ConfirmDangerModal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={resetPlatformConfig}
        severity="CRITIQUE"
        title="Restaurer la configuration générale par défaut ?"
        description="Les paramètres globaux (marque UEH, logo, gouvernance, sécurité et bannière) seront réinitialisés aux valeurs officielles d’origine."
        targetSummary="Configuration générale GP7 Web"
        requireCheckbox="Je confirme vouloir réinitialiser la configuration générale."
        requirePhrase="REINITIALISER"
        confirmLabel="Restaurer par défaut"
      />
    </div>
  );
};
