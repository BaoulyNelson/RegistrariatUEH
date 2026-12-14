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
  if (!memoryRefreshToken) return false;
  try {
    const res = await fetch(buildUrl('/api/auth/token/refresh/'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: memoryRefreshToken }),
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
  const { skipAuth, headers, ...rest } = options;
  const reqHeaders = new Headers(headers || {});
  if (!reqHeaders.has('Content-Type') && !(rest.body instanceof FormData)) {
    reqHeaders.set('Content-Type', 'application/json');
  }
  if (!skipAuth && memoryAccessToken) {
    reqHeaders.set('Authorization', `Bearer ${memoryAccessToken}`);
  }

  let res = await fetch(buildUrl(path), { ...rest, headers: reqHeaders });
  if (res.status === 401 && !skipAuth && memoryRefreshToken) {
    const refreshed = await refreshAccessToken();
    if (refreshed && memoryAccessToken) {
      reqHeaders.set('Authorization', `Bearer ${memoryRefreshToken ? memoryAccessToken : ''}`);
      res = await fetch(buildUrl(path), { ...rest, headers: reqHeaders });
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
}

export interface ApiAuthResponse {
  access?: string;
  refresh?: string;
  user?: ApiAuthUser;
  requires2FA?: boolean;
  requiresPasswordChange?: boolean;
}

export async function loginViaApi(identifier: string, password: string): Promise<ApiAuthResponse> {
  const res = await apiRequest<ApiAuthResponse>('/api/auth/login/', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({ identifier, password }),
  });
  if (res.access) {
    setAuthTokens(res.access, res.refresh || null);
  }
  return res;
}

export async function verifyTwoFactorViaApi(userId: string, code: string): Promise<ApiAuthResponse> {
  const res = await apiRequest<ApiAuthResponse>('/api/auth/verify-2fa/', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({ user_id: userId, code }),
  });
  if (res.access) {
    setAuthTokens(res.access, res.refresh || null);
  }
  return res;
}

export async function firstLoginPasswordViaApi(userId: string, newPassword: string): Promise<ApiAuthResponse> {
  const res = await apiRequest<ApiAuthResponse>('/api/auth/first-login-password/', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({ user_id: userId, new_password: newPassword }),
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
}): Promise<ApiAuthResponse> {
  const res = await apiRequest<ApiAuthResponse>('/api/auth/google/', {
    method: 'POST',
    skipAuth: true,
    body: JSON.stringify({
      google_email: params.googleEmail,
      google_name: params.googleName || '',
      fallback_role: params.fallbackRole || 'ETUDIANT',
      fallback_entity: params.fallbackEntity || 'FAMV',
    }),
  });
  if (res.access) {
    setAuthTokens(res.access, res.refresh || null);
  }
  return res;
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
