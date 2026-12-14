// Panneau à onglets pour la personnalisation complète des entités académiques UEH
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Eye,
  FileCheck2,
  ImagePlus,
  MapPin,
  Palette,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Sliders,
  Trash2,
} from 'lucide-react';
import { useGP7 } from '../../services/gp7Store';
import { EntityCode, EntityConfig } from '../../types/academic';
import { readAndOptimizeImageFile } from '../../services/imageHelper';
import { validateEntityConfig } from '../../services/validationHelper';
import { ConfirmDangerModal } from '../ui/ConfirmDangerModal';
import { A4DocumentPreview } from '../ui/A4DocumentPreview';
import { OfficialSealSvg } from '../ui/OfficialGraphics';
import { CreateEntityModal } from './CreateEntityModal';

type SettingsTab = 'identite' | 'coordonnees' | 'regles' | 'apercu';

const ACCENT_PRESETS = [
  { label: 'Bleu UEH', hex: '#14307A' },
  { label: 'Bleu Marine', hex: '#1E3A8A' },
  { label: 'Vert Agronomie', hex: '#0E7452' },
  { label: 'Pourpre Académique', hex: '#6D28D9' },
  { label: 'Bordeaux', hex: '#881337' },
  { label: 'Ardoise', hex: '#334155' },
];

export const EntitySettingsPanel: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    updateEntityConfig,
    pushToast,
  } = useGP7();

  const entityCodes = useMemo(
    () => Object.keys(db.entityConfigs),
    [db.entityConfigs]
  );

  const lockedEntityForDean: EntityCode | null =
    activeRole === 'DOYEN' && currentUser.entityId !== 'DREG'
      ? (currentUser.entityId as EntityCode)
      : null;

  const isReadOnly = activeRole === 'AUDITEUR';
  const canCreateEntity =
    activeRole === 'ADMIN' || activeRole === 'REGISTRAIRE_CENTRAL';

  const initialEntity: EntityCode =
    lockedEntityForDean ||
    (activeScope === 'DREG'
      ? entityCodes[0] || ''
      : (activeScope as EntityCode));

  const [selectedEntity, setSelectedEntity] = useState<EntityCode>(initialEntity);
  const [activeTab, setActiveTab] = useState<SettingsTab>('identite');
  const [draft, setDraft] = useState<EntityConfig | null>(
    () => (initialEntity ? db.entityConfigs[initialEntity] : null) || Object.values(db.entityConfigs)[0] || null
  );
  const [confirmRemoveLogo, setConfirmRemoveLogo] = useState(false);
  const [confirmResetAccent, setConfirmResetAccent] = useState(false);
  const [formError, setFormError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (lockedEntityForDean && db.entityConfigs[lockedEntityForDean]) {
      setSelectedEntity(lockedEntityForDean);
      setDraft(db.entityConfigs[lockedEntityForDean]);
    } else if (activeScope !== 'DREG' && db.entityConfigs[activeScope]) {
      setSelectedEntity(activeScope as EntityCode);
      setDraft(db.entityConfigs[activeScope as EntityCode]);
    } else if (!selectedEntity && entityCodes[0]) {
      setSelectedEntity(entityCodes[0]);
      setDraft(db.entityConfigs[entityCodes[0]] || null);
    }
  }, [activeScope, lockedEntityForDean, db.entityConfigs, entityCodes, selectedEntity]);

  useEffect(() => {
    const cfg =
      (selectedEntity ? db.entityConfigs[selectedEntity] : undefined) ||
      Object.values(db.entityConfigs)[0] ||
      null;
    setDraft(cfg);
    setFormError('');
  }, [selectedEntity, db.entityConfigs]);

  const sampleStudent = useMemo(
    () =>
      db.students.find((s) => s.entityId === selectedEntity) || db.students[0],
    [db.students, selectedEntity]
  );

  const sampleProgram = useMemo(
    () =>
      db.programs.find((p) => p.id === sampleStudent?.programId) ||
      db.programs.find((p) => p.entityId === selectedEntity),
    [db.programs, sampleStudent, selectedEntity]
  );

  const sampleAct = useMemo(
    () =>
      db.acts.find((a) => a.entityId === selectedEntity) || {
        id: 'PREVIEW-ACT',
        numeroSerie: `UEH-DREG-${selectedEntity}-2025-APERCU`,
        codeVerificationQR: `VERIF-${selectedEntity}-APERCU-UEH`,
        type: 'ATTESTATION_REUSSITE' as const,
        studentId: sampleStudent?.id || '',
        entityId: selectedEntity,
        programId: sampleProgram?.id || '',
        periodId: 'PER-PREVIEW',
        dateEmission: '2025-10-16',
        emisPar: currentUser.nomComplet,
        signataire: draft?.doyen || '',
        mention: 'Bien',
        moyenneGenerale: 78.4,
        statut: 'VALIDE' as const,
      },
    [db.acts, selectedEntity, sampleStudent, sampleProgram, currentUser, draft?.doyen]
  );

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await readAndOptimizeImageFile(file, 360);
    if (!res.ok || !res.dataUrl) {
      pushToast({
        titre: 'Logo refusé',
        message: res.error || 'Fichier image non valide.',
        type: 'ERREUR',
      });
      return;
    }
    setDraft((prev) => (prev ? { ...prev, logoDataUrl: res.dataUrl } : prev));
    pushToast({
      titre: 'Logo chargé dans l’aperçu',
      message: 'Cliquez sur « Enregistrer la configuration » pour l’appliquer aux actes.',
      type: 'INFO',
    });
  };

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isReadOnly || !draft) return;
    const err = validateEntityConfig(draft);
    if (err) {
      setFormError(err);
      pushToast({
        titre: 'Paramètres invalides',
        message: err,
        type: 'ERREUR',
      });
      return;
    }
    setFormError('');
    updateEntityConfig(selectedEntity, draft);
  };

  if (!draft || entityCodes.length === 0) {
    return (
      <div className="space-y-5">
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-[#11192C]">
          <Building2 className="h-8 w-8 text-[#94A3B8]" />
          <h3 className="font-display mt-3 text-base font-bold text-[#0F172A] dark:text-white">
            Aucune entité enregistrée dans la base de données
          </h3>
          <p className="mt-1 max-w-md text-xs text-[#64748B] dark:text-slate-400">
            Créez la première faculté ou entité académique directement en base pour configurer son identité, son logo et ses règles académiques.
          </p>
          {canCreateEntity && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Plus className="h-4 w-4" />
              <span>Nouvelle entité</span>
            </button>
          )}
        </div>
        <CreateEntityModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          onCreated={(entityId) => setSelectedEntity(entityId)}
        />
      </div>
    );
  }

  const tabs: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
    {
      id: 'identite',
      label: 'Identité & Logo',
      icon: <Building2 className="h-4 w-4" />,
    },
    {
      id: 'coordonnees',
      label: 'Coordonnées & Direction',
      icon: <MapPin className="h-4 w-4" />,
    },
    {
      id: 'regles',
      label: 'Seuils & Règles académiques',
      icon: <Sliders className="h-4 w-4" />,
    },
    {
      id: 'apercu',
      label: 'Aperçu officiel A4',
      icon: <Eye className="h-4 w-4" />,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Sélecteur d'entité */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E3E8EF] bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#11192C]">
        <div>
          <div className="text-xs font-semibold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
            Entité universitaire sélectionnée
          </div>
          <div className="mt-0.5 text-sm font-bold text-[#0F172A] dark:text-white">
            {draft.nomComplet} ({draft.sigle})
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {entityCodes.map((code) => {
            const disabled = Boolean(
              lockedEntityForDean && lockedEntityForDean !== code
            );
            const active = selectedEntity === code;
            return (
              <button
                key={code}
                type="button"
                disabled={disabled}
                onClick={() => setSelectedEntity(code)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#14307A] bg-[#14307A] text-white dark:border-blue-500 dark:bg-blue-600'
                    : disabled
                      ? 'cursor-not-allowed border-[#E3E8EF] bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600'
                      : 'border-[#E3E8EF] bg-[#F8FAFC] text-[#334155] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {code}
              </button>
            );
          })}
          {canCreateEntity && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-[#14307A]/50 bg-[#EEF4FF] px-3 py-1.5 text-xs font-semibold text-[#14307A] transition-colors hover:bg-[#E1EBFF] dark:border-blue-500/50 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-950/70"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Nouvelle entité</span>
            </button>
          )}
        </div>
      </div>

      {isReadOnly && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Mode consultation auditeur : les paramètres identitaires et réglementaires des entités sont en lecture seule.
          </span>
        </div>
      )}

      {/* Navigation par onglets */}
      <div className="flex overflow-x-auto border-b border-[#E3E8EF] dark:border-slate-800">
        <div className="flex min-w-max gap-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#14307A] text-[#14307A] dark:border-blue-400 dark:text-blue-300'
                    : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {formError && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}
        {activeTab === 'identite' && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Carte Logo officiel */}
            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#11192C]">
              <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                Logo officiel de l’entité
              </h3>
              <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
                Affiché sur les relevés de notes, attestations, fiches d’inscription et actes émis par {draft.sigle}.
              </p>

              <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-center dark:border-slate-700 dark:bg-slate-900/50">
                {draft.logoDataUrl ? (
                  <img
                    src={draft.logoDataUrl}
                    alt={`Logo ${draft.sigle}`}
                    className="h-28 w-28 rounded-xl border border-[#E3E8EF] bg-white object-contain p-2 dark:border-slate-700"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <OfficialSealSvg className="h-20 w-20 opacity-85" />
                    <span className="text-xs text-[#64748B] dark:text-slate-400">
                      Aucun logo personnalisé importé (sceau UEH par défaut)
                    </span>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleLogoUpload}
                  className="hidden"
                />

                {!isReadOnly && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      <span>
                        {draft.logoDataUrl ? 'Changer le logo' : 'Importer un logo'}
                      </span>
                    </button>
                    {draft.logoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setConfirmRemoveLogo(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-[#C8102E] hover:bg-red-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Retirer</span>
                      </button>
                    )}
                  </div>
                )}
                <p className="mt-2.5 text-[11px] text-[#64748B] dark:text-slate-400">
                  Formats acceptés : PNG, JPG, WEBP ou SVG (max 5 Mo).
                </p>
              </div>
            </div>

            {/* Identité & Charte visuelle */}
            <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-[#11192C]">
              <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                Dénomination et identité institutionnelle
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Nom complet officiel de l’entité
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={draft.nomComplet}
                    onChange={(e) =>
                      setDraft({ ...draft, nomComplet: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Sigle administratif
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={draft.sigle}
                    onChange={(e) =>
                      setDraft({ ...draft, sigle: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Format matricule étudiant
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={draft.formatCodeEtudiant}
                    onChange={(e) =>
                      setDraft({ ...draft, formatCodeEtudiant: e.target.value })
                    }
                    className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                    Devise ou signature institutionnelle de l’entité
                  </label>
                  <input
                    type="text"
                    disabled={isReadOnly}
                    value={draft.deviseEntite || ''}
                    placeholder="Ex. : Excellence académique au service du pays"
                    onChange={(e) =>
                      setDraft({ ...draft, deviseEntite: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-slate-200">
                    <Palette className="h-3.5 w-3.5 text-[#14307A] dark:text-blue-400" />
                    <span>Couleur d’accent des actes officiels</span>
                  </label>
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={() => setConfirmResetAccent(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#475569] hover:text-[#14307A] dark:text-slate-400 dark:hover:text-blue-300"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Réinitialiser (#14307A)</span>
                    </button>
                  )}
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {ACCENT_PRESETS.map((preset) => {
                    const selected =
                      (draft.couleurAccent || '#14307A').toUpperCase() ===
                      preset.hex.toUpperCase();
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        disabled={isReadOnly}
                        onClick={() =>
                          setDraft({ ...draft, couleurAccent: preset.hex })
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? 'border-[#0F172A] bg-slate-100 text-[#0F172A] dark:border-white dark:bg-slate-800 dark:text-white'
                            : 'border-[#E3E8EF] bg-white text-[#475569] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-sm border border-black/10"
                          style={{ backgroundColor: preset.hex }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                  <input
                    type="color"
                    disabled={isReadOnly}
                    aria-label="Couleur personnalisée"
                    value={draft.couleurAccent || '#14307A'}
                    onChange={(e) =>
                      setDraft({ ...draft, couleurAccent: e.target.value })
                    }
                    className="h-8 w-10 cursor-pointer rounded border border-[#E3E8EF] bg-transparent p-0.5 dark:border-slate-700"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'coordonnees' && (
          <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              Coordonnées, signataires et mentions de pied de page
            </h3>
            <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
              Ces informations figurent automatiquement dans l’en-tête et le bloc de signature des actes et fiches A4.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Adresse physique du campus
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={draft.adresse}
                  onChange={(e) => setDraft({ ...draft, adresse: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Boîte postale
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={draft.boitePostale || ''}
                  onChange={(e) =>
                    setDraft({ ...draft, boitePostale: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Téléphone officiel
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={draft.telephone}
                  onChange={(e) =>
                    setDraft({ ...draft, telephone: e.target.value })
                  }
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Courriel du registrariat
                </label>
                <input
                  type="email"
                  disabled={isReadOnly}
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Site web de l’entité
                </label>
                <input
                  type="url"
                  disabled={isReadOnly}
                  value={draft.siteWeb || ''}
                  onChange={(e) => setDraft({ ...draft, siteWeb: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Doyen / Directeur d’entité (signataire)
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={draft.doyen}
                  onChange={(e) => setDraft({ ...draft, doyen: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Registraire d’entité (signataire)
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={draft.registraireEntite}
                  onChange={(e) =>
                    setDraft({ ...draft, registraireEntite: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Mention de pied de page sur les documents officiels
                </label>
                <textarea
                  rows={2}
                  disabled={isReadOnly}
                  value={draft.piedPageActes || ''}
                  onChange={(e) =>
                    setDraft({ ...draft, piedPageActes: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] disabled:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'regles' && (
          <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  Constantes réglementaires ({draft.systeme})
                </h3>
                <p className="mt-0.5 text-xs text-[#475569] dark:text-slate-400">
                  Seuils appliqués en temps réel par le moteur de délibération et de scolarité.
                </p>
              </div>
              <span className="rounded-md bg-[#E8EEFB] px-2.5 py-1 text-xs font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300">
                Régime : {draft.systeme}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Seuil de succès (/100)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={100}
                  disabled={isReadOnly}
                  value={Number.isNaN(draft.seuilSucces) ? '' : draft.seuilSucces}
                  onChange={(e) => {
                    setFormError('');
                    setDraft({
                      ...draft,
                      seuilSucces:
                        e.target.value === '' ? Number.NaN : Number(e.target.value),
                    });
                  }}
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Plancher de reprise (/100)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={100}
                  disabled={isReadOnly}
                  value={
                    Number.isNaN(draft.seuilRepriseMin) ? '' : draft.seuilRepriseMin
                  }
                  onChange={(e) => {
                    setFormError('');
                    setDraft({
                      ...draft,
                      seuilRepriseMin:
                        e.target.value === '' ? Number.NaN : Number(e.target.value),
                    });
                  }}
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Note éliminatoire (/100)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={100}
                  disabled={isReadOnly}
                  value={
                    Number.isNaN(draft.noteEliminatoire)
                      ? ''
                      : draft.noteEliminatoire
                  }
                  onChange={(e) => {
                    setFormError('');
                    setDraft({
                      ...draft,
                      noteEliminatoire:
                        e.target.value === '' ? Number.NaN : Number(e.target.value),
                    });
                  }}
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Crédits requis par niveau
                </label>
                <input
                  type="number"
                  min={1}
                  max={240}
                  disabled={isReadOnly}
                  value={
                    Number.isNaN(draft.creditsRequisNiveau)
                      ? ''
                      : draft.creditsRequisNiveau
                  }
                  onChange={(e) => {
                    setFormError('');
                    setDraft({
                      ...draft,
                      creditsRequisNiveau:
                        e.target.value === '' ? Number.NaN : Number(e.target.value),
                    });
                  }}
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Max. reprises par cours
                </label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  disabled={isReadOnly}
                  value={
                    Number.isNaN(draft.maxReprisesParCours)
                      ? ''
                      : draft.maxReprisesParCours
                  }
                  onChange={(e) => {
                    setFormError('');
                    setDraft({
                      ...draft,
                      maxReprisesParCours:
                        e.target.value === '' ? Number.NaN : Number(e.target.value),
                    });
                  }}
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Frais annuels (HTG)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={isReadOnly}
                  value={
                    Number.isNaN(draft.fraisScolariteAnnuelHTG)
                      ? ''
                      : draft.fraisScolariteAnnuelHTG
                  }
                  onChange={(e) => {
                    setFormError('');
                    setDraft({
                      ...draft,
                      fraisScolariteAnnuelHTG:
                        e.target.value === '' ? Number.NaN : Number(e.target.value),
                    });
                  }}
                  className="font-mono-tabular mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Durée propédeutique / préparatoire
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={draft.propedeutiqueDuree}
                  onChange={(e) =>
                    setDraft({ ...draft, propedeutiqueDuree: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Durée spécialités
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={draft.specialiteDuree}
                  onChange={(e) =>
                    setDraft({ ...draft, specialiteDuree: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Organisation des périodes
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={draft.periodesDescription}
                  onChange={(e) =>
                    setDraft({ ...draft, periodesDescription: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                  Résumé réglementaire affiché dans les tableaux de bord
                </label>
                <input
                  type="text"
                  disabled={isReadOnly}
                  value={draft.reglementResume}
                  onChange={(e) =>
                    setDraft({ ...draft, reglementResume: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'apercu' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-[#E3E8EF] bg-white px-4 py-3 text-xs text-[#475569] dark:border-slate-800 dark:bg-[#11192C] dark:text-slate-300">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                <span>
                  Aperçu en direct avec vos modifications (logo, couleur d’accent, coordonnées et signataires).
                </span>
              </div>
              <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                {draft.sigle}
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-[#E3E8EF] bg-slate-100/70 p-3 sm:p-5 dark:border-slate-800 dark:bg-slate-950/60">
              <A4DocumentPreview
                mode="ACT"
                entityConfig={draft}
                student={sampleStudent}
                program={sampleProgram}
                act={sampleAct}
              />
            </div>
          </div>
        )}

        {/* Barre d'enregistrement persistante */}
        {!isReadOnly && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#11192C]">
            <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-slate-400">
              <CheckCircle2 className="h-4 w-4 text-[#0E9F6E]" />
              <span>
                Toute modification est immédiatement tracée dans le journal d’audit.
              </span>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Enregistrer la configuration ({draft.sigle})</span>
            </button>
          </div>
        )}
      </form>

      <ConfirmDangerModal
        open={confirmRemoveLogo}
        onClose={() => setConfirmRemoveLogo(false)}
        onConfirm={() => {
          setDraft((prev) => (prev ? { ...prev, logoDataUrl: undefined } : prev));
          pushToast({
            titre: 'Logo retiré de l’aperçu',
            message: 'Enregistrez pour appliquer le retrait aux actes officiels.',
            type: 'INFO',
          });
        }}
        severity="SENSIBLE"
        title="Retirer le logo officiel de l’entité ?"
        description="Le logo personnalisé ne figurera plus sur les prochains relevés de notes, attestations et fiches officielles de cette entité."
        targetSummary={`${draft.nomComplet} (${draft.sigle})`}
        impacts={[
          'Seul le sceau institutionnel de l’UEH restera visible en en-tête A4.',
          'Vous pourrez importer un nouveau logo à tout moment.',
        ]}
        confirmLabel="Retirer le logo"
      />

      <ConfirmDangerModal
        open={confirmResetAccent}
        onClose={() => setConfirmResetAccent(false)}
        onConfirm={() => {
          setDraft((prev) => (prev ? { ...prev, couleurAccent: '#14307A' } : prev));
        }}
        severity="SENSIBLE"
        title="Réinitialiser la couleur d’accent ?"
        description="La couleur institutionnelle standard de l’UEH (#14307A) sera restaurée pour cette entité."
        targetSummary={`${draft.sigle} · Couleur actuelle : ${draft.couleurAccent}`}
        confirmLabel="Restaurer #14307A"
      />

      <CreateEntityModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(entityId) => setSelectedEntity(entityId)}
      />
    </div>
  );
};
