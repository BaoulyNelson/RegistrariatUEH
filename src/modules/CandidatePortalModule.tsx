// Espace dédié au rôle CANDIDAT (non encore rattaché à une entité) : Introductions, Mon Profil, Mes Inscriptions, Mes Résultats
import React, { useEffect, useMemo, useState } from 'react';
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
import { OfficialSealSvg, QrCodeSvg } from '../components/ui/OfficialGraphics';
import { printDocument } from '../services/printHelper';

const MAX_DOC_BYTES = 2 * 1024 * 1024; // 2 MB par document

const DOC_TYPE_LABELS: Record<AdmissionDocumentType, string> = {
  NAISSANCE: 'Acte de naissance',
  PHOTO: "Photo d'identité",
  DIPLOME: 'Diplôme / Attestation Bacc II',
  PAIEMENT: 'Reçu de paiement',
  NIF: 'Carte NIF',
  NINU: 'Carte NINU',
  AUTRE: 'Autre justificatif',
};

const APP_STATUS_STYLES: Record<
  AdmissionApplicationStatus,
  { label: string; badgeClass: string }
> = {
  EN_ATTENTE: {
    label: 'En attente',
    badgeClass:
      'bg-amber-50 text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300',
  },
  VALIDE: {
    label: 'Validé',
    badgeClass:
      'bg-emerald-50 text-[#0E9F6E] dark:bg-emerald-950/50 dark:text-emerald-300',
  },
  REJETE: {
    label: 'Rejeté',
    badgeClass:
      'bg-red-50 text-[#C8102E] dark:bg-rose-950/50 dark:text-rose-300',
  },
};

export const CandidatePortalModule: React.FC<{ activeSection: ModuleId }> = ({
  activeSection,
}) => {
  const {
    db,
    currentUser,
    setActiveModule,
    getModuleMeta,
    pushToast,
    upsertAdmissionProfile,
    saveAdmissionDraft,
    deleteAdmissionDraft,
    submitAdmissionApplication,
  } = useGP7();

  const meta = getModuleMeta(activeSection);

  // Profil candidat rattaché à l'utilisateur connecté
  const linkedProfile = useMemo(
    () =>
      db.admissionProfiles.find(
        (p) =>
          p.userId === currentUser.id ||
          p.email.toLowerCase() === currentUser.email.toLowerCase()
      ) || null,
    [db.admissionProfiles, currentUser.id, currentUser.email]
  );

  // Candidatures & brouillons appartenant au candidat connecté
  const myApps = useMemo(
    () =>
      linkedProfile
        ? db.admissionApplications.filter((a) => a.candidatId === linkedProfile.id)
        : [],
    [db.admissionApplications, linkedProfile]
  );

  const myDrafts = useMemo(
    () =>
      linkedProfile
        ? db.admissionDrafts.filter((d) => d.candidatId === linkedProfile.id)
        : [],
    [db.admissionDrafts, linkedProfile]
  );

  // Préremplissage automatique Nom, Prénom et Email depuis le compte inscrit
  const buildPrefilledBlankProfile = (): AdmissionCandidateProfile => {
    const parts = (currentUser.nomComplet || '').trim().split(/\s+/).filter(Boolean);
    const prefilledPrenom = currentUser.prenom?.trim() || parts[0] || '';
    const prefilledNom =
      currentUser.nom?.trim() || (parts.length > 1 ? parts.slice(1).join(' ') : '');
    return {
      id: `CAND-${Date.now()}`,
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

  const [profileForm, setProfileForm] = useState<AdmissionCandidateProfile>(() =>
    linkedProfile
      ? JSON.parse(JSON.stringify(linkedProfile))
      : buildPrefilledBlankProfile()
  );
  const [profileStep, setProfileStep] = useState(0);
  // Si au moins 1 inscription est soumise, Mon Profil s'ouvre d'abord sur le Récapitulatif
  const [editingProfile, setEditingProfile] = useState(false);

  useEffect(() => {
    if (linkedProfile) {
      setProfileForm(JSON.parse(JSON.stringify(linkedProfile)));
    } else {
      setProfileForm(buildPrefilledBlankProfile());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedProfile?.id, currentUser.id, currentUser.email, currentUser.prenom, currentUser.nom]);

  useEffect(() => {
    if (myApps.length === 0) {
      setEditingProfile(true);
    }
  }, [myApps.length]);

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

  // Formulaire Mes Inscriptions
  const defaultEntityForApp: EntityCode = useMemo(() => {
    const firstOpen = Object.values(db.entityConfigs).find(
      (e) => e.inscriptionAdmissionOuverte !== false
    );
    return firstOpen?.id || Object.keys(db.entityConfigs)[0] || 'FAMV';
  }, [db.entityConfigs]);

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
      getAdmissionOptionsForEntity(
        defaultEntityForApp,
        db.programs,
        db.entityConfigs[defaultEntityForApp]?.optionsAdmission
      )[0] || '',
    anneeAcademique: db.platformConfig.anneeAcademiqueActive || '2025-2026',
    horaire: 'AM',
    seq: '',
    till: '',
    dateDepot: new Date().toISOString().slice(0, 10),
    recuPaiementNom: '',
  }));

  const availableOptions = useMemo(
    () =>
      getAdmissionOptionsForEntity(
        appForm.entityId,
        db.programs,
        db.entityConfigs[appForm.entityId]?.optionsAdmission
      ),
    [appForm.entityId, db.programs, db.entityConfigs]
  );

  const selectedEntityCfg = db.entityConfigs[appForm.entityId];
  const allowedShifts: AdmissionShift[] =
    selectedEntityCfg?.horairesAdmission && selectedEntityCfg.horairesAdmission.length > 0
      ? selectedEntityCfg.horairesAdmission
      : ['AM', 'PM'];

  useEffect(() => {
    if (!availableOptions.includes(appForm.optionNom)) {
      setAppForm((prev) => ({ ...prev, optionNom: availableOptions[0] || '' }));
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

  const showProfileRecap = myApps.length >= 1 && !editingProfile;

  const handleSaveProfile = async (): Promise<AdmissionCandidateProfile | null> => {
    const res = await upsertAdmissionProfile(profileForm);
    if (res.ok && res.profile) {
      if (myApps.length >= 1) {
        setEditingProfile(false);
      }
      return res.profile;
    }
    pushToast({
      titre: 'Profil incomplet ou invalide',
      message: res.message,
      type: 'ERREUR',
    });
    return null;
  };

  const handleUploadDoc = (
    file: File | undefined,
    docType: AdmissionDocumentType,
    onDone?: (doc: AdmissionDocument) => void
  ) => {
    if (!file) return;
    if (file.size > MAX_DOC_BYTES) {
      pushToast({
        titre: 'Fichier trop volumineux',
        message: 'La taille maximale autorisée est de 2 MB par document.',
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
        setProfileForm((prev) => ({
          ...prev,
          documents: [doc, ...prev.documents],
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitApp = async (asDraft: boolean) => {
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
        pushToast({ titre: 'Erreur brouillon', message: res.message, type: 'ERREUR' });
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
      pushToast({ titre: 'Soumission refusée', message: res.message, type: 'ERREUR' });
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
  };

  const publishedResults = useMemo(
    () => myApps.filter((a) => Boolean(a.resultat?.publie)),
    [myApps]
  );

  return (
    <div className="space-y-6">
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
                Mon Profil
              </button>
            )}
            {activeSection !== 'candidat_inscriptions' && (
              <button
                type="button"
                onClick={() => setActiveModule('candidat_inscriptions')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                Mes Inscriptions ({myApps.length}/{ADMISSION_MAX_CANDIDATURES})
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
              Préparez vos documents et informations pour un processus d&apos;admission simplifié.
            </h2>

            <div className="mt-4 flex items-start gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 text-xs leading-relaxed text-[#334155] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#14307A] dark:text-blue-400" />
              <p>
                Assurez-vous que vos documents sont valides, lisibles et correctement numérisés. De nombreuses applications mobiles gratuites vous permettent de numériser facilement vos documents en haute qualité.
              </p>
            </div>

            <div className="mt-3 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-amber-300" />
              <p>
                <strong>Note importante :</strong> La validation de votre candidature se fait en deux étapes : une première vérification en ligne via cette plateforme, puis une validation définitive en présentiel où vos documents originaux seront examinés.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Documents Personnels */}
            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex items-center gap-2 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                <UserCheck className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  Documents Personnels
                </h3>
              </div>
              <ul className="mt-3.5 space-y-3 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
                <li className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    Numéro d&apos;Immatriculation Fiscale (NIF) ou Numéro d&apos;Identification Nationale Unique (NINU)
                  </div>
                  <p className="mt-1 text-[#475569] dark:text-slate-400">
                    Assurez-vous qu&apos;il est valide et lisible. Si vous n&apos;avez pas encore de NIF ou NINU personnel, vous pouvez utiliser celui de l&apos;un de vos parents.
                  </p>
                </li>
                <li className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    Acte de naissance
                  </div>
                  <p className="mt-1 text-[#475569] dark:text-slate-400">
                    Document original
                  </p>
                </li>
                <li className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    Photos d&apos;identité
                  </div>
                  <p className="mt-1 text-[#475569] dark:text-slate-400">
                    2 photos récentes format passeport (fond blanc)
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
                    Documents Éducatifs
                  </h3>
                </div>
                <ul className="mt-3.5 space-y-2.5 text-xs leading-relaxed text-[#334155] dark:text-slate-300">
                  <li className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                    <div className="font-semibold text-[#0F172A] dark:text-white">
                      Diplôme de Baccalauréat
                    </div>
                    <p className="mt-0.5 text-[#475569] dark:text-slate-400">
                      Original et photocopie
                    </p>
                  </li>
                  <li className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                    <div className="font-semibold text-[#0F172A] dark:text-white">
                      Attestation de réussite
                    </div>
                    <p className="mt-0.5 text-[#475569] dark:text-slate-400">
                      Si le diplôme n&apos;est pas encore disponible
                    </p>
                  </li>
                </ul>
              </div>

              {/* Documents Financiers */}
              <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
                <div className="flex items-center gap-2 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                  <CreditCard className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                  <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    Documents Financiers
                  </h3>
                </div>
                <div className="mt-3.5 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    Reçu des frais d&apos;inscription
                  </div>
                  <p className="mt-0.5 text-[#475569] dark:text-slate-400">
                    Preuve de paiement original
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
                  Préparez Vos Documents Numériques
                </h3>
              </div>
              <span className="rounded-md bg-[#E8EEFB] px-2.5 py-1 text-[11px] font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300">
                Max 2 MB par document
              </span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  Scannez tous les documents
                </div>
                <p className="mt-1 text-[#475569] dark:text-slate-400">
                  Format PDF de haute qualité (300 DPI)
                </p>
              </div>
              <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  Photo numérique
                </div>
                <p className="mt-1 text-[#475569] dark:text-slate-400">
                  Format JPEG (fond blanc, 35mm × 45mm)
                </p>
              </div>
              <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  Nommez clairement vos fichiers
                </div>
                <p className="font-mono-tabular mt-1 text-[#14307A] dark:text-blue-300">
                  Nom_Prénom_TypeDocument
                </p>
              </div>
              <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                <div className="font-semibold text-[#0F172A] dark:text-white">
                  Taille maximale
                </div>
                <p className="mt-1 font-semibold text-[#0E9F6E] dark:text-emerald-400">
                  2 MB par document
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveModule('candidat_profil')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <span>Passer à Mon Profil</span>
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
                Complétude de votre profil candidat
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
                Éléments manquants :{' '}
                {[
                  ...profileCompleteness.missingFields,
                  ...profileCompleteness.missingDocuments,
                ].join(', ')}
              </p>
            )}
          </div>

          {showProfileRecap ? (
            /* MODE RÉCAPITULATIF (après au moins 1 inscription soumise) */
            <div className="space-y-5 rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] pb-4 dark:border-slate-800">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#0E9F6E] dark:bg-emerald-950/50 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Récapitulatif du profil candidat
                  </div>
                  <h2 className="mt-2 font-display text-base font-bold text-[#0F172A] dark:text-white">
                    {profileForm.prenom} {profileForm.nom}
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Profil utilisé pour vos inscriptions au concours d&apos;admission UEH ({myApps.length} dossier{myApps.length > 1 ? 's' : ''} soumis).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProfile(true);
                    setProfileStep(0);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Modifier mon profil
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50">
                  <h3 className="text-xs font-bold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
                    Identité &amp; État civil
                  </h3>
                  <dl className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                    <div>
                      <dt className="text-[#64748B] dark:text-slate-400">Prénom</dt>
                      <dd className="font-semibold text-[#0F172A] dark:text-white">
                        {profileForm.prenom || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B] dark:text-slate-400">Nom</dt>
                      <dd className="font-semibold text-[#0F172A] dark:text-white">
                        {profileForm.nom || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B] dark:text-slate-400">Date &amp; lieu de naissance</dt>
                      <dd className="font-semibold text-[#0F172A] dark:text-white">
                        {profileForm.dateNaissance} · {profileForm.lieuNaissance || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B] dark:text-slate-400">Sexe &amp; Nationalité</dt>
                      <dd className="font-semibold text-[#0F172A] dark:text-white">
                        {profileForm.sexe} · {profileForm.nationalite}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B] dark:text-slate-400">NIF</dt>
                      <dd className="font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                        {profileForm.nif || 'Non renseigné'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B] dark:text-slate-400">NINU / CIN</dt>
                      <dd className="font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                        {profileForm.ninu || 'Non renseigné'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50">
                  <h3 className="text-xs font-bold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
                    Coordonnées &amp; Scolarité
                  </h3>
                  <dl className="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                    <div>
                      <dt className="text-[#64748B] dark:text-slate-400">Adresse e-mail</dt>
                      <dd className="truncate font-semibold text-[#0F172A] dark:text-white">
                        {profileForm.email || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748B] dark:text-slate-400">Téléphone</dt>
                      <dd className="font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                        {profileForm.telephone || '—'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-[#64748B] dark:text-slate-400">Adresse complète</dt>
                      <dd className="font-semibold text-[#0F172A] dark:text-white">
                        {profileForm.adresse
                          ? `${profileForm.adresse}, ${profileForm.ville} (${profileForm.departementGeographique})`
                          : 'Non renseignée'}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-[#64748B] dark:text-slate-400">Établissement secondaire &amp; Bacc II</dt>
                      <dd className="font-semibold text-[#0F172A] dark:text-white">
                        {profileForm.etablissementScolaire ||
                          profileForm.ecoles[0]?.nom ||
                          '—'}{' '}
                        {profileForm.anneeObtention ? `(${profileForm.anneeObtention})` : ''}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>

              {/* Pièces justificatives */}
              <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
                    Pièces justificatives numérisées ({profileForm.documents.length})
                  </h3>
                </div>
                {profileForm.documents.length === 0 ? (
                  <p className="mt-2 text-xs text-[#64748B] dark:text-slate-400">
                    Aucune pièce jointe enregistrée pour le moment.
                  </p>
                ) : (
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {profileForm.documents.map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#14307A] dark:text-blue-300">
                            {DOC_TYPE_LABELS[d.typeDocument]}
                          </div>
                          <div className="truncate text-[11px] text-[#475569] dark:text-slate-400">
                            {d.nomFichier}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              title: DOC_TYPE_LABELS[d.typeDocument],
                              fileName: d.nomFichier,
                              date: d.dateTeleversement,
                              dataUrl: d.dataUrl,
                            })
                          }
                          aria-label={`Aperçu ${d.nomFichier}`}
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
          ) : (
            /* MODE ÉDITION DU PROFIL (4 ÉTAPES) */
            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] pb-4 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    Renseignements du profil candidat
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                    Votre nom, prénom et e-mail sont préremplis depuis votre inscription. Complétez vos coordonnées (téléphone obligatoire), votre parcours et vos pièces (max 2 MB).
                  </p>
                </div>
                {myApps.length >= 1 && (
                  <button
                    type="button"
                    onClick={() => setEditingProfile(false)}
                    className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Voir le récapitulatif
                  </button>
                )}
              </div>

              <div className="mt-4">
                <Stepper
                  steps={[
                    { id: 'identite', label: 'Identité & pièces' },
                    { id: 'adresse', label: 'Adresse & commune' },
                    { id: 'secondaire', label: 'Scolarité secondaire' },
                    { id: 'superieur', label: 'Études sup. & justificatifs' },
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
                              Prénom * (prérempli)
                            </label>
                            <input
                              value={profileForm.prenom}
                              onChange={(e) =>
                                setProfileForm((p) => ({ ...p, prenom: e.target.value }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              Nom * (prérempli)
                            </label>
                            <input
                              value={profileForm.nom}
                              onChange={(e) =>
                                setProfileForm((p) => ({ ...p, nom: e.target.value }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              Adresse e-mail * (préremplie)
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
                              Téléphone * (obligatoire)
                            </label>
                            <input
                              required
                              value={profileForm.telephone}
                              onChange={(e) =>
                                setProfileForm((p) => ({ ...p, telephone: e.target.value }))
                              }
                              placeholder="+509 3XXX-XXXX"
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              Date de naissance *
                            </label>
                            <input
                              type="date"
                              value={profileForm.dateNaissance}
                              onChange={(e) =>
                                setProfileForm((p) => ({
                                  ...p,
                                  dateNaissance: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              Lieu de naissance *
                            </label>
                            <input
                              value={profileForm.lieuNaissance}
                              onChange={(e) =>
                                setProfileForm((p) => ({
                                  ...p,
                                  lieuNaissance: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              Sexe *
                            </label>
                            <select
                              value={profileForm.sexe}
                              onChange={(e) =>
                                setProfileForm((p) => ({
                                  ...p,
                                  sexe: e.target.value as AdmissionCandidateProfile['sexe'],
                                }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            >
                              <option value="FEMININ">Féminin</option>
                              <option value="MASCULIN">Masculin</option>
                              <option value="AUTRE">Autre</option>
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              Nationalité *
                            </label>
                            <input
                              value={profileForm.nationalite}
                              onChange={(e) =>
                                setProfileForm((p) => ({
                                  ...p,
                                  nationalite: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              NIF (10 chiffres)
                            </label>
                            <input
                              value={profileForm.nif || ''}
                              onChange={(e) =>
                                setProfileForm((p) => ({ ...p, nif: e.target.value }))
                              }
                              placeholder="123-456-789-0 (ou celui d'un parent)"
                              className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              NINU / CIN
                            </label>
                            <input
                              value={profileForm.ninu || ''}
                              onChange={(e) =>
                                setProfileForm((p) => ({ ...p, ninu: e.target.value }))
                              }
                              placeholder="Numéro NINU personnel ou d'un parent"
                              className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              Parent / Responsable légal{' '}
                              {isMinor ? '*' : '(requis si mineur < 18 ans)'}
                            </label>
                            <input
                              value={profileForm.nomParentResponsable || ''}
                              onChange={(e) =>
                                setProfileForm((p) => ({
                                  ...p,
                                  nomParentResponsable: e.target.value,
                                }))
                              }
                              placeholder="Nom complet du parent ou tuteur légal"
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            {isMinor && (
                              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#B45309] dark:text-amber-300">
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                Candidat mineur ({ageYears} ans) : le nom du parent ou responsable légal est obligatoire.
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2 border-t border-[#E3E8EF] pt-3.5 dark:border-slate-800">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-[#0F172A] dark:text-white">
                              Pièces d&apos;état civil &amp; identité (max 2 MB)
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {(['NAISSANCE', 'PHOTO', 'NIF', 'NINU'] as AdmissionDocumentType[]).map(
                                (dt) => (
                                  <label
                                    key={dt}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-300"
                                  >
                                    <Upload className="h-3 w-3" />
                                    {DOC_TYPE_LABELS[dt]}
                                    <input
                                      type="file"
                                      accept=".pdf,.jpg,.jpeg,.png"
                                      className="sr-only"
                                      onChange={(e) =>
                                        handleUploadDoc(e.target.files?.[0], dt)
                                      }
                                    />
                                  </label>
                                )
                              )}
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
                                        {DOC_TYPE_LABELS[d.typeDocument]}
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
                                            title: DOC_TYPE_LABELS[d.typeDocument],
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
                                        onClick={() =>
                                          setProfileForm((p) => ({
                                            ...p,
                                            documents: p.documents.filter(
                                              (x) => x.id !== d.id
                                            ),
                                          }))
                                        }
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
                            Département géographique *
                          </label>
                          <select
                            value={profileForm.departementGeographique}
                            onChange={(e) => {
                              const dept = e.target.value;
                              const firstVille =
                                HAITI_DEPARTMENTS_COMMUNES[dept]?.[0] || '';
                              setProfileForm((p) => ({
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
                            Commune / Ville *
                          </label>
                          <select
                            value={profileForm.ville}
                            onChange={(e) =>
                              setProfileForm((p) => ({ ...p, ville: e.target.value }))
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
                            Adresse complète *
                          </label>
                          <input
                            value={profileForm.adresse}
                            onChange={(e) =>
                              setProfileForm((p) => ({ ...p, adresse: e.target.value }))
                            }
                            placeholder="Numéro, rue, quartier / section communale…"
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
                              Dernier établissement secondaire fréquenté *
                            </label>
                            <input
                              value={profileForm.etablissementScolaire}
                              onChange={(e) =>
                                setProfileForm((p) => ({
                                  ...p,
                                  etablissementScolaire: e.target.value,
                                }))
                              }
                              placeholder="Ex. Lycée Toussaint Louverture"
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              Année d&apos;obtention du Baccalauréat *
                            </label>
                            <input
                              value={profileForm.anneeObtention}
                              onChange={(e) =>
                                setProfileForm((p) => ({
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
                            Écoles secondaires fréquentées ({profileForm.ecoles.length})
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
                                  setProfileForm((p) => ({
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
                              placeholder="Nom du lycée / collège…"
                              value={newSchool.nom}
                              onChange={(e) =>
                                setNewSchool((s) => ({ ...s, nom: e.target.value }))
                              }
                              className="rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] sm:col-span-5 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <input
                              placeholder="Zone / Commune"
                              value={newSchool.zone}
                              onChange={(e) =>
                                setNewSchool((s) => ({ ...s, zone: e.target.value }))
                              }
                              className="rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[11px] sm:col-span-4 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <input
                              placeholder="Année"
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
                                setProfileForm((p) => ({
                                  ...p,
                                  etablissementScolaire: entry.nom,
                                  anneeObtention: entry.anneeObtention,
                                  ecoles: [...p.ecoles, entry],
                                }));
                                setNewSchool((s) => ({ ...s, nom: '' }));
                              }}
                              className="inline-flex items-center justify-center rounded-lg bg-[#14307A] px-2.5 py-1.5 text-[11px] font-semibold text-white sm:col-span-1"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                          <div>
                            <div className="font-semibold text-[#0F172A] dark:text-white">
                              Diplôme de Baccalauréat ou Attestation de réussite
                            </div>
                            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                              Format PDF haute qualité (300 DPI) · max 2 MB · Nom_Prénom_TypeDocument
                            </div>
                          </div>
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#E8EEFB] px-3 py-1.5 text-[11px] font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300">
                            <Upload className="h-3.5 w-3.5" />
                            Joindre Diplôme / Attestation
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              className="sr-only"
                              onChange={(e) =>
                                handleUploadDoc(e.target.files?.[0], 'DIPLOME')
                              }
                            />
                          </label>
                        </div>
                      </div>
                    )}

                    {/* ÉTAPE 3 : ÉTUDES SUPÉRIEURES & PIÈCES */}
                    {profileStep === 3 && (
                      <div className="mt-4 space-y-5 text-xs">
                        <div className="space-y-2">
                          <div className="font-bold text-[#0F172A] dark:text-white">
                            Parcours universitaires antérieurs ({profileForm.parcours.length})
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
                                  setProfileForm((p) => ({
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
                              placeholder="Établissement supérieur…"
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
                              <option value="LICENCE">Licence</option>
                              <option value="MASTER">Master</option>
                              <option value="AUTRE">Autre</option>
                            </select>
                            <input
                              placeholder="Filière / programme…"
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
                                  programme: newTrack.programme || 'Tronc commun',
                                  anneeObtention: newTrack.anneeObtention,
                                  typeDocument: newTrack.typeDocument,
                                };
                                setProfileForm((p) => ({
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
                            Toutes les pièces justificatives ({profileForm.documents.length}) — Max 2 MB
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <select
                              value={newDocType}
                              onChange={(e) =>
                                setNewDocType(e.target.value as AdmissionDocumentType)
                              }
                              className="rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            >
                              {Object.entries(DOC_TYPE_LABELS).map(([k, v]) => (
                                <option key={k} value={k}>
                                  {v}
                                </option>
                              ))}
                            </select>
                            <input
                              placeholder="Nom_Prénom_TypeDocument.pdf"
                              value={newDocName}
                              onChange={(e) => setNewDocName(e.target.value)}
                              className="min-w-[160px] flex-1 rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#E8EEFB] px-3 py-1.5 font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300">
                              <Upload className="h-3.5 w-3.5" />
                              Téléverser (≤ 2 MB)
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                className="sr-only"
                                onChange={(e) =>
                                  handleUploadDoc(e.target.files?.[0], newDocType)
                                }
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                const nomFichier =
                                  newDocName.trim() ||
                                  `${profileForm.nom || 'Nom'}_${profileForm.prenom || 'Prenom'}_${newDocType}.pdf`;
                                setProfileForm((prev) => ({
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
                              + Référencer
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
                                    {DOC_TYPE_LABELS[doc.typeDocument]}
                                  </span>{' '}
                                  — {doc.nomFichier}
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewDoc({
                                        title: DOC_TYPE_LABELS[doc.typeDocument],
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
                                    onClick={() =>
                                      setProfileForm((p) => ({
                                        ...p,
                                        documents: p.documents.filter(
                                          (x) => x.id !== doc.id
                                        ),
                                      }))
                                    }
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
                    Étape précédente
                  </button>
                  <button
                    type="button"
                    disabled={profileStep === 3}
                    onClick={() => setProfileStep((s) => Math.min(3, s + 1))}
                    className="rounded-lg border border-[#14307A]/30 bg-[#E8EEFB] px-3 py-1.5 text-xs font-semibold text-[#14307A] disabled:opacity-40 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                  >
                    Étape suivante
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void handleSaveProfile();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Enregistrer mon profil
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
              label="Inscriptions soumises (max 3)"
              value={`${myApps.length} / ${ADMISSION_MAX_CANDIDATURES}`}
              subtext="Jusqu'à 3 entités ou options UEH"
              icon={<FileText className="h-4 w-4" />}
            />
            <KpiCard
              label="En attente de vérification"
              value={myApps.filter((a) => a.statut === 'EN_ATTENTE').length}
              subtext="Contrôle pièces & reçu SEQ/TILL"
              icon={<Clock className="h-4 w-4" />}
            />
            <KpiCard
              label="Dossiers validés"
              value={myApps.filter((a) => a.statut === 'VALIDE').length}
              subtext="Prêts pour le concours"
              icon={<CheckCircle2 className="h-4 w-4" />}
            />
          </div>

          {!linkedProfile && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <div className="flex items-start gap-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-amber-300" />
                <div>
                  <strong>Profil requis avant soumission :</strong> Complétez et enregistrez d&apos;abord votre profil candidat (téléphone, adresse et pièces justificatives) dans « Mon Profil ».
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveModule('candidat_profil')}
                className="rounded-lg bg-[#14307A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0F2561] whitespace-nowrap shrink-0"
              >
                Compléter Mon Profil
              </button>
            </div>
          )}

          {/* Formulaire choix d'entité, programme & paiement + Brouillons */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    Nouvelle inscription au concours d&apos;admission
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Vous pouvez choisir jusqu&apos;à 3 entités ou options UEH au total.
                  </p>
                </div>
                <span className="font-mono-tabular rounded-md bg-[#E8EEFB] px-2.5 py-1 text-[11px] font-bold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300">
                  {myApps.length} / {ADMISSION_MAX_CANDIDATURES} choix
                </span>
              </div>

              <div className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                    Entité visée (Faculté / École / Institut) *
                  </label>
                  <select
                    value={appForm.entityId}
                    onChange={(e) =>
                      setAppForm((prev) => ({ ...prev, entityId: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {Object.values(db.entityConfigs).map((cfg) => (
                      <option
                        key={cfg.id}
                        value={cfg.id}
                        disabled={cfg.inscriptionAdmissionOuverte === false}
                      >
                        {cfg.sigle} — {cfg.nomComplet}{' '}
                        {cfg.inscriptionAdmissionOuverte === false ? '(Fermée)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                    Option / Programme souhaité *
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
                      Année académique *
                    </label>
                    <input
                      value={appForm.anneeAcademique}
                      onChange={(e) =>
                        setAppForm((p) => ({ ...p, anneeAcademique: e.target.value }))
                      }
                      className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                      Vacation / Horaire *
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
                          {h === 'AM' ? 'Matin (AM)' : 'Après-midi (PM)'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                      Numéro SEQ du reçu *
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
                      Numéro TILL *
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
                      Date de dépôt bancaire *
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
                      Scan du reçu des frais (max 2 MB)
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
                        <span>Scan</span>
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
                              title: 'Reçu des frais d’inscription',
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
                    onClick={() => handleSubmitApp(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Enregistrer brouillon
                  </button>
                  <button
                    type="button"
                    disabled={
                      myApps.length >= ADMISSION_MAX_CANDIDATURES ||
                      selectedEntityCfg?.inscriptionAdmissionOuverte === false
                    }
                    onClick={() => handleSubmitApp(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-45 whitespace-nowrap shrink-0"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Soumettre ma candidature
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
                    Entités UEH ouvertes au concours
                  </h3>
                </div>
                <div className="mt-3 space-y-2">
                  {Object.values(db.entityConfigs).map((cfg) => {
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
                          {isOpen ? 'Ouverte' : 'Fermée'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {myDrafts.length > 0 && (
                <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
                  <h3 className="font-display text-xs font-bold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
                    Brouillons enregistrés ({myDrafts.length})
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
                            SEQ {drf.seq || '—'} · Modifié {drf.dateModification}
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
                            Reprendre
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
              Mes dossiers soumis ({myApps.length})
            </h2>
            {myApps.length === 0 ? (
              <EmptyState
                icon={<ClipboardCheck className="h-6 w-6" />}
                title="Aucune inscription soumise"
                description="Sélectionnez votre première entité et programme ci-dessus pour déposer votre candidature (jusqu'à 3 choix)."
              />
            ) : (
              <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                      <tr>
                        <th className="px-4 py-3 whitespace-nowrap"># Dossier</th>
                        <th className="px-4 py-3 whitespace-nowrap">Entité &amp; Option</th>
                        <th className="px-4 py-3 whitespace-nowrap">Vacation &amp; Salle</th>
                        <th className="px-4 py-3 whitespace-nowrap">Paiement (SEQ / TILL)</th>
                        <th className="px-4 py-3 whitespace-nowrap">Statut</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                      {myApps.map((app) => {
                        const st = APP_STATUS_STYLES[app.statut];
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
                                {app.anneeAcademique} · Soumis le {app.dateInscription}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-medium text-[#0F172A] dark:text-slate-200">
                                {app.horaire === 'AM' ? 'Matin (AM)' : 'Après-midi (PM)'}
                              </div>
                              <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                                {app.salleNom || 'Salle en attente d’affectation'}
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono-tabular text-[#334155] dark:text-slate-300">
                              SEQ {app.seq} · TILL {app.till}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${st.badgeClass}`}>
                                {st.label}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setInspectAppId(app.id)}
                                  className="rounded-lg border border-[#E3E8EF] px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                                >
                                  Détails
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setReceiptModal({ app, mode: 'DOSSIER' })}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#E8EEFB] px-2.5 py-1 text-[11px] font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300"
                                >
                                  <Printer className="h-3 w-3" />
                                  Reçu A4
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
        <div className="space-y-4">
          {publishedResults.length === 0 ? (
            <EmptyState
              icon={<Award className="h-6 w-6" />}
              title="Aucun résultat publié pour le moment"
              description="Vos résultats au concours d’admission apparaîtront ici dès leur publication officielle par le décanat de l’entité visée. En cas d’admission, votre accès étudiant sera activé automatiquement."
              action={
                <button
                  type="button"
                  onClick={() => setActiveModule('candidat_inscriptions')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Voir Mes Inscriptions
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {publishedResults.map((app) => {
                const res = app.resultat!;
                const ent = db.entityConfigs[app.entityId];
                return (
                  <div
                    key={app.id}
                    className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]"
                  >
                    <div className="flex items-start justify-between gap-3 border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                      <div>
                        <div className="font-mono-tabular text-[11px] font-bold text-[#14307A] dark:text-blue-400">
                          DOSSIER #{app.numeroDossier}
                        </div>
                        <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                          {ent?.sigle || app.entityId} — {app.optionNom}
                        </h3>
                        <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                          Publié le {res.datePublication || app.dateInscription}
                        </p>
                      </div>
                      <span
                        className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                          res.admis
                            ? 'bg-emerald-50 text-[#0E9F6E] dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-red-50 text-[#C8102E] dark:bg-rose-950/50 dark:text-rose-300'
                        }`}
                      >
                        {res.admis ? 'ADMIS(E)' : 'AJOURNÉ(E)'}
                      </span>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between rounded-lg bg-[#F8FAFC] p-3 dark:bg-slate-900/60">
                      <span className="text-xs font-medium text-[#475569] dark:text-slate-300">
                        Moyenne générale pondérée
                      </span>
                      <span className="font-mono-tabular text-lg font-extrabold text-[#0F172A] dark:text-white">
                        {res.moyenne.toFixed(2)} / 100
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs">
                      {res.epreuves.map((ep) => (
                        <div
                          key={ep.id}
                          className="flex items-center justify-between border-b border-dashed border-[#E3E8EF] py-1 last:border-b-0 dark:border-slate-800"
                        >
                          <span className="text-[#334155] dark:text-slate-300">
                            {ep.matiere} (coef. {ep.coefficient})
                          </span>
                          <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-white">
                            {ep.note} / {ep.bareme}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setReceiptModal({ app, mode: 'RESULTAT' })}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8EEFB] px-3 py-1.5 text-xs font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Ticket A4 Résultat
                      </button>
                    </div>
                  </div>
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
        title={previewDoc?.title || 'Aperçu du document'}
        subtitle={previewDoc?.fileName}
        maxWidthClass="max-w-2xl"
      >
        {previewDoc && (
          <div className="space-y-3 text-xs">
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
                    Téléversé le {previewDoc.date}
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
        title={`Dossier #${inspectedApp?.numeroDossier || ''}`}
        subtitle={
          inspectedApp ? `${inspectedApp.entityId} — ${inspectedApp.optionNom}` : ''
        }
      >
        {inspectedApp && (
          <div className="space-y-4 text-xs">
            <dl className="grid grid-cols-2 gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50">
              <div>
                <dt className="text-[#64748B]">Entité</dt>
                <dd className="font-bold text-[#0F172A] dark:text-white">
                  {inspectedApp.entityId}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Option</dt>
                <dd className="font-bold text-[#0F172A] dark:text-white">
                  {inspectedApp.optionNom}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Vacation &amp; Salle</dt>
                <dd className="font-semibold">
                  {inspectedApp.horaire} · {inspectedApp.salleNom || 'Non affectée'}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Références SEQ / TILL</dt>
                <dd className="font-mono-tabular font-semibold">
                  SEQ {inspectedApp.seq} · TILL {inspectedApp.till}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Statut</dt>
                <dd className="font-bold">
                  {APP_STATUS_STYLES[inspectedApp.statut].label}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Date de soumission</dt>
                <dd className="font-semibold">{inspectedApp.dateInscription}</dd>
              </div>
            </dl>
            {inspectedApp.motifRejet && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-[#991B1B] dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
                <strong>Motif de rejet :</strong> {inspectedApp.motifRejet}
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
        title={`Candidature enregistrée (#${submissionModal?.app.numeroDossier || ''})`}
        footer={
          <button
            type="button"
            onClick={() => setSubmissionModal(null)}
            className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
          >
            Fermer
          </button>
        }
      >
        {submissionModal && (
          <div className="space-y-3 text-xs">
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0E9F6E]" />
              <div>
                Votre candidature pour <strong>{submissionModal.app.entityId}</strong> ({submissionModal.app.optionNom}) a été enregistrée sous le numéro{' '}
                <strong className="font-mono-tabular">
                  #{submissionModal.app.numeroDossier}
                </strong>
                . Conservez ce numéro et présentez vos documents originaux lors de la validation en présentiel.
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
            ? `Ticket de résultat #${receiptModal.app.numeroDossier}`
            : `Reçu d’inscription #${receiptModal?.app.numeroDossier || ''}`
        }
        maxWidthClass="max-w-3xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setReceiptModal(null)}
              className="rounded-lg border border-[#E3E8EF] px-3.5 py-2 text-xs font-semibold text-[#475569] dark:border-slate-700 dark:text-slate-300"
            >
              Fermer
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
              Imprimer / PDF A4
            </button>
          </>
        }
      >
        {receiptModal &&
          (() => {
            const { app, mode } = receiptModal;
            const ent = db.entityConfigs[app.entityId];
            return (
              <div className="print-only-sheet relative mx-auto w-full max-w-[720px] rounded-lg border border-slate-300 bg-white p-6 text-[#0F172A] sm:p-8">
                <div className="flex items-center justify-between border-b-2 border-[#14307A] pb-4">
                  <div className="flex items-center gap-3">
                    <OfficialSealSvg className="h-14 w-14 shrink-0" />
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
                  <QrCodeSvg value={`UEH-ADM-${app.entityId}-${app.numeroDossier}`} size={68} />
                </div>

                <div className="mt-5 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-4 text-center">
                  <div className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                    {mode === 'RESULTAT'
                      ? 'TICKET OFFICIEL DE RÉSULTAT DU CONCOURS'
                      : "JUSTIFICATIF D'INSCRIPTION AU CONCOURS D'ADMISSION"}
                  </div>
                  <div className="font-mono-tabular mt-1 text-xl font-extrabold text-[#14307A]">
                    DOSSIER #{app.numeroDossier}
                  </div>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
                  <div>
                    <dt className="text-[#64748B]">Candidat(e)</dt>
                    <dd className="font-bold">
                      {profileForm.prenom} {profileForm.nom}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Option / Programme</dt>
                    <dd className="font-bold">{app.optionNom}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Année académique</dt>
                    <dd className="font-semibold">{app.anneeAcademique}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Vacation &amp; Salle</dt>
                    <dd className="font-semibold">
                      {app.horaire} · {app.salleNom || 'En attente d’affectation'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Référence bancaire (SEQ / TILL)</dt>
                    <dd className="font-mono-tabular font-semibold">
                      SEQ {app.seq} · TILL {app.till}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B]">Statut</dt>
                    <dd className="font-bold">{APP_STATUS_STYLES[app.statut].label}</dd>
                  </div>
                </dl>

                {mode === 'RESULTAT' && app.resultat && (
                  <div className="mt-5 rounded-lg border border-[#E3E8EF] p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E3E8EF] pb-2 font-bold">
                      <span>Détail des épreuves</span>
                      <span>
                        Moyenne : {app.resultat.moyenne.toFixed(2)} / 100 (
                        {app.resultat.admis ? 'ADMIS(E)' : 'AJOURNÉ(E)'})
                      </span>
                    </div>
                    <div className="mt-2 space-y-1.5">
                      {app.resultat.epreuves.map((ep) => (
                        <div key={ep.id} className="flex justify-between">
                          <span>
                            {ep.matiere} (coef. {ep.coefficient})
                          </span>
                          <span className="font-mono-tabular font-semibold">
                            {ep.note} / {ep.bareme}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
      </Modal>
    </div>
  );
};
