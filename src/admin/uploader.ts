import { apiFetch, getAccessToken } from '../api/adminClient';
import type { PresignInstruction, PresignResponse, StudioEvent } from './types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

function sha256Fallback(data: Uint8Array): string {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = data.length * 8;
  const padLen = ((data.length + 8) >> 6) * 64 + 64;
  const padded = new Uint8Array(padLen);
  padded.set(data);
  padded[data.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(padLen - 4, bitLen >>> 0, false);

  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < padLen; offset += 64) {
    for (let i = 0; i < 16; i++) W[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export async function computeSha256(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  // Web Crypto subtle.digest is unavailable in insecure HTTP contexts (e.g. local IP).
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return sha256Fallback(new Uint8Array(buf));
}

async function uploadWithRetry(url: string, body: Blob, headers?: Record<string, string>, retries = 3): Promise<Response> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const resp = await fetch(url, { method: 'PUT', body, headers });
      if (resp.ok) return resp;
      if (attempt === retries) throw new Error(`S3 PUT failed (${resp.status})`);
    } catch (err) {
      if (attempt === retries) throw err;
    }
    await new Promise((r) => setTimeout(r, 600 * attempt));
  }
  throw new Error('Upload failed after retries');
}

export interface BulkUploadProgress {
  clientId: string;
  filename: string;
  status: 'hashing' | 'uploading' | 'skipped' | 'confirmed' | 'error';
  progress: number;
  error?: string;
}

interface DirectUploadResponse {
  event_slug: string;
  uploaded_count: number;
  duplicates_skipped: number;
  error_count: number;
  duplicates?: Array<{ filename: string; reason: string }>;
  errors?: Array<{ filename: string; error: string }>;
  detail?: string;
}

async function uploadDirectFilesToDjango(
  eventSlug: string,
  files: File[],
  state: BulkUploadProgress[],
  emit: () => void,
  concurrency: number
): Promise<{ batchId: string; confirmedCount: number; duplicatesSkipped: number }> {
  let cursor = 0;
  let confirmedCount = 0;
  let duplicatesSkipped = 0;

  async function directWorker() {
    while (cursor < files.length) {
      const idx = cursor++;
      const file = files[idx];
      const s = state[idx];
      s.status = 'uploading';
      s.progress = 10;
      emit();

      try {
        const form = new FormData();
        form.append('files', file);
        form.append('sort_order', String(idx));

        const token = getAccessToken();
        const headers = new Headers();
        if (token) headers.set('Authorization', `Bearer ${token}`);

        const resp = await fetch(`${API_BASE}/api/v1/studio/events/${eventSlug}/photos/upload/`, {
          method: 'POST',
          headers,
          body: form,
        });

        const data = (await resp.json().catch(() => ({}))) as DirectUploadResponse;

        if (!resp.ok) {
          const msg = data.errors?.[0]?.error || data.detail || `Upload failed (${resp.status})`;
          throw new Error(msg);
        }

        if (data.duplicates_skipped > 0 && data.uploaded_count === 0) {
          s.status = 'skipped';
          s.progress = 100;
          duplicatesSkipped += data.duplicates_skipped;
        } else if (data.error_count > 0 && data.uploaded_count === 0) {
          throw new Error(data.errors?.[0]?.error || 'Upload failed');
        } else {
          s.status = 'confirmed';
          s.progress = 100;
          confirmedCount += data.uploaded_count;
          duplicatesSkipped += data.duplicates_skipped;
        }
      } catch (err) {
        s.status = 'error';
        s.error = err instanceof Error ? err.message : 'Upload failed';
      }
      emit();
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, files.length || 1) }, () => directWorker()));

  return {
    batchId: '',
    confirmedCount,
    duplicatesSkipped,
  };
}

/**
 * Shared uploader engine:
 * Uses direct-to-S3/R2 3-stage presign when S3 is enabled, and automatically falls back
 * to Django direct multipart upload (`/api/v1/studio/events/<slug>/photos/upload/`)
 * when ImgBB or local storage is configured (presign returns 503).
 */
export async function uploadBulkPhotosToDjango(
  eventSlug: string,
  files: File[],
  onProgress: (items: BulkUploadProgress[]) => void,
  concurrency = 6,
  usePublicNoAuth = false
): Promise<{ batchId: string; confirmedCount: number; duplicatesSkipped: number }> {
  const state: BulkUploadProgress[] = files.map((f, i) => ({
    clientId: `${i}-${f.name}`,
    filename: f.name,
    status: 'hashing',
    progress: 0,
  }));
  const emit = () => onProgress(state.map((s) => ({ ...s })));
  emit();

  const prefix = usePublicNoAuth
    ? `/api/v1/public/events/${eventSlug}/photos`
    : `/api/v1/studio/events/${eventSlug}/photos`;

  let plan: PresignResponse | null = null;
  let fallbackToDirect = false;
  try {
    const descriptors = await Promise.all(
      files.map(async (f, i) => ({
        client_id: state[i].clientId,
        filename: f.name,
        content_type: f.type || 'image/jpeg',
        file_size_bytes: f.size,
        sha256_checksum: await computeSha256(f),
        sort_order: i,
      }))
    );

    const idempotencyKey = generateUuid();
    if (usePublicNoAuth) {
      const r = await fetch(`${API_BASE}${prefix}/presign/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source_device: 'User Web Uploader (No Auth)',
          idempotency_key: idempotencyKey,
          files: descriptors,
        }),
      });
      if (r.status === 503) {
        fallbackToDirect = true;
      } else if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        throw new Error(body.detail || `Presign failed (${r.status})`);
      } else {
        plan = await r.json();
      }
    } else {
      try {
        plan = await apiFetch<PresignResponse>(`${prefix}/presign/`, {
          method: 'POST',
          body: JSON.stringify({
            source_device: 'Suhail Web Admin Bulk Uploader',
            idempotency_key: idempotencyKey,
            files: descriptors,
          }),
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('503') || msg.includes('not supported') || msg.includes('USE_S3_STORAGE')) {
          fallbackToDirect = true;
        } else {
          throw err;
        }
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to prepare upload';
    for (const s of state) {
      s.status = 'error';
      s.error = message;
    }
    emit();
    throw err;
  }

  if (fallbackToDirect || !plan) {
    return uploadDirectFilesToDjango(eventSlug, files, state, emit, concurrency);
  }

  const fileMap = new Map(files.map((f, i) => [state[i].clientId, f]));
  const stateMap = new Map(state.map((s) => [s.clientId, s]));
  const confirmItems: Array<{ photo_id: string; parts: Array<{ part_number: number; etag: string }> }> = [];

  const queue: PresignInstruction[] = [];
  for (const ins of plan.instructions) {
    const s = stateMap.get(ins.client_id)!;
    if (ins.skipped) {
      s.status = 'skipped';
      s.progress = 100;
    } else {
      s.status = 'uploading';
      queue.push(ins);
    }
  }
  emit();

  let cursor = 0;
  async function worker() {
    while (cursor < queue.length) {
      const ins = queue[cursor++];
      const file = fileMap.get(ins.client_id)!;
      const s = stateMap.get(ins.client_id)!;
      try {
        if (ins.mode === 'single_put' && ins.upload_url) {
          await uploadWithRetry(ins.upload_url, file, ins.headers);
          s.progress = 100;
          confirmItems.push({ photo_id: ins.photo_id!, parts: [] });
        } else if (ins.mode === 'multipart' && ins.parts?.length && ins.part_size_bytes) {
          const etags: Array<{ part_number: number; etag: string }> = [];
          for (const part of ins.parts) {
            const start = (part.part_number - 1) * ins.part_size_bytes;
            const end = Math.min(file.size, start + ins.part_size_bytes);
            const resp = await uploadWithRetry(part.url, file.slice(start, end));
            const etag = resp.headers.get('ETag') || '';
            etags.push({ part_number: part.part_number, etag });
            s.progress = Math.round((part.part_number / ins.parts.length) * 100);
            emit();
          }
          confirmItems.push({ photo_id: ins.photo_id!, parts: etags });
        } else {
          throw new Error(`Unsupported upload instruction (${ins.mode || 'missing upload_url'})`);
        }
        s.status = 'confirmed';
      } catch (err) {
        s.status = 'error';
        s.error = err instanceof Error ? err.message : 'Upload failed';
      }
      emit();
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, queue.length || 1) }, () => worker()));

  if (confirmItems.length > 0) {
    if (usePublicNoAuth) {
      const resp = await fetch(`${API_BASE}${prefix}/confirm/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batch_id: plan.batch_id, items: confirmItems }),
      });
      if (!resp.ok) {
        const body = await resp.json().catch(() => ({}));
        throw new Error(body.detail || `Confirm failed (${resp.status})`);
      }
    } else {
      await apiFetch(`${prefix}/confirm/`, {
        method: 'POST',
        body: JSON.stringify({ batch_id: plan.batch_id, items: confirmItems }),
      });
    }
  }

  return {
    batchId: plan.batch_id,
    confirmedCount: confirmItems.length,
    duplicatesSkipped: plan.duplicates_skipped,
  };
}

/**
 * Public (NO AUTH) helper for your user frontend:
 * Select an existing album, or create it if it does not exist yet.
 */
export async function getOrCreatePublicAlbum(input: {
  name_en: string;
  name_ar?: string;
  venue_en?: string;
  event_date?: string;
}): Promise<{ created: boolean; album: StudioEvent }> {
  const resp = await fetch(`${API_BASE}/api/v1/public/events/get-or-create/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!resp.ok) throw new Error('Could not select or create album');
  return resp.json();
}
