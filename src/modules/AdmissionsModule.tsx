// Module Concours & Admissions UEH (intégré depuis Admission_UEH) — GP7 Web
import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Edit3,
  Eye,
  FileCheck2,
  FilePlus2,
  FileText,
  History,
  LayoutGrid,
  ListOrdered,
  Lock,
  MailCheck,
  Plus,
  Printer,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sliders,
  Trash2,
  Unlock,
  Upload,
  UserCheck,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { useGP7 } from '../services/gp7Store';
import {
  ADMISSION_MAX_CANDIDATURES,
  ADMISSION_PASS_THRESHOLD,
  evaluateAdmissionProfileCompleteness,
  getAdmissionOptionsForEntity,
  getAdmissionSubjectsForEntity,
  HAITI_DEPARTMENTS_COMMUNES,
} from '../data/admissionRefData';
import {
  AdmissionApplication,
  AdmissionApplicationStatus,
  AdmissionCandidateProfile,
  AdmissionDocument,
  AdmissionDocumentType,
  AdmissionExamSubjectScore,
  AdmissionHigherTrack,
  AdmissionPriorSchool,
  AdmissionShift,
  EntityCode,
  EntityConfig,
} from '../types/academic';
import {
  EmptyState,
  KpiCard,
  Modal,
  PageHeader,
  StatusBadge,
  Stepper,
} from '../components/ui/CommonUI';
import { EntityLogoMark, OfficialSealSvg } from '../components/ui/OfficialGraphics';
import { AdmissionResultBulletin } from '../components/admissions/AdmissionResultBulletin';
import { ExclusiveNifCinFields, HaitiPhoneInput } from '../components/ui/HaitiFormFields';
import { printDocument } from '../services/printHelper';
import {
  computeCohortAdmissionRanking,
  findCampaignAdmissionConflicts,
  findEligiblePreparatoryCarryoverGrades,
  formatStudentTracksSummary,
  normalizeCampaignYear,
  previewCandidateScoreInCohort,
  resolveCandidateProfilesForUser,
  resolveStudentCampaign,
  STUDENT_STATUS_SHORT_LABELS,
} from '../services/validationHelper';

type AdmissionTab = 'dossiers' | 'nouvelle' | 'resultats' | 'guide' | 'configuration';

const DOC_TYPE_LABELS: Record<AdmissionDocumentType, string> = {
  NAISSANCE: 'Acte de naissance',
  PHOTO: "Photo d'identité",
  DIPLOME: 'Diplôme / Bacc II',
  PAIEMENT: 'Fiche de paiement',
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

export const AdmissionsModule: React.FC = () => {
  const {
    db,
    activeScope,
    activeRole,
    currentUser,
    getModuleMeta,
    pushToast,
    setSelectedStudentIdForDrawer,
    upsertAdmissionProfile,
    saveAdmissionDraft,
    deleteAdmissionDraft,
    submitAdmissionApplication,
    deleteAdmissionApplication,
    validateOrRejectAdmission,
    assignAdmissionRoom,
    createAdmissionRoom,
    deleteAdmissionRoom,
    toggleEntityAdmissionOpen,
    updateEntityAdmissionOptions,
    updateEntityAdmissionCriteria,
    publishAdmissionRankingList,
    saveAdmissionResult,
    immatriculateFromAdmission,
  } = useGP7();

  const meta = getModuleMeta('admissions');
  const isStudentRole = activeRole === 'ETUDIANT';
  const isReadOnly = activeRole === 'AUDITEUR' || activeRole === 'PROFESSEUR';
  const isStaffManager =
    activeRole === 'ADMIN' ||
    activeRole === 'REGISTRAIRE_CENTRAL' ||
    activeRole === 'DOYEN' ||
    activeRole === 'SECRETARIAT';

  // Profil(s) étudiant(s) courant(s) si ETUDIANT
  const {
    primaryProfile: studentLinkedProfile,
    matchedProfileIds: studentMatchedProfileIds,
  } = useMemo(() => {
    if (!isStudentRole) {
      return { primaryProfile: null, matchedProfileIds: new Set<string>() };
    }
    return resolveCandidateProfilesForUser({
      profiles: db.admissionProfiles,
      applications: db.admissionApplications,
      user: currentUser,
    });
  }, [db.admissionProfiles, db.admissionApplications, isStudentRole, currentUser]);

  const [tab, setTab] = useState<AdmissionTab>(() => {
    if (!isStudentRole) return 'dossiers';
    const { matchedProfileIds } = resolveCandidateProfilesForUser({
      profiles: db.admissionProfiles,
      applications: db.admissionApplications,
      user: currentUser,
    });
    const hasApps = db.admissionApplications.some(
      (a) =>
        matchedProfileIds.has(a.candidatId) ||
        (Boolean(currentUser.linkedStudentId) && a.studentIdGP7 === currentUser.linkedStudentId)
    );
    return hasApps ? 'dossiers' : 'nouvelle';
  });
  const [profileStep, setProfileStep] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'TOUS' | AdmissionApplicationStatus>('TOUS');
  const [shiftFilter, setShiftFilter] = useState<'TOUS' | AdmissionShift>('TOUS');
  const [entityFilter, setEntityFilter] = useState<string>('TOUTES');
  const [yearFilter, setYearFilter] = useState<string>('TOUTES');
  const [auditActionFilter, setAuditActionFilter] = useState<string>('TOUTES');
  const [resultDecisionFilter, setResultDecisionFilter] = useState<
    'TOUS' | 'ADMIS' | 'ECHOUE' | 'ATTENTE'
  >('TOUS');
  const [resultViewMode, setResultViewMode] = useState<'CLASSEMENT' | 'BULLETINS'>(
    () => (isStudentRole ? 'BULLETINS' : 'CLASSEMENT')
  );
  const [newOptionByEntity, setNewOptionByEntity] = useState<Record<string, string>>({});
  const [criteriaDrafts, setCriteriaDrafts] = useState<
    Record<
      string,
      {
        quotaPlacesAdmission: number;
        seuilMinimalAdmission: number;
        notePlancherEpreuveAdmission: number;
        quotasOptionsAdmission: Record<string, number>;
      }
    >
  >({});
  const [expandedOptionQuotas, setExpandedOptionQuotas] = useState<Record<string, boolean>>({});
  const [savingCriteriaEntityId, setSavingCriteriaEntityId] = useState<string | null>(null);
  const [publishingPoolKey, setPublishingPoolKey] = useState<string | null>(null);

  // Modales & sélection courante
  const [inspectAppId, setInspectAppId] = useState<string | null>(null);
  const [submissionConfirmationApp, setSubmissionConfirmationApp] = useState<{
    app: AdmissionApplication;
    confirmationEmailSent?: boolean;
  } | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    title: string;
    fileName: string;
    date?: string;
    dataUrl?: string;
  } | null>(null);
  const [deleteTargetApp, setDeleteTargetApp] = useState<AdmissionApplication | null>(null);
  const [rejectTargetApp, setRejectTargetApp] = useState<AdmissionApplication | null>(null);
  const [rejectMotif, setRejectMotif] = useState('');
  const [assignSalleTarget, setAssignSalleTarget] = useState<AdmissionApplication | null>(null);
  const [selectedSalleId, setSelectedSalleId] = useState('');
  const [receiptApp, setReceiptApp] = useState<{
    app: AdmissionApplication;
    mode: 'RECU' | 'RESULTAT';
  } | null>(null);
  const [resultEditorApp, setResultEditorApp] = useState<AdmissionApplication | null>(null);
  const [resultScores, setResultScores] = useState<AdmissionExamSubjectScore[]>([]);
  const [resultPublished, setResultPublished] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');

  const getCriteriaDraft = (cfg: EntityConfig) =>
    criteriaDrafts[cfg.id] || {
      quotaPlacesAdmission: cfg.quotaPlacesAdmission ?? 60,
      seuilMinimalAdmission: cfg.seuilMinimalAdmission ?? 0,
      notePlancherEpreuveAdmission: cfg.notePlancherEpreuveAdmission ?? 0,
      quotasOptionsAdmission: cfg.quotasOptionsAdmission ? { ...cfg.quotasOptionsAdmission } : {},
    };

  // Années académiques disponibles
  const availableAcademicYears = useMemo(() => {
    const years = new Set<string>([db.platformConfig.anneeAcademiqueActive || '2025-2026']);
    db.admissionApplications.forEach((a) => {
      if (a.anneeAcademique) years.add(a.anneeAcademique);
    });
    return Array.from(years).sort().reverse();
  }, [db.admissionApplications, db.platformConfig.anneeAcademiqueActive]);

  // Périmètre contextualisé
  const scopedApplications = useMemo(() => {
    return db.admissionApplications.filter((app) => {
      if (isStudentRole) {
        const matchesProfile = studentMatchedProfileIds.has(app.candidatId);
        const matchesLinkedStudent =
          Boolean(currentUser.linkedStudentId) &&
          app.studentIdGP7 === currentUser.linkedStudentId;
        if (!matchesProfile && !matchesLinkedStudent) return false;
      } else {
        if (activeScope !== 'DREG' && app.entityId !== activeScope) return false;
        if (activeScope === 'DREG' && entityFilter !== 'TOUTES' && app.entityId !== entityFilter) {
          return false;
        }
      }
      if (yearFilter !== 'TOUTES' && app.anneeAcademique !== yearFilter) return false;
      if (statusFilter !== 'TOUS' && app.statut !== statusFilter) return false;
      if (shiftFilter !== 'TOUS' && app.horaire !== shiftFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const cand = db.admissionProfiles.find((c) => c.id === app.candidatId);
        const fullName = cand ? `${cand.prenom} ${cand.nom}`.toLowerCase() : '';
        const match =
          app.numeroDossier.toLowerCase().includes(q) ||
          fullName.includes(q) ||
          app.optionNom.toLowerCase().includes(q) ||
          app.seq.includes(q) ||
          (cand?.nif || '').toLowerCase().includes(q) ||
          (cand?.ninu || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [
    db.admissionApplications,
    db.admissionProfiles,
    isStudentRole,
    studentLinkedProfile,
    activeScope,
    entityFilter,
    yearFilter,
    statusFilter,
    shiftFilter,
    searchQuery,
  ]);

  const scopeMetrics = useMemo(() => {
    const base = db.admissionApplications.filter((app) => {
      if (isStudentRole) {
        return studentLinkedProfile ? app.candidatId === studentLinkedProfile.id : false;
      }
      return activeScope === 'DREG' || app.entityId === activeScope;
    });
    return {
      total: base.length,
      enAttente: base.filter((a) => a.statut === 'EN_ATTENTE').length,
      valides: base.filter((a) => a.statut === 'VALIDE').length,
      admis: base.filter(
        (a) => a.resultat?.admis && (!isStudentRole || a.resultat.publie)
      ).length,
    };
  }, [db.admissionApplications, isStudentRole, studentLinkedProfile, activeScope]);

  const scopedRooms = useMemo(
    () =>
      db.admissionRooms.filter(
        (r) => activeScope === 'DREG' || r.entityId === activeScope
      ),
    [db.admissionRooms, activeScope]
  );

  const scopedAuditLogs = useMemo(
    () =>
      db.admissionAuditLogs.filter((l) => {
        if (activeScope !== 'DREG' && l.entityId !== 'DREG' && l.entityId !== activeScope) {
          return false;
        }
        if (auditActionFilter !== 'TOUTES' && l.action !== auditActionFilter) {
          return false;
        }
        return true;
      }),
    [db.admissionAuditLogs, activeScope, auditActionFilter]
  );

  const profilesById = useMemo(() => {
    const map: Record<string, AdmissionCandidateProfile> = {};
    db.admissionProfiles.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [db.admissionProfiles]);

  // ==================== ÉTAT FORMULAIRE NOUVELLE CANDIDATURE / PROFIL ====================
  const defaultEntityForNewApp: EntityCode = useMemo(() => {
    if (activeScope !== 'DREG' && db.entityConfigs[activeScope]) {
      return activeScope;
    }
    const firstOpen = Object.values(db.entityConfigs).find(
      (e) => e.inscriptionAdmissionOuverte !== false
    );
    return firstOpen?.id || Object.keys(db.entityConfigs)[0] || '';
  }, [activeScope, db.entityConfigs]);

  const [selectedCandidatId, setSelectedCandidatId] = useState<string>(
    () => studentLinkedProfile?.id || db.admissionProfiles[0]?.id || '__NEW__'
  );

  useEffect(() => {
    if (isStudentRole && studentLinkedProfile) {
      setSelectedCandidatId(studentLinkedProfile.id);
    }
  }, [isStudentRole, studentLinkedProfile]);

  const buildBlankProfile = (): AdmissionCandidateProfile => ({
    id: `CAND-${Date.now()}`,
    userId: isStudentRole ? currentUser.id : undefined,
    nom: isStudentRole ? currentUser.nomComplet.split(' ').slice(1).join(' ') || '' : '',
    prenom: isStudentRole ? currentUser.nomComplet.split(' ')[0] || '' : '',
    email: isStudentRole ? currentUser.email : '',
    sexe: 'FEMININ',
    nationalite: 'Haïtienne',
    telephone: isStudentRole ? currentUser.telephone || '' : '',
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
  });

  const [profileForm, setProfileForm] = useState<AdmissionCandidateProfile>(() => {
    const found = db.admissionProfiles.find((p) => p.id === selectedCandidatId);
    return found ? JSON.parse(JSON.stringify(found)) : buildBlankProfile();
  });
  const [activeIdField, setActiveIdField] = useState<'nif' | 'ninu' | null>(null);

  useEffect(() => {
    if (selectedCandidatId === '__NEW__') {
      setProfileForm(buildBlankProfile());
    } else {
      const found = db.admissionProfiles.find((p) => p.id === selectedCandidatId);
      if (found) setProfileForm(JSON.parse(JSON.stringify(found)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCandidatId]);

  // Ajout école / parcours / document dans profileForm
  const [newSchool, setNewSchool] = useState({
    nom: '',
    zone: 'Port-au-Prince',
    anneeObtention: '2025',
    certificatNom: '',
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

  // Formulaire candidature (entité -> options -> horaire -> SEQ / TILL)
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
    entityId: defaultEntityForNewApp,
    optionNom:
      getAdmissionOptionsForEntity(
        defaultEntityForNewApp,
        db.programs,
        db.entityConfigs[defaultEntityForNewApp]?.optionsAdmission
      )[0] || '',
    anneeAcademique: db.platformConfig.anneeAcademiqueActive || '2025-2026',
    horaire: 'AM',
    seq: '',
    till: '',
    dateDepot: new Date().toISOString().slice(0, 10),
    recuPaiementNom: '',
  }));

  useEffect(() => {
    const nextEntity =
      activeScope !== 'DREG' && db.entityConfigs[activeScope]
        ? activeScope
        : !appForm.entityId && defaultEntityForNewApp
          ? defaultEntityForNewApp
          : '';
    if (nextEntity) {
      const opts = getAdmissionOptionsForEntity(
        nextEntity,
        db.programs,
        db.entityConfigs[nextEntity]?.optionsAdmission
      );
      setAppForm((prev) => ({
        ...prev,
        entityId: nextEntity,
        optionNom: opts.includes(prev.optionNom) ? prev.optionNom : opts[0] || '',
      }));
    }
  }, [activeScope, defaultEntityForNewApp, appForm.entityId, db.entityConfigs, db.programs]);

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
  const allowedShiftsForEntity: AdmissionShift[] =
    selectedEntityCfg?.horairesAdmission?.length
      ? selectedEntityCfg.horairesAdmission
      : ['AM', 'PM'];

  const selectedCandidateTracks = useMemo(() => {
    const linkedStudentIds =
      selectedCandidatId === '__NEW__'
        ? []
        : db.admissionApplications
            .filter((a) => a.candidatId === selectedCandidatId && a.studentIdGP7)
            .map((a) => a.studentIdGP7!);
    return findCampaignAdmissionConflicts(db.students, {
      nif: profileForm.nif,
      ninu: profileForm.ninu,
      email: profileForm.email,
      linkedStudentIds,
      targetEntityId: appForm.entityId,
      targetCampaign: appForm.anneeAcademique,
    });
  }, [
    db.students,
    db.admissionApplications,
    selectedCandidatId,
    profileForm.nif,
    profileForm.ninu,
    profileForm.email,
    appForm.entityId,
    appForm.anneeAcademique,
  ]);

  const candidateAppliedEntityIds = useMemo(() => {
    const ids = new Set<EntityCode>();
    if (selectedCandidatId !== '__NEW__') {
      db.admissionApplications
        .filter(
          (a) =>
            a.candidatId === selectedCandidatId &&
            a.anneeAcademique === appForm.anneeAcademique
        )
        .forEach((a) => ids.add(a.entityId));
    }
    const targetCamp = normalizeCampaignYear(appForm.anneeAcademique);
    if (targetCamp) {
      selectedCandidateTracks.allTracks.forEach((trk) => {
        if (resolveStudentCampaign(trk) === targetCamp) {
          ids.add(trk.entityId);
        }
      });
    }
    return ids;
  }, [
    db.admissionApplications,
    selectedCandidatId,
    appForm.anneeAcademique,
    selectedCandidateTracks.allTracks,
  ]);

  const availableEntitiesForCandidate = useMemo(
    () =>
      Object.values(db.entityConfigs).filter(
        (cfg) => !candidateAppliedEntityIds.has(cfg.id)
      ),
    [db.entityConfigs, candidateAppliedEntityIds]
  );

  const [isSubmittingApp, setIsSubmittingApp] = useState(false);

  useEffect(() => {
    if (
      (activeScope === 'DREG' || isStudentRole) &&
      availableEntitiesForCandidate.length > 0 &&
      candidateAppliedEntityIds.has(appForm.entityId)
    ) {
      const nextEnt =
        availableEntitiesForCandidate.find(
          (e) => e.inscriptionAdmissionOuverte !== false
        )?.id || availableEntitiesForCandidate[0].id;
      const opts = getAdmissionOptionsForEntity(
        nextEnt,
        db.programs,
        db.entityConfigs[nextEnt]?.optionsAdmission
      );
      const shifts = db.entityConfigs[nextEnt]?.horairesAdmission || ['AM', 'PM'];
      setAppForm((prev) => ({
        ...prev,
        entityId: nextEnt,
        optionNom: opts[0] || '',
        horaire: shifts[0] || 'AM',
      }));
    }
  }, [
    activeScope,
    isStudentRole,
    availableEntitiesForCandidate,
    candidateAppliedEntityIds,
    appForm.entityId,
    db.programs,
    db.entityConfigs,
  ]);

  const candidateCurrentAppsCount = useMemo(
    () =>
      selectedCandidatId === '__NEW__'
        ? 0
        : db.admissionApplications.filter(
            (a) =>
              a.candidatId === selectedCandidatId &&
              a.anneeAcademique === appForm.anneeAcademique
          ).length,
    [db.admissionApplications, selectedCandidatId, appForm.anneeAcademique]
  );

  const candidateDrafts = useMemo(
    () =>
      selectedCandidatId === '__NEW__'
        ? []
        : db.admissionDrafts.filter((d) => d.candidatId === selectedCandidatId),
    [db.admissionDrafts, selectedCandidatId]
  );

  const profileCompleteness = useMemo(
    () => evaluateAdmissionProfileCompleteness(profileForm),
    [profileForm]
  );

  // Formulaire création salle concours
  const [roomEntity, setRoomEntity] = useState<EntityCode>(defaultEntityForNewApp);
  const [roomNom, setRoomNom] = useState('');
  const [roomCapacite, setRoomCapacite] = useState(40);
  const [roomHoraire, setRoomHoraire] = useState<AdmissionShift>('AM');

  useEffect(() => {
    if (activeScope !== 'DREG' && db.entityConfigs[activeScope]) {
      setRoomEntity(activeScope);
    } else if ((!roomEntity || !db.entityConfigs[roomEntity]) && defaultEntityForNewApp) {
      setRoomEntity(defaultEntityForNewApp);
    }
  }, [activeScope, db.entityConfigs, roomEntity, defaultEntityForNewApp]);

  // Handlers
  const handleSaveProfile = async () => {
    const res = await upsertAdmissionProfile(profileForm);
    if (res.ok && res.profile) {
      setSelectedCandidatId(res.profile.id);
    } else if (!res.ok) {
      pushToast({ titre: 'Erreur profil candidat', message: res.message, type: 'ERREUR' });
    }
  };

  const handleFileAttachDoc = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      pushToast({
        titre: 'Fichier trop volumineux',
        message: 'La pièce jointe ne doit pas dépasser 2 MB.',
        type: 'ALERTE',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const doc: AdmissionDocument = {
        id: `DOC-${Date.now()}`,
        typeDocument: newDocType,
        nomFichier: file.name,
        dateTeleversement: new Date().toISOString().slice(0, 10),
        dataUrl: typeof reader.result === 'string' ? reader.result : undefined,
      };
      setProfileForm((prev) => ({
        ...prev,
        documents: [doc, ...prev.documents],
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleAddQuickDoc = () => {
    const nomFichier =
      newDocName.trim() || `${newDocType}_${profileForm.nom || 'Candidat'}.pdf`;
    const doc: AdmissionDocument = {
      id: `DOC-${Date.now()}`,
      typeDocument: newDocType,
      nomFichier,
      dateTeleversement: new Date().toISOString().slice(0, 10),
    };
    setProfileForm((prev) => ({ ...prev, documents: [doc, ...prev.documents] }));
    setNewDocName('');
  };

  const handleSubmitApp = async (asDraft: boolean) => {
    if (isSubmittingApp) return;
    setIsSubmittingApp(true);
    try {
      let targetCandId = selectedCandidatId;
      if (targetCandId === '__NEW__') {
        const saved = await upsertAdmissionProfile(profileForm);
        if (!saved.ok || !saved.profile) {
          pushToast({
            titre: 'Profil requis',
            message: saved.message,
            type: 'ERREUR',
          });
          return;
        }
        targetCandId = saved.profile.id;
        setSelectedCandidatId(targetCandId);
      }

      if (asDraft) {
        const res = await saveAdmissionDraft({
          candidatId: targetCandId,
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
        candidatId: targetCandId,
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
        setSubmissionConfirmationApp({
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
      setTab('dossiers');
    } finally {
      setIsSubmittingApp(false);
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Numéro de dossier',
      'Candidat',
      'Entité',
      'Option',
      'Horaire',
      'Salle',
      'SEQ',
      'TILL',
      'Année académique',
      'Statut',
      'Moyenne Concours',
    ];
    const rows = scopedApplications.map((app) => {
      const cand = profilesById[app.candidatId];
      return [
        app.numeroDossier,
        cand ? `${cand.prenom} ${cand.nom}` : app.candidatId,
        app.entityId,
        app.optionNom,
        app.horaire,
        app.salleNom || 'Non affectée',
        app.seq,
        app.till,
        app.anneeAcademique,
        APP_STATUS_STYLES[app.statut].label,
        app.resultat ? `${app.resultat.moyenne.toFixed(2)}/100` : '',
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(';');
    });
    const csv = '\uFEFF' + [header.join(';'), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `admissions_ueh_${activeScope}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ titre: 'Export CSV généré', message: `${scopedApplications.length} dossier(s) exporté(s).`, type: 'SUCCES' });
  };

  const openResultEditor = (app: AdmissionApplication) => {
    const subjects = getAdmissionSubjectsForEntity(app.entityId);
    const existing = app.resultat?.epreuves;
    setResultScores(
      existing && existing.length > 0
        ? JSON.parse(JSON.stringify(existing))
        : subjects.map((mat, idx) => ({
            id: `EPR-${app.id}-${idx + 1}`,
            matiere: mat,
            note: 0,
            bareme: 100,
            coefficient: idx === 0 ? 2 : 1,
          }))
    );
    setResultPublished(Boolean(app.resultat?.publie));
    setResultEditorApp(app);
  };

  const resultScoreValidation = useMemo(() => {
    const rowIssues = resultScores.map((ep) => {
      const baremeInvalid = !Number.isFinite(ep.bareme) || ep.bareme <= 0;
      const noteNegative = !Number.isFinite(ep.note) || ep.note < 0;
      const noteExceedsBareme =
        !baremeInvalid && Number.isFinite(ep.note) && ep.note > ep.bareme;
      const coefInvalid = !Number.isFinite(ep.coefficient) || ep.coefficient <= 0;
      return {
        baremeInvalid,
        noteNegative,
        noteExceedsBareme,
        coefInvalid,
        hasError: baremeInvalid || noteNegative || noteExceedsBareme || coefInvalid,
      };
    });
    return {
      rowIssues,
      hasAnyError: rowIssues.some((r) => r.hasError),
      hasBaremeOverflow: rowIssues.some((r) => r.noteExceedsBareme),
    };
  }, [resultScores]);

  const liveWeightedPreview = useMemo(() => {
    if (!resultEditorApp || resultScores.length === 0) {
      return {
        moyenne: 0,
        admis: false,
        rang: undefined as number | undefined,
        totalClasses: 0,
        quota: resultEditorApp
          ? db.entityConfigs[resultEditorApp.entityId]?.quotaPlacesAdmission ?? 60
          : 60,
        barreAdmission: null as number | null,
        retenuParExAequo: false,
        motifNonAdmission: undefined as string | undefined,
      };
    }
    return previewCandidateScoreInCohort({
      applications: db.admissionApplications,
      entityConfigs: db.entityConfigs,
      targetApp: resultEditorApp,
      draftEpreuves: resultScores,
    });
  }, [db.admissionApplications, db.entityConfigs, resultEditorApp, resultScores]);

  const inspectedApp = useMemo(
    () => db.admissionApplications.find((a) => a.id === inspectAppId) || null,
    [db.admissionApplications, inspectAppId]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={meta.titre}
        description={meta.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {!isStudentRole && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Exporter CSV
              </button>
            )}
            {!isReadOnly && (
              <button
                type="button"
                onClick={() => setTab('nouvelle')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                {isStudentRole ? 'Nouvelle candidature' : 'Saisir une candidature'}
              </button>
            )}
          </div>
        }
      />

      {/* Indicateurs clés */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label={isStudentRole ? 'Mes candidatures (max 3)' : 'Dossiers de candidature'}
          value={isStudentRole ? `${scopeMetrics.total} / ${ADMISSION_MAX_CANDIDATURES}` : scopeMetrics.total}
          subtext={
            activeScope === 'DREG'
              ? 'Toutes entités UEH'
              : `Périmètre ${db.entityConfigs[activeScope]?.sigle || activeScope}`
          }
          icon={<FileText className="h-4 w-4" />}
        />
        <KpiCard
          label="En attente de validation"
          value={scopeMetrics.enAttente}
          subtext="Contrôle reçu SEQ/TILL & pièces"
          icon={<Clock className="h-4 w-4" />}
        />
        <KpiCard
          label="Dossiers validés concours"
          value={scopeMetrics.valides}
          subtext="Éligibles à l’affectation en salle"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
        <KpiCard
          label="Candidats admis (quota)"
          value={scopeMetrics.admis}
          subtext="Classés dans les places ouvertes"
          icon={<Award className="h-4 w-4" />}
        />
      </div>

      {/* Onglets */}
      <div className="flex overflow-x-auto border-b border-[#E3E8EF] dark:border-slate-800">
        <div className="flex min-w-max gap-1">
          {(
            [
              ['dossiers', isStudentRole ? 'Mes dossiers & reçus' : 'Dossiers & validation'],
              ...(!isReadOnly
                ? [['nouvelle', isStudentRole ? 'Mon profil & postuler' : 'Dossier candidat / Postuler'] as const]
                : []),
              ['resultats', isStudentRole ? 'Mes résultats concours' : 'Résultats du concours'],
              ['guide', 'Guide & pièces requises'],
              ...(!isStudentRole
                ? [['configuration', 'Salles, options & journal'] as const]
                : []),
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                tab === id
                  ? 'border-[#14307A] text-[#14307A] dark:border-blue-400 dark:text-blue-300'
                  : 'border-transparent text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* =================================================================== */}
      {/* ONGLET 1 : DOSSIERS & VALIDATION                                    */}
      {/* =================================================================== */}
      {tab === 'dossiers' && (
        <div className="space-y-4">
          {!isStudentRole && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E3E8EF] bg-white p-3.5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher par # dossier, nom, NIF, SEQ ou option…"
                  className="w-full rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs text-[#0F172A] focus:border-[#14307A] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              {activeScope === 'DREG' && (
                <select
                  aria-label="Filtrer par entité"
                  value={entityFilter}
                  onChange={(e) => setEntityFilter(e.target.value)}
                  className="rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="TOUTES">Toutes les entités</option>
                  {Object.values(db.entityConfigs).map((cfg) => (
                    <option key={cfg.id} value={cfg.id}>
                      {cfg.sigle}
                    </option>
                  ))}
                </select>
              )}

              <select
                aria-label="Filtrer par statut"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="TOUS">Tous les statuts</option>
                <option value="EN_ATTENTE">En attente</option>
                <option value="VALIDE">Validés</option>
                <option value="REJETE">Rejetés</option>
              </select>

              <select
                aria-label="Filtrer par année académique"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
                className="rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="TOUTES">Toutes les années</option>
                {availableAcademicYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrer par horaire"
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value as typeof shiftFilter)}
                className="rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="TOUS">Tous les horaires</option>
                <option value="AM">Matin (AM)</option>
                <option value="PM">Après-midi (PM)</option>
              </select>
            </div>
          )}

          {scopedApplications.length === 0 ? (
            <EmptyState
              icon={<ClipboardCheck className="h-6 w-6" />}
              title="Aucun dossier d’admission trouvé"
              description={
                isStudentRole
                  ? 'Vous pouvez compléter votre profil candidat et soumettre jusqu’à 3 candidatures dans l’onglet « Mon profil & postuler ».'
                  : 'Aucun dossier de candidature ne correspond aux filtres sélectionnés dans ce périmètre.'
              }
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F8FAFC] font-semibold text-[#475569] dark:bg-slate-900 dark:text-slate-300">
                    <tr>
                      <th className="px-4 py-3 whitespace-nowrap"># Dossier</th>
                      <th className="px-4 py-3 whitespace-nowrap">Candidat & Complétude</th>
                      <th className="px-4 py-3 whitespace-nowrap">Entité & Option</th>
                      <th className="px-4 py-3 whitespace-nowrap">Vacation & Salle</th>
                      <th className="px-4 py-3 whitespace-nowrap">Paiement (SEQ / TILL)</th>
                      <th className="px-4 py-3 whitespace-nowrap">Statut</th>
                      <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                    {scopedApplications.map((app) => {
                      const cand = profilesById[app.candidatId];
                      const comp = cand ? evaluateAdmissionProfileCompleteness(cand) : null;
                      const stCfg = APP_STATUS_STYLES[app.statut];
                      const canManageThis = isStaffManager && (activeScope === 'DREG' || activeScope === app.entityId);
                      const candLinkedStudentIds = db.admissionApplications
                        .filter((x) => x.candidatId === app.candidatId && x.studentIdGP7)
                        .map((x) => x.studentIdGP7!);
                      const candTracks = cand
                        ? findCampaignAdmissionConflicts(db.students, {
                            nif: cand.nif,
                            ninu: cand.ninu,
                            email: cand.email,
                            linkedStudentIds: candLinkedStudentIds,
                            excludeStudentId: app.studentIdGP7,
                            targetEntityId: app.entityId,
                            targetCampaign: app.anneeAcademique,
                          })
                        : null;
                      const hasBlockingActiveTrack =
                        !app.importeDansGP7 &&
                        Boolean(candTracks && candTracks.blockingTracks.length > 0);
                      const hasSameCampaignOtherTracks =
                        !app.importeDansGP7 &&
                        !hasBlockingActiveTrack &&
                        Boolean(
                          candTracks && candTracks.sameCampaignOtherEntityActiveTracks.length > 0
                        );

                      return (
                        <tr key={app.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                          <td className="font-mono-tabular px-4 py-3 font-bold text-[#14307A] dark:text-blue-400 whitespace-nowrap">
                            <div>#{app.numeroDossier}</div>
                            <div className="text-[10px] font-normal text-[#64748B] dark:text-slate-400">
                              Choix {app.rang + 1}/3 · {app.anneeAcademique}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#0F172A] dark:text-white">
                              {cand ? `${cand.prenom} ${cand.nom}` : app.candidatId}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#64748B] dark:text-slate-400">
                              <span>{cand?.departementGeographique || '—'}</span>
                              {comp && (
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                    comp.isComplete
                                      ? 'bg-emerald-50 text-[#0E9F6E] dark:bg-emerald-950/50 dark:text-emerald-300'
                                      : 'bg-amber-50 text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300'
                                  }`}
                                >
                                  Dossier {comp.percent}%
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#0F172A] dark:text-slate-100">
                              {db.entityConfigs[app.entityId]?.sigle || app.entityId}
                            </div>
                            <div className="text-[11px] text-[#475569] dark:text-slate-400">
                              {app.optionNom}
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-[#334155] dark:bg-slate-800 dark:text-slate-300">
                              {app.horaire}
                            </span>
                            <div className="mt-1 text-[11px] text-[#475569] dark:text-slate-400">
                              {app.salleNom || 'Salle non affectée'}
                            </div>
                          </td>
                          <td className="font-mono-tabular px-4 py-3 whitespace-nowrap">
                            <div className="font-medium text-[#0F172A] dark:text-slate-200">
                              SEQ {app.seq}
                            </div>
                            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                              TILL {app.till} · {app.dateDepot}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${stCfg.badgeClass}`}
                            >
                              {stCfg.label}
                            </span>
                            {app.importeDansGP7 && (
                              <div className="mt-1 text-[10px] font-semibold text-[#0E9F6E] dark:text-emerald-400">
                                Immatriculé GP7
                              </div>
                            )}
                            {hasBlockingActiveTrack && candTracks && (
                              <div
                                title={`Parcours actif bloquant : ${formatStudentTracksSummary(candTracks.blockingTracks)}`}
                                className="mt-1 inline-flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#C8102E] dark:bg-rose-950/50 dark:text-rose-300"
                              >
                                <Lock className="h-2.5 w-2.5 shrink-0" />
                                Parcours actif ({candTracks.blockingTracks.map((t) => t.entityId).join(', ')})
                              </div>
                            )}
                            {hasSameCampaignOtherTracks && candTracks && (
                              <div
                                title={`Multi-immatriculation autorisée (${app.anneeAcademique}) : déjà immatriculé à ${formatStudentTracksSummary(candTracks.sameCampaignOtherEntityActiveTracks)}`}
                                className="mt-1 inline-flex items-center gap-1 rounded bg-[#E8EEFB] px-1.5 py-0.5 text-[10px] font-semibold text-[#14307A] dark:bg-blue-950/50 dark:text-blue-300"
                              >
                                <Unlock className="h-2.5 w-2.5 shrink-0" />
                                Multi-entités ({candTracks.sameCampaignOtherEntityActiveTracks.map((t) => t.entityId).join(', ')})
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex flex-nowrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setInspectAppId(app.id)}
                                title="Consulter le dossier complet et pièces"
                                aria-label="Consulter le dossier complet et pièces"
                                className="rounded-lg border border-[#E3E8EF] bg-white p-1.5 text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setReceiptApp({ app, mode: 'RECU' })}
                                title="Reçu officiel d’inscription au concours"
                                aria-label="Reçu officiel d’inscription au concours"
                                className="rounded-lg border border-[#E3E8EF] bg-white p-1.5 text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
                              >
                                <Printer className="h-3.5 w-3.5" />
                              </button>

                              {canManageThis && app.statut !== 'VALIDE' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await validateOrRejectAdmission(app.id, 'VALIDE');
                                    if (!res.ok) {
                                      pushToast({
                                        titre: 'Validation impossible',
                                        message: res.message,
                                        type: 'ERREUR',
                                      });
                                    }
                                  }}
                                  title="Valider le dossier"
                                  aria-label="Valider le dossier"
                                  className="rounded-lg bg-[#0E9F6E] p-1.5 text-white hover:opacity-90"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </button>
                              )}

                              {canManageThis && app.statut !== 'REJETE' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRejectTargetApp(app);
                                    setRejectMotif(app.motifRejet || '');
                                  }}
                                  title="Rejeter le dossier"
                                  aria-label="Rejeter le dossier"
                                  className="rounded-lg border border-red-200 bg-red-50 p-1.5 text-[#C8102E] hover:bg-red-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                </button>
                              )}

                              {canManageThis && app.statut === 'VALIDE' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAssignSalleTarget(app);
                                    setSelectedSalleId(app.salleId || '');
                                  }}
                                  title="Affecter une salle de concours"
                                  aria-label="Affecter une salle de concours"
                                  className="rounded-lg border border-[#14307A]/25 bg-[#E8EEFB] p-1.5 text-[#14307A] hover:bg-[#dce6f9] dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                                >
                                  <Building2 className="h-3.5 w-3.5" />
                                </button>
                              )}

                              {canManageThis && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedCandidatId(app.candidatId);
                                    setProfileStep(0);
                                    setTab('nouvelle');
                                  }}
                                  title="Modifier le dossier candidat"
                                  aria-label="Modifier le dossier candidat"
                                  className="rounded-lg border border-[#E3E8EF] bg-white p-1.5 text-[#334155] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                              )}

                              {canManageThis &&
                                app.statut === 'VALIDE' &&
                                !app.importeDansGP7 && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const res = await immatriculateFromAdmission(app.id);
                                      if (res.ok && res.student) {
                                        setSelectedStudentIdForDrawer(res.student.id);
                                      } else if (!res.ok) {
                                        pushToast({
                                          titre: 'Immatriculation impossible',
                                          message: res.message,
                                          type: 'ERREUR',
                                        });
                                      }
                                    }}
                                    title="Immatriculer dans GP7"
                                    aria-label="Immatriculer dans GP7"
                                    className="rounded-lg bg-[#14307A] p-1.5 text-white hover:bg-[#0F2561] dark:bg-blue-600"
                                  >
                                    <UserPlus className="h-3.5 w-3.5" />
                                  </button>
                                )}

                              {canManageThis && !app.importeDansGP7 && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTargetApp(app)}
                                  title="Supprimer ce dossier de candidature"
                                  aria-label="Supprimer ce dossier de candidature"
                                  className="rounded-lg border border-red-200 bg-white p-1.5 text-[#C8102E] hover:bg-red-50 dark:border-rose-900/50 dark:bg-slate-800 dark:text-rose-400"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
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
      )}

      {/* =================================================================== */}
      {/* ONGLET 2 : PROFIL CANDIDAT, PIÈCES, BROUILLON & SOUMISSION (MAX 3)  */}
      {/* =================================================================== */}
      {tab === 'nouvelle' && !isReadOnly && (
        <div className="space-y-5">
          {/* Explorateur rapide des entités & programmes disponibles */}
          <div className="rounded-xl border border-[#E3E8EF] bg-white p-4 dark:border-slate-800 dark:bg-[#11192C]">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <div>
                <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  Entités &amp; programmes disponibles pour votre candidature
                </h2>
                <p className="text-xs text-[#64748B] dark:text-slate-400">
                  Sélectionnez une entité et cliquez sur le programme souhaité pour pré-remplir votre inscription au concours.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('guide')}
                className="text-xs font-semibold text-[#14307A] hover:underline dark:text-blue-400"
              >
                Consulter les 7 conseils pratiques
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {availableEntitiesForCandidate.map((cfg) => {
                const isOpen = cfg.inscriptionAdmissionOuverte !== false;
                const opts = getAdmissionOptionsForEntity(
                  cfg.id,
                  db.programs,
                  cfg.optionsAdmission
                );
                const shifts = cfg.horairesAdmission || ['AM', 'PM'];
                const isSelected = appForm.entityId === cfg.id;
                const lockedByScope = activeScope !== 'DREG' && !isStudentRole;
                return (
                  <div
                    key={cfg.id}
                    className={`flex flex-col justify-between rounded-xl border p-3 text-xs ${
                      isSelected
                        ? 'border-[#14307A] bg-[#EEF4FF] dark:border-blue-400 dark:bg-blue-950/30'
                        : 'border-[#E3E8EF] bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-900/50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-[#0F172A] dark:text-white">
                          {cfg.sigle}
                        </span>
                        <span
                          className={`text-[11px] font-bold ${
                            isOpen
                              ? 'text-[#0E9F6E] dark:text-emerald-400'
                              : 'text-[#C8102E] dark:text-rose-400'
                          }`}
                        >
                          {isOpen ? 'Ouverte' : 'Fermée'}
                        </span>
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-[11px] text-[#475569] dark:text-slate-300">
                        {cfg.nomComplet}
                      </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {opts.slice(0, 3).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          disabled={!isOpen || lockedByScope}
                          onClick={() =>
                            setAppForm((prev) => ({
                              ...prev,
                              entityId: cfg.id,
                              optionNom: opt,
                              horaire: shifts[0] || 'AM',
                            }))
                          }
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold transition-colors disabled:opacity-50 ${
                            isSelected && appForm.optionNom === opt
                              ? 'border-[#14307A] bg-[#14307A] text-white dark:border-blue-500 dark:bg-blue-600'
                              : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#14307A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Colonne gauche : Dossier Candidat (7 cols) */}
          <div className="space-y-5 xl:col-span-7">
            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] pb-4 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    1. Fiche signalétique & dossier candidat
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    État civil, département géographique, scolarité et pièces justificatives obligatoires.
                  </p>
                </div>

                {!isStudentRole && (
                  <select
                    aria-label="Sélectionner un candidat"
                    value={selectedCandidatId}
                    onChange={(e) => setSelectedCandidatId(e.target.value)}
                    className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="__NEW__">+ Nouveau profil candidat</option>
                    {db.admissionProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.prenom} {p.nom} ({p.ville || p.departementGeographique})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Jauge de complétude progression.py */}
              <div className="mt-4 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-[#0F172A] dark:text-slate-200">
                    Complétude du dossier candidat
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
                    Manquants :{' '}
                    {[
                      ...profileCompleteness.missingFields,
                      ...profileCompleteness.missingDocuments,
                    ].join(', ')}
                  </p>
                )}
              </div>

              {/* Stepper 4 étapes du dossier candidat */}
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
                const isMinorCandidate = ageYears < 18;

                return (
                  <>
                    {/* ÉTAPE 0 : IDENTITÉ & PIÈCES D'IDENTITÉ */}
                    {profileStep === 0 && (
                      <div className="mt-4 space-y-4">
                        <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              Prénom *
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
                              Nom *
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
                              Courriel
                            </label>
                            <input
                              type="email"
                              value={profileForm.email}
                              onChange={(e) =>
                                setProfileForm((p) => ({ ...p, email: e.target.value }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              Téléphone * (obligatoire dans le profil)
                            </label>
                            <HaitiPhoneInput
                              required
                              value={profileForm.telephone}
                              onChange={(fullPhone) =>
                                setProfileForm((p) => ({ ...p, telephone: fullPhone }))
                              }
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
                                setProfileForm((p) => ({ ...p, nationalite: e.target.value }))
                              }
                              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                          </div>
                          <ExclusiveNifCinFields
                            nif={profileForm.nif || ''}
                            ninu={profileForm.ninu || ''}
                            onChange={({ nif, ninu }) =>
                              setProfileForm((p) => ({ ...p, nif, ninu }))
                            }
                            onActiveFieldChange={setActiveIdField}
                          />
                          <div className="sm:col-span-2">
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              Parent / Responsable légal {isMinorCandidate ? '*' : '(requis si mineur < 18 ans)'}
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
                            {isMinorCandidate && (
                              <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#B45309] dark:text-amber-300">
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                                Candidat mineur ({ageYears} ans) : le nom et la pièce d&apos;identité du parent ou tuteur légal sont obligatoires.
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Pièces d'identité rapides (Acte de naissance, Photo, NIF, NINU) */}
                        <div className="space-y-2 border-t border-[#E3E8EF] pt-3.5 dark:border-slate-800">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-[#0F172A] dark:text-white">
                              Pièces d&apos;état civil &amp; identité ({profileForm.documents.filter((d) => ['NAISSANCE', 'PHOTO', 'NIF', 'NINU'].includes(d.typeDocument)).length})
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
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-semibold text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-blue-300"
                                >
                                  <Upload className="h-3 w-3" />
                                  {DOC_TYPE_LABELS[dt]}
                                  <input
                                    type="file"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    className="sr-only"
                                    onChange={(e) => {
                                      setNewDocType(dt);
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      if (file.size > 2 * 1024 * 1024) {
                                        pushToast({
                                          titre: 'Fichier trop volumineux',
                                          message: 'La pièce jointe ne doit pas dépasser 2 MB.',
                                          type: 'ALERTE',
                                        });
                                        return;
                                      }
                                      const reader = new FileReader();
                                      reader.onload = () => {
                                        const doc: AdmissionDocument = {
                                          id: `DOC-${Date.now()}`,
                                          typeDocument: dt,
                                          nomFichier: file.name,
                                          dateTeleversement: new Date().toISOString().slice(0, 10),
                                          dataUrl:
                                            typeof reader.result === 'string'
                                              ? reader.result
                                              : undefined,
                                        };
                                        setProfileForm((prev) => ({
                                          ...prev,
                                          documents: [doc, ...prev.documents],
                                        }));
                                      };
                                      reader.readAsDataURL(file);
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
                                  ['NAISSANCE', 'PHOTO', 'NIF', 'NINU'].includes(d.typeDocument)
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
                                        title="Aperçu"
                                        onClick={() =>
                                          setPreviewDoc({
                                            title: DOC_TYPE_LABELS[d.typeDocument],
                                            fileName: d.nomFichier,
                                            date: d.dateTeleversement,
                                            dataUrl: d.dataUrl,
                                          })
                                        }
                                        className="rounded p-1 text-[#14307A] hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40"
                                      >
                                        <Eye className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        title="Supprimer"
                                        onClick={() =>
                                          setProfileForm((p) => ({
                                            ...p,
                                            documents: p.documents.filter((x) => x.id !== d.id),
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

                    {/* ÉTAPE 1 : ADRESSE & COMMUNE */}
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
                              const firstVille = HAITI_DEPARTMENTS_COMMUNES[dept]?.[0] || '';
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
                              HAITI_DEPARTMENTS_COMMUNES[profileForm.departementGeographique] || [
                                'Port-au-Prince',
                              ]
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

                    {/* ÉTAPE 2 : SCOLARITÉ SECONDAIRE & BACC II */}
                    {profileStep === 2 && (
                      <div className="mt-4 space-y-4 text-xs">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                              Dernier établissement secondaire fréquenté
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
                              Année d&apos;obtention du Bacc II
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
                                className="text-[#C8102E] hover:underline"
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

                        {/* Téléversement rapide Diplôme / Bacc II */}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                          <div>
                            <div className="font-semibold text-[#0F172A] dark:text-white">
                              Diplôme / Attestation Bacc II (MENFP)
                            </div>
                            <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                              Pièce obligatoire pour la validation finale du dossier.
                            </div>
                          </div>
                          <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#E8EEFB] px-3 py-1.5 text-[11px] font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300">
                            <Upload className="h-3.5 w-3.5" />
                            Joindre Bacc II
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                if (file.size > 2 * 1024 * 1024) {
                                  pushToast({
                                    titre: 'Fichier trop volumineux',
                                    message: 'La pièce jointe ne doit pas dépasser 2 MB.',
                                    type: 'ALERTE',
                                  });
                                  return;
                                }
                                const reader = new FileReader();
                                reader.onload = () => {
                                  const doc: AdmissionDocument = {
                                    id: `DOC-${Date.now()}`,
                                    typeDocument: 'DIPLOME',
                                    nomFichier: file.name,
                                    dateTeleversement: new Date().toISOString().slice(0, 10),
                                    dataUrl:
                                      typeof reader.result === 'string'
                                        ? reader.result
                                        : undefined,
                                  };
                                  setProfileForm((prev) => ({
                                    ...prev,
                                    documents: [doc, ...prev.documents],
                                  }));
                                };
                                reader.readAsDataURL(file);
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    )}

                    {/* ÉTAPE 3 : ÉTUDES SUPÉRIEURES & GESTIONNAIRE COMPLET DES PIÈCES */}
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
                                className="text-[#C8102E] hover:underline"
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
                                setNewTrack((t) => ({ ...t, etablissement: e.target.value }))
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

                        {/* Gestionnaire complet des pièces justificatives */}
                        <div className="space-y-2.5 border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
                          <div className="font-bold text-[#0F172A] dark:text-white">
                            Toutes les pièces justificatives ({profileForm.documents.length})
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <select
                              value={newDocType}
                              onChange={(e) =>
                                setNewDocType(e.target.value as AdmissionDocumentType)
                              }
                              className="rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            >
                              {(Object.keys(DOC_TYPE_LABELS) as AdmissionDocumentType[]).map(
                                (dt) => (
                                  <option key={dt} value={dt}>
                                    {DOC_TYPE_LABELS[dt]}
                                  </option>
                                )
                              )}
                            </select>
                            <input
                              placeholder="Nom du justificatif ou fichier…"
                              value={newDocName}
                              onChange={(e) => setNewDocName(e.target.value)}
                              className="min-w-[160px] flex-1 rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={handleAddQuickDoc}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Ajouter
                            </button>
                            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#E8EEFB] px-2.5 py-1.5 text-xs font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300">
                              <Upload className="h-3.5 w-3.5" />
                              Téléverser fichier
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png"
                                className="sr-only"
                                onChange={handleFileAttachDoc}
                              />
                            </label>
                          </div>

                          {profileForm.documents.length > 0 && (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {profileForm.documents.map((d) => (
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
                                      title="Aperçu"
                                      onClick={() =>
                                        setPreviewDoc({
                                          title: DOC_TYPE_LABELS[d.typeDocument],
                                          fileName: d.nomFichier,
                                          date: d.dateTeleversement,
                                          dataUrl: d.dataUrl,
                                        })
                                      }
                                      className="rounded p-1 text-[#14307A] hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40"
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      title="Supprimer"
                                      onClick={() =>
                                        setProfileForm((p) => ({
                                          ...p,
                                          documents: p.documents.filter((x) => x.id !== d.id),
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
                  </>
                );
              })()}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E3E8EF] pt-4 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  {profileStep > 0 && (
                    <button
                      type="button"
                      onClick={() => setProfileStep((s) => Math.max(0, s - 1))}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      Précédent
                    </button>
                  )}
                  {profileStep < 3 && (
                    <button
                      type="button"
                      onClick={() => setProfileStep((s) => Math.min(3, s + 1))}
                      className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
                    >
                      Étape suivante
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600"
                >
                  <Save className="h-3.5 w-3.5" />
                  Enregistrer le profil candidat
                </button>
              </div>
            </div>
          </div>

          {/* Colonne droite : Soumission de candidature & Brouillons (5 cols) */}
          <div className="space-y-5 xl:col-span-5">
            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex items-center justify-between border-b border-[#E3E8EF] pb-3.5 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    2. Choix d&apos;entité et programme ({ADMISSION_MAX_CANDIDATURES} choix maximum)
                  </h2>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Candidatures actives pour ce candidat :{' '}
                    <strong>
                      {candidateCurrentAppsCount} / {ADMISSION_MAX_CANDIDATURES}
                    </strong>
                  </p>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                    candidateCurrentAppsCount >= ADMISSION_MAX_CANDIDATURES
                      ? 'bg-red-50 text-[#C8102E] dark:bg-rose-950/50 dark:text-rose-300'
                      : 'bg-[#E8EEFB] text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300'
                  }`}
                >
                  Rang {Math.min(candidateCurrentAppsCount + 1, ADMISSION_MAX_CANDIDATURES)}/3
                </span>
              </div>

              {candidateCurrentAppsCount >= ADMISSION_MAX_CANDIDATURES && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#C8102E] dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Le plafond réglementaire de {ADMISSION_MAX_CANDIDATURES} candidatures est atteint pour la campagne {appForm.anneeAcademique}.
                  </span>
                </div>
              )}

              {selectedCandidateTracks.blockingTracks.length > 0 ? (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-amber-300" />
                  <span>
                    <strong>Contrôle global d&apos;identité :</strong> parcours actif incompatible détecté ({formatStudentTracksSummary(selectedCandidateTracks.blockingTracks)}). Toute validation ou nouvelle immatriculation pour {appForm.anneeAcademique} reste bloquée tant que ces dossiers ne sont pas clôturés (Dossier fermé, Abandon ou Diplômé).
                  </span>
                </div>
              ) : (
                selectedCandidateTracks.sameCampaignOtherEntityActiveTracks.length > 0 && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-blue-200 bg-[#E8EEFB]/60 p-3 text-xs text-[#0F172A] dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
                    <Unlock className="mt-0.5 h-4 w-4 shrink-0 text-[#14307A] dark:text-blue-300" />
                    <span>
                      <strong>Multi-immatriculation autorisée ({appForm.anneeAcademique}) :</strong> ce candidat possède déjà un dossier actif dans {formatStudentTracksSummary(selectedCandidateTracks.sameCampaignOtherEntityActiveTracks)}, et peut s&apos;immatriculer dans d&apos;autres entités réussies de cette même campagne.
                    </span>
                  </div>
                )
              )}

              <div className="mt-4 space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                    Entité UEH ciblée *
                  </label>
                  <select
                    disabled={activeScope !== 'DREG' && !isStudentRole}
                    value={appForm.entityId}
                    onChange={(e) => {
                      const nextEnt = e.target.value as EntityCode;
                      const opts = getAdmissionOptionsForEntity(
                        nextEnt,
                        db.programs,
                        db.entityConfigs[nextEnt]?.optionsAdmission
                      );
                      const shifts = db.entityConfigs[nextEnt]?.horairesAdmission || ['AM', 'PM'];
                      setAppForm((prev) => ({
                        ...prev,
                        entityId: nextEnt,
                        optionNom: opts[0] || '',
                        horaire: shifts[0] || 'AM',
                      }));
                    }}
                    className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] disabled:opacity-75 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {availableEntitiesForCandidate.length === 0 ? (
                      <option value="">Aucune entité disponible pour ce candidat</option>
                    ) : (
                      availableEntitiesForCandidate.map((cfg) => (
                        <option
                          key={cfg.id}
                          value={cfg.id}
                          disabled={cfg.inscriptionAdmissionOuverte === false}
                        >
                          {cfg.sigle} — {cfg.nomComplet}{' '}
                          {cfg.inscriptionAdmissionOuverte === false ? '(Fermée)' : ''}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                    Option / Filière de concours *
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
                      placeholder="2025-2026"
                      className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-[#334155] dark:text-slate-300">
                      Horaire / Vacation *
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
                      {allowedShiftsForEntity.map((h) => (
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
                      Numéro SEQ (chiffres) *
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
                      Numéro TILL (chiffres) *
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
                      Reçu de paiement (bordereau)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        value={appForm.recuPaiementNom}
                        onChange={(e) =>
                          setAppForm((p) => ({ ...p, recuPaiementNom: e.target.value }))
                        }
                        placeholder="Bordereau_Sogebank.pdf"
                        className="min-w-0 flex-1 rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <label
                        title="Joindre le scan du reçu (PDF/JPG/PNG ≤ 2 MB)"
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#E8EEFB] px-2.5 py-2 text-xs font-semibold text-[#14307A] hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        <span>Scan</span>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            if (file.size > 2 * 1024 * 1024) {
                              pushToast({
                                titre: 'Fichier trop volumineux',
                                message: 'Le reçu de paiement ne doit pas dépasser 2 MB.',
                                type: 'ALERTE',
                              });
                              return;
                            }
                            const reader = new FileReader();
                            reader.onload = () => {
                              setAppForm((p) => ({
                                ...p,
                                recuPaiementNom: file.name,
                                recuPaiementDataUrl:
                                  typeof reader.result === 'string'
                                    ? reader.result
                                    : undefined,
                              }));
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                      {appForm.recuPaiementDataUrl && (
                        <button
                          type="button"
                          title="Aperçu du reçu joint"
                          onClick={() =>
                            setPreviewDoc({
                              title: 'Reçu de paiement bancaire',
                              fileName: appForm.recuPaiementNom || 'recu_paiement',
                              dataUrl: appForm.recuPaiementDataUrl,
                            })
                          }
                          className="rounded-lg border border-[#E3E8EF] p-2 text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:text-blue-300"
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
                    disabled={isSubmittingApp || availableEntitiesForCandidate.length === 0}
                    onClick={() => handleSubmitApp(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Enregistrer brouillon
                  </button>
                  <button
                    type="button"
                    disabled={
                      isSubmittingApp ||
                      availableEntitiesForCandidate.length === 0 ||
                      candidateAppliedEntityIds.has(appForm.entityId) ||
                      candidateCurrentAppsCount >= ADMISSION_MAX_CANDIDATURES ||
                      selectedEntityCfg?.inscriptionAdmissionOuverte === false
                    }
                    onClick={() => handleSubmitApp(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0E9F6E] px-4 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-45"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Soumettre le dossier
                  </button>
                </div>
              </div>
            </div>

            {/* Brouillons enregistrés */}
            {candidateDrafts.length > 0 && (
              <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
                <h3 className="font-display text-xs font-bold tracking-wider text-[#64748B] uppercase dark:text-slate-400">
                  Brouillons enregistrés ({candidateDrafts.length})
                </h3>
                <div className="mt-3 space-y-2.5">
                  {candidateDrafts.map((drf) => (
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
                              recuPaiementDataUrl: undefined,
                              draftId: drf.id,
                            })
                          }
                          className="rounded-lg bg-[#E8EEFB] px-2.5 py-1 text-[11px] font-semibold text-[#14307A] dark:bg-blue-950/60 dark:text-blue-300"
                        >
                          Reprendre
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteAdmissionDraft(drf.id);
                          }}
                          className="rounded-lg p-1 text-[#C8102E] hover:bg-red-50 dark:hover:bg-rose-950/40"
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
        </div>
      )}

      {/* =================================================================== */}
      {/* ONGLET 3 : RÉSULTATS DU CONCOURS                                    */}
      {/* =================================================================== */}
      {tab === 'resultats' && (() => {
        const cohortRanking = computeCohortAdmissionRanking({
          applications: db.admissionApplications,
          entityConfigs: db.entityConfigs,
          targetEntityId:
            !isStudentRole && activeScope !== 'DREG'
              ? activeScope
              : !isStudentRole && entityFilter !== 'TOUTES'
                ? entityFilter
                : undefined,
          targetCampaign: yearFilter !== 'TOUTES' ? yearFilter : undefined,
        });

        const rankedMap = new Map(cohortRanking.applications.map((a) => [a.id, a]));
        const scopedWithRanking = scopedApplications.map((a) => rankedMap.get(a.id) || a);

        const resultApps = scopedWithRanking.filter((a) =>
          isStudentRole ? Boolean(a.resultat?.publie) : a.statut === 'VALIDE' || Boolean(a.resultat)
        );
        const filteredResultApps = resultApps
          .filter((a) => {
            if (resultDecisionFilter === 'ADMIS') return Boolean(a.resultat?.admis);
            if (resultDecisionFilter === 'ECHOUE') return Boolean(a.resultat && !a.resultat.admis);
            if (resultDecisionFilter === 'ATTENTE') return !a.resultat;
            return true;
          })
          .sort((a, b) => {
            const ra = a.resultat?.rang ?? Number.MAX_SAFE_INTEGER;
            const rb = b.resultat?.rang ?? Number.MAX_SAFE_INTEGER;
            if (ra !== rb) return ra - rb;
            const ma = a.resultat?.moyenne ?? -1;
            const mb = b.resultat?.moyenne ?? -1;
            if (mb !== ma) return mb - ma;
            return a.numeroDossier.localeCompare(b.numeroDossier, 'fr');
          });

        const activeSummaries = Object.values(cohortRanking.summaries).filter((s) =>
          resultApps.some(
            (a) =>
              a.entityId === s.entityId &&
              (normalizeCampaignYear(a.anneeAcademique) || a.anneeAcademique) === s.campaign
          )
        );
        const effectiveViewMode = isStudentRole ? 'BULLETINS' : resultViewMode;
        const distinctEntities = Array.from(new Set(filteredResultApps.map((a) => a.entityId)));
        const singleEntityId =
          distinctEntities.length === 1
            ? distinctEntities[0]
            : activeScope !== 'DREG'
              ? activeScope
              : entityFilter !== 'TOUTES'
                ? entityFilter
                : undefined;
        const singleEntityCfg = singleEntityId ? db.entityConfigs[singleEntityId] : undefined;
        const distinctCampaigns = Array.from(
          new Set(filteredResultApps.map((a) => a.anneeAcademique).filter(Boolean))
        );
        const headerCampaignLabel =
          yearFilter !== 'TOUTES'
            ? yearFilter
            : distinctCampaigns.length === 1
              ? distinctCampaigns[0]
              : db.platformConfig.anneeAcademiqueActive || '2025-2026';

        const subjectMap = new Map<
          string,
          { key: string; label: string; defaultCoef: number }
        >();
        if (singleEntityId) {
          getAdmissionSubjectsForEntity(singleEntityId).forEach((sub, idx) => {
            const key = sub.trim().toLowerCase();
            if (!subjectMap.has(key)) {
              subjectMap.set(key, {
                key,
                label: sub,
                defaultCoef: idx === 0 ? 2 : 1,
              });
            }
          });
        }
        const observedCoefsByKey = new Map<string, Set<number>>();
        filteredResultApps.forEach((app) => {
          (app.resultat?.epreuves || []).forEach((ep) => {
            const label = ep.matiere.trim();
            const key = label.toLowerCase();
            const coef = Math.max(1, Number(ep.coefficient) || 1);
            if (!subjectMap.has(key)) {
              subjectMap.set(key, {
                key,
                label,
                defaultCoef: coef,
              });
            }
            if (!observedCoefsByKey.has(key)) {
              observedCoefsByKey.set(key, new Set<number>());
            }
            observedCoefsByKey.get(key)!.add(coef);
          });
        });
        const dynamicSubjectCols = Array.from(subjectMap.values()).map((col) => {
          const obs = observedCoefsByKey.get(col.key);
          const coefDisplay =
            obs && obs.size === 1
              ? `Coef. ${Array.from(obs)[0]}`
              : obs && obs.size > 1
                ? 'Coef. var.'
                : `Coef. ${col.defaultCoef}`;
          return { ...col, coefDisplay };
        });

        const singleEntityCutoff = singleEntityCfg
          ? singleEntityCfg.seuilMinimalAdmission && singleEntityCfg.seuilMinimalAdmission > 0
            ? singleEntityCfg.seuilMinimalAdmission
            : ADMISSION_PASS_THRESHOLD
          : ADMISSION_PASS_THRESHOLD;
        const singlePoolSummary =
          activeSummaries.length === 1 ? activeSummaries[0] : undefined;
        const headerCutoffLabel =
          singleEntityCfg?.seuilMinimalAdmission && singleEntityCfg.seuilMinimalAdmission > 0
            ? `Seuil : ${singleEntityCfg.seuilMinimalAdmission.toFixed(0)}/100`
            : singlePoolSummary && singlePoolSummary.barreAdmission !== null
              ? `Barre : ${singlePoolSummary.barreAdmission.toFixed(2)}/100`
              : `Seuil : ${singleEntityCutoff.toFixed(0)}/100`;

        return (
          <div className="space-y-4">
            {!isStudentRole && activeSummaries.length > 0 && (
              <div className="space-y-2.5">
                {activeSummaries.map((summary) => {
                  const entCfg = db.entityConfigs[summary.entityId];
                  const canManagePool =
                    !isReadOnly &&
                    isStaffManager &&
                    (activeScope === 'DREG' || activeScope === summary.entityId);
                  return (
                    <div
                      key={summary.poolKey}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-[#11192C]"
                    >
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                        <div>
                          <span className="font-display font-bold text-[#14307A] dark:text-blue-300">
                            {entCfg?.sigle || summary.entityId}
                          </span>
                          <span className="ml-1.5 font-mono-tabular text-[#64748B] dark:text-slate-400">
                            · {summary.campaign}
                            {summary.optionFilter ? ` · ${summary.optionFilter}` : ''}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-[11px]">
                          <span className="font-mono-tabular text-[#334155] dark:text-slate-300">
                            Quota : <strong className="text-[#0F172A] dark:text-white">{summary.quota}</strong> places
                          </span>
                          <span className="font-mono-tabular text-[#334155] dark:text-slate-300">
                            Classés : <strong className="text-[#0F172A] dark:text-white">{summary.totalClasses}</strong>
                          </span>
                          <span className="font-mono-tabular text-[#0E9F6E] dark:text-emerald-400">
                            Admis : <strong>{summary.totalAdmis}</strong>
                            {summary.exAequoRetenus > 0 && (
                              <span className="ml-1 text-[#14307A] dark:text-blue-300">
                                (+{summary.exAequoRetenus} ex æquo)
                              </span>
                            )}
                          </span>
                          <span className="font-mono-tabular text-[#14307A] dark:text-blue-300">
                            Barre dynamique :{' '}
                            <strong>
                              {summary.barreAdmission !== null
                                ? `${summary.barreAdmission.toFixed(2)}/100`
                                : '—'}
                            </strong>
                          </span>
                          {summary.seuilMinimal > 0 && (
                            <span className="font-mono-tabular text-[#64748B] dark:text-slate-400">
                              Min. moy. : {summary.seuilMinimal.toFixed(1)}/100
                            </span>
                          )}
                          {summary.notePlancherEpreuve > 0 && (
                            <span className="font-mono-tabular text-[#64748B] dark:text-slate-400">
                              Plancher épr. : {summary.notePlancherEpreuve.toFixed(1)}/100
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-1 text-[11px] font-bold ${
                            summary.isOfficial
                              ? 'bg-emerald-50 text-[#0E9F6E] dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-amber-50 text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300'
                          }`}
                        >
                          {summary.isOfficial ? 'Liste officielle publiée' : 'Classement provisoire'}
                        </span>
                        {canManagePool && summary.totalClasses > 0 && (
                          <button
                            type="button"
                            disabled={publishingPoolKey === summary.poolKey}
                            onClick={async () => {
                              setPublishingPoolKey(summary.poolKey);
                              try {
                                const res = await publishAdmissionRankingList(
                                  summary.entityId,
                                  summary.campaign,
                                  summary.optionFilter
                                );
                                if (!res.ok) {
                                  pushToast({
                                    titre: 'Publication impossible',
                                    message: res.message,
                                    type: 'ERREUR',
                                  });
                                }
                              } finally {
                                setPublishingPoolKey(null);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0F2561] disabled:opacity-50 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {summary.isOfficial
                              ? 'Actualiser la liste officielle'
                              : 'Arrêter & publier la liste officielle'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {(resultApps.length > 0 || searchQuery.trim() !== '' || entityFilter !== 'TOUTES' || yearFilter !== 'TOUTES') && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#11192C]">
                <div className="flex flex-wrap items-center gap-2 min-w-[240px] flex-1">
                  <div className="relative min-w-[220px] flex-1 max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Rechercher un dossier (# dossier, candidat, option)…"
                      className="w-full rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] py-1.5 pl-8 pr-3 text-xs text-[#0F172A] focus:border-[#14307A] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                  {!isStudentRole && activeScope === 'DREG' && (
                    <select
                      aria-label="Filtrer par entité"
                      value={entityFilter}
                      onChange={(e) => setEntityFilter(e.target.value)}
                      className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      <option value="TOUTES">Toutes entités</option>
                      {Object.values(db.entityConfigs).map((ent) => (
                        <option key={ent.id} value={ent.id}>
                          {ent.sigle}
                        </option>
                      ))}
                    </select>
                  )}
                  <select
                    aria-label="Filtrer par campagne"
                    value={yearFilter}
                    onChange={(e) => setYearFilter(e.target.value)}
                    className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-2.5 py-1.5 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="TOUTES">Toutes campagnes</option>
                    {availableAcademicYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                {!isStudentRole && (
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F1F5F9] p-1 dark:bg-slate-900">
                      {(
                        [
                          ['TOUS', `Tous (${resultApps.length})`],
                          ['ADMIS', `Admis (${resultApps.filter((a) => a.resultat?.admis).length})`],
                          ['ECHOUE', `Échoués (${resultApps.filter((a) => a.resultat && !a.resultat.admis).length})`],
                          ['ATTENTE', `Sans notes (${resultApps.filter((a) => !a.resultat).length})`],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setResultDecisionFilter(key)}
                          className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            resultDecisionFilter === key
                              ? 'bg-white text-[#0F172A] shadow-sm dark:bg-slate-800 dark:text-white'
                              : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <div
                      role="group"
                      aria-label="Mode d'affichage des résultats"
                      className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1 dark:bg-slate-900"
                    >
                      <button
                        type="button"
                        onClick={() => setResultViewMode('CLASSEMENT')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          effectiveViewMode === 'CLASSEMENT'
                            ? 'bg-white text-[#14307A] shadow-sm dark:bg-slate-800 dark:text-blue-300'
                            : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <ListOrdered className="h-3.5 w-3.5" />
                        Vue tableau
                      </button>
                      <button
                        type="button"
                        onClick={() => setResultViewMode('BULLETINS')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          effectiveViewMode === 'BULLETINS'
                            ? 'bg-white text-[#14307A] shadow-sm dark:bg-slate-800 dark:text-blue-300'
                            : 'text-[#475569] hover:text-[#0F172A] dark:text-slate-400 dark:hover:text-white'
                        }`}
                      >
                        <LayoutGrid className="h-3.5 w-3.5" />
                        Vue bulletins détaillés
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {filteredResultApps.length === 0 ? (
              <EmptyState
                icon={<Award className="h-6 w-6" />}
                title="Aucun bulletin de concours disponible"
                description={
                  isStudentRole
                    ? 'Votre bulletin de résultats apparaîtra ici dès sa publication officielle par le décanat de votre entité.'
                    : resultApps.length > 0
                      ? 'Aucun dossier ne correspond au filtre sélectionné.'
                      : 'Validez les dossiers candidats pour saisir et publier leurs notes par épreuve.'
                }
              />
            ) : effectiveViewMode === 'CLASSEMENT' ? (
              <div className="overflow-hidden rounded-xl border border-[#E3E8EF] bg-white dark:border-slate-800 dark:bg-[#11192C]">
                {/* En-tête institutionnel unique du palmarès */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] bg-[#F8FAFC]/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
                  <div className="flex items-center gap-3 min-w-0">
                    {db.platformConfig.logoPlateformeDataUrl ? (
                      <img
                        src={db.platformConfig.logoPlateformeDataUrl}
                        alt={db.platformConfig.nomInstitution}
                        className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-1"
                      />
                    ) : (
                      <OfficialSealSvg className="h-10 w-10 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-semibold uppercase tracking-wide text-[#64748B] dark:text-slate-400">
                        {db.platformConfig.nomInstitution} ·{' '}
                        {singleEntityCfg
                          ? `${singleEntityCfg.sigle} — ${singleEntityCfg.nomComplet}`
                          : 'Toutes entités UEH'}
                      </div>
                      <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                        Bulletin de résultats — Concours d&apos;admission
                      </h2>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#64748B] dark:text-slate-400">
                        <span>Campagne {headerCampaignLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular font-semibold text-[#0F172A] dark:text-slate-200">
                          {filteredResultApps.length} candidat(s)
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {headerCutoffLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                  {singleEntityCfg && (
                    <EntityLogoMark
                      sigle={singleEntityCfg.sigle}
                      nomComplet={singleEntityCfg.nomComplet}
                      logoDataUrl={singleEntityCfg.logoDataUrl}
                      accentColor={singleEntityCfg.couleurAccent}
                      className="h-10 w-10 shrink-0"
                    />
                  )}
                </div>

                {/* Palmarès compact : 1 ligne horizontale par candidat avec colonne candidat fixe à gauche */}
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead className="border-b border-[#E3E8EF] bg-[#F8FAFC] text-[#475569] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                      <tr>
                        <th className="w-[144px] min-w-[144px] max-w-[144px] bg-[#F8FAFC] px-3 py-2.5 font-semibold whitespace-nowrap md:sticky md:left-0 md:z-20 dark:bg-slate-900">
                          Rang / Dossier
                        </th>
                        <th className="sticky left-0 z-20 min-w-[180px] border-r border-[#E3E8EF] bg-[#F8FAFC] px-3 py-2.5 font-semibold whitespace-nowrap shadow-[4px_0_8px_-4px_rgba(15,23,42,0.08)] md:left-[144px] dark:border-slate-800 dark:bg-slate-900">
                          Candidat &amp; NIF/CIN
                        </th>
                        <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                          Option &amp; Vacation / Salle
                        </th>
                        {dynamicSubjectCols.map((sub) => (
                          <th
                            key={sub.key}
                            className="min-w-[116px] px-3 py-2 text-right font-semibold"
                            title={`${sub.label} (${sub.coefDisplay})`}
                          >
                            <div className="line-clamp-2 max-w-[150px] ml-auto leading-tight">
                              {sub.label}
                            </div>
                            <div className="mt-0.5 text-[10px] font-normal text-[#64748B] dark:text-slate-400">
                              {sub.coefDisplay} · /100
                            </div>
                          </th>
                        ))}
                        <th className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                          <div>Total pondéré</div>
                        </th>
                        <th className="px-3 py-2 text-right font-semibold whitespace-nowrap">
                          <div>Moyenne générale</div>
                          <div className="mt-0.5 text-[10px] font-normal text-[#64748B] dark:text-slate-400">
                            {headerCutoffLabel}
                          </div>
                        </th>
                        <th className="px-3 py-2.5 text-center font-semibold whitespace-nowrap">
                          Décision
                        </th>
                        <th className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E3E8EF] dark:divide-slate-800">
                      {filteredResultApps.map((app) => {
                        const cand = profilesById[app.candidatId];
                        const res = app.resultat;
                        const canEditResult =
                          !isReadOnly &&
                          isStaffManager &&
                          (activeScope === 'DREG' || activeScope === app.entityId);
                        const entCfg = db.entityConfigs[app.entityId];
                        const effectiveCutoff =
                          res?.barreAdmission !== undefined
                            ? res.barreAdmission
                            : entCfg?.seuilMinimalAdmission && entCfg.seuilMinimalAdmission > 0
                              ? entCfg.seuilMinimalAdmission
                              : ADMISSION_PASS_THRESHOLD;
                        const cutoffKind = res?.barreAdmission !== undefined ? 'Barre' : 'Seuil';

                        const epreuves = res?.epreuves || [];
                        const epreuveByKey = new Map<
                          string,
                          {
                            matiere: string;
                            note: number;
                            bareme: number;
                            coef: number;
                            equiv100: number;
                            weightedObtained: number;
                            weightedMax: number;
                          }
                        >();
                        let totalObtained = 0;
                        let totalPossible = 0;
                        let totalCoef = 0;
                        epreuves.forEach((ep) => {
                          const bareme = Number(ep.bareme) > 0 ? Number(ep.bareme) : 100;
                          const note = Number(ep.note) || 0;
                          const coef = Math.max(1, Number(ep.coefficient) || 1);
                          const equiv100 = (note / bareme) * 100;
                          const weightedObtained = equiv100 * coef;
                          const weightedMax = 100 * coef;
                          totalObtained += weightedObtained;
                          totalPossible += weightedMax;
                          totalCoef += coef;
                          epreuveByKey.set(ep.matiere.trim().toLowerCase(), {
                            matiere: ep.matiere,
                            note,
                            bareme,
                            coef,
                            equiv100,
                            weightedObtained,
                            weightedMax,
                          });
                        });

                        const rowBgClass = res?.retenuParExAequo
                          ? 'bg-[#F4F8FF] hover:bg-[#EBF2FF] dark:bg-[#152038] dark:hover:bg-[#1B2947]'
                          : 'bg-white hover:bg-[#F8FAFC] dark:bg-[#11192C] dark:hover:bg-slate-900/60';
                        const stickyBgClass = res?.retenuParExAequo
                          ? 'bg-[#F4F8FF] group-hover:bg-[#EBF2FF] dark:bg-[#152038] dark:group-hover:bg-[#1B2947]'
                          : 'bg-white group-hover:bg-[#F8FAFC] dark:bg-[#11192C] dark:group-hover:bg-slate-900';

                        return (
                          <tr
                            key={app.id}
                            className={`group transition-colors ${rowBgClass}`}
                          >
                            {/* Rang / Dossier */}
                            <td
                              className={`w-[144px] min-w-[144px] max-w-[144px] overflow-hidden px-3 py-2 align-middle whitespace-nowrap md:sticky md:left-0 md:z-10 ${stickyBgClass}`}
                            >
                              <div className="flex items-center gap-1.5 font-mono-tabular">
                                {res?.rang ? (
                                  <span className="inline-flex items-baseline rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-bold text-[#0F172A] dark:bg-slate-800 dark:text-white">
                                    {res.rang}
                                    <sup className="text-[9px] font-semibold text-[#64748B]">
                                      {res.rang === 1 ? 'er' : 'e'}
                                    </sup>
                                    <span className="ml-0.5 text-[10px] font-normal text-[#64748B]">
                                      /{res.totalClasses || '—'}
                                    </span>
                                  </span>
                                ) : (
                                  <span className="text-[11px] text-[#94A3B8]">—</span>
                                )}
                                <span className="font-bold text-[#14307A] dark:text-blue-300">
                                  #{app.numeroDossier}
                                </span>
                              </div>
                              <div className="mt-0.5 truncate text-[10px] leading-tight">
                                {res ? (
                                  res.publie ? (
                                    <span className="font-medium text-[#0E9F6E] dark:text-emerald-400">
                                      Publié le {res.datePublication || app.dateInscription}
                                    </span>
                                  ) : (
                                    <span className="text-[#B45309] dark:text-amber-300">
                                      Brouillon interne
                                    </span>
                                  )
                                ) : (
                                  <span className="text-[#94A3B8]">En attente</span>
                                )}
                              </div>
                            </td>

                            {/* Candidat & NIF/CIN (fixe à gauche sur défilement horizontal) */}
                            <td
                              className={`sticky left-0 z-10 min-w-[180px] border-r border-[#E3E8EF] px-3 py-2 align-middle whitespace-nowrap shadow-[4px_0_8px_-4px_rgba(15,23,42,0.08)] md:left-[144px] dark:border-slate-800 ${stickyBgClass}`}
                            >
                              <div className="font-semibold text-[#0F172A] dark:text-white">
                                {cand ? `${cand.prenom} ${cand.nom}` : app.candidatId}
                              </div>
                              <div className="font-mono-tabular text-[10px] text-[#64748B] dark:text-slate-400">
                                {cand?.nif || cand?.ninu || '—'}
                              </div>
                            </td>

                            {/* Option & Vacation / Salle */}
                            <td className="px-3 py-2 align-middle whitespace-nowrap">
                              <div className="font-medium text-[#0F172A] dark:text-slate-200">
                                {distinctEntities.length > 1 ? `${app.entityId} · ` : ''}
                                {app.optionNom}
                              </div>
                              <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                                {app.horaire} · {app.salleNom || 'Salle non affectée'}
                              </div>
                            </td>

                            {/* Épreuves / Matières (colonnes dynamiques) */}
                            {dynamicSubjectCols.map((sub) => {
                              const entry = epreuveByKey.get(sub.key);
                              if (!entry) {
                                return (
                                  <td
                                    key={sub.key}
                                    className="px-3 py-2 text-right align-middle font-mono-tabular text-[#94A3B8] whitespace-nowrap"
                                  >
                                    —
                                  </td>
                                );
                              }
                              return (
                                <td
                                  key={sub.key}
                                  title={`${entry.matiere} : ${entry.note}/${entry.bareme} (${entry.equiv100.toFixed(2)}/100) · Pondéré : ${entry.weightedObtained.toFixed(1)} / ${entry.weightedMax} (Coef. ${entry.coef})`}
                                  className="px-3 py-2 text-right align-middle font-mono-tabular whitespace-nowrap"
                                >
                                  <div className="font-semibold text-[#0F172A] dark:text-slate-100">
                                    {entry.equiv100.toFixed(1)}
                                    <span className="text-[10px] font-normal text-[#64748B]">
                                      /100
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                                    {entry.weightedObtained.toFixed(1)}/{entry.weightedMax} pts
                                  </div>
                                </td>
                              );
                            })}

                            {/* Total pondéré */}
                            <td className="px-3 py-2 text-right align-middle font-mono-tabular whitespace-nowrap">
                              {res && epreuves.length > 0 ? (
                                <>
                                  <div className="font-semibold text-[#14307A] dark:text-blue-300">
                                    {totalObtained.toFixed(1)} / {totalPossible}
                                  </div>
                                  <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                                    Σ Coef. {totalCoef}
                                  </div>
                                </>
                              ) : (
                                <span className="text-[#94A3B8]">—</span>
                              )}
                            </td>

                            {/* Moyenne générale */}
                            <td className="px-3 py-2 text-right align-middle font-mono-tabular whitespace-nowrap">
                              {res ? (
                                <>
                                  <div
                                    className={`text-xs font-extrabold ${
                                      res.admis
                                        ? 'text-[#0E9F6E] dark:text-emerald-400'
                                        : 'text-[#C8102E] dark:text-rose-400'
                                    }`}
                                  >
                                    {res.moyenne.toFixed(2)} / 100
                                  </div>
                                  <div className="text-[10px] text-[#64748B] dark:text-slate-400">
                                    {cutoffKind} : {effectiveCutoff.toFixed(2)}/100
                                  </div>
                                </>
                              ) : (
                                <span className="font-normal text-[#94A3B8]">En attente</span>
                              )}
                            </td>

                            {/* Décision */}
                            <td
                              className="px-3 py-2 text-center align-middle whitespace-nowrap"
                              title={!res?.admis && res?.motifNonAdmission ? res.motifNonAdmission : undefined}
                            >
                              {res ? (
                                <div className="inline-flex flex-col items-center gap-0.5">
                                  <div className="inline-flex items-center gap-1">
                                    <span
                                      className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                        res.admis
                                          ? 'bg-emerald-50 text-[#0E9F6E] dark:bg-emerald-950/50 dark:text-emerald-300'
                                          : 'bg-red-50 text-[#C8102E] dark:bg-rose-950/50 dark:text-rose-300'
                                      }`}
                                    >
                                      {res.admis ? 'ADMIS(E)' : 'ÉCHOUÉ(E)'}
                                    </span>
                                    {res.admis && res.retenuParExAequo && (
                                      <span className="inline-block rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#14307A] dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300">
                                        Ex æquo
                                      </span>
                                    )}
                                  </div>
                                  {!res.admis && res.motifNonAdmission && (
                                    <span className="max-w-[165px] truncate text-[10px] text-[#64748B] dark:text-slate-400">
                                      {res.motifNonAdmission}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-[#64748B] dark:bg-slate-800 dark:text-slate-400">
                                  Sans notes
                                </span>
                              )}
                            </td>

                            {/* Actions */}
                            <td className="px-3 py-2 text-right align-middle whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {res && (
                                  <button
                                    type="button"
                                    onClick={() => setReceiptApp({ app, mode: 'RESULTAT' })}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
                                  >
                                    <Printer className="h-3 w-3" />
                                    Bulletin A4 / PDF
                                  </button>
                                )}
                                {canEditResult && (
                                  <button
                                    type="button"
                                    onClick={() => openResultEditor(app)}
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#14307A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600 dark:hover:bg-blue-500"
                                  >
                                    <Sliders className="h-3 w-3" />
                                    {res ? 'Modifier les notes' : 'Saisir les notes'}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {filteredResultApps.map((app) => {
                  const cand = profilesById[app.candidatId];
                  const canEditResult =
                    !isReadOnly &&
                    isStaffManager &&
                    (activeScope === 'DREG' || activeScope === app.entityId);
                  const appLinkedIds = db.admissionApplications
                    .filter((x) => x.candidatId === app.candidatId && x.studentIdGP7)
                    .map((x) => x.studentIdGP7!);
                  const carryoverSubjects = cand
                    ? findEligiblePreparatoryCarryoverGrades({
                        students: db.students,
                        grades: db.grades,
                        courses: db.courses,
                        programs: db.programs,
                        identity: {
                          nif: cand.nif,
                          ninu: cand.ninu,
                          email: cand.email,
                          linkedStudentIds: appLinkedIds,
                          excludeStudentId: app.studentIdGP7,
                          entityId: app.entityId,
                          targetCampaign: app.anneeAcademique,
                          seuilSucces: db.entityConfigs[app.entityId]?.seuilSucces,
                        },
                      }).map((item) => ({
                        code: item.course.code,
                        titre: item.course.titre,
                        moyenne: item.sourceGrade.moyenneCours,
                        sourceCode: item.sourceStudent.codeEtudiant,
                      }))
                    : [];

                  return (
                    <AdmissionResultBulletin
                      key={app.id}
                      application={app}
                      candidateName={
                        cand ? `${cand.prenom} ${cand.nom}` : app.candidatId
                      }
                      candidateProfile={cand}
                      entityConfig={db.entityConfigs[app.entityId]}
                      platformConfig={db.platformConfig}
                      variant="screen"
                      canEditResult={canEditResult}
                      onPrintA4={() => setReceiptApp({ app, mode: 'RESULTAT' })}
                      onEditScores={() => openResultEditor(app)}
                      carryoverSubjects={carryoverSubjects}
                    />
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* =================================================================== */}
      {/* ONGLET GUIDE : PIÈCES REQUISES & PROCÉDURE OFFICIELLE               */}
      {/* =================================================================== */}
      {tab === 'guide' && (
        <div className="space-y-6">
          {/* 6 étapes + 7 conseils pratiques */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  Les 6 étapes pour candidater à l&apos;UEH
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                  Parcours complet depuis la confirmation de votre courriel jusqu&apos;à la publication des résultats.
                </p>
              </div>
              <ol className="space-y-2.5 text-xs">
                {[
                  {
                    num: '1',
                    titre: 'Créez votre compte et confirmez votre e-mail',
                    detail:
                      'Utilisez une adresse e-mail valide et un mot de passe sécurisé, puis cliquez sur le lien de vérification envoyé automatiquement.',
                  },
                  {
                    num: '2',
                    titre: 'Complétez votre profil',
                    detail:
                      'Renseignez vos informations personnelles, votre département/commune et votre scolarité secondaire et universitaire.',
                  },
                  {
                    num: '3',
                    titre: 'Téléchargez vos documents',
                    detail:
                      'Importez acte de naissance, photo d’identité, diplôme Bacc II et NIF/NINU (PDF, JPG ou PNG, max 2 MB).',
                  },
                  {
                    num: '4',
                    titre: 'Choisissez votre entité et programme',
                    detail:
                      'Consultez les entités ouvertes, sélectionnez la filière souhaitée et votre vacation (AM/PM) avec les références SEQ/TILL.',
                  },
                  {
                    num: '5',
                    titre: 'Soumettez votre candidature',
                    detail:
                      'Vérifiez toutes vos saisies puis envoyez votre dossier. Un e-mail avec votre numéro de dossier officiel vous est transmis.',
                  },
                  {
                    num: '6',
                    titre: 'Suivez votre candidature',
                    detail:
                      'Connectez-vous régulièrement pour vérifier la validation, connaître votre salle d’examen et consulter vos résultats.',
                  },
                ].map((st) => (
                  <li
                    key={st.num}
                    className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50"
                  >
                    <div className="font-bold text-[#14307A] dark:text-blue-300">
                      {st.num}. {st.titre}
                    </div>
                    <p className="mt-1 leading-relaxed text-[#475569] dark:text-slate-300">
                      {st.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-6 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  Conseils pratiques pour votre inscription (1 à 7)
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                  Bonnes pratiques pour éviter les erreurs de saisie et sécuriser votre dossier.
                </p>
              </div>
              <ol className="space-y-2.5 text-xs">
                {[
                  {
                    num: '1',
                    titre: 'Lire attentivement les instructions',
                    detail:
                      'Prenez le temps de lire toutes les consignes avant de commencer votre inscription afin d’éviter toute erreur ultérieure.',
                  },
                  {
                    num: '2',
                    titre: 'Utiliser une adresse e-mail valide',
                    detail:
                      'Utilisez une adresse active consultée régulièrement pour recevoir confirmations, mises à jour et résultats.',
                  },
                  {
                    num: '3',
                    titre: 'Préparer les documents nécessaires',
                    detail:
                      'Rassemblez à l’avance tous les justificatifs requis afin d’éviter tout retard dans la soumission.',
                  },
                  {
                    num: '4',
                    titre: 'Respecter les délais',
                    detail:
                      'Notez la date limite d’inscription et soumettez bien avant l’échéance pour éviter les oublis de dernière minute.',
                  },
                  {
                    num: '5',
                    titre: 'Vérifier les informations',
                    detail:
                      'Relisez toutes les informations saisies avant la soumission finale pour garantir leur exactitude complète.',
                  },
                  {
                    num: '6',
                    titre: 'Imprimer et conserver la fiche',
                    detail:
                      'Après votre soumission, imprimez et conservez votre fiche de préinscription mentionnant votre numéro de dossier.',
                  },
                  {
                    num: '7',
                    titre: 'Rester attentif aux communications',
                    detail:
                      'Surveillez régulièrement votre boîte de réception et votre dossier de courriers indésirables (spams).',
                  },
                ].map((c) => (
                  <li
                    key={c.num}
                    className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50"
                  >
                    <div className="font-bold text-[#0F172A] dark:text-white">
                      {c.num}. {c.titre}
                    </div>
                    <p className="mt-1 leading-relaxed text-[#475569] dark:text-slate-300">
                      {c.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="border-b border-[#E3E8EF] pb-3 dark:border-slate-800">
                <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  Pièces obligatoires pour le concours d&apos;admission UEH
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                  Préparez des numérisations lisibles (300 DPI, PDF/JPG/PNG, max 2 MB par document) avant le dépôt physique des originaux.
                </p>
              </div>
              <ul className="space-y-3 text-xs">
                {[
                  {
                    titre: "Pièce d'identité nationale (NIF et/ou NINU)",
                    detail:
                      "Carte d'identification nationale (CIN/NINU) ou Matricule fiscal (NIF à 10 chiffres). Pour les candidats mineurs (< 18 ans), la pièce d'identité du parent ou tuteur légal est requise.",
                  },
                  {
                    titre: 'Extrait ou Acte de naissance original',
                    detail:
                      'Document délivré par les Archives Nationales d’Haïti ou officier d’état civil, lisible et sans rature.',
                  },
                  {
                    titre: "Deux (2) photos d'identité récentes (35×45 mm)",
                    detail:
                      'Prises de face sur fond blanc uniforme, sans couvre-chef ni lunettes fumées.',
                  },
                  {
                    titre: 'Diplôme ou Attestation officielle du Bacc II (MENFP)',
                    detail:
                      'Certificat de fin d’études secondaires (Rhéto/Philo ou NS4) accompagné, le cas échéant, des relevés universitaires antérieurs.',
                  },
                  {
                    titre: 'Bordereau de paiement bancaire (SEQ & TILL)',
                    detail:
                      'Reçu original de la Sogebank ou BNC attestant le règlement des frais d’inscription avec numéros SEQ et TILL exacts.',
                  },
                ].map((item) => (
                  <li
                    key={item.titre}
                    className="flex items-start gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-900/50"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0E9F6E]" />
                    <div>
                      <div className="font-bold text-[#0F172A] dark:text-white">
                        {item.titre}
                      </div>
                      <p className="mt-0.5 leading-relaxed text-[#475569] dark:text-slate-300">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
                <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                  Circuit de validation en 2 étapes
                </h3>
                <ol className="mt-3 space-y-3 text-xs">
                  <li className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
                    <div className="font-bold text-[#14307A] dark:text-blue-300">
                      Étape 1 — Soumission numérique dans GP7 Web
                    </div>
                    <p className="mt-1 text-[#475569] dark:text-slate-300">
                      Complétez les 4 volets du profil candidat, téléversez vos pièces justificatives et enregistrez votre choix d’entité/option (max {ADMISSION_MAX_CANDIDATURES} candidatures) avec SEQ/TILL.
                    </p>
                  </li>
                  <li className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
                    <div className="font-bold text-[#0E9F6E]">
                      Étape 2 — Contrôle physique &amp; affectation de salle
                    </div>
                    <p className="mt-1 text-[#475569] dark:text-slate-300">
                      Présentez les originaux au Secrétariat de l’entité avec votre fiche imprimée. Après validation administrative, votre salle d’examen AM/PM est attribuée et vos résultats seront publiés ici même.
                    </p>
                  </li>
                </ol>

                <div className="mt-5 flex flex-wrap gap-2">
                  {!isReadOnly && (
                    <button
                      type="button"
                      onClick={() => {
                        setTab('nouvelle');
                        setProfileStep(0);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600"
                    >
                      <FilePlus2 className="h-3.5 w-3.5" />
                      Compléter mon profil &amp; pièces
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setTab('dossiers')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Consulter mes dossiers
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* ONGLET 4 : SALLES, OPTIONS, OUVERTURE & JOURNAL D'AUDIT             */}
      {/* =================================================================== */}
      {tab === 'configuration' && !isStudentRole && (
        <div className="space-y-6">
          {/* Ouverture concours, Horaires & Options par entité */}
          <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 dark:border-slate-800 dark:bg-[#11192C]">
            <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              Ouverture des admissions, vacations &amp; options de concours par entité
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
              Activez ou suspendez le dépôt des candidatures, définissez les horaires AM / PM et ajustez les filières ouvertes au concours.
            </p>
            {(() => {
              const configEntities = Object.values(db.entityConfigs).filter(
                (cfg) => activeScope === 'DREG' || cfg.id === activeScope
              );
              if (configEntities.length === 0) {
                return (
                  <div className="mt-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center text-xs text-[#64748B] dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
                    Aucune entité universitaire enregistrée dans la base de données pour le moment.
                  </div>
                );
              }
              return (
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {configEntities.map((cfg) => {
                  const isOpen = cfg.inscriptionAdmissionOuverte !== false;
                  const shifts = cfg.horairesAdmission || ['AM', 'PM'];
                  const currentOpts = getAdmissionOptionsForEntity(
                    cfg.id,
                    db.programs,
                    cfg.optionsAdmission
                  );
                  const draftNewOpt = newOptionByEntity[cfg.id] || '';
                  return (
                    <div
                      key={cfg.id}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-900/50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-display text-xs font-bold text-[#0F172A] dark:text-white">
                            {cfg.sigle} — {cfg.nomComplet}
                          </div>
                          <div className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400">
                            Vacations actives : <strong>{shifts.join(' / ')}</strong>
                          </div>
                        </div>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            isOpen
                              ? 'bg-emerald-50 text-[#0E9F6E] dark:bg-emerald-950/50 dark:text-emerald-300'
                              : 'bg-red-50 text-[#C8102E] dark:bg-rose-950/50 dark:text-rose-300'
                          }`}
                        >
                          {isOpen ? 'Ouvertes' : 'Fermées'}
                        </span>
                      </div>

                      {/* Options / filières de concours de l'entité */}
                      <div className="space-y-2 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
                        <div className="text-[11px] font-semibold text-[#475569] dark:text-slate-300">
                          Options de concours ({currentOpts.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {currentOpts.map((opt) => (
                            <span
                              key={opt}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E3E8EF] bg-white px-2 py-0.5 text-[11px] font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              <span>{opt}</span>
                              {!isReadOnly && currentOpts.length > 1 && (
                                <button
                                  type="button"
                                  title={`Retirer ${opt}`}
                                  onClick={async () => {
                                    const nextOpts = currentOpts.filter((x) => x !== opt);
                                    const res = await updateEntityAdmissionOptions(
                                      cfg.id,
                                      nextOpts
                                    );
                                    if (!res.ok) {
                                      pushToast({
                                        titre: 'Mise à jour refusée',
                                        message: res.message,
                                        type: 'ERREUR',
                                      });
                                    }
                                  }}
                                  className="ml-0.5 text-[#C8102E] hover:opacity-80"
                                >
                                  ×
                                </button>
                              )}
                            </span>
                          ))}
                        </div>
                        {!isReadOnly && (
                          <div className="flex gap-1.5">
                            <input
                              value={draftNewOpt}
                              onChange={(e) =>
                                setNewOptionByEntity((prev) => ({
                                  ...prev,
                                  [cfg.id]: e.target.value,
                                }))
                              }
                              placeholder="Nouvelle option de concours…"
                              className="min-w-0 flex-1 rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1 text-[11px] text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                const trimmed = draftNewOpt.trim();
                                if (!trimmed) return;
                                if (currentOpts.includes(trimmed)) {
                                  pushToast({
                                    titre: 'Option déjà présente',
                                    message: `« ${trimmed} » figure déjà pour ${cfg.sigle}.`,
                                    type: 'ALERTE',
                                  });
                                  return;
                                }
                                const res = await updateEntityAdmissionOptions(cfg.id, [
                                  ...currentOpts,
                                  trimmed,
                                ]);
                                if (res.ok) {
                                  setNewOptionByEntity((prev) => ({ ...prev, [cfg.id]: '' }));
                                } else {
                                  pushToast({
                                    titre: 'Ajout refusé',
                                    message: res.message,
                                    type: 'ERREUR',
                                  });
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#14307A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0F2561]"
                            >
                              <Plus className="h-3 w-3" />
                              Ajouter
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Critères de sélection UEH : Quota & seuils facultatifs */}
                      <div className="space-y-2.5 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
                        {(() => {
                          const draftCrit = getCriteriaDraft(cfg);
                          const isExpanded = Boolean(expandedOptionQuotas[cfg.id]);
                          const isSaving = savingCriteriaEntityId === cfg.id;
                          return (
                            <>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-semibold text-[#475569] dark:text-slate-300">
                                  Critères de sélection (classement par quota)
                                </span>
                                {!isReadOnly && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedOptionQuotas((prev) => ({
                                        ...prev,
                                        [cfg.id]: !isExpanded,
                                      }))
                                    }
                                    className="text-[11px] font-semibold text-[#14307A] hover:underline dark:text-blue-400"
                                  >
                                    {isExpanded ? 'Masquer quotas par option' : 'Quotas par option'}
                                  </button>
                                )}
                              </div>

                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-[11px]">
                                <div>
                                  <label className="mb-0.5 block text-[#64748B] dark:text-slate-400">
                                    Quota places
                                  </label>
                                  <input
                                    type="number"
                                    min={1}
                                    max={5000}
                                    disabled={isReadOnly}
                                    value={draftCrit.quotaPlacesAdmission}
                                    onChange={(e) =>
                                      setCriteriaDrafts((prev) => ({
                                        ...prev,
                                        [cfg.id]: {
                                          ...draftCrit,
                                          quotaPlacesAdmission: Number(e.target.value),
                                        },
                                      }))
                                    }
                                    className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[#0F172A] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                  />
                                </div>
                                <div>
                                  <label className="mb-0.5 block text-[#64748B] dark:text-slate-400">
                                    Moy. min. (/100)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    step="0.5"
                                    disabled={isReadOnly}
                                    value={draftCrit.seuilMinimalAdmission}
                                    onChange={(e) =>
                                      setCriteriaDrafts((prev) => ({
                                        ...prev,
                                        [cfg.id]: {
                                          ...draftCrit,
                                          seuilMinimalAdmission: Number(e.target.value),
                                        },
                                      }))
                                    }
                                    className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[#0F172A] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                  />
                                </div>
                                <div>
                                  <label className="mb-0.5 block text-[#64748B] dark:text-slate-400">
                                    Plancher épr. (/100)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    step="0.5"
                                    disabled={isReadOnly}
                                    value={draftCrit.notePlancherEpreuveAdmission}
                                    onChange={(e) =>
                                      setCriteriaDrafts((prev) => ({
                                        ...prev,
                                        [cfg.id]: {
                                          ...draftCrit,
                                          notePlancherEpreuveAdmission: Number(e.target.value),
                                        },
                                      }))
                                    }
                                    className="font-mono-tabular w-full rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-1.5 text-[#0F172A] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                  />
                                </div>
                              </div>

                              {isExpanded && (
                                <div className="space-y-1.5 rounded-lg border border-[#E3E8EF] bg-white p-2.5 text-[11px] dark:border-slate-800 dark:bg-slate-900/70">
                                  <div className="text-[#64748B] dark:text-slate-400">
                                    Laissez vide ou à 0 pour appliquer le quota global de l&apos;entité ({draftCrit.quotaPlacesAdmission} places).
                                  </div>
                                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                    {currentOpts.map((opt) => (
                                      <div key={opt} className="flex items-center justify-between gap-2">
                                        <span className="truncate font-medium text-[#0F172A] dark:text-slate-200">
                                          {opt}
                                        </span>
                                        <input
                                          type="number"
                                          min={0}
                                          max={5000}
                                          placeholder={String(draftCrit.quotaPlacesAdmission)}
                                          value={draftCrit.quotasOptionsAdmission[opt] || ''}
                                          onChange={(e) => {
                                            const raw = Number(e.target.value);
                                            const nextMap = { ...draftCrit.quotasOptionsAdmission };
                                            if (!e.target.value || raw <= 0) {
                                              delete nextMap[opt];
                                            } else {
                                              nextMap[opt] = Math.round(raw);
                                            }
                                            setCriteriaDrafts((prev) => ({
                                              ...prev,
                                              [cfg.id]: {
                                                ...draftCrit,
                                                quotasOptionsAdmission: nextMap,
                                              },
                                            }));
                                          }}
                                          className="font-mono-tabular w-20 rounded border border-[#E3E8EF] bg-[#F8FAFC] px-2 py-1 text-right text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                                        />
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {!isReadOnly && (
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] text-[#64748B] dark:text-slate-400">
                                    0 = aucun seuil obligatoire (sélection compétitive pure + équité ex æquo).
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={async () => {
                                      setSavingCriteriaEntityId(cfg.id);
                                      try {
                                        const res = await updateEntityAdmissionCriteria(
                                          cfg.id,
                                          draftCrit
                                        );
                                        if (!res.ok) {
                                          pushToast({
                                            titre: 'Enregistrement refusé',
                                            message: res.message,
                                            type: 'ERREUR',
                                          });
                                        }
                                      } finally {
                                        setSavingCriteriaEntityId(null);
                                      }
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#14307A] hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
                                  >
                                    <Save className="h-3 w-3" />
                                    Enregistrer critères
                                  </button>
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>

                      {!isReadOnly && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E3E8EF] pt-3 dark:border-slate-800">
                          <div className="flex items-center gap-3 text-xs">
                            {(['AM', 'PM'] as AdmissionShift[]).map((s) => {
                              const checked = shifts.includes(s);
                              return (
                                <label key={s} className="inline-flex items-center gap-1.5">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={async (e) => {
                                      const next = e.target.checked
                                        ? Array.from(new Set([...shifts, s]))
                                        : shifts.filter((x) => x !== s);
                                      if (next.length === 0) {
                                        pushToast({
                                          titre: 'Horaire requis',
                                          message: 'Au moins une vacation (AM ou PM) doit rester active.',
                                          type: 'ALERTE',
                                        });
                                        return;
                                      }
                                      const res = await toggleEntityAdmissionOpen(cfg.id, isOpen, next);
                                      if (!res.ok) {
                                        pushToast({
                                          titre: 'Mise à jour refusée',
                                          message: res.message,
                                          type: 'ERREUR',
                                        });
                                      }
                                    }}
                                  />
                                  <span>{s}</span>
                                </label>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await toggleEntityAdmissionOpen(cfg.id, !isOpen, shifts);
                              if (!res.ok) {
                                pushToast({
                                  titre: 'Mise à jour refusée',
                                  message: res.message,
                                  type: 'ERREUR',
                                });
                              }
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white ${
                              isOpen ? 'bg-[#B45309]' : 'bg-[#0E9F6E]'
                            }`}
                          >
                            {isOpen ? (
                              <>
                                <Lock className="h-3.5 w-3.5" /> Fermer
                              </>
                            ) : (
                              <>
                                <Unlock className="h-3.5 w-3.5" /> Ouvrir
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                </div>
              );
            })()}
          </div>

          {/* Salles d'examen concours */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-7 dark:border-slate-800 dark:bg-[#11192C]">
              <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                Salles d’examen & capacités ({scopedRooms.length})
              </h2>
              <div className="mt-3 space-y-2.5">
                {scopedRooms.map((room) => {
                  const used = db.admissionApplications.filter(
                    (a) => a.salleId === room.id
                  ).length;
                  const pct = Math.min(100, Math.round((used / room.capacite) * 100));
                  return (
                    <div
                      key={room.id}
                      className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-[#14307A] dark:text-blue-400">
                            {room.entityId}
                          </span>{' '}
                          ·{' '}
                          <span className="font-semibold text-[#0F172A] dark:text-white">
                            {room.nom}
                          </span>{' '}
                          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-[#334155] dark:bg-slate-800 dark:text-slate-300">
                            {room.horaire}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-tabular font-semibold text-[#475569] dark:text-slate-300">
                            {used} / {room.capacite} places
                          </span>
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await deleteAdmissionRoom(room.id);
                                if (!res.ok) {
                                  pushToast({
                                    titre: 'Suppression refusée',
                                    message: res.message,
                                    type: 'ALERTE',
                                  });
                                }
                              }}
                              className="text-[#C8102E] hover:underline"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className="h-full bg-[#14307A] dark:bg-blue-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {!isReadOnly && (
                <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#E3E8EF] pt-4 text-xs sm:grid-cols-4 dark:border-slate-800">
                  <select
                    disabled={activeScope !== 'DREG'}
                    value={roomEntity}
                    onChange={(e) => setRoomEntity(e.target.value as EntityCode)}
                    className="rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {Object.values(db.entityConfigs).map((cfg) => (
                      <option key={cfg.id} value={cfg.id}>
                        {cfg.sigle}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Nom de salle…"
                    value={roomNom}
                    onChange={(e) => setRoomNom(e.target.value)}
                    className="rounded-lg border border-[#E3E8EF] bg-white px-2.5 py-2 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={5}
                      max={1000}
                      value={roomCapacite}
                      onChange={(e) => setRoomCapacite(Number(e.target.value))}
                      className="w-20 rounded-lg border border-[#E3E8EF] bg-white px-2 py-2 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <select
                      value={roomHoraire}
                      onChange={(e) => setRoomHoraire(e.target.value as AdmissionShift)}
                      className="flex-1 rounded-lg border border-[#E3E8EF] bg-white px-2 py-2 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    >
                      <option value="AM">AM</option>
                      <option value="PM">PM</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await createAdmissionRoom({
                        entityId: roomEntity,
                        nom: roomNom,
                        capacite: roomCapacite,
                        horaire: roomHoraire,
                      });
                      if (res.ok) setRoomNom('');
                      else pushToast({ titre: 'Erreur salle', message: res.message, type: 'ERREUR' });
                    }}
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#14307A] px-3 py-2 font-semibold text-white hover:bg-[#0F2561]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Ajouter salle
                  </button>
                </div>
              )}
            </div>

            {/* Journal des actions d'admission */}
            <div className="rounded-xl border border-[#E3E8EF] bg-white p-5 lg:col-span-5 dark:border-slate-800 dark:bg-[#11192C]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-[#14307A] dark:text-blue-400" />
                  <h2 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
                    Journal d’actions ({scopedAuditLogs.length})
                  </h2>
                </div>
                <select
                  aria-label="Filtrer les actions d'audit"
                  value={auditActionFilter}
                  onChange={(e) => setAuditActionFilter(e.target.value)}
                  className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="TOUTES">Toutes les actions</option>
                  <option value="SOUMISSION">Soumissions</option>
                  <option value="VALIDATION">Validations</option>
                  <option value="REJET">Rejets</option>
                  <option value="AFFECTATION_SALLE">Affectations salle</option>
                  <option value="MODIFICATION_DOSSIER">Modifications dossier</option>
                  <option value="CREATION_RESULTAT">Saisies résultats</option>
                  <option value="MODIF_RESULTAT">Modif. résultats</option>
                  <option value="PUBLICATION_CLASSEMENT">Publications classement</option>
                  <option value="CONFIG_QUOTA_CONCOURS">Quotas &amp; seuils concours</option>
                  <option value="OUVERTURE_ADMISSION">Config. entité</option>
                  <option value="IMMATRICULATION">Immatriculations</option>
                  <option value="SUPPRESSION">Suppressions</option>
                </select>
              </div>
              <div className="mt-3 max-h-[380px] space-y-2.5 overflow-y-auto pr-1">
                {scopedAuditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-slate-400">
                      <span className="font-semibold text-[#14307A] dark:text-blue-400">
                        {log.action} {log.numeroDossier ? `· #${log.numeroDossier}` : ''}
                      </span>
                      <span className="font-mono-tabular">{log.horodatage}</span>
                    </div>
                    <div className="mt-1 text-[#0F172A] dark:text-slate-200">{log.details}</div>
                    <div className="mt-1 text-[10px] text-[#64748B] dark:text-slate-400">
                      Par {log.utilisateur} · {log.entityId}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODALE : INSPECTION DOSSIER COMPLET                                 */}
      {/* =================================================================== */}
      <Modal
        open={Boolean(inspectedApp)}
        onClose={() => setInspectAppId(null)}
        title={
          inspectedApp
            ? `Dossier de candidature #${inspectedApp.numeroDossier}`
            : 'Dossier'
        }
        subtitle={
          inspectedApp
            ? `${inspectedApp.entityId} · ${inspectedApp.optionNom} · ${inspectedApp.horaire}`
            : ''
        }
        maxWidthClass="max-w-2xl"
      >
        {inspectedApp && (() => {
          const cand = profilesById[inspectedApp.candidatId];
          const comp = cand ? evaluateAdmissionProfileCompleteness(cand) : null;
          const candLinkedIds = db.admissionApplications
            .filter((x) => x.candidatId === inspectedApp.candidatId && x.studentIdGP7)
            .map((x) => x.studentIdGP7!);
          const candTracks = cand
            ? findCampaignAdmissionConflicts(db.students, {
                nif: cand.nif,
                ninu: cand.ninu,
                email: cand.email,
                linkedStudentIds: candLinkedIds,
                excludeStudentId: inspectedApp.studentIdGP7,
                targetEntityId: inspectedApp.entityId,
                targetCampaign: inspectedApp.anneeAcademique,
              })
            : null;
          const carryoverItems = cand
            ? findEligiblePreparatoryCarryoverGrades({
                students: db.students,
                grades: db.grades,
                courses: db.courses,
                programs: db.programs,
                identity: {
                  nif: cand.nif,
                  ninu: cand.ninu,
                  email: cand.email,
                  linkedStudentIds: candLinkedIds,
                  excludeStudentId: inspectedApp.studentIdGP7,
                  entityId: inspectedApp.entityId,
                  targetCampaign: inspectedApp.anneeAcademique,
                  seuilSucces: db.entityConfigs[inspectedApp.entityId]?.seuilSucces,
                },
              })
            : [];
          return (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900/50">
                <div>
                  <span className="text-[#64748B] dark:text-slate-400">Candidat :</span>{' '}
                  <strong className="text-[#0F172A] dark:text-white">
                    {cand ? `${cand.prenom} ${cand.nom}` : inspectedApp.candidatId}
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B] dark:text-slate-400">
                    {cand?.nif ? 'NIF :' : 'CIN / NINU :'}
                  </span>{' '}
                  <strong className="font-mono-tabular text-[#0F172A] dark:text-white">
                    {cand?.nif || cand?.ninu || '—'}
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B] dark:text-slate-400">Téléphone :</span>{' '}
                  <strong>{cand?.telephone || '—'}</strong>
                </div>
                <div>
                  <span className="text-[#64748B] dark:text-slate-400">Origine :</span>{' '}
                  <strong>
                    {cand?.ville}, {cand?.departementGeographique}
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B] dark:text-slate-400">SEQ / TILL :</span>{' '}
                  <strong className="font-mono-tabular">
                    {inspectedApp.seq} / {inspectedApp.till}
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B] dark:text-slate-400">Salle affectée :</span>{' '}
                  <strong>{inspectedApp.salleNom || 'Non affectée'}</strong>
                </div>
              </div>

              {candTracks && candTracks.allTracks.length > 0 && (
                <div className="space-y-2">
                  <div
                    className={`rounded-lg border p-3 ${
                      candTracks.blockingTracks.length > 0
                        ? 'border-rose-200 bg-rose-50/80 text-rose-950 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200'
                        : 'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold">
                      {candTracks.blockingTracks.length > 0 ? (
                        <>
                          <Lock className="h-3.5 w-3.5 text-[#C8102E] dark:text-rose-300" />
                          <span>
                            {candTracks.sameEntitySameCampaignTracks.length > 0
                              ? `Doublon bloqué : une immatriculation existe déjà à ${inspectedApp.entityId} pour la campagne ${inspectedApp.anneeAcademique}`
                              : `Contrôle global d'identité : parcours universitaire actif incompatible (immatriculation bloquée pour ${inspectedApp.anneeAcademique})`}
                          </span>
                        </>
                      ) : candTracks.sameCampaignOtherEntityActiveTracks.length > 0 ? (
                        <>
                          <Unlock className="h-3.5 w-3.5 text-[#0E9F6E] dark:text-emerald-300" />
                          <span>
                            Multi-immatriculation autorisée : dossier(s) actif(s) sur la même campagne ({inspectedApp.anneeAcademique}) — immatriculation distincte autorisée à {inspectedApp.entityId}
                          </span>
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3.5 w-3.5 text-[#0E9F6E] dark:text-emerald-300" />
                          <span>
                            Contrôle global d&apos;identité : parcours antérieur(s) clôturé(s) — nouvelle admission examinable
                          </span>
                        </>
                      )}
                    </div>
                    <ul className="mt-1.5 space-y-1 text-[11px]">
                      {candTracks.allTracks.map((trk) => (
                        <li key={trk.id} className="font-mono-tabular">
                          • <strong>{trk.entityId}</strong> — {trk.codeEtudiant} ·{' '}
                          <span className="font-semibold">
                            {STUDENT_STATUS_SHORT_LABELS[trk.statut] || trk.statut}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {candTracks.historicalSameEntityDuplicates.length > 0 && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50/90 p-3 text-[11px] text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B45309] dark:text-amber-300" />
                      <div>
                        <strong>Anomalie préexistante dans l&apos;historique :</strong>{' '}
                        plusieurs dossiers apparaissent pour{' '}
                        {candTracks.historicalSameEntityDuplicates
                          .map((d) => `${d.entityId} (${d.campaign})`)
                          .join(', ')}{' '}
                        (issus de données locales antérieures). Les règles actuelles bloquent strictement toute nouvelle double immatriculation dans une même entité pour une même campagne.
                      </div>
                    </div>
                  )}
                </div>
              )}

              {carryoverItems.length > 0 && (
                <div className="rounded-lg border border-blue-200 bg-[#E8EEFB]/60 p-3 text-xs text-[#0F172A] dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-100">
                  <div className="font-bold text-[#14307A] dark:text-blue-300">
                    Report propédeutique UEH — {carryoverItems.length} matière(s) déjà réussie(s) à conserver
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#475569] dark:text-slate-300">
                    Si le candidat réussit le concours et est réimmatriculé à {inspectedApp.entityId}, les notes propédeutiques/préparatoires suivantes seront reportées automatiquement (dispensé de repasser) :
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[11px]">
                    {carryoverItems.map((item) => (
                      <li key={item.course.id} className="flex items-center justify-between gap-2">
                        <span>
                          <strong className="font-mono-tabular">{item.course.code}</strong> — {item.course.titre}{' '}
                          <span className="text-[#64748B] dark:text-slate-400">
                            (depuis {item.sourceStudent.codeEtudiant})
                          </span>
                        </span>
                        <strong className="font-mono-tabular text-[#0E9F6E] dark:text-emerald-400">
                          {item.sourceGrade.moyenneCours.toFixed(2)}/100
                        </strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {inspectedApp.motifRejet && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-[#C8102E] dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                  <strong>Motif de rejet :</strong> {inspectedApp.motifRejet}
                </div>
              )}

              {comp && (
                <div className="rounded-lg border border-[#E3E8EF] p-3 dark:border-slate-800">
                  <div className="font-semibold text-[#0F172A] dark:text-white">
                    Complétude administrative : {comp.percent}%
                  </div>
                  {!comp.isComplete && (
                    <div className="mt-1 text-[#B45309] dark:text-amber-300">
                      Éléments manquants :{' '}
                      {[...comp.missingFields, ...comp.missingDocuments].join(', ')}
                    </div>
                  )}
                </div>
              )}

              {inspectedApp.recuPaiementNom && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] px-3 py-2 dark:border-slate-800 dark:bg-slate-900/50">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#0F172A] dark:text-white">
                      Reçu de paiement joint
                    </div>
                    <div className="truncate text-[11px] text-[#64748B] dark:text-slate-400">
                      {inspectedApp.recuPaiementNom} · SEQ {inspectedApp.seq} / TILL {inspectedApp.till}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDoc({
                          title: `Reçu de paiement — #${inspectedApp.numeroDossier}`,
                          fileName: inspectedApp.recuPaiementNom || 'recu_paiement',
                          date: inspectedApp.dateDepot,
                          dataUrl: inspectedApp.recuPaiementDataUrl,
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-md border border-[#E3E8EF] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#14307A] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Aperçu
                    </button>
                    {inspectedApp.recuPaiementDataUrl && (
                      <a
                        href={inspectedApp.recuPaiementDataUrl}
                        download={inspectedApp.recuPaiementNom}
                        className="text-[#14307A] hover:underline dark:text-blue-400"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {cand && (
                <>
                  <div>
                    <div className="mb-1.5 font-bold text-[#0F172A] dark:text-white">
                      Pièces téléversées ({cand.documents.length})
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {cand.documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[#14307A] dark:text-blue-300">
                              {DOC_TYPE_LABELS[doc.typeDocument]}
                            </div>
                            <div className="truncate text-[11px] text-[#64748B] dark:text-slate-400">
                              {doc.nomFichier}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              title="Aperçu"
                              onClick={() =>
                                setPreviewDoc({
                                  title: DOC_TYPE_LABELS[doc.typeDocument],
                                  fileName: doc.nomFichier,
                                  date: doc.dateTeleversement,
                                  dataUrl: doc.dataUrl,
                                })
                              }
                              className="rounded p-1 text-[#14307A] hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-950/40"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            {doc.dataUrl && (
                              <a
                                href={doc.dataUrl}
                                download={doc.nomFichier}
                                className="rounded p-1 text-[#14307A] hover:underline dark:text-blue-400"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* =================================================================== */}
      {/* MODALE : REJET AVEC MOTIF                                           */}
      {/* =================================================================== */}
      <Modal
        open={Boolean(rejectTargetApp)}
        onClose={() => setRejectTargetApp(null)}
        title={`Rejeter le dossier #${rejectTargetApp?.numeroDossier || ''}`}
        subtitle="Un motif précis est obligatoire et sera consigné dans le journal d'audit."
        footer={
          <>
            <button
              type="button"
              onClick={() => setRejectTargetApp(null)}
              className="rounded-lg border border-[#E3E8EF] px-3.5 py-2 text-xs font-semibold text-[#475569] dark:border-slate-700 dark:text-slate-300"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!rejectTargetApp) return;
                const res = await validateOrRejectAdmission(
                  rejectTargetApp.id,
                  'REJETE',
                  rejectMotif
                );
                if (res.ok) {
                  setRejectTargetApp(null);
                  setRejectMotif('');
                } else {
                  pushToast({
                    titre: 'Motif requis',
                    message: res.message,
                    type: 'ALERTE',
                  });
                }
              }}
              className="rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-semibold text-white"
            >
              Confirmer le rejet
            </button>
          </>
        }
      >
        <textarea
          rows={4}
          value={rejectMotif}
          onChange={(e) => setRejectMotif(e.target.value)}
          placeholder="Ex. Bordereau bancaire illisible, numéro SEQ erroné, acte de naissance manquant…"
          className="w-full rounded-lg border border-[#E3E8EF] bg-white p-3 text-xs text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </Modal>

      {/* =================================================================== */}
      {/* MODALE : AFFECTATION SALLE D'EXAMEN                                 */}
      {/* =================================================================== */}
      <Modal
        open={Boolean(assignSalleTarget)}
        onClose={() => setAssignSalleTarget(null)}
        title={`Affecter une salle (#${assignSalleTarget?.numeroDossier || ''})`}
        subtitle={
          assignSalleTarget
            ? `Entité ${assignSalleTarget.entityId} · Vacation ${assignSalleTarget.horaire}`
            : ''
        }
        footer={
          <>
            <button
              type="button"
              onClick={() => setAssignSalleTarget(null)}
              className="rounded-lg border border-[#E3E8EF] px-3.5 py-2 text-xs font-semibold text-[#475569] dark:border-slate-700 dark:text-slate-300"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!assignSalleTarget || !selectedSalleId) return;
                const res = await assignAdmissionRoom(assignSalleTarget.id, selectedSalleId);
                if (res.ok) setAssignSalleTarget(null);
                else pushToast({ titre: 'Affectation impossible', message: res.message, type: 'ERREUR' });
              }}
              className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white"
            >
              Confirmer l’affectation
            </button>
          </>
        }
      >
        {assignSalleTarget && (
          <div className="space-y-3 text-xs">
            <select
              value={selectedSalleId}
              onChange={(e) => setSelectedSalleId(e.target.value)}
              className="w-full rounded-lg border border-[#E3E8EF] bg-white px-3 py-2 text-[#0F172A] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="">-- Sélectionner une salle compatible ({assignSalleTarget.horaire}) --</option>
              {db.admissionRooms
                .filter(
                  (r) =>
                    r.entityId === assignSalleTarget.entityId &&
                    r.horaire === assignSalleTarget.horaire
                )
                .map((r) => {
                  const occ = db.admissionApplications.filter((a) => a.salleId === r.id).length;
                  return (
                    <option key={r.id} value={r.id}>
                      {r.nom} — {occ}/{r.capacite} places occupées
                    </option>
                  );
                })}
            </select>
          </div>
        )}
      </Modal>

      {/* =================================================================== */}
      {/* MODALE : SAISIE / MODIFICATION RÉSULTAT DE CONCOURS                 */}
      {/* =================================================================== */}
      <Modal
        open={Boolean(resultEditorApp)}
        onClose={() => setResultEditorApp(null)}
        title={`Notes du concours — Dossier #${resultEditorApp?.numeroDossier || ''}`}
        subtitle={
          resultEditorApp
            ? `${resultEditorApp.entityId} · ${resultEditorApp.optionNom}`
            : ''
        }
        maxWidthClass="max-w-2xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setResultEditorApp(null)}
              className="rounded-lg border border-[#E3E8EF] px-3.5 py-2 text-xs font-semibold text-[#475569] dark:border-slate-700 dark:text-slate-300"
            >
              Annuler
            </button>
            <button
              type="button"
              disabled={resultScoreValidation.hasAnyError || resultScores.length === 0}
              onClick={async () => {
                if (!resultEditorApp || resultScoreValidation.hasAnyError) return;
                const res = await saveAdmissionResult(
                  resultEditorApp.id,
                  resultScores,
                  resultPublished
                );
                if (res.ok) setResultEditorApp(null);
                else pushToast({ titre: 'Erreur notes', message: res.message, type: 'ERREUR' });
              }}
              className="rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Enregistrer le résultat
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
            <div>
              <div className="text-[#64748B] dark:text-slate-400">Moyenne pondérée calculée</div>
              <div className="font-display text-lg font-extrabold text-[#0F172A] dark:text-white">
                {liveWeightedPreview.moyenne.toFixed(2)} / 100
              </div>
              <div className="mt-0.5 font-mono-tabular text-[11px] text-[#475569] dark:text-slate-300">
                {liveWeightedPreview.rang
                  ? `Rang projeté : ${liveWeightedPreview.rang}e / ${liveWeightedPreview.totalClasses}`
                  : resultEditorApp?.statut === 'VALIDE'
                    ? 'Classement calculé à l’enregistrement'
                    : 'Dossier non validé (hors classement)'}
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono-tabular text-[11px] text-[#64748B] dark:text-slate-400">
                Quota : {liveWeightedPreview.quota} places · Barre dynamique :{' '}
                {liveWeightedPreview.barreAdmission !== null
                  ? `${liveWeightedPreview.barreAdmission.toFixed(2)}/100`
                  : 'Aucune barre'}
              </div>
              <div className="mt-1 flex flex-wrap items-center justify-end gap-1.5">
                <span
                  className={`inline-block rounded px-2 py-0.5 font-bold ${
                    liveWeightedPreview.admis
                      ? 'bg-emerald-50 text-[#0E9F6E] dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-red-50 text-[#C8102E] dark:bg-rose-950/50 dark:text-rose-300'
                  }`}
                >
                  {liveWeightedPreview.admis ? 'ADMIS(E)' : 'ÉCHOUÉ(E)'}
                </span>
                {liveWeightedPreview.admis && liveWeightedPreview.retenuParExAequo && (
                  <span className="inline-block rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#14307A] dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300">
                    Retenu(e) par équité (ex æquo)
                  </span>
                )}
              </div>
              {!liveWeightedPreview.admis && liveWeightedPreview.motifNonAdmission && (
                <div className="mt-1 text-[10px] text-[#C8102E] dark:text-rose-400">
                  {liveWeightedPreview.motifNonAdmission}
                </div>
              )}
            </div>
          </div>

          {resultEditorApp && (() => {
            const editorCand = profilesById[resultEditorApp.candidatId];
            const editorLinkedIds = db.admissionApplications
              .filter((x) => x.candidatId === resultEditorApp.candidatId && x.studentIdGP7)
              .map((x) => x.studentIdGP7!);
            const editorCarryover = editorCand
              ? findEligiblePreparatoryCarryoverGrades({
                  students: db.students,
                  grades: db.grades,
                  courses: db.courses,
                  programs: db.programs,
                  identity: {
                    nif: editorCand.nif,
                    ninu: editorCand.ninu,
                    email: editorCand.email,
                    linkedStudentIds: editorLinkedIds,
                    excludeStudentId: resultEditorApp.studentIdGP7,
                    entityId: resultEditorApp.entityId,
                    targetCampaign: resultEditorApp.anneeAcademique,
                    seuilSucces: db.entityConfigs[resultEditorApp.entityId]?.seuilSucces,
                  },
                })
              : [];
            if (editorCarryover.length === 0) return null;
            return (
              <div className="rounded-lg border border-blue-200 bg-[#E8EEFB]/60 p-3 text-[11px] text-[#0F172A] dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-100">
                <strong className="text-[#14307A] dark:text-blue-300">
                  Report propédeutique UEH détecté ({editorCarryover.length} matière(s)) :
                </strong>{' '}
                en cas d&apos;admission et de réimmatriculation à {resultEditorApp.entityId}, ces matières déjà réussies seront automatiquement reportées :{' '}
                {editorCarryover
                  .map((x) => `${x.course.code} (${x.sourceGrade.moyenneCours.toFixed(1)}/100)`)
                  .join(', ')}.
              </div>
            );
          })()}

          {resultScoreValidation.hasAnyError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-[#C8102E] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {resultScoreValidation.hasBaremeOverflow
                  ? 'Attention : la note saisie pour une ou plusieurs épreuves dépasse le barème. Chaque note doit être inférieure ou égale au barème correspondant.'
                  : 'Attention : une ou plusieurs valeurs saisies (note, barème ou coefficient) sont invalides.'}
              </span>
            </div>
          )}

          <div className="space-y-2">
            {resultScores.map((ep, idx) => {
              const issue = resultScoreValidation.rowIssues[idx];
              return (
                <div
                  key={ep.id}
                  className={`grid grid-cols-12 items-center gap-2 rounded-lg border p-2.5 transition-colors ${
                    issue?.hasError
                      ? 'border-[#C8102E] bg-red-50/50 dark:border-rose-700 dark:bg-rose-950/25'
                      : 'border-[#E3E8EF] dark:border-slate-800'
                  }`}
                >
                  <input
                    value={ep.matiere}
                    onChange={(e) =>
                      setResultScores((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, matiere: e.target.value } : x))
                      )
                    }
                    className="col-span-5 rounded border border-[#E3E8EF] bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                  <div className="col-span-2">
                    <label className="block text-[10px] text-[#64748B]">Note</label>
                    <input
                      type="number"
                      min={0}
                      max={ep.bareme}
                      step="0.5"
                      value={ep.note}
                      aria-invalid={issue?.noteExceedsBareme || issue?.noteNegative || false}
                      onChange={(e) =>
                        setResultScores((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, note: Number(e.target.value) } : x
                          )
                        )
                      }
                      className={`w-full rounded border bg-white px-2 py-1 focus:outline-none dark:bg-slate-900 ${
                        issue?.noteExceedsBareme || issue?.noteNegative
                          ? 'border-[#C8102E] font-semibold text-[#C8102E] ring-1 ring-[#C8102E]/40 dark:border-rose-500 dark:text-rose-300'
                          : 'border-[#E3E8EF] dark:border-slate-700 dark:text-white'
                      }`}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[10px] text-[#64748B]">Barème</label>
                    <input
                      type="number"
                      min={10}
                      max={200}
                      value={ep.bareme}
                      aria-invalid={issue?.baremeInvalid || false}
                      onChange={(e) =>
                        setResultScores((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, bareme: Number(e.target.value) } : x
                          )
                        )
                      }
                      className={`w-full rounded border bg-white px-2 py-1 focus:outline-none dark:bg-slate-900 ${
                        issue?.baremeInvalid
                          ? 'border-[#C8102E] font-semibold text-[#C8102E] dark:border-rose-500 dark:text-rose-300'
                          : 'border-[#E3E8EF] dark:border-slate-700 dark:text-white'
                      }`}
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-[10px] text-[#64748B]">Coef.</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={ep.coefficient}
                      aria-invalid={issue?.coefInvalid || false}
                      onChange={(e) =>
                        setResultScores((prev) =>
                          prev.map((x, i) =>
                            i === idx ? { ...x, coefficient: Number(e.target.value) } : x
                          )
                        )
                      }
                      className={`w-full rounded border bg-white px-2 py-1 focus:outline-none dark:bg-slate-900 ${
                        issue?.coefInvalid
                          ? 'border-[#C8102E] font-semibold text-[#C8102E] dark:border-rose-500 dark:text-rose-300'
                          : 'border-[#E3E8EF] dark:border-slate-700 dark:text-white'
                      }`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setResultScores((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="col-span-1 flex justify-center text-[#C8102E]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                  {issue?.hasError && (
                    <div className="col-span-12 flex items-center gap-1.5 pt-0.5 text-[11px] font-semibold text-[#C8102E] dark:text-rose-400">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {issue.noteExceedsBareme
                          ? `La valeur saisie (${ep.note}) doit être inférieure ou égale au barème (${ep.bareme}).`
                          : issue.noteNegative
                            ? 'La note doit être supérieure ou égale à 0.'
                            : issue.baremeInvalid
                              ? 'Le barème doit être strictement supérieur à 0.'
                              : 'Le coefficient doit être supérieur ou égal à 1.'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex gap-2">
            <input
              placeholder="Ajouter une matière d’épreuve…"
              value={newSubjectName}
              onChange={(e) => setNewSubjectName(e.target.value)}
              className="flex-1 rounded-lg border border-[#E3E8EF] bg-white px-3 py-1.5 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => {
                if (!newSubjectName.trim()) return;
                setResultScores((prev) => [
                  ...prev,
                  {
                    id: `EPR-${Date.now()}`,
                    matiere: newSubjectName.trim(),
                    note: 0,
                    bareme: 100,
                    coefficient: 1,
                  },
                ]);
                setNewSubjectName('');
              }}
              className="rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-semibold text-[#0F172A] dark:border-slate-700 dark:text-white"
            >
              + Épreuve
            </button>
          </div>

          <label className="inline-flex items-center gap-2 font-semibold text-[#0F172A] dark:text-slate-200">
            <input
              type="checkbox"
              checked={resultPublished}
              onChange={(e) => setResultPublished(e.target.checked)}
            />
            Publier immédiatement ce résultat au candidat
          </label>
        </div>
      </Modal>

      {/* =================================================================== */}
      {/* MODALE : APERÇU A4 REÇU DE DOSSIER / TICKET RÉSULTAT                */}
      {/* =================================================================== */}
      <Modal
        open={Boolean(receiptApp)}
        onClose={() => setReceiptApp(null)}
        title={
          receiptApp?.mode === 'RESULTAT'
            ? `Bulletin officiel de résultats #${receiptApp.app.numeroDossier}`
            : `Reçu officiel d’inscription #${receiptApp?.app.numeroDossier || ''}`
        }
        maxWidthClass="max-w-3xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setReceiptApp(null)}
              className="rounded-lg border border-[#E3E8EF] px-3.5 py-2 text-xs font-semibold text-[#475569] dark:border-slate-700 dark:text-slate-300"
            >
              Fermer
            </button>
            <button
              type="button"
              onClick={() =>
                printDocument({
                  title:
                    receiptApp?.mode === 'RESULTAT'
                      ? `Bulletin_Resultats_${receiptApp.app.numeroDossier}`
                      : `Recu_Admission_${receiptApp?.app.numeroDossier}`,
                  fileName: `UEH_Admission_${receiptApp?.app.numeroDossier}.html`,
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
        {receiptApp && (() => {
          const { app, mode } = receiptApp;
          const cand = profilesById[app.candidatId];
          const ent = db.entityConfigs[app.entityId];

          if (mode === 'RESULTAT') {
            const linkedIds = db.admissionApplications
              .filter((x) => x.candidatId === app.candidatId && x.studentIdGP7)
              .map((x) => x.studentIdGP7!);
            const carryoverSubjects = cand
              ? findEligiblePreparatoryCarryoverGrades({
                  students: db.students,
                  grades: db.grades,
                  courses: db.courses,
                  programs: db.programs,
                  identity: {
                    nif: cand.nif,
                    ninu: cand.ninu,
                    email: cand.email,
                    linkedStudentIds: linkedIds,
                    excludeStudentId: app.studentIdGP7,
                    entityId: app.entityId,
                    targetCampaign: app.anneeAcademique,
                    seuilSucces: ent?.seuilSucces,
                  },
                }).map((item) => ({
                  code: item.course.code,
                  titre: item.course.titre,
                  moyenne: item.sourceGrade.moyenneCours,
                  sourceCode: item.sourceStudent.codeEtudiant,
                }))
              : [];
            return (
              <AdmissionResultBulletin
                application={app}
                candidateName={cand ? `${cand.prenom} ${cand.nom}` : app.candidatId}
                candidateProfile={cand}
                entityConfig={ent}
                platformConfig={db.platformConfig}
                variant="print"
                carryoverSubjects={carryoverSubjects}
              />
            );
          }

          return (
            <div className="print-only-sheet relative mx-auto w-full max-w-[720px] rounded-lg border border-slate-300 bg-white p-6 text-[#0F172A] sm:p-8">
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

              <div className="mt-5 rounded-lg bg-[#F8FAFC] p-4 text-center border border-[#E3E8EF]">
                <div className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  JUSTIFICATIF D&apos;INSCRIPTION AU CONCOURS D&apos;ADMISSION
                </div>
                <div className="font-mono-tabular mt-1 text-xl font-extrabold text-[#14307A]">
                  DOSSIER #{app.numeroDossier}
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
                <div>
                  <dt className="text-[#64748B]">Candidat(e)</dt>
                  <dd className="font-bold text-[#0F172A]">
                    {cand ? `${cand.prenom} ${cand.nom}` : app.candidatId}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">Option / Filière</dt>
                  <dd className="font-bold text-[#0F172A]">{app.optionNom}</dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">Année académique</dt>
                  <dd className="font-semibold">{app.anneeAcademique}</dd>
                </div>
                <div>
                  <dt className="text-[#64748B]">Vacation & Salle d’examen</dt>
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
                  <dt className="text-[#64748B]">Statut du dossier</dt>
                  <dd className="font-bold">{APP_STATUS_STYLES[app.statut].label}</dd>
                </div>
              </dl>

              <p className="mt-6 border-t border-slate-200 pt-3 text-center text-[11px] text-[#64748B]">
                Document généré par GP7 Web · Portail unifié Concours &amp; Admissions UEH · Soumis le {app.dateInscription}
              </p>
            </div>
          );
        })()}
      </Modal>

      {/* =================================================================== */}
      {/* MODALE : CONFIRMATION SUPPRESSION DOSSIER DE CANDIDATURE            */}
      {/* =================================================================== */}
      <Modal
        open={Boolean(deleteTargetApp)}
        onClose={() => setDeleteTargetApp(null)}
        title={`Supprimer le dossier #${deleteTargetApp?.numeroDossier || ''}`}
        subtitle="Cette action supprime définitivement le dossier et ses notes associées (impossible après immatriculation)."
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteTargetApp(null)}
              className="rounded-lg border border-[#E3E8EF] px-3.5 py-2 text-xs font-semibold text-[#475569] dark:border-slate-700 dark:text-slate-300"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!deleteTargetApp) return;
                const res = await deleteAdmissionApplication(deleteTargetApp.id);
                if (res.ok) {
                  setDeleteTargetApp(null);
                } else {
                  pushToast({
                    titre: 'Suppression refusée',
                    message: res.message,
                    type: 'ERREUR',
                  });
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Supprimer définitivement
            </button>
          </>
        }
      >
        {deleteTargetApp && (
          <div className="space-y-2 text-xs text-[#334155] dark:text-slate-300">
            <p>
              Confirmez-vous la suppression du dossier{' '}
              <strong className="font-mono-tabular text-[#0F172A] dark:text-white">
                #{deleteTargetApp.numeroDossier}
              </strong>{' '}
              ({deleteTargetApp.entityId} — {deleteTargetApp.optionNom}) ?
            </p>
            <p className="text-[11px] text-[#64748B] dark:text-slate-400">
              L’opération est consignée dans le journal d’audit de la DReg.
            </p>
          </div>
        )}
      </Modal>

      {/* =================================================================== */}
      {/* MODALE : APERÇU DOCUMENT JUSTIFICATIF / REÇU                        */}
      {/* =================================================================== */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title || 'Aperçu du justificatif'}
        subtitle={previewDoc?.fileName || ''}
        maxWidthClass="max-w-3xl"
        footer={
          <>
            {previewDoc?.dataUrl && (
              <a
                href={previewDoc.dataUrl}
                download={previewDoc.fileName}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0F2561]"
              >
                <Download className="h-3.5 w-3.5" />
                Télécharger
              </a>
            )}
            <button
              type="button"
              onClick={() => setPreviewDoc(null)}
              className="rounded-lg border border-[#E3E8EF] px-3.5 py-2 text-xs font-semibold text-[#475569] dark:border-slate-700 dark:text-slate-300"
            >
              Fermer
            </button>
          </>
        }
      >
        {previewDoc && (
          <div className="space-y-3 text-xs">
            {previewDoc.dataUrl?.startsWith('data:image/') ? (
              <div className="flex justify-center rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                <img
                  src={previewDoc.dataUrl}
                  alt={previewDoc.fileName}
                  className="max-h-[65vh] rounded object-contain"
                />
              </div>
            ) : previewDoc.dataUrl?.startsWith('data:application/pdf') ? (
              <iframe
                title={previewDoc.fileName}
                src={previewDoc.dataUrl}
                className="h-[65vh] w-full rounded-lg border border-[#E3E8EF] dark:border-slate-800"
              />
            ) : (
              <div className="rounded-lg border border-[#E3E8EF] bg-[#F8FAFC] p-5 text-center dark:border-slate-800 dark:bg-slate-900/50">
                <FileText className="mx-auto h-8 w-8 text-[#14307A] dark:text-blue-400" />
                <div className="mt-2 font-bold text-[#0F172A] dark:text-white">
                  {previewDoc.fileName}
                </div>
                {previewDoc.date && (
                  <div className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400">
                    Date d&apos;enregistrement : {previewDoc.date}
                  </div>
                )}
                <p className="mt-2 text-[11px] text-[#64748B] dark:text-slate-400">
                  Ce justificatif est référencé en base sans binaire embarqué. Téléversez le fichier scanné (PDF/JPG/PNG) pour l’afficher en aperçu direct.
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* =================================================================== */}
      {/* MODALE : CONFIRMATION POST-SOUMISSION AVEC NUMÉRO DE DOSSIER        */}
      {/* =================================================================== */}
      <Modal
        open={Boolean(submissionConfirmationApp)}
        onClose={() => setSubmissionConfirmationApp(null)}
        title="Candidature enregistrée avec succès"
        subtitle="Conservez votre numéro de dossier et imprimez votre fiche de préinscription"
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setSubmissionConfirmationApp(null)}
              className="rounded-lg border border-[#E3E8EF] px-3.5 py-2 text-xs font-semibold text-[#475569] dark:border-slate-700 dark:text-slate-300"
            >
              Fermer
            </button>
            {submissionConfirmationApp && (
              <button
                type="button"
                onClick={() => {
                  const target = submissionConfirmationApp.app;
                  setSubmissionConfirmationApp(null);
                  setReceiptApp({ app: target, mode: 'RECU' });
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#14307A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2561] dark:bg-blue-600"
              >
                <Printer className="h-3.5 w-3.5" />
                Imprimer et conserver ma fiche
              </button>
            )}
          </>
        }
      >
        {submissionConfirmationApp && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center dark:border-emerald-900/60 dark:bg-emerald-950/40">
              <div className="text-[11px] font-semibold text-emerald-800 uppercase dark:text-emerald-300">
                Numéro de dossier à conserver
              </div>
              <div className="font-mono-tabular mt-1 text-2xl font-extrabold text-[#14307A] dark:text-white">
                #{submissionConfirmationApp.app.numeroDossier}
              </div>
              <div className="mt-1 text-[11px] font-medium text-[#334155] dark:text-slate-300">
                {submissionConfirmationApp.app.entityId} — {submissionConfirmationApp.app.optionNom} ({submissionConfirmationApp.app.horaire})
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-[#E3E8EF] bg-[#F8FAFC] p-3.5 text-[#334155] dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0E9F6E]" />
              <div className="space-y-1">
                <div className="font-bold text-[#0F172A] dark:text-white">
                  {submissionConfirmationApp.confirmationEmailSent
                    ? 'Courriel de confirmation envoyé automatiquement'
                    : 'Confirmation enregistrée dans votre espace'}
                </div>
                <p className="leading-relaxed">
                  Un message récapitulant votre numéro de dossier{' '}
                  <strong>#{submissionConfirmationApp.app.numeroDossier}</strong> vous est destiné.
                  Pensez à imprimer votre fiche maintenant et à surveiller votre boîte e-mail (y compris les spams) pour la convocation et les résultats.
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
