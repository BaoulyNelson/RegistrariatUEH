// Espace dédié au rôle CANDIDAT (non encore rattaché à une entité) : Introductions, Mon Profil, Mes Inscriptions, Mes Résultats
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CreditCard,
  Edit3,
  Eye,
  FileCheck2,
  FilePlus2,
  FileText,
  GraduationCap,
  Info,
  MailCheck,
  Plus,
  Printer,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import {
  ADMISSION_MAX_CANDIDATURES,
  evaluateAdmissionProfileCompleteness,
  getAdmissionOptionsForEntity,
  HAITI_DEPARTMENTS_COMMUNES,
} from '../data/admissionRefData';
import {
  AdmissionApplication,
  AdmissionApplicationStatus,
  AdmissionCandidateProfile,
  AdmissionDocument,
  AdmissionDocumentType,
  AdmissionHigherTrack,
  AdmissionPriorSchool,
  AdmissionShift,
  EntityCode,
  ModuleId,
} from '../types/academic';
import {
  EmptyState,
  KpiCard,
  Modal,
  PageHeader,
  Stepper,
} from '../components/ui/CommonUI';
import { EntityLogoMark, OfficialSealSvg } from '../components/ui/OfficialGraphics';
import { AdmissionResultBulletin } from '../components/admissions/AdmissionResultBulletin';
import { ExclusiveNifCinFields, HaitiPhoneInput } from '../components/ui/HaitiFormFields';
import { printDocument } from '../services/printHelper';
import { getCandidateCopy } from '../i18n/candidateTranslations';
import {
  findCampaignAdmissionConflicts,
  findEligiblePreparatoryCarryoverGrades,
  formatStudentTracksSummary,
  normalizeCampaignYear,
  resolveCandidateProfilesForUser,
  resolveStudentCampaign,
} from '../services/validationHelper';

const MAX_DOC_BYTES = 2 * 1024 * 1024; // 2 MB par document

const APP_STATUS_BADGE_CLASSES: Record<AdmissionApplicationStatus, string> = {
  EN_ATTENTE: 'bg-amber-50 text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300',
  VALIDE: 'bg-emerald-50 text-[#0E9F6E] dark:bg-emerald-950/50 dark:text-emerald-300',
  REJETE: 'bg-red-50 text-[#C8102E] dark:bg-rose-950/50 dark:text-rose-300',
};

export const CandidatePortalModule: React.FC<{ activeSection: ModuleId }> = ({
  activeSection,
}) => {
  const {
    db,
    currentUser,
    language,
    setActiveModule,
    getModuleMeta,
    pushToast,
    upsertAdmissionProfile,
    removeAdmissionDocument,
    saveAdmissionDraft,
    deleteAdmissionDraft,
    submitAdmissionApplication,
  } = useGP7();

  const copy = getCandidateCopy(language);
  const meta = getModuleMeta(activeSection);

  // Profil(s) candidat(s) rattaché(s) à l'utilisateur connecté (toutes correspondances id/e-mail/nom)
  const { primaryProfile: linkedProfile, matchedProfileIds } = useMemo(
    () =>
      resolveCandidateProfilesForUser({
        profiles: db.admissionProfiles,
        applications: db.admissionApplications,
        user: currentUser,
      }),
    [db.admissionProfiles, db.admissionApplications, currentUser]
  );

  const profilesById = useMemo(() => {
    const map: Record<string, AdmissionCandidateProfile> = {};
    db.admissionProfiles.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [db.admissionProfiles]);

  // Candidatures & brouillons appartenant au candidat connecté
  const myApps = useMemo(
    () =>
      db.admissionApplications.filter(
        (a) =>
          matchedProfileIds.has(a.candidatId) ||
          (Boolean(currentUser.linkedStudentId) &&
            a.studentIdGP7 === currentUser.linkedStudentId)
      ),
    [db.admissionApplications, matchedProfileIds, currentUser.linkedStudentId]
  );

  const myDrafts = useMemo(
    () => db.admissionDrafts.filter((d) => matchedProfileIds.has(d.candidatId)),
    [db.admissionDrafts, matchedProfileIds]
  );

  // Préremplissage automatique Nom, Prénom et Email depuis le compte inscrit
  const buildPrefilledBlankProfile = (): AdmissionCandidateProfile => {
    const parts = (currentUser.nomComplet || '').trim().split(/\s+/).filter(Boolean);
    const prefilledPrenom = currentUser.prenom?.trim() || parts[0] || '';
    const prefilledNom =
      currentUser.nom?.trim() || (parts.length > 1 ? parts.slice(1).join(' ') : '');
    return {
      id: `CAND-TMP-${Date.now()}`,
      userId: currentUser.id,
      nom: prefilledNom,
      prenom: prefilledPrenom,
      email: currentUser.email || '',
      sexe: 'FEMININ',
      nationalite: 'Haïtienne',
      telephone: currentUser.telephone || '',
      dateNaissance: '2005-05-10',
      lieuNaissance: 'Port-au-Prince',
      nomParentResponsable: '',
      nif: '',
      ninu: '',
      adresse: '',
      departementGeographique: 'Ouest',
      ville: 'Port-au-Prince',
      etablissementScolaire: '',
      anneeObtention: '2025',
      ecoles: [],
      parcours: [],
      documents: [],
    };
  };

  const draftStorageKey = `gp7_candidate_profile_draft_v1_${currentUser.id}`;

  const readProfileDraft = (): {
    form: AdmissionCandidateProfile;
    step: number;
  } | null => {
    try {
      const raw = localStorage.getItem(draftStorageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.form && typeof parsed.form === 'object') {
        return {
          form: parsed.form as AdmissionCandidateProfile,
          step: typeof parsed.step === 'number' ? parsed.step : 0,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return null;
  };

  const writeProfileDraft = (form: AdmissionCandidateProfile, step: number) => {
    try {
      localStorage.setItem(
        draftStorageKey,
        JSON.stringify({ form, step, updatedAt: Date.now() })
      );
    } catch {
      try {
        const compactForm: AdmissionCandidateProfile = {
          ...form,
          documents: form.documents.map((d) => ({ ...d, dataUrl: undefined })),
        };
        localStorage.setItem(
          draftStorageKey,
          JSON.stringify({ form: compactForm, step, updatedAt: Date.now() })
        );
      } catch {
        // Ignore storage quota errors
      }
    }
  };

  const clearProfileDraft = () => {
    try {
      localStorage.removeItem(draftStorageKey);
    } catch {
      // Ignore storage errors
    }
  };

  const initialDraft = readProfileDraft();

  const isLinkedProfileComplete = useMemo(
    () =>
      Boolean(
        linkedProfile &&
          evaluateAdmissionProfileCompleteness(linkedProfile).isComplete
      ),
    [linkedProfile]
  );
  const canShowProfileRecap = isLinkedProfileComplete || myApps.length >= 1;

  const isDraftDirtyRef = useRef<boolean>(Boolean(initialDraft));
  const [profileForm, setProfileForm] = useState<AdmissionCandidateProfile>(() => {
    if (initialDraft) {
      return {
        ...buildPrefilledBlankProfile(),
        ...initialDraft.form,
        id: linkedProfile?.id || initialDraft.form.id,
        userId: currentUser.id,
        email: currentUser.email || initialDraft.form.email || '',
      };
    }
    return linkedProfile
      ? JSON.parse(JSON.stringify(linkedProfile))
      : buildPrefilledBlankProfile();
  });
  const [profileStep, setProfileStep] = useState<number>(() =>
    initialDraft ? Math.min(4, Math.max(0, initialDraft.step)) : 0
  );
  // Si le profil enregistré est déjà complet (ou >= 1 inscription soumise) sans brouillon local en cours, Mon Profil s'ouvre sur le Récapitulatif
  const [editingProfile, setEditingProfile] = useState<boolean>(
    () => Boolean(initialDraft) || !canShowProfileRecap
  );
  const userForcedEditRef = useRef<boolean>(Boolean(initialDraft));
  const prevSectionRef = useRef(activeSection);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [activeIdField, setActiveIdField] = useState<'nif' | 'ninu' | null>(null);

  const updateProfileForm: React.Dispatch<
    React.SetStateAction<AdmissionCandidateProfile>
  > = (updater) => {
    isDraftDirtyRef.current = true;
    setProfileForm(updater);
  };

  useEffect(() => {
    const savedDraft = readProfileDraft();
    if (savedDraft) {
      isDraftDirtyRef.current = true;
      userForcedEditRef.current = true;
      setProfileForm({
        ...buildPrefilledBlankProfile(),
        ...savedDraft.form,
        id: linkedProfile?.id || savedDraft.form.id,
        userId: currentUser.id,
        email: currentUser.email || savedDraft.form.email || '',
      });
      setProfileStep(Math.min(4, Math.max(0, savedDraft.step)));
      setEditingProfile(true);
      return;
    }
    isDraftDirtyRef.current = false;
    if (linkedProfile) {
      setProfileForm(JSON.parse(JSON.stringify(linkedProfile)));
    } else {
      setProfileForm(buildPrefilledBlankProfile());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser.id]);

  useEffect(() => {
    if (isDraftDirtyRef.current) {
      if (linkedProfile?.id) {
        setProfileForm((prev) =>
          prev.id === linkedProfile.id ? prev : { ...prev, id: linkedProfile.id }
        );
      }
      return;
    }
    if (linkedProfile) {
      setProfileForm(JSON.parse(JSON.stringify(linkedProfile)));
    } else {
      setProfileForm(buildPrefilledBlankProfile());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedProfile, currentUser.email, currentUser.prenom, currentUser.nom]);

  useEffect(() => {
    if (!isDraftDirtyRef.current) return;
    writeProfileDraft(profileForm, profileStep);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileForm, profileStep, draftStorageKey]);

  useEffect(() => {
    if (prevSectionRef.current !== activeSection) {
      prevSectionRef.current = activeSection;
      if (activeSection === 'candidat_profil' && !isDraftDirtyRef.current) {
        userForcedEditRef.current = false;
        setEditingProfile(!canShowProfileRecap);
        if (!canShowProfileRecap) {
          setProfileStep(0);
        }
      }
    }
  }, [activeSection, canShowProfileRecap]);

  useEffect(() => {
    if (!canShowProfileRecap) {
      setEditingProfile(true);
    } else if (!userForcedEditRef.current && !isDraftDirtyRef.current) {
      setEditingProfile(false);
    }
  }, [canShowProfileRecap]);

  const [newSchool, setNewSchool] = useState({
    nom: '',
    zone: 'Port-au-Prince',
    anneeObtention: '2025',
  });
  const [newTrack, setNewTrack] = useState<{
    etablissement: string;
    niveau: AdmissionHigherTrack['niveau'];
    programme: string;
    anneeObtention: string;
    typeDocument: string;
  }>({
    etablissement: '',
    niveau: 'LICENCE',
    programme: '',
    anneeObtention: '2024',
    typeDocument: 'Relevé officiel',
  });
  const [newDocType, setNewDocType] = useState<AdmissionDocumentType>('DIPLOME');
  const [newDocName, setNewDocName] = useState('');

  const [selectedCampaignYear, setSelectedCampaignYear] = useState<string>(
    () => db.platformConfig.anneeAcademiqueActive || '2025-2026'
  );

  // Candidatures de la campagne ciblée (tout en conservant l'historique complet dans myApps)
  const campaignApps = useMemo(
    () =>
      myApps.filter(
        (a) => a.anneeAcademique === (selectedCampaignYear.trim() || '2025-2026')
      ),
    [myApps, selectedCampaignYear]
  );

  // Suivi global des parcours universitaires actifs/clôturés pour l'identité du candidat
  const myIdentityTracks = useMemo(() => {
    const linkedStudentIds = [
      ...(currentUser.linkedStudentId ? [currentUser.linkedStudentId] : []),
      ...myApps.filter((a) => a.studentIdGP7).map((a) => a.studentIdGP7!),
    ];
    return findCampaignAdmissionConflicts(db.students, {
      nif: linkedProfile?.nif || profileForm.nif,
      ninu: linkedProfile?.ninu || profileForm.ninu,
      email: linkedProfile?.email || currentUser.email,
      linkedStudentIds,
      targetCampaign: selectedCampaignYear,
    });
  }, [
    db.students,
    myApps,
    linkedProfile,
    profileForm.nif,
    profileForm.ninu,
    currentUser.linkedStudentId,
    currentUser.email,
    selectedCampaignYear,
  ]);

  // Entités où le candidat n'a pas encore effectué d'inscription ni d'immatriculation pour la campagne sélectionnée
  const alreadyAppliedEntityIds = useMemo(() => {
    const ids = new Set(campaignApps.map((a) => a.entityId));
    const targetCamp = normalizeCampaignYear(selectedCampaignYear);
    if (targetCamp) {
      myIdentityTracks.allTracks.forEach((trk) => {
        if (resolveStudentCampaign(trk) === targetCamp) {
          ids.add(trk.entityId);
        }
      });
    }
    return ids;
  }, [campaignApps, myIdentityTracks.allTracks, selectedCampaignYear]);

  const availableEntitiesForApp = useMemo(
    () =>
      Object.values(db.entityConfigs).filter(
        (cfg) => !alreadyAppliedEntityIds.has(cfg.id)
      ),
    [db.entityConfigs, alreadyAppliedEntityIds]
  );

  const getCarryoverForEntity = (entityId: string, campaignYear?: string, excludeStudentId?: string) => {
    if (!entityId) return [];
    const linkedStudentIds = [
      ...(currentUser.linkedStudentId ? [currentUser.linkedStudentId] : []),
      ...myApps.filter((a) => a.studentIdGP7).map((a) => a.studentIdGP7!),
    ];
    return findEligiblePreparatoryCarryoverGrades({
      students: db.students,
      grades: db.grades,
      courses: db.courses,
      programs: db.programs,
      identity: {
        nif: linkedProfile?.nif || profileForm.nif,
        ninu: linkedProfile?.ninu || profileForm.ninu,
        email: linkedProfile?.email || currentUser.email,
        linkedStudentIds,
        excludeStudentId,
        entityId,
        targetCampaign: campaignYear,
        seuilSucces: db.entityConfigs[entityId]?.seuilSucces,
      },
    });
  };

  // Formulaire Mes Inscriptions
  const defaultEntityForApp: EntityCode = useMemo(() => {
    const firstOpen = availableEntitiesForApp.find(
      (e) => e.inscriptionAdmissionOuverte !== false
    );
    return firstOpen?.id || availableEntitiesForApp[0]?.id || '';
  }, [availableEntitiesForApp]);

  const [isSubmittingApp, setIsSubmittingApp] = useState(false);

  const [appForm, setAppForm] = useState<{
    entityId: EntityCode;
    optionNom: string;
    anneeAcademique: string;
    horaire: AdmissionShift;
    seq: string;
    till: string;
    dateDepot: string;
    recuPaiementNom: string;
    recuPaiementDataUrl?: string;
    draftId?: string;
  }>(() => ({
    entityId: defaultEntityForApp,
    optionNom:
      (defaultEntityForApp &&
        getAdmissionOptionsForEntity(
          defaultEntityForApp,
          db.programs,
          db.entityConfigs[defaultEntityForApp]?.optionsAdmission
        )[0]) ||
      '',
    anneeAcademique: db.platformConfig.anneeAcademiqueActive || '2025-2026',
    horaire: 'AM',
    seq: '',
    till: '',
    dateDepot: new Date().toISOString().slice(0, 10),
    recuPaiementNom: '',
  }));

  useEffect(() => {
    const stillValid = availableEntitiesForApp.some((e) => e.id === appForm.entityId);
    if (!stillValid) {
      const nextId =
        availableEntitiesForApp.find((e) => e.inscriptionAdmissionOuverte !== false)?.id ||
        availableEntitiesForApp[0]?.id ||
        '';
      setAppForm((prev) => ({
        ...prev,
        entityId: nextId,
      }));
    }
  }, [availableEntitiesForApp, appForm.entityId]);

  const availableOptions = useMemo(
    () =>
      appForm.entityId
        ? getAdmissionOptionsForEntity(
            appForm.entityId,
            db.programs,
            db.entityConfigs[appForm.entityId]?.optionsAdmission
          )
        : [],
    [appForm.entityId, db.programs, db.entityConfigs]
  );

  const selectedEntityCfg = appForm.entityId ? db.entityConfigs[appForm.entityId] : undefined;
  const allowedShifts: AdmissionShift[] =
    selectedEntityCfg?.horairesAdmission && selectedEntityCfg.horairesAdmission.length > 0
      ? selectedEntityCfg.horairesAdmission
      : ['AM', 'PM'];

  useEffect(() => {
    if (availableOptions.length > 0 && !availableOptions.includes(appForm.optionNom)) {
      setAppForm((prev) => ({ ...prev, optionNom: availableOptions[0] || '' }));
    } else if (availableOptions.length === 0 && appForm.optionNom !== '') {
      setAppForm((prev) => ({ ...prev, optionNom: '' }));
    }
  }, [availableOptions, appForm.optionNom]);

  useEffect(() => {
    if (!allowedShifts.includes(appForm.horaire)) {
      setAppForm((prev) => ({ ...prev, horaire: allowedShifts[0] }));
    }
  }, [allowedShifts, appForm.horaire]);

  // Modales locales
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    fileName: string;
    date?: string;
    dataUrl?: string;
  } | null>(null);
  const [inspectAppId, setInspectAppId] = useState<string | null>(null);
  const [receiptModal, setReceiptModal] = useState<{
    app: AdmissionApplication;
    mode: 'DOSSIER' | 'RESULTAT';
  } | null>(null);
  const [submissionModal, setSubmissionModal] = useState<{
    app: AdmissionApplication;
    confirmationEmailSent?: boolean;
  } | null>(null);

  const inspectedApp = useMemo(
    () => myApps.find((a) => a.id === inspectAppId) || null,
    [myApps, inspectAppId]
  );

  const profileCompleteness = useMemo(
    () => evaluateAdmissionProfileCompleteness(profileForm),
    [profileForm]
  );

  const showProfileRecap = canShowProfileRecap && !editingProfile;

  const handleSaveProfile = async (): Promise<AdmissionCandidateProfile | null> => {
    if (isSavingProfile) return null;
    setIsSavingProfile(true);
    try {
      const res = await upsertAdmissionProfile(profileForm);
      if (res.ok && res.profile) {
        isDraftDirtyRef.current = false;
        clearProfileDraft();
        setProfileForm(JSON.parse(JSON.stringify(res.profile)));
        userForcedEditRef.current = false;
        if (
          evaluateAdmissionProfileCompleteness(res.profile).isComplete ||
          myApps.length >= 1
        ) {
          setEditingProfile(false);
          setProfileStep(0);
        }
        return res.profile;
      }
      pushToast({
        titre: copy.toasts.incompleteTitle,
        message: res.message,
        type: 'ERREUR',
      });
      return null;
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleUploadDoc = (
    file: File | undefined,
    docType: AdmissionDocumentType,
    onDone?: (doc: AdmissionDocument) => void
  ) => {
    if (!file) return;
    if (file.size > MAX_DOC_BYTES) {
      pushToast({
        titre: copy.toasts.fileTooLargeTitle,
        message: copy.toasts.fileTooLargeMsg,
        type: 'ALERTE',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const doc: AdmissionDocument = {
        id: `DOC-${Date.now()}`,
        typeDocument: docType,
        nomFichier: file.name,
        dateTeleversement: new Date().toISOString().slice(0, 10),
        dataUrl: typeof reader.result === 'string' ? reader.result : undefined,
      };
      if (onDone) {
        onDone(doc);
      } else {
        updateProfileForm((prev) => ({
          ...prev,
          documents: [doc, ...prev.documents],
        }));
      }
      pushToast({
        titre: copy.toasts.fileUploadedTitle,
        message: copy.toasts.fileUploadedMsg(file.name),
        type: 'SUCCES',
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveDoc = (docId: string) => {
    updateProfileForm((prev) => ({
      ...prev,
      documents: prev.documents.filter((x) => x.id !== docId),
    }));
    if (linkedProfile && linkedProfile.documents.some((d) => d.id === docId)) {
      void removeAdmissionDocument(linkedProfile.id, docId).catch(() => {
        // En cas d'échec réseau transitoire, le brouillon local conserve la suppression jusqu'à l'enregistrement
      });
    }
  };

  const renderProfileSummarySections = (onEditStep: (stepIndex: number) => void) => (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
              {copy.profile.identityTitle}
            </h3>
            <button
              type="button"
              onClick={() => onEditStep(0)}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold text-[#14307A] hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40"
            >
              <Edit3 className="h-3 w-3" />
              {copy.profile.editStepBtn}
            </button>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
            <div>
              <dt className="text-[#64748B] dark:text-slate-400">{copy.profile.firstName}</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-white">
                {profileForm.prenom || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B] dark:text-slate-400">{copy.profile.lastName}</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-white">
                {profileForm.nom || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B] dark:text-slate-400">{copy.profile.birthDatePlace}</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-white">
                {profileForm.dateNaissance || '—'} · {profileForm.lieuNaissance || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B] dark:text-slate-400">{copy.profile.genderNat}</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-white">
                {profileForm.sexe === 'FEMININ'
                  ? copy.profile.genderFemale
                  : profileForm.sexe === 'MASCULIN'
                    ? copy.profile.genderMale
                    : copy.profile.genderOther}{' '}
                · {profileForm.nationalite || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B] dark:text-slate-400">{copy.profile.guardianSummaryLabel}</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-white">
                {profileForm.nomParentResponsable?.trim() || copy.profile.notProvided}
              </dd>
            </div>
            {profileForm.nif?.trim() ? (
              <div>
                <dt className="text-[#64748B] dark:text-slate-400">NIF</dt>
                <dd className="font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                  {profileForm.nif}
                </dd>
              </div>
            ) : (
              <div>
                <dt className="text-[#64748B] dark:text-slate-400">CIN / NINU</dt>
                <dd className="font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                  {profileForm.ninu || copy.profile.notProvided}
                </dd>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
              {copy.profile.steps.adresse}
            </h3>
            <button
              type="button"
              onClick={() => onEditStep(1)}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold text-[#14307A] hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40"
            >
              <Edit3 className="h-3 w-3" />
              {copy.profile.editStepBtn}
            </button>
          </div>
          <dl className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[#64748B] dark:text-slate-400">{copy.profile.emailLabel}</dt>
              <dd className="truncate font-semibold text-[#0F172A] dark:text-white">
                {profileForm.email || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B] dark:text-slate-400">{copy.profile.phoneLabel}</dt>
              <dd className="font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                {profileForm.telephone || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B] dark:text-slate-400">{copy.profile.deptLabel}</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-white">
                {profileForm.departementGeographique || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[#64748B] dark:text-slate-400">{copy.profile.cityLabel}</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-white">
                {profileForm.ville || '—'}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[#64748B] dark:text-slate-400">{copy.profile.fullAddressLabel}</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-white">
                {profileForm.adresse
                  ? `${profileForm.adresse}, ${profileForm.ville} (${profileForm.departementGeographique})`
                  : copy.profile.addressNotProvided}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
              {copy.profile.steps.secondaire}
            </h3>
            <button
              type="button"
              onClick={() => onEditStep(2)}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold text-[#14307A] hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40"
            >
              <Edit3 className="h-3 w-3" />
              {copy.profile.editStepBtn}
            </button>
          </div>
          <dl className="mt-3 space-y-2 text-xs">
            <div>
              <dt className="text-[#64748B] dark:text-slate-400">{copy.profile.secSchoolLabel}</dt>
              <dd className="font-semibold text-[#0F172A] dark:text-white">
                {profileForm.etablissementScolaire ||
                  profileForm.ecoles[0]?.nom ||
                  copy.profile.notProvided}{' '}
                {profileForm.anneeObtention ? `(${profileForm.anneeObtention})` : ''}
              </dd>
            </div>
            {profileForm.ecoles.length > 0 && (
              <div>
                <dt className="text-[#64748B] dark:text-slate-400">
                  {copy.profile.schoolsListLabel} ({profileForm.ecoles.length})
                </dt>
                <dd className="mt-1 space-y-1">
                  {profileForm.ecoles.map((ec) => (
                    <div
                      key={ec.id}
                      className="rounded border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      {ec.nom} · {ec.zone} ({ec.anneeObtention})
                    </div>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </div>

        <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
              {copy.profile.higherTracksListLabel} ({profileForm.parcours.length})
            </h3>
            <button
              type="button"
              onClick={() => onEditStep(3)}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold text-[#14307A] hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40"
            >
              <Edit3 className="h-3 w-3" />
              {copy.profile.editStepBtn}
            </button>
          </div>
          {profileForm.parcours.length === 0 ? (
            <p className="mt-3 text-xs text-[#64748B] dark:text-slate-400">
              {copy.profile.noHigherTrackLabel}
            </p>
          ) : (
            <div className="mt-3 space-y-1.5">
              {profileForm.parcours.map((pr) => (
                <div
                  key={pr.id}
                  className="rounded border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                >
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    {pr.etablissement} ({pr.niveau})
                  </div>
                  <div className="text-[#64748B] dark:text-slate-400">
                    {pr.programme} · {pr.anneeObtention}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pièces justificatives */}
      <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
            {copy.profile.docsSectionTitle(profileForm.documents.length)}
          </h3>
          <button
            type="button"
            onClick={() => onEditStep(3)}
            className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold text-[#14307A] hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40"
          >
            <Edit3 className="h-3 w-3" />
            {copy.profile.editStepBtn}
          </button>
        </div>
        {profileForm.documents.length === 0 ? (
          <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400">
            {copy.profile.noDocsYet}
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {profileForm.documents.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-semibold text-[#14307A] dark:text-blue-300">
                    <span className="truncate">{copy.docTypeLabels[d.typeDocument]}</span>
                    <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#0E9F6E] dark:bg-emerald-950/60 dark:text-emerald-300">
                      {copy.profile.uploadedBadge}
                    </span>
                  </div>
                  <div className="truncate text-[11px] text-[#475569] dark:text-slate-400">
                    {d.nomFichier}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewDoc({
                      title: copy.docTypeLabels[d.typeDocument],
                      fileName: d.nomFichier,
                      date: d.dateTeleversement,
                      dataUrl: d.dataUrl,
                    })
                  }
                  aria-label={copy.profile.previewAria(d.nomFichier)}
                  className="shrink-0 rounded-md p-1.5 text-[#14307A] hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40"
                >
                  <Eye className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const handleSubmitApp = async (asDraft: boolean) => {
    if (isSubmittingApp) return;
    if (!appForm.entityId) {
      pushToast({
        titre: copy.toasts.submissionRefusedTitle,
        message: copy.inscriptions.noAvailableEntitiesOption,
        type: 'ALERTE',
      });
      return;
    }

    setIsSubmittingApp(true);
    try {
      let targetProfile = linkedProfile;
      if (!targetProfile) {
        targetProfile = await handleSaveProfile();
        if (!targetProfile) return;
      }

      if (asDraft) {
        const res = await saveAdmissionDraft({
          candidatId: targetProfile.id,
          entityId: appForm.entityId,
          optionNom: appForm.optionNom,
          anneeAcademique: appForm.anneeAcademique,
          horaire: appForm.horaire,
          seq: appForm.seq,
          till: appForm.till,
          dateDepot: appForm.dateDepot,
        });
        if (!res.ok) {
          pushToast({ titre: copy.toasts.draftErrorTitle, message: res.message, type: 'ERREUR' });
        }
        return;
      }

      const res = await submitAdmissionApplication({
        candidatId: targetProfile.id,
        entityId: appForm.entityId,
        optionNom: appForm.optionNom,
        anneeAcademique: appForm.anneeAcademique,
        horaire: appForm.horaire,
        seq: appForm.seq,
        till: appForm.till,
        dateDepot: appForm.dateDepot,
        recuPaiementNom: appForm.recuPaiementNom,
        recuPaiementDataUrl: appForm.recuPaiementDataUrl,
        draftId: appForm.draftId,
      });
      if (!res.ok) {
        pushToast({ titre: copy.toasts.submissionRefusedTitle, message: res.message, type: 'ERREUR' });
        return;
      }
      if (res.application) {
        setSubmissionModal({
          app: res.application,
          confirmationEmailSent: res.confirmationEmailSent,
        });
      }
      setAppForm((prev) => ({
        ...prev,
        seq: '',
        till: '',
        recuPaiementNom: '',
        recuPaiementDataUrl: undefined,
        draftId: undefined,
      }));
    } finally {
      setIsSubmittingApp(false);
    }
  };

  const publishedResults = useMemo(
    () => myApps.filter((a) => Boolean(a.resultat?.publie)),
    [myApps]
  );

  return (
    <div className="space-y-6" data-no-translate="true">
      <PageHeader
        title={meta.titre}
        description={meta.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {activeSection !== 'candidat_profil' && (
              <button
                type="button"
                onClick={() => setActiveModule('candidat_profil')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <UserCheck className="h-3.5 w-3.5" />
                {copy.headerMyProfile}
              </button>
            )}
            {activeSection !== 'candidat_inscriptions' && (
              <button
                type="button"
                onClick={() => setActiveModule('candidat_inscriptions')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                {copy.headerMyApplications(myApps.length, ADMISSION_MAX_CANDIDATURES)}
              </button>
            )}
          </div>
        }
      />

      {/* =================================================================== */}
      {/* RUBRIQUE 1 : INTRODUCTIONS                                          */}
      {/* =================================================================== */}
      {activeSection === 'candidat_intro' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]">
            <h2 className="font-display text-base font-bold text-[#0F172A] sm:text-lg dark:text-white">
              {copy.intro.title}
            </h2>

            <div className="mt-4 flex items-start gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 text-xs leading-relaxed text-[#334155] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#14307A] dark:text-blue-400" />
              <p>{copy.intro.scanTip}</p>
            </div>

            <div className="mt-3 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-amber-300" />
              <p>
                <strong>{copy.intro.noteLabel}</strong> {copy.intro.noteText}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Documents Personnels */}
            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex items-center gap-2 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                <UserCheck className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  {copy.intro.personalDocsTitle}
                </h3>
              </div>
              <ul className="mt-3.5 space-y-3 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
                <li className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    {copy.intro.nifTitle}
                  </div>
                  <p className="mt-1 text-[#475569] dark:text-slate-400">
                    {copy.intro.nifDesc}
                  </p>
                </li>
                <li className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    {copy.intro.birthTitle}
                  </div>
                  <p className="mt-1 text-[#475569] dark:text-slate-400">
                    {copy.intro.birthDesc}
                  </p>
                </li>
                <li className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    {copy.intro.photosTitle}
                  </div>
                  <p className="mt-1 text-[#475569] dark:text-slate-400">
                    {copy.intro.photosDesc}
                  </p>
                </li>
              </ul>
            </div>

            <div className="space-y-4">
              {/* Documents Éducatifs */}
              <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
                <div className="flex items-center gap-2 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                  <GraduationCap className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                  <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    {copy.intro.eduDocsTitle}
                  </h3>
                </div>
                <ul className="mt-3.5 space-y-2.5 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
                  <li className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                    <div className="font-semibold text-[#0F172A] dark:text-white">
                      {copy.intro.diplomaTitle}
                    </div>
                    <p className="mt-0.5 text-[#475569] dark:text-slate-400">
                      {copy.intro.diplomaDesc}
                    </p>
                  </li>
                  <li className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                    <div className="font-semibold text-[#0F172A] dark:text-white">
                      {copy.intro.attestationTitle}
                    </div>
                    <p className="mt-0.5 text-[#475569] dark:text-slate-400">
                      {copy.intro.attestationDesc}
                    </p>
                  </li>
                </ul>
              </div>

              {/* Documents Financiers */}
              <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
                <div className="flex items-center gap-2 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                  <CreditCard className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                  <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    {copy.intro.finDocsTitle}
                  </h3>
                </div>
                <div className="mt-3.5 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    {copy.intro.receiptTitle}
                  </div>
                  <p className="mt-0.5 text-[#475569] dark:text-slate-400">
                    {copy.intro.receiptDesc}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Préparez Vos Documents Numériques */}
          <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  {copy.intro.digitalTitle}
                </h3>
              </div>
              <span className="rounded-md bg-[#E8EEFB] px-2.5 py-1 text-[11px] font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300">
                {copy.intro.maxSizeBadge}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  {copy.intro.scanAllTitle}
                </div>
                <p className="mt-1 text-[#475569] dark:text-slate-400">
                  {copy.intro.scanAllDesc}
                </p>
              </div>
              <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  {copy.intro.digitalPhotoTitle}
                </div>
                <p className="mt-1 text-[#475569] dark:text-slate-400">
                  {copy.intro.digitalPhotoDesc}
                </p>
              </div>
              <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  {copy.intro.fileNameTitle}
                </div>
                <p className="font-mono-tabular mt-1 text-[#14307A] dark:text-blue-300">
                  {copy.intro.fileNameFormat}
                </p>
              </div>
              <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  {copy.intro.maxSizeTitle}
                </div>
                <p className="mt-1 font-semibold text-[#0E9F6E] dark:text-emerald-400">
                  {copy.intro.maxSizeDesc}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveModule('candidat_profil')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <span>{copy.intro.goToProfile}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* RUBRIQUE 2 : MON PROFIL (Récapitulatif si >= 1 inscription, sinon Formulaire) */}
      {/* =================================================================== */}
      {activeSection === 'candidat_profil' && (
        <div className="space-y-5">
          {/* Barre de complétude */}
          <div className="rounded-xl border border-[#E3E8EF] bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-[#11192C]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="text-[#0F172A] dark:text-slate-200">
                {copy.profile.completenessLabel}
              </span>
              <span className="font-mono-tabular text-[#14307A] dark:text-blue-400">
                {profileCompleteness.percent}%
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full transition-all ${
                  profileCompleteness.isComplete ? 'bg-[#0E9F6E]' : 'bg-[#14307A]'
                }`}
                style={{ width: `${profileCompleteness.percent}%` }}
              />
            </div>
            {!profileCompleteness.isComplete && (
              <p className="mt-2 text-[11px] text-[#B45309] dark:text-amber-300">
                {copy.profile.missingElementsPrefix}{' '}
                {[
                  ...profileCompleteness.missingFields,
                  ...profileCompleteness.missingDocuments,
                ].join(', ')}
              </p>
            )}
          </div>

          {showProfileRecap ? (
            /* MODE RÉCAPITULATIF (profil complet enregistré ou >= 1 inscription soumise) */
            <div className="space-y-5 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] pb-4 dark:border-slate-800">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#0E9F6E] dark:bg-emerald-950/50 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {copy.profile.recapBadge}
                  </div>
                  <h2 className="mt-2 font-display text-base font-bold text-[#0F172A] dark:text-white">
                    {profileForm.prenom} {profileForm.nom}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    {copy.profile.recapSub(myApps.length)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    userForcedEditRef.current = true;
                    setEditingProfile(true);
                    setProfileStep(0);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {copy.profile.editProfileBtn}
                </button>
              </div>

              {renderProfileSummarySections((stepIdx) => {
                userForcedEditRef.current = true;
                setEditingProfile(true);
                setProfileStep(stepIdx);
              })}
            </div>
          ) : (
            /* MODE ÉDITION DU PROFIL (5 ÉTAPES DONT RÉCAPITULATIF) */
            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] pb-4 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    {copy.profile.editTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                    {copy.profile.editSubtitle}
                  </p>
                </div>
                {canShowProfileRecap && (
                  <button
                    type="button"
                    onClick={() => {
                      userForcedEditRef.current = false;
                      setEditingProfile(false);
                    }}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {copy.profile.viewRecapBtn}
                  </button>
                )}
              </div>

              <div className="mt-4">
                <Stepper
                  steps={[
                    { id: 'identite', label: copy.profile.steps.identite },
                    { id: 'adresse', label: copy.profile.steps.adresse },
                    { id: 'secondaire', label: copy.profile.steps.secondaire },
                    { id: 'superieur', label: copy.profile.steps.superieur },
                    { id: 'recap', label: copy.profile.steps.recap },
                  ]}
                  currentIndex={profileStep}
                  onStepClick={setProfileStep}
                />
              </div>

              {(() => {
                const birthTime = profileForm.dateNaissance
                  ? new Date(profileForm.dateNaissance).getTime()
                  : NaN;
                const ageYears = !Number.isNaN(birthTime)
                  ? Math.floor((Date.now() - birthTime) / (365.25 * 24 * 3600 * 1000))
                  : 20;
                const isMinor = ageYears < 18;

                return (
                  <>
                    {/* ÉTAPE 0 : IDENTITÉ & PIÈCES */}
                    {profileStep === 0 && (
                      <div className="mt-4 space-y-4">
                        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              {copy.profile.firstNamePrefilled}
                            </label>
                            <input
                              value={profileForm.prenom}
                              onChange={(e) =>
                                updateProfileForm((p) => ({ ...p, prenom: e.target.value }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              {copy.profile.lastNamePrefilled}
                            </label>
                            <input
                              value={profileForm.nom}
                              onChange={(e) =>
                                updateProfileForm((p) => ({ ...p, nom: e.target.value }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              {copy.profile.emailPrefilled}
                            </label>
                            <input
                              type="email"
                              value={profileForm.email}
                              readOnly
                              className="w-full cursor-not-allowed rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-2 text-[#475569] dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              {copy.profile.phoneRequired}
                            </label>
                            <HaitiPhoneInput
                              required
                              value={profileForm.telephone}
                              onChange={(fullPhone) =>
                                updateProfileForm((p) => ({ ...p, telephone: fullPhone }))
                              }
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              {copy.profile.birthDateRequired}
                            </label>
                            <input
                              type="date"
                              value={profileForm.dateNaissance}
                              onChange={(e) =>
                                updateProfileForm((p) => ({
                                  ...p,
                                  dateNaissance: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              {copy.profile.birthPlaceRequired}
                            </label>
                            <input
                              value={profileForm.lieuNaissance}
                              onChange={(e) =>
                                updateProfileForm((p) => ({
                                  ...p,
                                  lieuNaissance: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              {copy.profile.genderRequired}
                            </label>
                            <select
                              value={profileForm.sexe}
                              onChange={(e) =>
                                updateProfileForm((p) => ({
                                  ...p,
                                  sexe: e.target.value as AdmissionCandidateProfile['sexe'],
                                }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            >
                              <option value="FEMININ">{copy.profile.genderFemale}</option>
                              <option value="MASCULIN">{copy.profile.genderMale}</option>
                              <option value="AUTRE">{copy.profile.genderOther}</option>
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              {copy.profile.nationalityRequired}
                            </label>
                            <input
                              value={profileForm.nationalite}
                              onChange={(e) =>
                                updateProfileForm((p) => ({
                                  ...p,
                                  nationalite: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <ExclusiveNifCinFields
                            nif={profileForm.nif || ''}
                            ninu={profileForm.ninu || ''}
                            onChange={({ nif, ninu }) =>
                              updateProfileForm((p) => ({ ...p, nif, ninu }))
                            }
                            nifLabel={copy.profile.nifLabel}
                            nifPlaceholder={copy.profile.nifPlaceholder}
                            cinLabel={copy.profile.ninuLabel}
                            cinPlaceholder={copy.profile.ninuPlaceholder}
                            hintText={copy.profile.nifOrCinHint}
                            switchToCinLabel={copy.profile.switchToCinBtn}
                            switchToNifLabel={copy.profile.switchToNifBtn}
                            onActiveFieldChange={setActiveIdField}
                          />
                          <div className="sm:col-span-2">
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              {copy.profile.guardianLabel}{' '}
                              {isMinor
                                ? copy.profile.guardianMinorSuffix
                                : copy.profile.guardianAdultSuffix}
                            </label>
                            <input
                              value={profileForm.nomParentResponsable || ''}
                              onChange={(e) =>
                                updateProfileForm((p) => ({
                                  ...p,
                                  nomParentResponsable: e.target.value,
                                }))
                              }
                              placeholder={copy.profile.guardianPlaceholder}
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            {isMinor && (
                              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#B45309] dark:text-amber-300">
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                {copy.profile.minorWarning(ageYears)}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2 border-t border-[#E3E8EF] pt-3.5 dark:border-slate-800">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-[#0F172A] dark:text-white">
                              {copy.profile.idDocsHeading}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {(['NAISSANCE', 'PHOTO', 'NIF', 'NINU'] as AdmissionDocumentType[])
                                .filter((dt) => {
                                  if (activeIdField === 'nif' && dt === 'NINU') return false;
                                  if (activeIdField === 'ninu' && dt === 'NIF') return false;
                                  return true;
                                })
                                .map((dt) => (
                                  <label
                                    key={dt}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-300"
                                  >
                                    <Upload className="h-3 w-3" />
                                    {copy.docTypeLabels[dt]}
                                    <input
                                      type="file"
                                      accept=".pdf,.jpg,.jpeg,.png"
                                      className="sr-only"
                                      onChange={(e) => {
                                        handleUploadDoc(e.target.files?.[0], dt);
                                        e.target.value = '';
                                      }}
                                    />
                                  </label>
                                ))}
                            </div>
                          </div>

                          {profileForm.documents.filter((d) =>
                            ['NAISSANCE', 'PHOTO', 'NIF', 'NINU'].includes(d.typeDocument)
                          ).length > 0 && (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {profileForm.documents
                                .filter((d) =>
                                  ['NAISSANCE', 'PHOTO', 'NIF', 'NINU'].includes(
                                    d.typeDocument
                                  )
                                )
                                .map((d) => (
                                  <div
                                    key={d.id}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-900/60"
                                  >
                                    <div className="min-w-0">
                                      <div className="font-semibold text-[#14307A] dark:text-blue-300">
                                        {copy.docTypeLabels[d.typeDocument]}
                                      </div>
                                      <div className="truncate text-[#475569] dark:text-slate-400">
                                        {d.nomFichier}
                                      </div>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewDoc({
                                            title: copy.docTypeLabels[d.typeDocument],
                                            fileName: d.nomFichier,
                                            date: d.dateTeleversement,
                                            dataUrl: d.dataUrl,
                                          })
                                        }
                                        className="rounded p-1 text-[#14307A] hover:bg-blue-50 dark:text-blue-300"
                                      >
                                        <Eye className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveDoc(d.id)}
                                        className="rounded p-1 text-[#C8102E] hover:bg-red-50 dark:hover:bg-rose-950/40"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* ÉTAPE 1 : ADRESSE */}
                    {profileStep === 1 && (
                      <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                            {copy.profile.deptLabel}
                          </label>
                          <select
                            value={profileForm.departementGeographique}
                            onChange={(e) => {
                              const dept = e.target.value;
                              const firstVille =
                                HAITI_DEPARTMENTS_COMMUNES[dept]?.[0] || '';
                              updateProfileForm((p) => ({
                                ...p,
                                departementGeographique: dept,
                                ville: firstVille,
                              }));
                            }}
                            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          >
                            {Object.keys(HAITI_DEPARTMENTS_COMMUNES).map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                            {copy.profile.cityLabel}
                          </label>
                          <select
                            value={profileForm.ville}
                            onChange={(e) =>
                              updateProfileForm((p) => ({ ...p, ville: e.target.value }))
                            }
                            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          >
                            {(
                              HAITI_DEPARTMENTS_COMMUNES[
                                profileForm.departementGeographique
                              ] || ['Port-au-Prince']
                            ).map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                            {copy.profile.addressLabel}
                          </label>
                          <input
                            value={profileForm.adresse}
                            onChange={(e) =>
                              updateProfileForm((p) => ({ ...p, adresse: e.target.value }))
                            }
                            placeholder={copy.profile.addressPlaceholder}
                            className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          />
                        </div>
                      </div>
                    )}

                    {/* ÉTAPE 2 : SCOLARITÉ SECONDAIRE */}
                    {profileStep === 2 && (
                      <div className="mt-4 space-y-4 text-xs">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              {copy.profile.lastSchoolLabel}
                            </label>
                            <input
                              value={profileForm.etablissementScolaire}
                              onChange={(e) =>
                                updateProfileForm((p) => ({
                                  ...p,
                                  etablissementScolaire: e.target.value,
                                }))
                              }
                              placeholder={copy.profile.lastSchoolPlaceholder}
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              {copy.profile.baccYearLabel}
                            </label>
                            <input
                              value={profileForm.anneeObtention}
                              onChange={(e) =>
                                updateProfileForm((p) => ({
                                  ...p,
                                  anneeObtention: e.target.value,
                                }))
                              }
                              placeholder="2025"
                              className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                        </div>

                        <div className="space-y-2 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
                          <div className="font-bold text-[#0F172A] dark:text-white">
                            {copy.profile.schoolsAttendedTitle(profileForm.ecoles.length)}
                          </div>
                          {profileForm.ecoles.map((ec) => (
                            <div
                              key={ec.id}
                              className="flex items-center justify-between rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-900/60"
                            >
                              <div>
                                <div className="font-semibold text-[#0F172A] dark:text-white">
                                  {ec.nom}
                                </div>
                                <div className="text-[#64748B] dark:text-slate-400">
                                  {ec.zone} · {ec.anneeObtention}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  updateProfileForm((p) => ({
                                    ...p,
                                    ecoles: p.ecoles.filter((x) => x.id !== ec.id),
                                  }))
                                }
                                className="text-[#C8102E]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                            <input
                              placeholder={copy.profile.schoolNamePlaceholder}
                              value={newSchool.nom}
                              onChange={(e) =>
                                setNewSchool((s) => ({ ...s, nom: e.target.value }))
                              }
                              className="rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] sm:col-span-5 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <input
                              placeholder={copy.profile.schoolZonePlaceholder}
                              value={newSchool.zone}
                              onChange={(e) =>
                                setNewSchool((s) => ({ ...s, zone: e.target.value }))
                              }
                              className="rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] sm:col-span-4 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <input
                              placeholder={copy.profile.schoolYearPlaceholder}
                              value={newSchool.anneeObtention}
                              onChange={(e) =>
                                setNewSchool((s) => ({
                                  ...s,
                                  anneeObtention: e.target.value,
                                }))
                              }
                              className="font-mono-tabular rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] sm:col-span-2 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!newSchool.nom.trim()) return;
                                const entry: AdmissionPriorSchool = {
                                  id: `ECO-${Date.now()}`,
                                  nom: newSchool.nom.trim(),
                                  zone: newSchool.zone.trim() || profileForm.ville,
                                  anneeObtention: newSchool.anneeObtention || '2025',
                                };
                                updateProfileForm((p) => ({
                                  ...p,
                                  etablissementScolaire: entry.nom,
                                  anneeObtention: entry.anneeObtention,
                                  ecoles: [entry, ...p.ecoles],
                                }));
                                setNewSchool((s) => ({ ...s, nom: '' }));
                              }}
                              className="inline-flex items-center justify-center rounded-lg bg-[#14307A] px-2.5 py-1.5 text-[11px] font-semibold text-white sm:col-span-1"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2.5 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="font-semibold text-[#0F172A] dark:text-white">
                                {copy.profile.baccDocTitle}
                              </div>
                              <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                                {copy.profile.baccDocHint}
                              </div>
                            </div>
                            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#E8EEFB] px-3 py-1.5 text-[11px] font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300">
                              <Upload className="h-3.5 w-3.5" />
                              {copy.profile.attachDiplomaBtn}
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                className="sr-only"
                                onChange={(e) => {
                                  handleUploadDoc(e.target.files?.[0], 'DIPLOME');
                                  e.target.value = '';
                                }}
                              />
                            </label>
                          </div>

                          {profileForm.documents.filter((d) => d.typeDocument === 'DIPLOME')
                            .length > 0 && (
                            <div className="space-y-1.5 border-t border-[#E3E8EF] pt-2.5 dark:border-slate-800">
                              {profileForm.documents
                                .filter((d) => d.typeDocument === 'DIPLOME')
                                .map((doc) => (
                                  <div
                                    key={doc.id}
                                    className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-[11px] dark:border-emerald-900/60 dark:bg-slate-900"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      <FileCheck2 className="h-4 w-4 shrink-0 text-[#0E9F6E]" />
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-1.5">
                                          <span className="truncate font-semibold text-[#0F172A] dark:text-white">
                                            {doc.nomFichier}
                                          </span>
                                          <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#0E9F6E] dark:bg-emerald-950/60 dark:text-emerald-300">
                                            {copy.profile.uploadedBadge}
                                          </span>
                                        </div>
                                        <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                                          {copy.docTypeLabels[doc.typeDocument]} ·{' '}
                                          {doc.dateTeleversement}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewDoc({
                                            title: copy.docTypeLabels[doc.typeDocument],
                                            fileName: doc.nomFichier,
                                            date: doc.dateTeleversement,
                                            dataUrl: doc.dataUrl,
                                          })
                                        }
                                        aria-label={copy.profile.previewAria(doc.nomFichier)}
                                        className="rounded p-1 text-[#14307A] hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40"
                                      >
                                        <Eye className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveDoc(doc.id)}
                                        className="rounded p-1 text-[#C8102E] hover:bg-red-50 dark:hover:bg-rose-950/40"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* ÉTAPE 3 : ÉTUDES SUPÉRIEURES & PIÈCES */}
                    {profileStep === 3 && (
                      <div className="mt-4 space-y-5 text-xs">
                        <div className="space-y-2">
                          <div className="font-bold text-[#0F172A] dark:text-white">
                            {copy.profile.higherTracksTitle(profileForm.parcours.length)}
                          </div>
                          {profileForm.parcours.map((pr) => (
                            <div
                              key={pr.id}
                              className="flex items-center justify-between rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-900/60"
                            >
                              <div>
                                <div className="font-semibold text-[#0F172A] dark:text-white">
                                  {pr.etablissement} ({pr.niveau})
                                </div>
                                <div className="text-[#64748B] dark:text-slate-400">
                                  {pr.programme} · {pr.anneeObtention}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  updateProfileForm((p) => ({
                                    ...p,
                                    parcours: p.parcours.filter((x) => x.id !== pr.id),
                                  }))
                                }
                                className="text-[#C8102E]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                            <input
                              placeholder={copy.profile.higherSchoolPlaceholder}
                              value={newTrack.etablissement}
                              onChange={(e) =>
                                setNewTrack((t) => ({
                                  ...t,
                                  etablissement: e.target.value,
                                }))
                              }
                              className="rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] sm:col-span-4 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <select
                              value={newTrack.niveau}
                              onChange={(e) =>
                                setNewTrack((t) => ({
                                  ...t,
                                  niveau: e.target.value as AdmissionHigherTrack['niveau'],
                                }))
                              }
                              className="rounded-lg border border-[#E3E8EF] bg-white px-2 py-1.5 text-[11px] sm:col-span-3 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            >
                              <option value="LICENCE">{copy.profile.trackLevelLicence}</option>
                              <option value="MASTER">{copy.profile.trackLevelMaster}</option>
                              <option value="AUTRE">{copy.profile.trackLevelOther}</option>
                            </select>
                            <input
                              placeholder={copy.profile.trackProgramPlaceholder}
                              value={newTrack.programme}
                              onChange={(e) =>
                                setNewTrack((t) => ({ ...t, programme: e.target.value }))
                              }
                              className="rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] sm:col-span-4 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (!newTrack.etablissement.trim()) return;
                                const entry: AdmissionHigherTrack = {
                                  id: `PAR-${Date.now()}`,
                                  etablissement: newTrack.etablissement.trim(),
                                  niveau: newTrack.niveau,
                                  programme: newTrack.programme || copy.profile.defaultCommonCore,
                                  anneeObtention: newTrack.anneeObtention,
                                  typeDocument: copy.profile.defaultOtherTrackDoc,
                                };
                                updateProfileForm((p) => ({
                                  ...p,
                                  parcours: [...p.parcours, entry],
                                }));
                                setNewTrack((t) => ({
                                  ...t,
                                  etablissement: '',
                                  programme: '',
                                }));
                              }}
                              className="inline-flex items-center justify-center rounded-lg bg-[#14307A] px-2.5 py-1.5 text-[11px] font-semibold text-white sm:col-span-1"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2.5 border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
                          <div className="font-bold text-[#0F172A] dark:text-white">
                            {copy.profile.allDocsTitle(profileForm.documents.length)}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <select
                              value={newDocType}
                              onChange={(e) =>
                                setNewDocType(e.target.value as AdmissionDocumentType)
                              }
                              className="rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            >
                              {Object.entries(copy.docTypeLabels).map(([k, v]) => (
                                <option key={k} value={k}>
                                  {v}
                                </option>
                              ))}
                            </select>
                            <input
                              placeholder={copy.profile.docNamePlaceholder}
                              value={newDocName}
                              onChange={(e) => setNewDocName(e.target.value)}
                              className="min-w-[160px] flex-1 rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#E8EEFB] px-3 py-1.5 font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300">
                              <Upload className="h-3.5 w-3.5" />
                              {copy.profile.uploadBtn}
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                className="sr-only"
                                onChange={(e) => {
                                  handleUploadDoc(e.target.files?.[0], newDocType);
                                  e.target.value = '';
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                const nomFichier =
                                  newDocName.trim() ||
                                  `${profileForm.nom || 'Nom'}_${profileForm.prenom || 'Prenom'}_${newDocType}.pdf`;
                                updateProfileForm((prev) => ({
                                  ...prev,
                                  documents: [
                                    {
                                      id: `DOC-${Date.now()}`,
                                      typeDocument: newDocType,
                                      nomFichier,
                                      dateTeleversement: new Date()
                                        .toISOString()
                                        .slice(0, 10),
                                    },
                                    ...prev.documents,
                                  ],
                                }));
                                setNewDocName('');
                              }}
                              className="rounded-lg border border-[#CBD5E1] px-2.5 py-1.5 font-semibold text-[#334155] dark:border-slate-700 dark:text-slate-200"
                            >
                              {copy.profile.referenceBtn}
                            </button>
                          </div>

                          <div className="space-y-1.5">
                            {profileForm.documents.map((doc) => (
                              <div
                                key={doc.id}
                                className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-900/60"
                              >
                                <div className="min-w-0 truncate">
                                  <span className="font-semibold text-[#14307A] dark:text-blue-300">
                                    {copy.docTypeLabels[doc.typeDocument]}
                                  </span>{' '}
                                  — {doc.nomFichier}
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewDoc({
                                        title: copy.docTypeLabels[doc.typeDocument],
                                        fileName: doc.nomFichier,
                                        date: doc.dateTeleversement,
                                        dataUrl: doc.dataUrl,
                                      })
                                    }
                                    className="rounded p-1 text-[#14307A] hover:bg-blue-50 dark:text-blue-300"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveDoc(doc.id)}
                                    className="rounded p-1 text-[#C8102E] hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                    {/* ÉTAPE 4 : RÉCAPITULATIF COMPLET AVANT ENREGISTREMENT */}
                    {profileStep === 4 && (
                      <div className="mt-4 space-y-4">
                        <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/40">
                          <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                            {copy.profile.recapStepTitle}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                            {copy.profile.recapStepSubtitle}
                          </p>
                          {profileCompleteness.isComplete ? (
                            <div className="mt-3 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-[#0E9F6E] dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                              <CheckCircle2 className="h-4 w-4 shrink-0" />
                              <span>{copy.profile.recapReadyNote}</span>
                            </div>
                          ) : (
                            <div className="mt-3 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-[#B45309] dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                              <span>
                                {copy.profile.missingElementsPrefix}{' '}
                                {[
                                  ...profileCompleteness.missingFields,
                                  ...profileCompleteness.missingDocuments,
                                ].join(', ')}
                              </span>
                            </div>
                          )}
                        </div>

                        {renderProfileSummarySections((stepIdx) =>
                          setProfileStep(stepIdx)
                        )}
                      </div>
                    )}
                  </>
                );
              })()}

              {/* Pied navigation Stepper + Enregistrement */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={profileStep === 0}
                    onClick={() => setProfileStep((s) => Math.max(0, s - 1))}
                    className="rounded-lg border border-[#E3E8EF] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {copy.profile.prevStep}
                  </button>
                  <button
                    type="button"
                    disabled={profileStep === 4}
                    onClick={() => setProfileStep((s) => Math.min(4, s + 1))}
                    className="rounded-lg border border-[#14307A]/30 bg-[#E8EEFB] px-3 py-1.5 text-xs font-semibold text-[#14307A] disabled:opacity-40 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    {copy.profile.nextStep}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isSavingProfile}
                    onClick={() => {
                      void handleSaveProfile();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {copy.profile.saveProfileBtn}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* RUBRIQUE 3 : MES INSCRIPTIONS (Choix max 3 entités + suivi)         */}
      {/* =================================================================== */}
      {activeSection === 'candidat_inscriptions' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <KpiCard
              label={copy.inscriptions.kpiSubmittedLabel}
              value={`${myApps.length} / ${ADMISSION_MAX_CANDIDATURES}`}
              subtext={copy.inscriptions.kpiSubmittedSub}
              icon={<FileText className="h-4 w-4" />}
            />
            <KpiCard
              label={copy.inscriptions.kpiPendingLabel}
              value={myApps.filter((a) => a.statut === 'EN_ATTENTE').length}
              subtext={copy.inscriptions.kpiPendingSub}
              icon={<Clock className="h-4 w-4" />}
            />
            <KpiCard
              label={copy.inscriptions.kpiValidatedLabel}
              value={myApps.filter((a) => a.statut === 'VALIDE').length}
              subtext={copy.inscriptions.kpiValidatedSub}
              icon={<CheckCircle2 className="h-4 w-4" />}
            />
          </div>

          {!linkedProfile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="flex items-start gap-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-amber-300" />
                <div>
                  <strong>{copy.inscriptions.profileRequiredLabel}</strong>{' '}
                  {copy.inscriptions.profileRequiredText}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('candidat_profil')}
                className="rounded-lg bg-[#14307A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2561] whitespace-nowrap shrink-0"
              >
                {copy.inscriptions.completeProfileBtn}
              </button>
            </div>
          )}

          {myIdentityTracks.blockingTracks.length > 0 ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-xs text-rose-950 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C8102E] dark:text-rose-300" />
              <div>
                <strong>Parcours universitaire actif incompatible détecté :</strong>{' '}
                {formatStudentTracksSummary(myIdentityTracks.blockingTracks)}. Conformément aux règles de l&apos;UEH, toute nouvelle immatriculation pour la campagne {selectedCampaignYear} reste bloquée tant que vos dossiers actifs d&apos;une campagne antérieure ne sont pas clôturés (Dossier fermé, Abandon ou Diplômé).
              </div>
            </div>
          ) : (
            myIdentityTracks.sameCampaignOtherEntityActiveTracks.length > 0 && (
              <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-[#E8EEFB]/60 p-4 text-xs text-[#0F172A] dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#14307A] dark:text-blue-300" />
                <div>
                  <strong>Multi-immatriculation autorisée ({selectedCampaignYear}) :</strong>{' '}
                  vous possédez déjà un parcours actif dans {formatStudentTracksSummary(myIdentityTracks.sameCampaignOtherEntityActiveTracks)}. Vous pouvez tout de même déposer et valider votre immatriculation dans d&apos;autres entités réussies au cours de cette même campagne.
                </div>
              </div>
            )
          )}

          {(() => {
            const targetCarryover = getCarryoverForEntity(
              appForm.entityId,
              selectedCampaignYear
            );
            if (targetCarryover.length === 0) return null;
            return (
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-xs text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0E9F6E] dark:text-emerald-300" />
                <div>
                  <strong>Conservation des notes propédeutiques (UEH) — {appForm.entityId} :</strong>{' '}
                  vous avez déjà réussi {targetCarryover.length} matière(s) préparatoire(s)/propédeutique(s) ({targetCarryover.map((x) => `${x.course.code} : ${x.sourceGrade.moyenneCours.toFixed(1)}/100`).join(', ')}). En cas d&apos;admission et de réimmatriculation, ces notes seront automatiquement reportées dans votre nouveau dossier : vous n&apos;aurez pas à les repasser.
                </div>
              </div>
            );
          })()}

          {/* Formulaire choix d'entité, programme & paiement + Brouillons */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    {copy.inscriptions.newAppTitle}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    {copy.inscriptions.newAppSubtitle}
                  </p>
                </div>
                <span className="font-mono-tabular rounded-md bg-[#E8EEFB] px-2.5 py-1 text-[11px] font-bold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300">
                  {copy.inscriptions.choicesBadge(campaignApps.length, ADMISSION_MAX_CANDIDATURES)}
                </span>
              </div>

              <div className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                    {copy.inscriptions.targetEntityLabel}
                  </label>
                  <select
                    value={appForm.entityId}
                    disabled={availableEntitiesForApp.length === 0}
                    onChange={(e) =>
                      setAppForm((prev) => ({ ...prev, entityId: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {availableEntitiesForApp.length === 0 ? (
                      <option value="">{copy.inscriptions.noAvailableEntitiesOption}</option>
                    ) : (
                      availableEntitiesForApp.map((cfg) => (
                        <option
                          key={cfg.id}
                          value={cfg.id}
                          disabled={cfg.inscriptionAdmissionOuverte === false}
                        >
                          {cfg.sigle} — {cfg.nomComplet}{' '}
                          {cfg.inscriptionAdmissionOuverte === false
                            ? copy.inscriptions.closedTag
                            : ''}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                    {copy.inscriptions.targetOptionLabel}
                  </label>
                  <select
                    value={appForm.optionNom}
                    onChange={(e) =>
                      setAppForm((prev) => ({ ...prev, optionNom: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {availableOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                      {copy.inscriptions.academicYearLabel}
                    </label>
                    <input
                      value={appForm.anneeAcademique}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedCampaignYear(val);
                        setAppForm((p) => ({ ...p, anneeAcademique: val }));
                      }}
                      className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                      {copy.inscriptions.shiftLabel}
                    </label>
                    <select
                      value={appForm.horaire}
                      onChange={(e) =>
                        setAppForm((p) => ({
                          ...p,
                          horaire: e.target.value as AdmissionShift,
                        }))
                      }
                      className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      {allowedShifts.map((h) => (
                        <option key={h} value={h}>
                          {h === 'AM' ? copy.inscriptions.shiftAM : copy.inscriptions.shiftPM}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                      {copy.inscriptions.seqLabel}
                    </label>
                    <input
                      value={appForm.seq}
                      onChange={(e) =>
                        setAppForm((p) => ({
                          ...p,
                          seq: e.target.value.replace(/\D/g, ''),
                        }))
                      }
                      placeholder="Ex. 84920145"
                      className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                      {copy.inscriptions.tillLabel}
                    </label>
                    <input
                      value={appForm.till}
                      onChange={(e) =>
                        setAppForm((p) => ({
                          ...p,
                          till: e.target.value.replace(/\D/g, ''),
                        }))
                      }
                      placeholder="Ex. 3014"
                      className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                      {copy.inscriptions.bankDateLabel}
                    </label>
                    <input
                      type="date"
                      value={appForm.dateDepot}
                      onChange={(e) =>
                        setAppForm((p) => ({ ...p, dateDepot: e.target.value }))
                      }
                      className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                      {copy.inscriptions.receiptScanLabel}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        value={appForm.recuPaiementNom}
                        onChange={(e) =>
                          setAppForm((p) => ({
                            ...p,
                            recuPaiementNom: e.target.value,
                          }))
                        }
                        placeholder="Nom_Prenom_Recu.pdf"
                        className="min-w-0 flex-1 rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#E8EEFB] px-2.5 py-2 text-xs font-semibold text-[#14307A] hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{copy.inscriptions.scanBtn}</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png"
                          className="sr-only"
                          onChange={(e) =>
                            handleUploadDoc(
                              e.target.files?.[0],
                              'PAIEMENT',
                              (doc) =>
                                setAppForm((p) => ({
                                  ...p,
                                  recuPaiementNom: doc.nomFichier,
                                  recuPaiementDataUrl: doc.dataUrl,
                                }))
                            )
                          }
                        />
                      </label>
                      {appForm.recuPaiementDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              title: copy.inscriptions.receiptPreviewTitle,
                              fileName: appForm.recuPaiementNom || 'recu_paiement',
                              dataUrl: appForm.recuPaiementDataUrl,
                            })
                          }
                          className="rounded-lg border border-[#E3E8EF] p-2 text-[#14307A] dark:border-slate-700 dark:text-blue-300"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-3">
                  <button
                    type="button"
                    disabled={isSubmittingApp || availableEntitiesForApp.length === 0}
                    onClick={() => handleSubmitApp(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-45 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {copy.inscriptions.saveDraftBtn}
                  </button>
                  <button
                    type="button"
                    disabled={
                      isSubmittingApp ||
                      availableEntitiesForApp.length === 0 ||
                      !appForm.entityId ||
                      alreadyAppliedEntityIds.has(appForm.entityId) ||
                      campaignApps.length >= ADMISSION_MAX_CANDIDATURES ||
                      selectedEntityCfg?.inscriptionAdmissionOuverte === false
                    }
                    onClick={() => handleSubmitApp(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-45 whitespace-nowrap shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {copy.inscriptions.submitAppBtn}
                  </button>
                </div>
              </div>
            </div>

            {/* Colonne droite : entités disponibles & brouillons */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
                <div className="flex items-center gap-2 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                  <Building2 className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                  <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    {copy.inscriptions.openEntitiesTitle}
                  </h3>
                </div>
                <div className="mt-3 space-y-2">
                  {availableEntitiesForApp.length === 0 ? (
                    <p className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-3 text-xs text-[#64748B] dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
                      {copy.inscriptions.noAvailableEntitiesOption}
                    </p>
                  ) : (
                    availableEntitiesForApp.map((cfg) => {
                      const isOpen = cfg.inscriptionAdmissionOuverte !== false;
                      return (
                        <div
                          key={cfg.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/50"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-[#0F172A] dark:text-white">
                              {cfg.sigle}
                            </div>
                            <div className="truncate text-[11px] text-[#64748B] dark:text-slate-400">
                              {cfg.nomComplet}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                              isOpen
                                ? 'bg-emerald-50 text-[#0E9F6E] dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'bg-red-50 text-[#C8102E] dark:bg-rose-950/50 dark:text-rose-300'
                            }`}
                          >
                            {isOpen ? copy.inscriptions.statusOpen : copy.inscriptions.statusClosed}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {myDrafts.length > 0 && (
                <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
                  <h3 className="font-display text-xs font-bold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
                    {copy.inscriptions.savedDraftsTitle(myDrafts.length)}
                  </h3>
                  <div className="mt-3 space-y-2">
                    {myDrafts.map((drf) => (
                      <div
                        key={drf.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#0F172A] dark:text-white">
                            {drf.entityId} — {drf.optionNom} ({drf.horaire})
                          </div>
                          <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                            SEQ {drf.seq || '—'} · {copy.inscriptions.modifiedOn(drf.dateModification)}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setAppForm({
                                entityId: drf.entityId,
                                optionNom: drf.optionNom,
                                anneeAcademique: drf.anneeAcademique,
                                horaire: drf.horaire,
                                seq: drf.seq,
                                till: drf.till,
                                dateDepot: drf.dateDepot,
                                recuPaiementNom: '',
                                draftId: drf.id,
                              })
                            }
                            className="rounded-lg bg-[#E8EEFB] px-2.5 py-1 text-[11px] font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300"
                          >
                            {copy.inscriptions.resumeDraftBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              void deleteAdmissionDraft(drf.id);
                            }}
                            className="rounded-lg p-1 text-[#C8102E] hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Liste des dossiers soumis */}
          <div className="space-y-3">
            <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              {copy.inscriptions.submittedListTitle(myApps.length)}
            </h2>
            {myApps.length === 0 ? (
              <EmptyState
                icon={<ClipboardCheck className="h-6 w-6" />}
                title={copy.inscriptions.emptyAppsTitle}
                description={copy.inscriptions.emptyAppsDesc}
              />
            ) : (
              <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                      <tr>
                        <th className="px-4 py-3 whitespace-nowrap">{copy.inscriptions.colFile}</th>
                        <th className="px-4 py-3 whitespace-nowrap">{copy.inscriptions.colEntityOption}</th>
                        <th className="px-4 py-3 whitespace-nowrap">{copy.inscriptions.colShiftRoom}</th>
                        <th className="px-4 py-3 whitespace-nowrap">{copy.inscriptions.colPayment}</th>
                        <th className="px-4 py-3 whitespace-nowrap">{copy.inscriptions.colStatus}</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">{copy.inscriptions.colActions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                      {myApps.map((app) => {
                        const badgeClass = APP_STATUS_BADGE_CLASSES[app.statut];
                        const statusLabel = copy.appStatusLabels[app.statut];
                        return (
                          <tr key={app.id} className="hover:bg-[#F8FAFC]/70 dark:hover:bg-slate-900/40">
                            <td className="px-4 py-3 font-mono-tabular font-bold text-[#14307A] dark:text-blue-300">
                              #{app.numeroDossier}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-[#0F172A] dark:text-white">
                                {app.entityId} — {app.optionNom}
                              </div>
                              <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                                {app.anneeAcademique} · {copy.inscriptions.submittedOn(app.dateInscription)}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-[#0F172A] dark:text-slate-200">
                                {app.horaire === 'AM' ? copy.inscriptions.shiftAM : copy.inscriptions.shiftPM}
                              </div>
                              <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                                {app.salleNom || copy.inscriptions.roomPending}
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono-tabular text-[#334155] dark:text-slate-300">
                              SEQ {app.seq} · TILL {app.till}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${badgeClass}`}>
                                {statusLabel}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setInspectAppId(app.id)}
                                  className="rounded-lg border border-[#E3E8EF] px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                                >
                                  {copy.inscriptions.detailsBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setReceiptModal({ app, mode: 'DOSSIER' })}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#E8EEFB] px-2.5 py-1 text-[11px] font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300"
                                >
                                  <Printer className="h-3 w-3" />
                                  {copy.inscriptions.receiptA4Btn}
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* RUBRIQUE 4 : MES RÉSULTATS                                          */}
      {/* =================================================================== */}
      {activeSection === 'candidat_resultats' && (
        <div className="space-y-5">
          {publishedResults.length === 0 ? (
            <EmptyState
              icon={<Award className="h-6 w-6" />}
              title={copy.results.emptyTitle}
              description={copy.results.emptyDesc}
              action={
                <button
                  type="button"
                  onClick={() => setActiveModule('candidat_inscriptions')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {copy.results.emptyAction}
                </button>
              }
            />
          ) : (
            <div className="space-y-5">
              {publishedResults.map((app) => {
                const appProfile = profilesById[app.candidatId] || linkedProfile || profileForm;
                const carryoverSubjects = getCarryoverForEntity(
                  app.entityId,
                  app.anneeAcademique,
                  app.studentIdGP7
                ).map((item) => ({
                  code: item.course.code,
                  titre: item.course.titre,
                  moyenne: item.sourceGrade.moyenneCours,
                  sourceCode: item.sourceStudent.codeEtudiant,
                }));
                return (
                  <AdmissionResultBulletin
                    key={app.id}
                    application={app}
                    candidateName={
                      `${appProfile.prenom} ${appProfile.nom}`.trim() ||
                      currentUser.nomComplet
                    }
                    candidateIdentifier={appProfile.nif || appProfile.ninu || '—'}
                    entityConfig={db.entityConfigs[app.entityId]}
                    platformConfig={db.platformConfig}
                    variant="screen"
                    onPrintA4={() => setReceiptModal({ app, mode: 'RESULTAT' })}
                    carryoverSubjects={carryoverSubjects}
                    labels={{
                      bulletinTitle: copy.modals.officialResultHeader,
                      filePrefix: copy.results.filePrefix,
                      candidateLabel: copy.modals.candidateLabel,
                      programLabel: copy.modals.programLabel,
                      shiftRoomLabel: copy.modals.shiftRoomLabel,
                      roomPending: copy.inscriptions.roomPending,
                      weightedAverageLabel: copy.results.weightedAverage,
                      rankLabel: copy.results.rankLabel,
                      quotaLabel: copy.results.quotaLabel,
                      dynamicCutoffLabel: copy.results.dynamicCutoffLabel,
                      tieEquityNote: copy.results.tieEquityNote,
                      rankingStatusOfficial: copy.results.rankingStatusOfficial,
                      rankingStatusProvisional: copy.results.rankingStatusProvisional,
                      admittedLabel: copy.results.admittedBadge,
                      deferredLabel: copy.results.deferredBadge,
                      publishedOn: copy.results.publishedOn,
                      printBtnLabel: copy.results.ticketA4Btn,
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* MODALE : APERÇU DOCUMENT                                            */}
      {/* =================================================================== */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title || copy.modals.previewDefaultTitle}
        subtitle={previewDoc?.fileName}
        maxWidthClass="max-w-2xl"
      >
        {previewDoc && (
          <div className="space-y-3 text-xs" data-no-translate="true">
            {previewDoc.dataUrl?.startsWith('data:image/') ? (
              <img
                src={previewDoc.dataUrl}
                alt={previewDoc.fileName}
                className="mx-auto max-h-[60vh] rounded-lg border border-[#E3E8EF] object-contain"
              />
            ) : previewDoc.dataUrl?.startsWith('data:application/pdf') ? (
              <iframe
                title={previewDoc.fileName}
                src={previewDoc.dataUrl}
                className="h-[60vh] w-full rounded-lg border border-[#E3E8EF]"
              />
            ) : (
              <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-6 text-center dark:border-slate-800 dark:bg-slate-900">
                <FileCheck2 className="mx-auto h-8 w-8 text-[#14307A] dark:text-blue-400" />
                <p className="mt-2 font-semibold text-[#0F172A] dark:text-white">
                  {previewDoc.fileName}
                </p>
                {previewDoc.date && (
                  <p className="mt-1 text-[#64748B] dark:text-slate-400">
                    {copy.modals.uploadedOn(previewDoc.date)}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* =================================================================== */}
      {/* MODALE : DÉTAILS DOSSIER CANDIDATURE                               */}
      {/* =================================================================== */}
      <Modal
        open={Boolean(inspectedApp)}
        onClose={() => setInspectAppId(null)}
        title={copy.modals.inspectTitle(inspectedApp?.numeroDossier || '')}
        subtitle={
          inspectedApp ? `${inspectedApp.entityId} — ${inspectedApp.optionNom}` : ''
        }
      >
        {inspectedApp && (
          <div className="space-y-4 text-xs" data-no-translate="true">
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <div>
                <dt className="text-[#64748B]">{copy.modals.entityLabel}</dt>
                <dd className="font-bold text-[#0F172A] dark:text-white">
                  {inspectedApp.entityId}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">{copy.modals.optionLabel}</dt>
                <dd className="font-bold text-[#0F172A] dark:text-white">
                  {inspectedApp.optionNom}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">{copy.modals.shiftRoomLabel}</dt>
                <dd className="font-semibold">
                  {inspectedApp.horaire} · {inspectedApp.salleNom || copy.modals.roomUnassigned}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">{copy.modals.seqTillLabel}</dt>
                <dd className="font-mono-tabular font-semibold">
                  SEQ {inspectedApp.seq} · TILL {inspectedApp.till}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">{copy.modals.statusLabel}</dt>
                <dd className="font-bold">
                  {copy.appStatusLabels[inspectedApp.statut]}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">{copy.modals.submittedDateLabel}</dt>
                <dd className="font-semibold">{inspectedApp.dateInscription}</dd>
              </div>
            </dl>
            {inspectedApp.motifRejet && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-[#991B1B] dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                <strong>{copy.modals.rejectionReasonLabel}</strong> {inspectedApp.motifRejet}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* =================================================================== */}
      {/* MODALE : CONFIRMATION DE SOUMISSION                                 */}
      {/* =================================================================== */}
      <Modal
        open={Boolean(submissionModal)}
        onClose={() => setSubmissionModal(null)}
        title={copy.modals.submissionTitle(submissionModal?.app.numeroDossier || '')}
        footer={
          <button
            type="button"
            onClick={() => setSubmissionModal(null)}
            className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
          >
            {copy.modals.closeBtn}
          </button>
        }
      >
        {submissionModal && (
          <div className="space-y-3 text-xs" data-no-translate="true">
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0E9F6E]" />
              <div>
                {copy.modals.submissionBody(
                  submissionModal.app.entityId,
                  submissionModal.app.optionNom,
                  submissionModal.app.numeroDossier
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* =================================================================== */}
      {/* MODALE : REÇU A4 IMPRIMABLE                                         */}
      {/* =================================================================== */}
      <Modal
        open={Boolean(receiptModal)}
        onClose={() => setReceiptModal(null)}
        title={
          receiptModal?.mode === 'RESULTAT'
            ? copy.modals.receiptResultTitle(receiptModal.app.numeroDossier)
            : copy.modals.receiptAppTitle(receiptModal?.app.numeroDossier || '')
        }
        maxWidthClass="max-w-3xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setReceiptModal(null)}
              className="rounded-lg border border-[#E3E8EF] px-3.5 py-2 text-xs font-semibold text-[#475569] dark:border-slate-700 dark:text-slate-300"
            >
              {copy.modals.closeBtn}
            </button>
            <button
              type="button"
              onClick={() =>
                printDocument({
                  title:
                    receiptModal?.mode === 'RESULTAT'
                      ? `Resultat_${receiptModal.app.numeroDossier}`
                      : `Recu_${receiptModal?.app.numeroDossier}`,
                  fileName: `UEH_Candidat_${receiptModal?.app.numeroDossier}.html`,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
            >
              <Printer className="h-3.5 w-3.5" />
              {copy.modals.printPdfBtn}
            </button>
          </>
        }
      >
        {receiptModal &&
          (() => {
            const { app, mode } = receiptModal;
            const ent = db.entityConfigs[app.entityId];
            const appProfile = profilesById[app.candidatId] || linkedProfile || profileForm;

            if (mode === 'RESULTAT') {
              const carryoverSubjects = getCarryoverForEntity(
                app.entityId,
                app.anneeAcademique,
                app.studentIdGP7
              ).map((item) => ({
                code: item.course.code,
                titre: item.course.titre,
                moyenne: item.sourceGrade.moyenneCours,
                sourceCode: item.sourceStudent.codeEtudiant,
              }));
              return (
                <div data-no-translate="true">
                  <AdmissionResultBulletin
                    application={app}
                    candidateName={
                      `${appProfile.prenom} ${appProfile.nom}`.trim() ||
                      currentUser.nomComplet
                    }
                    candidateIdentifier={appProfile.nif || appProfile.ninu || '—'}
                    entityConfig={ent}
                    platformConfig={db.platformConfig}
                    variant="print"
                    carryoverSubjects={carryoverSubjects}
                    labels={{
                      bulletinTitle: copy.modals.officialResultHeader,
                      filePrefix: copy.results.filePrefix,
                      candidateLabel: copy.modals.candidateLabel,
                      programLabel: copy.modals.programLabel,
                      shiftRoomLabel: copy.modals.shiftRoomLabel,
                      roomPending: copy.inscriptions.roomPending,
                      weightedAverageLabel: copy.results.weightedAverage,
                      rankLabel: copy.results.rankLabel,
                      quotaLabel: copy.results.quotaLabel,
                      dynamicCutoffLabel: copy.results.dynamicCutoffLabel,
                      tieEquityNote: copy.results.tieEquityNote,
                      rankingStatusOfficial: copy.results.rankingStatusOfficial,
                      rankingStatusProvisional: copy.results.rankingStatusProvisional,
                      admittedLabel: copy.results.admittedBadge,
                      deferredLabel: copy.results.deferredBadge,
                      publishedOn: copy.results.publishedOn,
                    }}
                  />
                </div>
              );
            }

            return (
              <div
                data-no-translate="true"
                className="print-only-sheet relative mx-auto w-full max-w-[720px] rounded-lg border border-slate-300 bg-white p-6 text-[#0F172A] sm:p-8"
              >
                <div className="flex items-center justify-between border-b-2 border-[#14307A] pb-4">
                  <div className="flex items-center gap-3">
                    {db.platformConfig.logoPlateformeDataUrl ? (
                      <img
                        src={db.platformConfig.logoPlateformeDataUrl}
                        alt={db.platformConfig.nomInstitution}
                        className="h-14 w-14 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
                      />
                    ) : (
                      <OfficialSealSvg className="h-14 w-14 shrink-0" />
                    )}
                    <div>
                      <div className="text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
                        {db.platformConfig.republiqueIntitule}
                      </div>
                      <div className="font-display text-base font-extrabold text-[#14307A]">
                        {db.platformConfig.nomInstitution}
                      </div>
                      <div className="text-xs font-semibold text-[#334155]">
                        {ent?.sigle} — {ent?.nomComplet}
                      </div>
                    </div>
                  </div>
                  <EntityLogoMark
                    sigle={ent?.sigle || app.entityId}
                    nomComplet={ent?.nomComplet}
                    logoDataUrl={ent?.logoDataUrl}
                    accentColor={ent?.couleurAccent}
                    className="h-16 w-16"
                  />
                </div>

                <div className="mt-5 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 text-center">
                  <div className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                    {copy.modals.officialAppHeader}
                  </div>
                  <div className="font-mono-tabular mt-1 text-xl font-extrabold text-[#14307A]">
                    {copy.results.filePrefix}{app.numeroDossier}
                  </div>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
                  <div>
                    <dt className="text-[#64748B]">{copy.modals.candidateLabel}</dt>
                    <dd className="font-bold">
                      {`${appProfile.prenom} ${appProfile.nom}`.trim() || currentUser.nomComplet}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">{copy.modals.programLabel}</dt>
                    <dd className="font-bold">{app.optionNom}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">{copy.modals.academicYearLabel}</dt>
                    <dd className="font-semibold">{app.anneeAcademique}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">{copy.modals.shiftRoomLabel}</dt>
                    <dd className="font-semibold">
                      {app.horaire} · {app.salleNom || copy.inscriptions.roomPending}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">{copy.modals.bankRefLabel}</dt>
                    <dd className="font-mono-tabular font-semibold">
                      SEQ {app.seq} · TILL {app.till}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">{copy.modals.statusLabel}</dt>
                    <dd className="font-bold">{copy.appStatusLabels[app.statut]}</dd>
                  </div>
                </dl>
              </div>
            );
          })()}
      </Modal>
    </div>
  );
};
