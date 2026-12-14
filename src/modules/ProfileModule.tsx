// Page complète de profil utilisateur avec photo, sécurité, activité récente et suppression de compte
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import { FR } from '../i18n/fr';
import { PageHeader, UserAvatar } from '../components/ui/CommonUI';
import { HaitiPhoneInput } from '../components/ui/HaitiFormFields';
import { ConfirmDangerModal } from '../components/ui/ConfirmDangerModal';
import { readAndOptimizeImageFile } from '../services/imageHelper';
import {
  buildHaitiFullPhone,
  isValidEmail,
  isValidPersonName,
  isValidPhone,
  resolveStudentForUser,
} from '../services/validationHelper';

type ProfileTab = 'infos' | 'securite' | 'activite' | 'danger';

export const ProfileModule: React.FC = () => {
  const {
    db,
    currentUser,
    activeRole,
    updateCurrentUserProfile,
    setIsLocked,
    signOut,
    deleteCurrentUserAccount,
    pushToast,
    getModuleMeta,
  } = useGP7();
  const profileMeta = getModuleMeta('profile');

  const resolvedStudentPhone = useMemo(() => {
    if (currentUser.telephone?.trim()) {
      return buildHaitiFullPhone(currentUser.telephone) || currentUser.telephone.trim();
    }
    const isAdmittedStudent =
      activeRole === 'ETUDIANT' ||
      currentUser.role === 'ETUDIANT' ||
      Boolean(currentUser.admittedEntities?.length);
    if (!isAdmittedStudent) return '';
    const linkedStudent = resolveStudentForUser(db.students, currentUser);
    const linkedAdmProfile = db.admissionProfiles.find(
      (p) =>
        p.userId === currentUser.id ||
        p.email.toLowerCase() === currentUser.email.toLowerCase()
    );
    const raw =
      linkedStudent?.telephone?.trim() || linkedAdmProfile?.telephone?.trim() || '';
    return raw ? buildHaitiFullPhone(raw) || raw : '';
  }, [activeRole, currentUser, db.admissionProfiles, db.students]);

  const [tab, setTab] = useState<ProfileTab>('infos');
  const [nomComplet, setNomComplet] = useState(currentUser.nomComplet);
  const [email, setEmail] = useState(currentUser.email);
  const [telephone, setTelephone] = useState(resolvedStudentPhone);
  const [titrePoste, setTitrePoste] = useState(currentUser.titrePoste || '');
  const [departement, setDepartement] = useState(currentUser.departement || '');
  const [bio, setBio] = useState(currentUser.bio || '');
  const [pinCode, setPinCode] = useState(currentUser.pinCode || '2025');
  const [showPinCode, setShowPinCode] = useState(false);
  const [doubleFacteur, setDoubleFacteur] = useState(
    currentUser.doubleFacteurActive
  );

  const [confirmRemovePhoto, setConfirmRemovePhoto] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setNomComplet(currentUser.nomComplet);
    setEmail(currentUser.email);
    setTelephone(resolvedStudentPhone);
    setTitrePoste(currentUser.titrePoste || '');
    setDepartement(currentUser.departement || '');
    setBio(currentUser.bio || '');
    setPinCode(currentUser.pinCode || '2025');
    setDoubleFacteur(currentUser.doubleFacteurActive);
  }, [currentUser, resolvedStudentPhone]);

  const personalLogs = useMemo(() => {
    return db.auditLogs
      .filter(
        (l) =>
          l.utilisateur === currentUser.nomComplet || l.role === currentUser.role
      )
      .slice(0, 20);
  }, [db.auditLogs, currentUser]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await readAndOptimizeImageFile(file, 320);
    if (!res.ok || !res.dataUrl) {
      pushToast({
        titre: 'Photo non importée',
        message: res.error || 'Image invalide.',
        type: 'ERREUR',
      });
      return;
    }
    updateCurrentUserProfile({ photoDataUrl: res.dataUrl });
  };

  const handleSaveInfos = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPersonName(nomComplet, true)) {
      pushToast({
        titre: 'Nom complet invalide',
        message: 'Le nom complet doit contenir entre 2 et 80 caractères alphabétiques sans chiffres.',
        type: 'ERREUR',
      });
      return;
    }
    if (!isValidEmail(email)) {
      pushToast({
        titre: 'Courriel invalide',
        message: 'Veuillez saisir un courriel institutionnel valide.',
        type: 'ERREUR',
      });
      return;
    }
    const normalizedPhone =
      buildHaitiFullPhone(telephone) || telephone.trim();
    if (normalizedPhone && !isValidPhone(normalizedPhone)) {
      pushToast({
        titre: 'Téléphone invalide',
        message: 'Le numéro de téléphone haïtien doit contenir exactement 8 chiffres après +509.',
        type: 'ERREUR',
      });
      return;
    }
    updateCurrentUserProfile({
      nomComplet: nomComplet.trim(),
      email: email.trim(),
      telephone: normalizedPhone,
      titrePoste: titrePoste.trim(),
      departement: departement.trim(),
      bio: bio.trim(),
    });
  };

  const handleSaveSecurity = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPin = pinCode.trim();
    if (!/^\d{4,8}$/.test(cleanedPin)) {
      pushToast({
        titre: 'Code PIN invalide',
        message: 'Le code PIN de déverrouillage doit contenir exclusivement entre 4 et 8 chiffres.',
        type: 'ERREUR',
      });
      return;
    }
    updateCurrentUserProfile({
      pinCode: cleanedPin,
      doubleFacteurActive: doubleFacteur,
    });
  };

  const tabs: Array<{ id: ProfileTab; label: string; icon: React.ReactNode }> = [
    {
      id: 'infos',
      label: 'Informations personnelles',
      icon: <UserIcon className="h-4 w-4" />,
    },
    {
      id: 'securite',
      label: 'Sécurité & Session',
      icon: <ShieldCheck className="h-4 w-4" />,
    },
    {
      id: 'activite',
      label: 'Activité récente',
      icon: <Activity className="h-4 w-4" />,
    },
    {
      id: 'danger',
      label: 'Suppression du compte',
      icon: <Trash2 className="h-4 w-4" />,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={profileMeta.titre}
        description={profileMeta.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsLocked(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Verrouiller</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmSignOut(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-3 py-2 text-xs font-semibold text-white hover:bg-[#A60D26]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Fermer la session</span>
            </button>
          </div>
        }
      />

      {/* Carte d'identité utilisateur */}
      <section className="rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <div className="relative">
              <UserAvatar
                name={currentUser.nomComplet}
                photoDataUrl={currentUser.photoDataUrl}
                size="xl"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                aria-label="Changer la photo de profil"
                className="absolute -right-1.5 -bottom-1.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white bg-[#14307A] text-white shadow-sm hover:bg-[#0F2561] dark:border-slate-900 dark:bg-blue-600"
              >
                <Camera className="h-4 w-4" />
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </div>

            <div className="min-w-0 space-y-1">
              <h2 className="font-display text-lg font-bold text-[#0F172A] sm:text-xl dark:text-white">
                {currentUser.nomComplet}
              </h2>
              <p className="text-sm font-medium text-[#14307A] dark:text-blue-300">
                {currentUser.titrePoste || FR.roles[activeRole]}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#475569] dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  <span>{currentUser.email}</span>
                </span>
                {(currentUser.telephone || resolvedStudentPhone) && (
                  <span className="font-mono-tabular inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" />
                    <span>{currentUser.telephone || resolvedStudentPhone}</span>
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                <span className="rounded-md bg-[#E8EEFB] px-2 py-0.5 font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300">
                  {FR.roles[currentUser.role]}
                </span>
                <span className="rounded-md border border-[#E3E8EF] bg-[#F8FAFC] px-2 py-0.5 font-medium text-[#334155] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  Périmètre : {currentUser.entityId}
                </span>
                <span className="font-mono-tabular text-[#64748B] dark:text-slate-400">
                  Dernier accès : {currentUser.dernierAcces}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>
                {currentUser.photoDataUrl ? 'Modifier la photo' : 'Ajouter une photo'}
              </span>
            </button>
            {currentUser.photoDataUrl && (
              <button
                type="button"
                onClick={() => setConfirmRemovePhoto(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-[#C8102E] hover:bg-red-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Supprimer la photo</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Onglets du profil */}
      <div className="flex overflow-x-auto border-b border-[#E3E8EF] dark:border-slate-800">
        <div className="flex min-w-max gap-1">
          {tabs.map((t) => {
            const active = tab === t.id;
            const isDanger = t.id === 'danger';
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? isDanger
                      ? 'border-[#C8102E] text-[#C8102E] dark:border-rose-400 dark:text-rose-300'
                      : 'border-[#14307A] text-[#14307A] dark:border-blue-400 dark:text-blue-300'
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

      {tab === 'infos' && (
        <form
          onSubmit={handleSaveInfos}
          className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]"
        >
          <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
            Coordonnées et informations professionnelles
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                Nom complet
              </label>
              <input
                type="text"
                required
                value={nomComplet}
                onChange={(e) => setNomComplet(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                Courriel institutionnel UEH
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                Téléphone
              </label>
              <HaitiPhoneInput
                value={telephone}
                onChange={setTelephone}
                className="mt-1"
                inputClassName="text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                Fonction / Titre académique
              </label>
              <input
                type="text"
                value={titrePoste}
                onChange={(e) => setTitrePoste(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                Direction / Service d’affectation
              </label>
              <input
                type="text"
                value={departement}
                onChange={(e) => setDepartement(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                Présentation / Attributions
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div className="flex justify-end border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Enregistrer mes informations</span>
            </button>
          </div>
        </form>
      )}

      {tab === 'securite' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <form
            onSubmit={handleSaveSecurity}
            className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
              <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                Code PIN de session et double authentification
              </h3>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] dark:text-slate-300">
                Code PIN de déverrouillage rapide (4 à 8 chiffres)
              </label>
              <div className="relative mt-1">
                <input
                  type={showPinCode ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="\d{4,8}"
                  maxLength={8}
                  value={pinCode}
                  onChange={(e) =>
                    setPinCode(e.target.value.replace(/\D/g, '').slice(0, 8))
                  }
                  className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white py-2 pl-3 pr-10 text-sm text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPinCode((s) => !s)}
                  aria-label={showPinCode ? 'Masquer le code PIN' : 'Afficher le code PIN'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white"
                >
                  {showPinCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400">
                Code PIN personnel utilisé pour le déverrouillage de session et la validation en deux étapes (4 à 8 chiffres).
              </p>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
              <div>
                <div className="text-xs font-semibold text-[#0F172A] dark:text-white">
                  Double authentification (2FA)
                </div>
                <div className="text-[11px] text-[#475569] dark:text-slate-400">
                  Exiger une validation secondaire lors de la connexion.
                </div>
              </div>
              <input
                type="checkbox"
                checked={doubleFacteur}
                onChange={(e) => setDoubleFacteur(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#14307A]"
              />
            </label>

            <div className="flex justify-end border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Mettre à jour la sécurité</span>
              </button>
            </div>
          </form>

          <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]">
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              Contrôle immédiat de la session
            </h3>
            <p className="text-xs leading-relaxed text-[#475569] dark:text-slate-400">
              Verrouillez temporairement votre poste sans perdre votre travail en cours, ou fermez complètement la session GP7 Web pour changer d’utilisateur.
            </p>
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsLocked(true)}
                className="flex w-full items-center justify-between rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-4 py-3 text-left text-xs font-semibold text-[#0F172A] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900/50 dark:text-white dark:hover:bg-slate-800"
              >
                <span className="inline-flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                  <span>Verrouiller l’écran maintenant</span>
                </span>
                <span className="text-[11px] font-normal text-[#64748B]">PIN requis</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmSignOut(true)}
                className="flex w-full items-center justify-between rounded-lg border border-red-200 bg-red-50/70 px-4 py-3 text-left text-xs font-semibold text-[#C8102E] hover:bg-red-100/70 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
              >
                <span className="inline-flex items-center gap-2">
                  <LogOut className="h-4 w-4" />
                  <span>Fermer la session / Se déconnecter</span>
                </span>
                <span className="text-[11px] font-normal">Journalisé</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'activite' && (
        <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]">
          <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
            Journal d’activité récente du compte
          </h3>
          <p className="mt-1 text-xs text-[#475569] dark:text-slate-400">
            Historique des dernières opérations académiques et administratives associées à ce profil.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E3E8EF] text-left text-[11px] font-semibold tracking-wider text-[#64748B] uppercase dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2 pr-3">Horodatage</th>
                  <th className="py-2 pr-3">Entité</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Cible</th>
                  <th className="py-2">Niveau</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                {personalLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="font-mono-tabular py-2.5 pr-3 text-[#475569] dark:text-slate-400">
                      {log.horodatage}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-[#0F172A] dark:text-white">
                      {log.entityId}
                    </td>
                    <td className="py-2.5 pr-3 text-[#0F172A] dark:text-slate-200">
                      {log.action}
                    </td>
                    <td className="font-mono-tabular py-2.5 pr-3 text-[#475569] dark:text-slate-400">
                      {log.cible}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                          log.niveau === 'CRITIQUE'
                            ? 'bg-red-50 text-[#C8102E] dark:bg-rose-950/60 dark:text-rose-300'
                            : log.niveau === 'SENSIBLE'
                              ? 'bg-amber-50 text-[#B45309] dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-slate-100 text-[#475569] dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {log.niveau}
                      </span>
                    </td>
                  </tr>
                ))}
                {personalLogs.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-6 text-center text-xs text-[#64748B] dark:text-slate-400"
                    >
                      Aucune opération enregistrée récemment pour ce compte.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'danger' && (
        <div className="rounded-xl border border-red-200 bg-white p-5 sm:p-6 dark:border-rose-900/60 dark:bg-[#11192C]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl space-y-1.5">
              <div className="text-xs font-semibold tracking-wider text-[#C8102E] uppercase dark:text-rose-300">
                Zone irréversible
              </div>
              <h3 className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                Supprimer définitivement ce compte utilisateur
              </h3>
              <p className="text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                La suppression retire immédiatement l’accès de « {currentUser.nomComplet} » au système GP7 Web et ferme la session active. Les traces historiques du journal d’audit restent conservées conformément aux obligations réglementaires de l’UEH.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmDeleteAccount(true)}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[#C8102E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#A60D26]"
            >
              <Trash2 className="h-4 w-4" />
              <span>Supprimer mon compte</span>
            </button>
          </div>
        </div>
      )}

      <ConfirmDangerModal
        open={confirmRemovePhoto}
        onClose={() => setConfirmRemovePhoto(false)}
        onConfirm={() => updateCurrentUserProfile({ photoDataUrl: undefined })}
        severity="SENSIBLE"
        title="Supprimer votre photo de profil ?"
        description="Votre photo actuelle sera retirée et remplacée par vos initiales dans la barre supérieure et votre fiche utilisateur."
        targetSummary={currentUser.nomComplet}
        confirmLabel="Supprimer la photo"
      />

      <ConfirmDangerModal
        open={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        onConfirm={signOut}
        severity="SENSIBLE"
        title="Fermer la session GP7 Web ?"
        description="Vous allez être déconnecté de votre session active et redirigé vers l’écran d’ouverture de session UEH."
        targetSummary={`${currentUser.nomComplet} · ${currentUser.email}`}
        impacts={[
          'Votre session en cours sera clôturée et tracée dans le journal d’audit.',
          'Vous pourrez vous reconnecter immédiatement avec un compte actif.',
        ]}
        confirmLabel="Fermer la session"
      />

      <ConfirmDangerModal
        open={confirmDeleteAccount}
        onClose={() => setConfirmDeleteAccount(false)}
        onConfirm={deleteCurrentUserAccount}
        severity="CRITIQUE"
        title="Supprimer définitivement votre compte ?"
        description="Cette opération supprime irréversiblement votre compte utilisateur de la liste des comptes actifs GP7 Web."
        targetSummary={`${currentUser.nomComplet} (${currentUser.email})`}
        impacts={[
          'L’accès au portail pour ce compte sera immédiatement révoqué.',
          'La session active sera fermée sur-le-champ.',
          'Les journaux d’audit académiques historiques demeurent archivés.',
        ]}
        requireCheckbox="Je comprends que cette suppression est définitive et entraîne la fermeture immédiate de ma session."
        requirePhrase="SUPPRIMER"
        confirmLabel="Supprimer définitivement"
      />
    </div>
  );
};
