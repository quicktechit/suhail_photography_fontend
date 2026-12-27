import type { AdminEventPhoto, PaginatedResponse, PhotoStatus } from '../admin/types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'suhail_admin_access_token';
const REFRESH_KEY = 'suhail_admin_refresh_token';

export class AdminApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function resolveAdminMediaUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return API_BASE ? `${API_BASE}${url.startsWith('/') ? '' : '/'}${url}` : url;
}

export function getAccessToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setTokens(access: string, refresh?: string): void {
  localStorage.setItem(TOKEN_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearTokens(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export async function loginStudio(username: string, password: string): Promise<void> {
  const resp = await fetch(`${API_BASE}/api/v1/auth/token/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!resp.ok) {
    throw new Error('Invalid studio credentials.');
  }
  const data = await resp.json();
  setTokens(data.access, data.refresh);
}

async function refreshAccessToken(): Promise<boolean> {
  const refresh = localStorage.getItem(REFRESH_KEY);
  if (!refresh) return false;
  const resp = await fetch(`${API_BASE}/api/v1/auth/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  });
  if (!resp.ok) {
    clearTokens();
    return false;
  }
  const data = await resp.json();
  setTokens(data.access, data.refresh);
  return true;
}

export async function apiFetch<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAccessToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let resp = await fetch(`${API_BASE}${path}`, { ...init, headers });

  if (resp.status === 401 && (await refreshAccessToken())) {
    headers.set('Authorization', `Bearer ${getAccessToken()}`);
    resp = await fetch(`${API_BASE}${path}`, { ...init, headers });
  }

  if (!resp.ok) {
    const body = await resp.json().catch(() => ({}));
    throw new AdminApiError(resp.status, body.detail || `Request failed with status ${resp.status}`);
  }

  if (resp.status === 204) {
    return undefined as T;
  }

  const text = await resp.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function fetchAlbumPhotos(
  slug: string,
  options: { page?: number; status?: PhotoStatus | '' } = {}
): Promise<PaginatedResponse<AdminEventPhoto>> {
  const params = new URLSearchParams();
  if (options.page && options.page > 1) {
    params.set('page', String(options.page));
  }
  if (options.status) {
    params.set('status', options.status);
  }
  const query = params.toString();
  const path = `/api/v1/public/events/${encodeURIComponent(slug)}/photos/${query ? `?${query}` : ''}`;
  return apiFetch<PaginatedResponse<AdminEventPhoto>>(path);
}

export async function fetchAlbumPhotoDetail(slug: string, photoId: string): Promise<AdminEventPhoto> {
  return apiFetch<AdminEventPhoto>(
    `/api/v1/public/events/${encodeURIComponent(slug)}/photos/${encodeURIComponent(photoId)}/`
  );
}

export async function deleteAlbumPhoto(slug: string, photoId: string): Promise<void> {
  return apiFetch<void>(
    `/api/v1/public/events/${encodeURIComponent(slug)}/photos/${encodeURIComponent(photoId)}/`,
    { method: 'DELETE' }
  );
}

export interface EventQrLink {
  id: number;
  token: string;
  expires_at: string;
  is_revoked?: boolean;
  created_at?: string;
  share_url: string;
}

export async function fetchEventQrLinks(eventIdOrSlug: string): Promise<EventQrLink[]> {
  return apiFetch<EventQrLink[]>(
    `/api/v1/events/${encodeURIComponent(eventIdOrSlug)}/qr-links/`
  );
}

export async function createEventQrLink(
  eventIdOrSlug: string,
  expiresInMinutes: number
): Promise<EventQrLink> {
  return apiFetch<EventQrLink>(
    `/api/v1/events/${encodeURIComponent(eventIdOrSlug)}/qr-links/`,
    {
      method: 'POST',
      body: JSON.stringify({ expires_in_minutes: expiresInMinutes }),
    }
  );
}

export async function revokeEventQrLink(tokenId: number): Promise<{ status: string }> {
  return apiFetch<{ status: string }>(
    `/api/v1/qr-links/${tokenId}/revoke/`,
    { method: 'POST' }
  );
}
