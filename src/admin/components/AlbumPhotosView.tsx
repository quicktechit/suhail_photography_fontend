import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import {
  AdminApiError,
  deleteAlbumPhoto,
  fetchAlbumPhotoDetail,
  fetchAlbumPhotos,
  resolveAdminMediaUrl,
} from '../../api/adminClient';
import type { AdminEventPhoto, PhotoStatus, StudioEvent } from '../types';

interface AlbumPhotosViewProps {
  events: StudioEvent[];
  selectedSlug: string;
  onSelectSlug: (slug: string) => void;
  onPhotosChanged: () => Promise<void> | void;
  onAuthError: () => void;
}

const STATUS_OPTIONS: Array<{ value: PhotoStatus | ''; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'indexed', label: 'Indexed' },
  { value: 'processing', label: 'Processing' },
  { value: 'pending', label: 'Pending' },
  { value: 'awaiting_upload', label: 'Awaiting upload' },
  { value: 'failed', label: 'Failed' },
];

const STATUS_BADGE_CLASSES: Record<PhotoStatus, string> = {
  indexed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  processing: 'bg-sky-50 text-sky-700 border-sky-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  awaiting_upload: 'bg-slate-100 text-slate-700 border-slate-200',
  failed: 'bg-rose-50 text-rose-700 border-rose-200',
};

const PAGE_SIZE = 48;

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

function formatError(err: unknown, fallback: string): string {
  if (err instanceof AdminApiError) {
    if (err.status === 401) return 'Session expired. Please sign in again.';
    if (err.status === 403) return 'Admin access required (non-admin accounts cannot manage album photos).';
    if (err.status === 404) return 'Photo or album not found.';
    return err.message;
  }
  return err instanceof Error ? err.message : fallback;
}

export function AlbumPhotosView({
  events,
  selectedSlug,
  onSelectSlug,
  onPhotosChanged,
  onAuthError,
}: AlbumPhotosViewProps) {
  const [statusFilter, setStatusFilter] = useState<PhotoStatus | ''>('');
  const [page, setPage] = useState(1);
  const [photos, setPhotos] = useState<AdminEventPhoto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [detailPhoto, setDetailPhoto] = useState<AdminEventPhoto | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadPhotos = useCallback(async () => {
    if (!selectedSlug) {
      setPhotos([]);
      setTotalCount(0);
      setHasNext(false);
      setHasPrevious(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await fetchAlbumPhotos(selectedSlug, { page, status: statusFilter });
      setPhotos(data.results || []);
      setTotalCount(data.count || 0);
      setHasNext(Boolean(data.next));
      setHasPrevious(Boolean(data.previous));
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        onAuthError();
        return;
      }
      setError(formatError(err, 'Failed to load album photos.'));
    } finally {
      setLoading(false);
    }
  }, [selectedSlug, page, statusFilter, onAuthError]);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  async function handleInspect(photo: AdminEventPhoto) {
    if (!selectedSlug) return;
    setDetailPhoto(photo);
    setDetailLoading(true);
    setError(null);
    try {
      const fresh = await fetchAlbumPhotoDetail(selectedSlug, photo.id);
      setDetailPhoto(fresh);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        onAuthError();
        return;
      }
      if (err instanceof AdminApiError && err.status === 404) {
        setDetailPhoto(null);
      }
      setError(formatError(err, 'Failed to load photo details.'));
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleDelete(photoId: string) {
    if (!selectedSlug) return;
    setDeletingId(photoId);
    setError(null);
    try {
      await deleteAlbumPhoto(selectedSlug, photoId);
      setConfirmDeleteId(null);
      if (detailPhoto?.id === photoId) {
        setDetailPhoto(null);
      }
      if (photos.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await loadPhotos();
      }
      await onPhotosChanged();
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        onAuthError();
        return;
      }
      setError(formatError(err, 'Failed to delete photo.'));
    } finally {
      setDeletingId(null);
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select album"
            value={selectedSlug}
            onChange={(e) => {
              onSelectSlug(e.target.value);
              setPage(1);
              setConfirmDeleteId(null);
            }}
            className="border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
          >
            {events.length === 0 && <option value="">No albums available</option>}
            {events.map((ev) => (
              <option key={ev.slug} value={ev.slug}>
                {ev.code} — {ev.name_en} ({ev.photo_count})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as PhotoStatus | '');
              setPage(1);
              setConfirmDeleteId(null);
            }}
            className="border border-slate-300 rounded-md px-3 py-2 text-sm bg-white"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value || 'all'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 tabular-nums">
            {totalCount} {totalCount === 1 ? 'photo' : 'photos'}
          </span>
          <button
            type="button"
            onClick={() => loadPhotos()}
            disabled={loading || !selectedSlug}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {loading && photos.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading album photos...</div>
        ) : photos.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            {selectedSlug ? 'No photos match the selected filter.' : 'Select an album to view its photos.'}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 text-left">
              <tr>
                <th className="px-4 py-2.5">Photo</th>
                <th className="px-4 py-2.5">Filename</th>
                <th className="px-4 py-2.5">Dimensions</th>
                <th className="px-4 py-2.5">Size</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5 text-right">Faces</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {photos.map((photo) => {
                const thumbUrl = resolveAdminMediaUrl(
                  photo.thumbnail_url || photo.preview_url || photo.original_url
                );
                const isConfirming = confirmDeleteId === photo.id;
                const isDeleting = deletingId === photo.id;

                return (
                  <tr key={photo.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => handleInspect(photo)}
                        className="w-12 h-12 rounded border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center cursor-pointer"
                        title="Inspect photo metadata"
                      >
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={photo.original_filename}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="font-mono text-xs text-slate-900 max-w-xs truncate">
                        {photo.original_filename || photo.id}
                      </div>
                      {photo.processing_error && (
                        <div className="text-[11px] text-rose-600 max-w-xs truncate" title={photo.processing_error}>
                          {photo.processing_error}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 tabular-nums">
                      {photo.width && photo.height ? `${photo.width} × ${photo.height}` : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-600 tabular-nums">
                      {formatBytes(photo.file_size_bytes)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium ${
                          STATUS_BADGE_CLASSES[photo.face_index_status] ||
                          'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {photo.face_index_status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right text-xs text-slate-700 tabular-nums">
                      {photo.faces_detected}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleInspect(photo)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> Inspect
                        </button>

                        {isConfirming ? (
                          <>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => handleDelete(photo.id)}
                              className="px-2.5 py-1 bg-rose-600 text-white rounded text-xs font-medium hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                            >
                              {isDeleting ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 border border-slate-300 rounded text-xs text-slate-600 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(photo.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 border border-rose-200 text-rose-700 rounded text-xs hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        {totalCount > 0 && (
          <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
            <span className="tabular-nums">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!hasPrevious || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded bg-white disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Previous
              </button>
              <button
                type="button"
                disabled={!hasNext || loading}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded bg-white disabled:opacity-40 cursor-pointer"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {detailPhoto && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-semibold text-sm text-slate-900">
                  {detailPhoto.original_filename || detailPhoto.id}
                </h3>
                <p className="text-[11px] font-mono text-slate-500">{detailPhoto.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailPhoto(null)}
                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailLoading && (
              <div className="text-xs text-slate-500">Refreshing metadata...</div>
            )}

            <div className="bg-slate-100 border border-slate-200 rounded-md overflow-hidden flex items-center justify-center max-h-72">
              {(() => {
                const imgUrl = resolveAdminMediaUrl(
                  detailPhoto.preview_url || detailPhoto.original_url || detailPhoto.thumbnail_url
                );
                return imgUrl ? (
                  <img
                    src={imgUrl}
                    alt={detailPhoto.original_filename}
                    className="max-h-72 w-auto object-contain"
                  />
                ) : (
                  <div className="py-12 text-xs text-slate-400">No preview image available</div>
                );
              })()}
            </div>

            {detailPhoto.processing_error && (
              <div className="px-3 py-2 rounded bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                <strong>Processing Error:</strong> {detailPhoto.processing_error}
              </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-slate-500">Status</dt>
                <dd className="font-medium text-slate-900">{detailPhoto.face_index_status}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Faces Detected</dt>
                <dd className="font-medium text-slate-900 tabular-nums">{detailPhoto.faces_detected}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Dimensions</dt>
                <dd className="text-slate-900 tabular-nums">
                  {detailPhoto.width && detailPhoto.height
                    ? `${detailPhoto.width} × ${detailPhoto.height}`
                    : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">File Size / Type</dt>
                <dd className="text-slate-900 tabular-nums">
                  {formatBytes(detailPhoto.file_size_bytes)} · {detailPhoto.content_type || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Batch ID</dt>
                <dd className="font-mono text-slate-900 break-all">{detailPhoto.batch || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Processed At</dt>
                <dd className="text-slate-900">{formatDate(detailPhoto.processed_at)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">SHA-256 Checksum</dt>
                <dd className="font-mono text-[11px] text-slate-900 break-all">
                  {detailPhoto.sha256_checksum || '—'}
                </dd>
              </div>
            </dl>

            <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs">
              <div className="font-medium text-slate-700">Media URLs</div>
              {(
                [
                  ['Original', detailPhoto.original_url],
                  ['Preview', detailPhoto.preview_url],
                  ['Thumbnail', detailPhoto.thumbnail_url],
                ] as const
              ).map(([label, rawUrl]) => {
                const url = resolveAdminMediaUrl(rawUrl);
                return (
                  <div key={label} className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 w-20 shrink-0">{label}</span>
                    {url ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-mono text-[11px] text-sky-700 hover:underline truncate flex items-center gap-1"
                      >
                        <span className="truncate">{url}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <button
                type="button"
                disabled={deletingId === detailPhoto.id}
                onClick={() => handleDelete(detailPhoto.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 text-white rounded text-xs font-medium hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deletingId === detailPhoto.id ? 'Deleting...' : 'Delete Photo'}
              </button>
              <button
                type="button"
                onClick={() => setDetailPhoto(null)}
                className="px-3 py-1.5 border border-slate-300 rounded text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
