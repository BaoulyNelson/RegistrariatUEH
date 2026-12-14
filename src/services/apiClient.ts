// Client HTTP JWT en mémoire vive pour connecter GP7 Web à l'API Django REST Framework
// Aucun jeton ni aucune donnée métier n'est stocké dans localStorage en mode API réelle.

export const API_BASE_URL: string = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export const IS_BACKEND_API_MODE: boolean =
  String(import.meta.env.VITE_USE_BACKEND_API || '').toLowerCase() === 'true' ||
  Boolean(API_BASE_URL);

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;

export function setAuthTokens(access: string | null, refresh?: string | null): void {
  memoryAccessToken = access;
  if (refresh !== undefined) {
    memoryRefreshToken = refresh;
  }
}

export function clearAuthTokens(): void {
  memoryAccessToken = null;
  memoryRefreshToken = null;
}

export function hasAuthToken(): boolean {
  return Boolean(memoryAccessToken);
}

function buildUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalized}` : normalized;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback;
  const obj = payload as Record<string, unknown>;
  if (typeof obj.detail === 'string' && obj.detail.trim()) return obj.detail;
  if (Array.isArray(obj.missing) && obj.missing.length > 0) {
    return `${obj.detail || 'Dossier incomplet'} : ${obj.missing.join(', ')}`;
  }
  const firstKey = Object.keys(obj)[0];
  if (firstKey) {
    const val = obj[firstKey];
    if (Array.isArray(val) && typeof val[0] === 'string') return `${firstKey} : ${val[0]}`;
    if (typeof val === 'string') return `${firstKey} : ${val}`;
  }
  return fallback;
}

async function refreshAccessToken(): Promise<boolean> {
  try {
    const res = await fetch(buildUrl('/api/auth/token/refresh/'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'GP7-Web',
      },
      body: JSON.stringify(memoryRefreshToken ? { refresh: memoryRefreshToken } : {}),
    });
    if (!res.ok) {
      clearAuthTokens();
      return false;
    }
    const data = (await res.json()) as { access?: string };
    if (data.access) {
      memoryAccessToken = data.access;
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export class ApiRequestError extends Error {
  status: number;
  payload: Record<string, unknown> | null;

  constructor(message: string, status: number, payload: Record<string, unknown> | null = null) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.payload = payload;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<T> {
  const { skipAuth, headers, credentials, ...rest } = options;
  const reqHeaders = new Headers(headers || {});
  if (!reqHeaders.has('Content-Type') && !(rest.body instanceof FormData)) {
    reqHeaders.set('Content-Type', 'application/json');
  }
  reqHeaders.set('X-Requested-With', 'GP7-Web');
  if (!skipAuth && memoryAccessToken) {
    reqHeaders.set('Authorization', `Bearer ${memoryAccessToken}`);
  }

  let res = await fetch(buildUrl(path), {
    ...rest,
    credentials: credentials ?? 'include',
    headers: reqHeaders,
  });
  if (res.status === 401 && !skipAuth) {
    const refreshed = await refreshAccessToken();
    if (refreshed && memoryAccessToken) {
      reqHeaders.set('Authorization', `Bearer ${memoryAccessToken}`);
      res = await fetch(buildUrl(path), {
        ...rest,
        credentials: credentials ?? 'include',
        headers: reqHeaders,
      });
    }
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await res.json().catch(() => null)
    : await res.text().catch(() => null);

  if (!res.ok) {
    const objPayload = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
    throw new ApiRequestError(
      extractErrorMessage(data, `Erreur serveur HTTP ${res.status}`),
      res.status,
      objPayload
    );
  }

  return data as T;
}

export interface PaginatedListResponse<T> {
  count?: number;
  next?: string | null;
  previous?: string | null;
  results?: T[];
}

function normalizeNextPath(nextUrl: string): string {
  try {
    if (nextUrl.startsWith('http://') || nextUrl.startsWith('https://')) {
      const u = new URL(nextUrl);
      return `${u.pathname}${u.search}`;
    }
  } catch {
    // ignore URL parse error and fall back to string
  }
  return nextUrl.startsWith('/') ? nextUrl : `/${nextUrl}`;
}

export async function fetchAllPages<T>(path: string, maxPages = 200): Promise<T[]> {
  const collected: T[] = [];
  let nextPath: string | null = path;
  let pageCount = 0;

  while (nextPath && pageCount < maxPages) {
    pageCount += 1;
    const data: T[] | PaginatedListResponse<T> = await apiRequest<T[] | PaginatedListResponse<T>>(nextPath);
    if (Array.isArray(data)) {
      collected.push(...data);
      break;
    }
    if (data && Array.isArray(data.results)) {
      collected.push(...data.results);
      nextPath = data.next ? normalizeNextPath(data.next) : null;
    } else {
      break;
    }
  }

  return collected;
}

export interface ApiAuthUser {
  id: string;
  email: string;
  nom_complet: string;
  first_name?: string;
  last_name?: string;
  role: string;
  entity_id: string;
  admitted_entities?: string[];
  linked_student_id?: string | null;
  linked_professor_id?: string | null;
  actif: boolean;
  email_verifie?: boolean;
  double_facteur_active: boolean;
  doit_changer_mot_de_passe: boolean;
  role_editorial?: string;
  pin_code?: string;
}

export interface ApiAuthResponse {
  access?: string;
  refresh?: string;
  user?: ApiAuthUser;
  requires2FA?: boolean;
  requiresPasswordChange?: boolean;
}

export async function loginViaApi(
  identifier: string,
  password: string,
  remember = true
): Promise<ApiAuthResponse> {
  const res = await apiRequest<ApiAuthResponse>('/api/auth/login/', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({ identifier, password, remember }),
  });
  if (res.access) {
    setAuthTokens(res.access, res.refresh || null);
  }
  return res;
}

export async function verifyTwoFactorViaApi(
  userId: string,
  code: string,
  remember = true
): Promise<ApiAuthResponse> {
  const res = await apiRequest<ApiAuthResponse>('/api/auth/verify-2fa/', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({ user_id: userId, code, remember }),
  });
  if (res.access) {
    setAuthTokens(res.access, res.refresh || null);
  }
  return res;
}

export async function firstLoginPasswordViaApi(
  userId: string,
  newPassword: string,
  remember = true
): Promise<ApiAuthResponse> {
  const res = await apiRequest<ApiAuthResponse>('/api/auth/first-login-password/', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({ user_id: userId, new_password: newPassword, remember }),
  });
  if (res.access) {
    setAuthTokens(res.access, res.refresh || null);
  }
  return res;
}

export async function googleAuthViaApi(params: {
  googleEmail: string;
  googleName?: string;
  fallbackRole?: string;
  fallbackEntity?: string;
  remember?: boolean;
}): Promise<ApiAuthResponse> {
  const res = await apiRequest<ApiAuthResponse>('/api/auth/google/', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({
      google_email: params.googleEmail,
      google_name: params.googleName || '',
      fallback_role: params.fallbackRole || 'ETUDIANT',
      fallback_entity: params.fallbackEntity || 'FAMV',
      remember: params.remember ?? true,
    }),
  });
  if (res.access) {
    setAuthTokens(res.access, res.refresh || null);
  }
  return res;
}

export async function restoreSessionViaApi(): Promise<ApiAuthResponse | null> {
  try {
    const res = await fetch(buildUrl('/api/auth/refresh/'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'GP7-Web',
      },
      body: JSON.stringify({}),
    });
    if (!res.ok) {
      clearAuthTokens();
      return null;
    }
    const data = (await res.json()) as ApiAuthResponse;
    if (data.access && data.user) {
      setAuthTokens(data.access, null);
      return data;
    }
    return null;
  } catch {
    return null;
  }
}

export async function logoutViaApi(): Promise<void> {
  try {
    await fetch(buildUrl('/api/auth/logout/'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'GP7-Web',
      },
      body: JSON.stringify({}),
    });
  } catch {
    // Ignore network error on logout
  } finally {
    clearAuthTokens();
  }
}

export interface ApiUserInvitation {
  id: string;
  user_id?: string;
  email: string;
  nom_complet?: string;
  role: string;
  entity_id: string;
  titre_poste?: string;
  role_editorial?: string;
  status: 'EN_ATTENTE' | 'ACCEPTEE' | 'REVOQUEE' | 'EXPIREE';
  invited_by_name?: string;
  expires_at: string;
  accepted_at?: string | null;
  revoked_at?: string | null;
  email_sent: boolean;
  email_error?: string;
  created_at: string;
}

export interface ApiInvitePayload {
  email: string;
  role: string;
  entity_id?: string;
  nom_complet?: string;
  titre_poste?: string;
  role_editorial?: string;
  expires_in_days?: number;
}

export interface ApiVerifyInvitationResponse {
  valid: boolean;
  detail?: string;
  status?: string;
  invitation?: {
    id: string;
    email: string;
    nom_complet: string;
    role: string;
    entity_id: string;
    titre_poste?: string;
    expires_at: string;
  };
}

export async function fetchInvitationsViaApi(): Promise<ApiUserInvitation[]> {
  const data = await apiRequest<ApiUserInvitation[] | { results: ApiUserInvitation[] }>(
    '/api/auth/invitations/'
  );
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.results) ? data.results : [];
}

export async function inviteUserViaApi(payload: ApiInvitePayload): Promise<{
  invitation: ApiUserInvitation;
  activation_link: string;
}> {
  return apiRequest('/api/auth/invitations/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function bulkInviteUsersViaApi(invitations: ApiInvitePayload[]): Promise<{
  sent_count: number;
  error_count: number;
  created: Array<{ invitation: ApiUserInvitation; activation_link: string }>;
  errors: Array<{ index: number; email: string; detail: string }>;
}> {
  return apiRequest('/api/auth/invitations/bulk/', {
    method: 'POST',
    body: JSON.stringify({ invitations }),
  });
}

export async function resendInvitationViaApi(invitationId: string): Promise<{
  invitation: ApiUserInvitation;
  activation_link: string;
}> {
  return apiRequest(`/api/auth/invitations/${encodeURIComponent(invitationId)}/resend/`, {
    method: 'POST',
  });
}

export async function revokeInvitationViaApi(invitationId: string): Promise<ApiUserInvitation> {
  return apiRequest(`/api/auth/invitations/${encodeURIComponent(invitationId)}/revoke/`, {
    method: 'POST',
  });
}

export async function verifyInvitationTokenViaApi(
  token: string
): Promise<ApiVerifyInvitationResponse> {
  return apiRequest(`/api/auth/invitations/verify/?token=${encodeURIComponent(token)}`, {
    method: 'GET',
    skipAuth: true,
  });
}

export async function acceptInvitationViaApi(params: {
  token: string;
  newPassword: string;
  nomComplet?: string;
}): Promise<ApiAuthResponse> {
  const res = await apiRequest<ApiAuthResponse>('/api/auth/invitations/accept/', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({
      token: params.token,
      new_password: params.newPassword,
      nom_complet: params.nomComplet || '',
    }),
  });
  if (res.access) {
    setAuthTokens(res.access, res.refresh || null);
  }
  return res;
}

export async function registerCandidateViaApi(params: {
  prenom: string;
  nom: string;
  email: string;
  password: string;
  acceptTerms: boolean;
}): Promise<{
  detail: string;
  email: string;
  email_sent: boolean;
  expires_at: string;
  verification_link?: string;
}> {
  return apiRequest('/api/auth/register/', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({
      prenom: params.prenom,
      nom: params.nom,
      email: params.email,
      password: params.password,
      accept_terms: params.acceptTerms,
    }),
  });
}

export async function verifyEmailViaApi(
  token: string
): Promise<ApiAuthResponse & { verified?: boolean }> {
  const res = await apiRequest<ApiAuthResponse & { verified?: boolean }>(
    '/api/auth/verify-email/',
    {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ token }),
    }
  );
  if (res.access) {
    setAuthTokens(res.access, res.refresh || null);
  }
  return res;
}

export async function resendVerificationViaApi(email: string): Promise<{
  detail: string;
  verification_link?: string;
}> {
  return apiRequest('/api/auth/resend-verification/', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({ email }),
  });
}

export interface PublicSampleAct {
  id: string;
  numeroSerie: string;
  codeVerificationQR: string;
  type: string;
  entitySigle: string;
  dateEmission: string;
}

export interface PublicOverviewResponse {
  platformConfig: {
    nomApplication: string;
    sousTitrePlateforme: string;
    nomInstitution: string;
    directionCentrale: string;
    republiqueIntitule: string;
    deviseNationale: string;
    logoPlateformeDataUrl?: string;
    couleurPrimaire: string;
    portailAdmissionUrl: string;
    emailSupportDreg: string;
    telephoneSupportDreg: string;
    adresseRecteur: string;
    anneeAcademiqueActive: string;
    modeMaintenance: boolean;
    messageMaintenance: string;
    banniereGlobaleActive: boolean;
    banniereGlobaleTexte: string;
  };
  entities: Array<Record<string, unknown>>;
  programs: Array<{
    id: string;
    entityId: string;
    departement: string;
    code: string;
    nom: string;
    type: 'PROPEDEUTIQUE' | 'SPECIALITE';
    niveau: string;
    dureeAnnees: number;
    creditsTotalRequis: number;
    actif: boolean;
  }>;
  periods: Array<{
    id: string;
    entityId: string;
    entitySigle?: string;
    anneeAcademique: string;
    code: string;
    nom: string;
    type: 'QUADRIMESTRE' | 'SESSION' | 'REPRISE';
    dateDebut: string;
    dateFin: string;
    inscriptionOuverte: boolean;
    modificationChoixOuverte: boolean;
    notesPubliees: boolean;
    statut: 'CLOTUREE' | 'EN_COURS' | 'A_VENIR';
  }>;
  announcements: Array<{
    id: string;
    titre: string;
    contenu: string;
    entityId: string;
    destinataires: string;
    datePublication: string;
    auteur: string;
    priorite: string;
  }>;
  articles: Array<{
    id: string;
    entityId: string;
    entitySigle?: string;
    titre: string;
    categorie: string;
    resume: string;
    contenu: string;
    auteurNom: string;
    datePublication: string;
    vues: number;
  }>;
  stats: {
    students: number;
    courses: number;
    acts: number;
    entities: number;
    passRate: number;
  };
  sampleActs: PublicSampleAct[];
}

export interface PublicActVerificationResult {
  valid: boolean;
  statut: 'VALIDE' | 'REVOQUE';
  numeroSerie: string;
  codeVerificationQR: string;
  type: 'RELEVE_NOTES' | 'ATTESTATION_REUSSITE' | 'DIPLOME';
  etudiant: string;
  codeEtudiant: string;
  entite: string;
  entityId?: string;
  programme: string;
  periodNom?: string;
  dateEmission: string;
  signataire: string;
  mention?: string;
  moyenneGenerale?: number | null;
}

export interface PublicContactPayload {
  nom: string;
  email: string;
  destinataire: string;
  sujet: string;
  message: string;
}

export interface PublicContactResponse {
  id: string;
  reference: string;
  destinataire: string;
  destinataireLabel: string;
  sujet: string;
  emailEnvoye: boolean;
  detail: string;
}

export async function fetchPublicOverviewViaApi(): Promise<PublicOverviewResponse> {
  return apiRequest<PublicOverviewResponse>('/api/entites/public/overview/', {
    method: 'GET',
    skipAuth: true,
  });
}

export async function verifyPublicActViaApi(
  code: string
): Promise<PublicActVerificationResult | null> {
  try {
    return await apiRequest<PublicActVerificationResult>(
      `/api/actes/verify/?code=${encodeURIComponent(code.trim())}`,
      {
        method: 'GET',
        skipAuth: true,
      }
    );
  } catch (err) {
    if (err instanceof ApiRequestError && err.status === 404) {
      return null;
    }
    throw err;
  }
}

export async function submitPublicContactViaApi(
  payload: PublicContactPayload
): Promise<PublicContactResponse> {
  return apiRequest<PublicContactResponse>('/api/portail/public/contact/', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify(payload),
  });
}
