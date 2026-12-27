import type { Album, Lang, Package, PhotoItem } from "../data";

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  code?: string;
  data?: unknown;

  constructor(status: number, message: string, code?: string, data?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

interface ApiEventPhoto {
  id: string;
  original_filename: string;
  content_type: string;
  file_size_bytes: number;
  width: number;
  height: number;
  preview_url: string;
  thumbnail_url: string;
  sort_order: number;
  is_cover: boolean;
  face_index_status: string;
  faces_detected: number;
  created_at: string;
  download_url?: string;
  similarity?: number;
}

interface ApiEvent {
  id: string;
  slug: string;
  code: string;
  name_en: string;
  name_ar: string;
  date_label_en: string;
  date_label_ar: string;
  event_date: string | null;
  venue_en: string;
  venue_ar: string;
  tag_en: string;
  tag_ar: string;
  description_en: string;
  description_ar: string;
  access_mode: "public" | "pin_protected" | "face_only";
  watermark_enabled: boolean;
  is_published: boolean;
  photo_count: number;
  indexed_count: number;
  cover_thumbnail_url: string;
  created_at: string;
  photos?: ApiEventPhoto[];
  face_search_required?: boolean;
}

interface ApiPackage {
  id: number;
  slug: string;
  name_en: string;
  name_ar: string;
  tag_en: string;
  tag_ar: string;
  price_qar: number;
  is_featured: boolean;
  items_en: string[];
  items_ar: string[];
  sort_order: number;
}

export interface FaceSearchMatch {
  id: string;
  previewUrl: string;
  thumbnailUrl: string;
  downloadUrl: string;
  filename: string;
  similarity: number;
}

export interface BookingPayload {
  customer_name: string;
  phone_whatsapp: string;
  event_date: string;
  package: number | null;
  notes: string;
  preferred_language: Lang;
}

function resolveMediaUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("blob:") || url.startsWith("data:")) {
    return url;
  }
  return API_BASE ? `${API_BASE}${url.startsWith("/") ? "" : "/"}${url}` : url;
}

function mapPhoto(p: ApiEventPhoto): PhotoItem {
  const previewUrl = resolveMediaUrl(p.preview_url || p.thumbnail_url);
  const thumbnailUrl = resolveMediaUrl(p.thumbnail_url || p.preview_url);
  return {
    id: p.id,
    filename: p.original_filename,
    previewUrl,
    thumbnailUrl,
    downloadUrl: p.download_url ? resolveMediaUrl(p.download_url) : undefined,
  };
}

function mapEvent(e: ApiEvent): Album {
  const mappedPhotos = (e.photos ?? []).map(mapPhoto);
  const coverUrl = resolveMediaUrl(e.cover_thumbnail_url) || mappedPhotos[0]?.thumbnailUrl || "";
  return {
    id: e.slug,
    uuid: e.id,
    code: e.code,
    name: e.name_en,
    arName: e.name_ar,
    date: e.date_label_en || e.event_date || "Wedding",
    arDate: e.date_label_ar || e.event_date || "حفل زفاف",
    venue: e.venue_en,
    arVenue: e.venue_ar,
    tag: { en: e.tag_en, ar: e.tag_ar },
    description: { en: e.description_en, ar: e.description_ar },
    coverUrl,
    photoCount: e.photo_count ?? mappedPhotos.length,
    accessMode: e.access_mode,
    faceSearchRequired: Boolean(e.face_search_required),
    photos: mappedPhotos.map((p) => p.previewUrl),
    photoItems: mappedPhotos,
  };
}

function mapPackage(p: ApiPackage): Package {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name_en as Package["name"],
    arName: p.name_ar,
    tag: p.tag_en,
    arTag: p.tag_ar,
    price: p.price_qar,
    featured: p.is_featured,
    items: p.items_en ?? [],
    arItems: p.items_ar ?? [],
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${API_BASE}/api/v1${path}`;
  const res = await fetch(url, init);
  const contentType = res.headers.get("content-type") ?? "";
  const body = contentType.includes("application/json") ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const code = body && typeof body === "object" && "code" in body ? String(body.code) : undefined;
    const detail =
      body && typeof body === "object" && "detail" in body
        ? String(body.detail)
        : `Request failed with status ${res.status}`;
    throw new ApiError(res.status, detail, code, body);
  }
  return body as T;
}

const EVENT_TOKEN_PREFIX = "suhail-event-token:";
const QR_TOKEN_PREFIX = "suhail-qr-token:";

export function getSavedEventToken(slug: string): string {
  try {
    return sessionStorage.getItem(`${EVENT_TOKEN_PREFIX}${slug}`) ?? "";
  } catch {
    return "";
  }
}

export function saveEventToken(slug: string, token: string): void {
  try {
    sessionStorage.setItem(`${EVENT_TOKEN_PREFIX}${slug}`, token);
  } catch {
    /* ignore storage errors */
  }
}

export function getSavedQrToken(slug: string): string {
  try {
    return sessionStorage.getItem(`${QR_TOKEN_PREFIX}${slug}`) ?? "";
  } catch {
    return "";
  }
}

export function saveQrToken(slug: string, token: string): void {
  try {
    sessionStorage.setItem(`${QR_TOKEN_PREFIX}${slug}`, token);
  } catch {
    /* ignore storage errors */
  }
}

export async function fetchEvents(query?: string): Promise<Album[]> {
  const params = query?.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
  const data = await request<Paginated<ApiEvent> | ApiEvent[]>(`/events/${params}`);
  const list = Array.isArray(data) ? data : data.results;
  return list.map(mapEvent);
}

export async function fetchEventDetail(slug: string, qrToken?: string): Promise<Album> {
  const pinToken = getSavedEventToken(slug);
  const activeQrToken = qrToken?.trim() || getSavedQrToken(slug);
  if (qrToken?.trim()) {
    saveQrToken(slug, qrToken.trim());
  }
  const headers: Record<string, string> = {};
  if (pinToken) headers["X-Event-Token"] = pinToken;
  const query = activeQrToken ? `?token=${encodeURIComponent(activeQrToken)}` : "";
  const data = await request<ApiEvent>(`/events/${encodeURIComponent(slug)}/${query}`, { headers });
  return mapEvent(data);
}

export async function verifyEventPin(slug: string, pin: string): Promise<string> {
  const data = await request<{ event_token: string; expires_in: number }>(
    `/events/${encodeURIComponent(slug)}/verify-pin/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    },
  );
  saveEventToken(slug, data.event_token);
  return data.event_token;
}

export async function fetchPhotoDownloadUrl(slug: string, photoId: string): Promise<{ downloadUrl: string; filename: string }> {
  const pinToken = getSavedEventToken(slug);
  const qrToken = getSavedQrToken(slug);
  const headers: Record<string, string> = {};
  if (pinToken) headers["X-Event-Token"] = pinToken;
  const query = qrToken ? `?token=${encodeURIComponent(qrToken)}` : "";
  const data = await request<{ download_url: string; filename: string }>(
    `/events/${encodeURIComponent(slug)}/photos/${encodeURIComponent(photoId)}/download/${query}`,
    { headers },
  );
  return {
    downloadUrl: resolveMediaUrl(data.download_url),
    filename: data.filename,
  };
}

export async function fetchPackages(): Promise<Package[]> {
  const data = await request<Paginated<ApiPackage> | ApiPackage[]>("/packages/");
  const list = Array.isArray(data) ? data : data.results;
  return list.map(mapPackage);
}

export async function submitBooking(payload: BookingPayload): Promise<{ id: string }> {
  return request<{ id: string }>("/bookings/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function searchFaces(selfie: Blob, eventSlug?: string | null): Promise<FaceSearchMatch[]> {
  const form = new FormData();
  form.append("selfie", selfie, "selfie.jpg");
  if (eventSlug) form.append("event", eventSlug);

  const data = await request<{
    matches_count: number;
    results: ApiEventPhoto[];
  }>("/face-search/", {
    method: "POST",
    body: form,
  });

  return data.results.map((p) => ({
    id: p.id,
    filename: p.original_filename,
    previewUrl: resolveMediaUrl(p.preview_url || p.thumbnail_url),
    thumbnailUrl: resolveMediaUrl(p.thumbnail_url || p.preview_url),
    downloadUrl: resolveMediaUrl(p.download_url || p.preview_url || p.thumbnail_url),
    similarity: p.similarity ?? 1,
  }));
}
