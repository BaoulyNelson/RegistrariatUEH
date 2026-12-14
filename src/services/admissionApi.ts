// Connecteur API REST réel pour le module Concours & Admissions UEH (/api/admissions/*)
import {
  AdmissionApplication,
  AdmissionApplicationStatus,
  AdmissionAuditEntry,
  AdmissionCandidateProfile,
  AdmissionDocument,
  AdmissionDraft,
  AdmissionExamSubjectScore,
  AdmissionHigherTrack,
  AdmissionPriorSchool,
  AdmissionRoom,
  AdmissionShift,
  EntityCode,
} from '../types/academic';
import { ApiRequestError, apiRequest, fetchAllPages } from './apiClient';

interface DrfProfile {
  id: string;
  user_id?: string;
  nom: string;
  prenom: string;
  sexe: 'M' | 'F';
  date_naissance: string;
  lieu_naissance: string;
  nationalite: string;
  etat_matrimonial: string;
  nif: string;
  ninu: string;
  cin: string;
  telephone: string;
  email: string;
  departement: string;
  commune: string;
  adresse: string;
  parent_nom_complet?: string;
  dossier_base?: number | null;
  prior_schools?: Array<{
    id: string;
    nom_ecole: string;
    departement: string;
    commune: string;
    niveau: string;
    annee_debut: number;
    annee_fin: number;
    type_diplome?: string;
    annee_obtention?: number | null;
  }>;
  higher_tracks?: Array<{
    id: string;
    institution: string;
    faculte_ou_domaine: string;
    niveau: string;
    annee_debut: number;
    annee_fin?: number | null;
    termine?: boolean;
    diplome_obtenu?: string;
  }>;
  documents?: Array<{
    id: string;
    type: AdmissionDocument['typeDocument'];
    titre: string;
    fichier_nom: string;
    fichier_data_url?: string | null;
    date_ajout: string;
  }>;
}

interface DrfApplication {
  id: string;
  numero_dossier: string;
  candidate_profile: string;
  entity: string;
  option_concours: string;
  annee_academique: string;
  horaire_souhaite: AdmissionShift;
  room?: string | null;
  room_nom?: string;
  banque: string;
  seq: string;
  till: string;
  date_paiement: string;
  recu_paiement_nom?: string;
  recu_paiement_data_url?: string | null;
  statut: AdmissionApplicationStatus | 'IMMATRICULE';
  motif_rejet?: string;
  date_soumission: string;
  linked_student_id?: string;
  result?: {
    moyenne_generale: number;
    seuil_admission?: number;
    rang?: number | null;
    total_classes?: number;
    quota_applique?: number;
    barre_admission?: number | null;
    retenu_par_ex_aequo?: boolean;
    motif_non_admission?: string;
    statut_classement?: 'PROVISOIRE' | 'OFFICIEL';
    admis: boolean;
    publie: boolean;
    date_publication?: string | null;
    scores: Array<{
      id?: string;
      matiere_libelle: string;
      coefficient: number;
      note_sur_100: number;
    }>;
  } | null;
}

interface DrfRoom {
  id: string;
  entity: string;
  nom: string;
  horaire: AdmissionShift;
  capacite: number;
}

interface DrfDraft {
  id: string;
  candidate_profile: string;
  entity: string;
  option_concours: string;
  horaire_souhaite: AdmissionShift;
  seq: string;
  till: string;
  date_paiement?: string | null;
  updated_at: string;
}

interface DrfAudit {
  id: string;
  entity_id: string;
  acteur: string;
  action: string;
  details: string;
  horodatage: string;
}

interface DrfEntityConfigSummary {
  id: string;
  inscription_admission_ouverte?: boolean;
  horaires_admission?: Array<'AM' | 'PM'>;
  options_admission?: string[];
  quota_places_admission?: number;
  seuil_minimal_admission?: number;
  note_plancher_epreuve_admission?: number;
  quotas_options_admission?: Record<string, number>;
}

export function mapDrfProfile(raw: DrfProfile): AdmissionCandidateProfile {
  const firstSchool = raw.prior_schools?.[0];
  return {
    id: raw.id,
    userId: raw.user_id || undefined,
    nom: raw.nom,
    prenom: raw.prenom,
    email: raw.email,
    sexe: raw.sexe === 'F' ? 'FEMININ' : 'MASCULIN',
    nationalite: raw.nationalite || 'Haïtienne',
    telephone: raw.telephone || '',
    dateNaissance: raw.date_naissance,
    lieuNaissance: raw.lieu_naissance,
    nomParentResponsable: raw.parent_nom_complet || '',
    nif: raw.nif || '',
    ninu: raw.ninu || raw.cin || '',
    adresse: raw.adresse || '',
    departementGeographique: raw.departement || 'Ouest',
    ville: raw.commune || '',
    etablissementScolaire: firstSchool?.nom_ecole || '',
    anneeObtention: firstSchool
      ? String(firstSchool.annee_obtention || firstSchool.annee_fin || '')
      : '',
    ecoles: (raw.prior_schools || []).map<AdmissionPriorSchool>((s) => ({
      id: s.id,
      nom: s.nom_ecole,
      zone: s.commune || s.departement,
      anneeObtention: String(s.annee_obtention || s.annee_fin || ''),
      certificatNom: s.type_diplome || undefined,
    })),
    parcours: (raw.higher_tracks || []).map<AdmissionHigherTrack>((t) => {
      const upper = (t.niveau || '').toUpperCase();
      const niveau: AdmissionHigherTrack['niveau'] =
        upper === 'MASTER' || upper === 'DOCTORAT' || upper === 'LICENCE'
          ? (upper as AdmissionHigherTrack['niveau'])
          : 'AUTRE';
      return {
        id: t.id,
        etablissement: t.institution,
        niveau,
        programme: t.faculte_ou_domaine,
        anneeObtention: String(t.annee_fin || t.annee_debut || ''),
        typeDocument: t.diplome_obtenu || '',
      };
    }),
    documents: (raw.documents || []).map<AdmissionDocument>((d) => ({
      id: d.id,
      typeDocument: d.type,
      nomFichier: d.fichier_nom,
      dateTeleversement: d.date_ajout,
      dataUrl: d.fichier_data_url || undefined,
    })),
    dossierBase: raw.dossier_base ?? undefined,
  };
}

export function mapDrfApplication(raw: DrfApplication): AdmissionApplication {
  return {
    id: raw.id,
    numeroDossier: raw.numero_dossier,
    rang: 0,
    candidatId: raw.candidate_profile,
    entityId: raw.entity as EntityCode,
    optionNom: raw.option_concours,
    anneeAcademique: raw.annee_academique,
    horaire: raw.horaire_souhaite,
    salleId: raw.room || undefined,
    salleNom: raw.room_nom || undefined,
    seq: raw.seq,
    till: raw.till,
    dateDepot: raw.date_paiement,
    recuPaiementNom: raw.recu_paiement_nom || `Recu_${raw.numero_dossier}.pdf`,
    recuPaiementDataUrl: raw.recu_paiement_data_url || undefined,
    statut: raw.statut === 'IMMATRICULE' ? 'VALIDE' : raw.statut,
    motifRejet: raw.motif_rejet || undefined,
    dateInscription: raw.date_soumission,
    importeDansGP7: Boolean(raw.linked_student_id) || raw.statut === 'IMMATRICULE',
    studentIdGP7: raw.linked_student_id || undefined,
    resultat: raw.result
      ? {
          moyenne: raw.result.moyenne_generale,
          admis: raw.result.admis,
          publie: raw.result.publie,
          datePublication: raw.result.date_publication || undefined,
          rang: raw.result.rang ?? undefined,
          totalClasses: raw.result.total_classes ?? undefined,
          quotaApplique: raw.result.quota_applique ?? undefined,
          barreAdmission: raw.result.barre_admission ?? undefined,
          retenuParExAequo: Boolean(raw.result.retenu_par_ex_aequo),
          motifNonAdmission: raw.result.motif_non_admission || undefined,
          statutClassement: raw.result.statut_classement || 'PROVISOIRE',
          epreuves: raw.result.scores.map((s, idx) => ({
            id: s.id || `EPR-${idx + 1}`,
            matiere: s.matiere_libelle,
            note: s.note_sur_100,
            bareme: 100,
            coefficient: s.coefficient,
          })),
        }
      : undefined,
  };
}

export async function fetchAllAdmissionData(): Promise<{
  profiles: AdmissionCandidateProfile[];
  applications: AdmissionApplication[];
  rooms: AdmissionRoom[];
  drafts: AdmissionDraft[];
  auditLogs: AdmissionAuditEntry[];
  entityAdmissionSettings: Record<
    string,
    {
      inscriptionAdmissionOuverte: boolean;
      horairesAdmission: AdmissionShift[];
      optionsAdmission: string[];
      quotaPlacesAdmission: number;
      seuilMinimalAdmission: number;
      notePlancherEpreuveAdmission: number;
      quotasOptionsAdmission: Record<string, number>;
    }
  >;
}> {
  const [profilesRaw, appsRaw, roomsRaw, draftsRaw, auditRaw, entitiesRaw] = await Promise.all([
    fetchAllPages<DrfProfile>('/api/admissions/profiles/'),
    fetchAllPages<DrfApplication>('/api/admissions/applications/'),
    fetchAllPages<DrfRoom>('/api/admissions/rooms/'),
    fetchAllPages<DrfDraft>('/api/admissions/drafts/'),
    fetchAllPages<DrfAudit>('/api/admissions/audit-logs/').catch(() => [] as DrfAudit[]),
    fetchAllPages<DrfEntityConfigSummary>('/api/entites/').catch(() => [] as DrfEntityConfigSummary[]),
  ]);

  const entityAdmissionSettings: Record<
    string,
    {
      inscriptionAdmissionOuverte: boolean;
      horairesAdmission: AdmissionShift[];
      optionsAdmission: string[];
      quotaPlacesAdmission: number;
      seuilMinimalAdmission: number;
      notePlancherEpreuveAdmission: number;
      quotasOptionsAdmission: Record<string, number>;
    }
  > = {};
  entitiesRaw.forEach((ent) => {
    entityAdmissionSettings[ent.id] = {
      inscriptionAdmissionOuverte: ent.inscription_admission_ouverte ?? true,
      horairesAdmission:
        ent.horaires_admission && ent.horaires_admission.length > 0
          ? ent.horaires_admission
          : ['AM', 'PM'],
      optionsAdmission: Array.isArray(ent.options_admission) ? ent.options_admission : [],
      quotaPlacesAdmission: Number(ent.quota_places_admission) || 60,
      seuilMinimalAdmission: Number(ent.seuil_minimal_admission) || 0,
      notePlancherEpreuveAdmission: Number(ent.note_plancher_epreuve_admission) || 0,
      quotasOptionsAdmission:
        ent.quotas_options_admission && typeof ent.quotas_options_admission === 'object'
          ? ent.quotas_options_admission
          : {},
    };
  });

  return {
    profiles: profilesRaw.map(mapDrfProfile),
    applications: appsRaw.map(mapDrfApplication),
    rooms: roomsRaw.map((r) => ({
      id: r.id,
      entityId: r.entity as EntityCode,
      nom: r.nom,
      capacite: r.capacite,
      horaire: r.horaire,
    })),
    drafts: draftsRaw.map((d) => ({
      id: d.id,
      candidatId: d.candidate_profile,
      entityId: d.entity as EntityCode,
      optionNom: d.option_concours,
      anneeAcademique: '2025-2026',
      horaire: d.horaire_souhaite,
      seq: d.seq,
      till: d.till,
      dateDepot: d.date_paiement || '',
      dateModification: d.updated_at,
    })),
    auditLogs: auditRaw.map((a) => {
      const upper = (a.action || '').toUpperCase();
      let mappedAction: AdmissionAuditEntry['action'] = 'MODIFICATION_DOSSIER';
      if (upper.includes('SUPPRESS')) mappedAction = 'SUPPRESSION';
      else if (upper.includes('BLOQU') && upper.includes('VALID')) mappedAction = 'VALIDATION_BLOQUEE';
      else if (upper.includes('BLOQU') && upper.includes('IMMATRIC')) mappedAction = 'IMMATRICULATION_BLOQUEE';
      else if (upper.includes('DÉPÔT') || upper.includes('SOUMIS')) mappedAction = 'SOUMISSION';
      else if (upper.includes('VALIDE')) mappedAction = 'VALIDATION';
      else if (upper.includes('REJET')) mappedAction = 'REJET';
      else if (upper.includes('SALLE')) mappedAction = 'AFFECTATION_SALLE';
      else if (upper.includes('PUBLICATION LISTE')) mappedAction = 'PUBLICATION_CLASSEMENT';
      else if (upper.includes('CRITÈRES') || upper.includes('QUOTA')) mappedAction = 'CONFIG_QUOTA_CONCOURS';
      else if (upper.includes('RÉSULTAT') || upper.includes('RESULTAT')) mappedAction = 'MODIF_RESULTAT';
      else if (upper.includes('OUVERT') || upper.includes('PARAM')) mappedAction = 'OUVERTURE_ADMISSION';
      else if (upper.includes('IMMATRICUL')) mappedAction = 'IMMATRICULATION';
      return {
        id: a.id,
        horodatage: a.horodatage,
        utilisateur: a.acteur,
        entityId: a.entity_id as EntityCode,
        action: mappedAction,
        details: `${a.action} — ${a.details}`,
      };
    }),
    entityAdmissionSettings,
  };
}

export async function upsertAdmissionProfileApi(
  profile: AdmissionCandidateProfile
): Promise<AdmissionCandidateProfile> {
  const payload = {
    nom: profile.nom,
    prenom: profile.prenom,
    sexe: profile.sexe === 'FEMININ' ? 'F' : 'M',
    date_naissance: profile.dateNaissance,
    lieu_naissance: profile.lieuNaissance,
    nationalite: profile.nationalite || 'Haïtienne',
    etat_matrimonial: 'CELIBATAIRE',
    nif: profile.nif || '',
    ninu: profile.ninu || '',
    cin: profile.ninu || '',
    telephone: profile.telephone,
    email: profile.email,
    departement: profile.departementGeographique || 'Ouest',
    commune: profile.ville || 'Port-au-Prince',
    adresse: profile.adresse,
    parent_nom_complet: profile.nomParentResponsable || '',
  };

  const isTempId =
    !profile.id ||
    profile.id.startsWith('CAND-TMP') ||
    /^CAND-\d{10,}$/.test(profile.id) ||
    profile.id === '__NEW__';
  const isExisting = !isTempId;

  let saved: DrfProfile;
  if (isExisting) {
    try {
      saved = await apiRequest<DrfProfile>(`/api/admissions/profiles/${profile.id}/`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 404) {
        saved = await apiRequest<DrfProfile>('/api/admissions/profiles/', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      } else {
        throw err;
      }
    }
  } else {
    saved = await apiRequest<DrfProfile>('/api/admissions/profiles/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  const desiredSchoolIds = new Set(profile.ecoles.map((s) => s.id));
  const tempSchoolKeys = new Set(
    profile.ecoles
      .filter((s) => !s.id || /^ECO-\d+$/.test(s.id))
      .map((s) => `${s.nom}|${Number(s.anneeObtention) || 2024}`)
  );
  for (const existingSch of saved.prior_schools || []) {
    const key = `${existingSch.nom_ecole}|${existingSch.annee_fin}`;
    if (!desiredSchoolIds.has(existingSch.id) && !tempSchoolKeys.has(key)) {
      await apiRequest(`/api/admissions/profiles/${saved.id}/remove_prior_school/`, {
        method: 'POST',
        body: JSON.stringify({ id: existingSch.id }),
      });
    }
  }

  const remainingSchoolIds = new Set(
    (saved.prior_schools || [])
      .filter((s) => desiredSchoolIds.has(s.id))
      .map((s) => s.id)
  );
  const existingSchoolKeys = new Set(
    (saved.prior_schools || []).map((s) => `${s.nom_ecole}|${s.annee_fin}`)
  );
  for (const sch of profile.ecoles) {
    const yearFin = Number(sch.anneeObtention) || 2024;
    if (
      !remainingSchoolIds.has(sch.id) &&
      !existingSchoolKeys.has(`${sch.nom}|${yearFin}`)
    ) {
      await apiRequest(`/api/admissions/profiles/${saved.id}/add_prior_school/`, {
        method: 'POST',
        body: JSON.stringify({
          nom_ecole: sch.nom,
          departement: profile.departementGeographique || 'Ouest',
          commune: sch.zone || profile.ville || 'Port-au-Prince',
          niveau: 'Bacc II / Philo',
          annee_debut: Math.max(2000, yearFin - 4),
          annee_fin: yearFin,
          type_diplome: sch.certificatNom || 'Bacc II',
          annee_obtention: yearFin,
        }),
      });
    }
  }

  const desiredTrackIds = new Set(profile.parcours.map((t) => t.id));
  const desiredTrackKeys = new Set(
    profile.parcours.map((t) => `${t.etablissement}|${t.niveau}`)
  );
  for (const existingTrk of saved.higher_tracks || []) {
    const key = `${existingTrk.institution}|${existingTrk.niveau}`;
    if (!desiredTrackIds.has(existingTrk.id) && !desiredTrackKeys.has(key)) {
      await apiRequest(`/api/admissions/profiles/${saved.id}/remove_higher_track/`, {
        method: 'POST',
        body: JSON.stringify({ id: existingTrk.id }),
      });
    }
  }

  const existingTrackKeys = new Set(
    (saved.higher_tracks || []).map((t) => `${t.institution}|${t.niveau}`)
  );
  for (const trk of profile.parcours) {
    if (!existingTrackKeys.has(`${trk.etablissement}|${trk.niveau}`)) {
      await apiRequest(`/api/admissions/profiles/${saved.id}/add_higher_track/`, {
        method: 'POST',
        body: JSON.stringify({
          institution: trk.etablissement,
          faculte_ou_domaine: trk.programme,
          niveau: trk.niveau,
          annee_debut: Number(trk.anneeObtention) || 2023,
          annee_fin: Number(trk.anneeObtention) || null,
          termine: true,
          diplome_obtenu: trk.typeDocument || '',
        }),
      });
    }
  }

  const desiredDocIds = new Set(profile.documents.map((d) => d.id));
  const tempDocKeys = new Set(
    profile.documents
      .filter((d) => !d.id || /^DOC-\d{10,}$/.test(d.id))
      .map((d) => `${d.typeDocument}|${d.nomFichier}`)
  );
  for (const existingDoc of saved.documents || []) {
    const key = `${existingDoc.type}|${existingDoc.fichier_nom}`;
    if (!desiredDocIds.has(existingDoc.id) && !tempDocKeys.has(key)) {
      await apiRequest(`/api/admissions/profiles/${saved.id}/remove_document/`, {
        method: 'POST',
        body: JSON.stringify({ id: existingDoc.id }),
      });
    }
  }

  const remainingDocIds = new Set(
    (saved.documents || [])
      .filter((d) => desiredDocIds.has(d.id))
      .map((d) => d.id)
  );
  const existingDocKeys = new Set(
    (saved.documents || []).map((d) => `${d.type}|${d.fichier_nom}`)
  );
  for (const doc of profile.documents) {
    const isTempDoc = !doc.id || /^DOC-\d{10,}$/.test(doc.id);
    if (
      !remainingDocIds.has(doc.id) &&
      (!isTempDoc || !existingDocKeys.has(`${doc.typeDocument}|${doc.nomFichier}`))
    ) {
      await apiRequest(`/api/admissions/profiles/${saved.id}/add_document/`, {
        method: 'POST',
        body: JSON.stringify({
          type: doc.typeDocument,
          titre: `${doc.typeDocument} — ${doc.nomFichier}`,
          fichier_nom: doc.nomFichier,
          fichier_data_url: doc.dataUrl || null,
        }),
      });
    }
  }

  const refreshed = await apiRequest<DrfProfile>(`/api/admissions/profiles/${saved.id}/`);
  return mapDrfProfile(refreshed);
}

export async function removeAdmissionDocumentApi(
  profileId: string,
  docId: string
): Promise<void> {
  await apiRequest(`/api/admissions/profiles/${profileId}/remove_document/`, {
    method: 'POST',
    body: JSON.stringify({ id: docId }),
  });
}

export async function submitAdmissionApplicationApi(input: {
  candidatId: string;
  entityId: EntityCode;
  optionNom: string;
  anneeAcademique: string;
  horaire: AdmissionShift;
  seq: string;
  till: string;
  dateDepot: string;
  recuPaiementNom?: string;
  recuPaiementDataUrl?: string;
}): Promise<AdmissionApplication & { confirmationEmailSent?: boolean }> {
  const created = await apiRequest<DrfApplication & { confirmation_email_sent?: boolean }>(
    '/api/admissions/applications/',
    {
      method: 'POST',
      body: JSON.stringify({
        candidate_profile: input.candidatId,
        entity: input.entityId,
        option_concours: input.optionNom,
        annee_academique: input.anneeAcademique,
        horaire_souhaite: input.horaire,
        banque: 'Sogebank',
        seq: input.seq.replace(/\D/g, ''),
        till: input.till.replace(/\D/g, ''),
        date_paiement: input.dateDepot,
        recu_paiement_nom: input.recuPaiementNom || '',
        recu_paiement_data_url: input.recuPaiementDataUrl || null,
      }),
    }
  );
  return {
    ...mapDrfApplication(created),
    confirmationEmailSent: created.confirmation_email_sent,
  };
}

export async function deleteAdmissionApplicationApi(applicationId: string): Promise<void> {
  await apiRequest<void>(`/api/admissions/applications/${applicationId}/`, {
    method: 'DELETE',
  });
}

export async function validateOrRejectAdmissionApi(
  applicationId: string,
  decision: AdmissionApplicationStatus,
  motifRejet?: string
): Promise<AdmissionApplication> {
  const updated = await apiRequest<DrfApplication>(
    `/api/admissions/applications/${applicationId}/validate_or_reject/`,
    {
      method: 'POST',
      body: JSON.stringify({
        decision,
        motif_rejet: motifRejet || '',
      }),
    }
  );
  return mapDrfApplication(updated);
}

export async function assignAdmissionRoomApi(
  applicationId: string,
  roomId: string
): Promise<AdmissionApplication> {
  const updated = await apiRequest<DrfApplication>(
    `/api/admissions/applications/${applicationId}/assign_room/`,
    {
      method: 'POST',
      body: JSON.stringify({ room_id: roomId }),
    }
  );
  return mapDrfApplication(updated);
}

export async function saveAdmissionResultApi(
  applicationId: string,
  epreuves: AdmissionExamSubjectScore[],
  publie: boolean
) {
  return apiRequest(`/api/admissions/applications/${applicationId}/save_result/`, {
    method: 'POST',
    body: JSON.stringify({
      publie,
      scores: epreuves.map((e, idx) => ({
        matiere_code: `MAT_${idx + 1}`,
        matiere_libelle: e.matiere,
        coefficient: e.coefficient,
        note_sur_100: e.bareme > 0 ? Math.round((e.note / e.bareme) * 10000) / 100 : 0,
      })),
    }),
  });
}

export async function immatriculateFromAdmissionApi(
  applicationId: string
): Promise<{
  student_id: string;
  code_etudiant: string;
  carried_over_count?: number;
  carried_over_courses?: Array<{
    course_code: string;
    course_titre: string;
    moyenne_cours: number;
    source_code: string;
  }>;
}> {
  return apiRequest<{
    student_id: string;
    code_etudiant: string;
    carried_over_count?: number;
    carried_over_courses?: Array<{
      course_code: string;
      course_titre: string;
      moyenne_cours: number;
      source_code: string;
    }>;
  }>(`/api/admissions/applications/${applicationId}/immatriculate/`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function saveAdmissionDraftApi(input: {
  candidatId: string;
  entityId: EntityCode;
  optionNom: string;
  horaire: AdmissionShift;
  seq: string;
  till: string;
  dateDepot: string;
}): Promise<AdmissionDraft> {
  const saved = await apiRequest<DrfDraft>('/api/admissions/drafts/', {
    method: 'POST',
    body: JSON.stringify({
      candidate_profile: input.candidatId,
      entity: input.entityId,
      option_concours: input.optionNom,
      horaire_souhaite: input.horaire,
      seq: input.seq,
      till: input.till,
      date_paiement: input.dateDepot || null,
    }),
  });
  return {
    id: saved.id,
    candidatId: saved.candidate_profile,
    entityId: saved.entity as EntityCode,
    optionNom: saved.option_concours,
    anneeAcademique: '2025-2026',
    horaire: saved.horaire_souhaite,
    seq: saved.seq,
    till: saved.till,
    dateDepot: saved.date_paiement || '',
    dateModification: saved.updated_at,
  };
}

export async function deleteAdmissionDraftApi(draftId: string): Promise<void> {
  await apiRequest<void>(`/api/admissions/drafts/${draftId}/`, { method: 'DELETE' });
}

export async function createAdmissionRoomApi(input: {
  entityId: EntityCode;
  nom: string;
  capacite: number;
  horaire: AdmissionShift;
}): Promise<AdmissionRoom> {
  const created = await apiRequest<DrfRoom>('/api/admissions/rooms/', {
    method: 'POST',
    body: JSON.stringify({
      entity: input.entityId,
      nom: input.nom,
      capacite: input.capacite,
      horaire: input.horaire,
    }),
  });
  return {
    id: created.id,
    entityId: created.entity as EntityCode,
    nom: created.nom,
    capacite: created.capacite,
    horaire: created.horaire,
  };
}

export async function deleteAdmissionRoomApi(roomId: string): Promise<void> {
  await apiRequest<void>(`/api/admissions/rooms/${roomId}/`, { method: 'DELETE' });
}

export async function toggleEntityAdmissionOpenApi(
  entityId: EntityCode,
  open: boolean,
  horaires?: AdmissionShift[],
  optionsAdmission?: string[]
): Promise<void> {
  await apiRequest('/api/admissions/applications/toggle_entity_open/', {
    method: 'POST',
    body: JSON.stringify({
      entity_id: entityId,
      inscription_admission_ouverte: open,
      horaires_admission: horaires,
      ...(optionsAdmission !== undefined ? { options_admission: optionsAdmission } : {}),
    }),
  });
}

export async function updateEntityAdmissionCriteriaApi(
  entityId: EntityCode,
  criteria: {
    quotaPlacesAdmission: number;
    seuilMinimalAdmission: number;
    notePlancherEpreuveAdmission: number;
    quotasOptionsAdmission?: Record<string, number>;
  }
): Promise<void> {
  await apiRequest('/api/admissions/applications/update_concours_criteria/', {
    method: 'POST',
    body: JSON.stringify({
      entity_id: entityId,
      quota_places_admission: criteria.quotaPlacesAdmission,
      seuil_minimal_admission: criteria.seuilMinimalAdmission,
      note_plancher_epreuve_admission: criteria.notePlancherEpreuveAdmission,
      quotas_options_admission: criteria.quotasOptionsAdmission || {},
    }),
  });
}

export async function publishAdmissionRankingListApi(
  entityId: EntityCode,
  anneeAcademique: string,
  optionNom?: string
): Promise<{ published_count: number; admitted_count: number }> {
  return apiRequest<{ published_count: number; admitted_count: number }>(
    '/api/admissions/applications/publish_ranking_list/',
    {
      method: 'POST',
      body: JSON.stringify({
        entity_id: entityId,
        annee_academique: anneeAcademique,
        ...(optionNom ? { option_concours: optionNom } : {}),
      }),
    }
  );
}
