import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Ban, Check, Copy, Download, QrCode, Share2, X } from 'lucide-react';
import {
  createEventQrLink,
  fetchEventQrLinks,
  revokeEventQrLink,
  type EventQrLink,
} from '../../api/adminClient';
import type { StudioEvent } from '../types';

interface EventQrModalProps {
  event: StudioEvent;
  onClose: () => void;
}

const DURATION_PRESETS = [
  { label: '1 Hour', minutes: 60 },
  { label: '6 Hours', minutes: 360 },
  { label: '24 Hours', minutes: 1440 },
  { label: '7 Days', minutes: 10080 },
  { label: '30 Days', minutes: 43200 },
];

function getDisplayShareUrl(shareUrl: string): string {
  const apiBase = (import.meta.env.VITE_API_BASE_URL || '').trim();
  if (apiBase) return shareUrl;
  try {
    const parsed = new URL(shareUrl);
    if (typeof window !== 'undefined') {
      return `${window.location.origin}${parsed.pathname}${parsed.search}`;
    }
  } catch {
    /* keep original URL */
  }
  return shareUrl;
}

export function EventQrModal({ event, onClose }: EventQrModalProps) {
  const [minutes, setMinutes] = useState(1440);
  const [links, setLinks] = useState<EventQrLink[]>([]);
  const [activeLink, setActiveLink] = useState<EventQrLink | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [revokingId, setRevokingId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLinks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchEventQrLinks(event.id);
      setLinks(list);
      const firstValid = list.find(
        (item) => !item.is_revoked && new Date(item.expires_at).getTime() > Date.now()
      );
      if (firstValid) {
        setActiveLink((prev) => prev ?? firstValid);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load QR links.');
    } finally {
      setLoading(false);
    }
  }, [event.id]);

  useEffect(() => {
    void loadLinks();
  }, [loadLinks]);

  const displayShareUrl = activeLink?.share_url ? getDisplayShareUrl(activeLink.share_url) : '';

  useEffect(() => {
    if (!displayShareUrl) {
      setQrDataUrl('');
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(displayShareUrl, { width: 512, margin: 2 })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [displayShareUrl]);

  async function handleGenerate() {
    if (!minutes || minutes < 1) return;
    setGenerating(true);
    setError(null);
    try {
      const created = await createEventQrLink(event.id, minutes);
      setActiveLink(created);
      setLinks((prev) => [created, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate QR link.');
    } finally {
      setGenerating(false);
    }
  }

  async function handleRevoke(id: number) {
    setRevokingId(id);
    setError(null);
    try {
      await revokeEventQrLink(id);
      setLinks((prev) =>
        prev.map((item) => (item.id === id ? { ...item, is_revoked: true } : item))
      );
      if (activeLink?.id === id) {
        setActiveLink((prev) => (prev ? { ...prev, is_revoked: true } : null));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke QR link.');
    } finally {
      setRevokingId(null);
    }
  }

  async function handleCopy() {
    if (!displayShareUrl) return;
    try {
      await navigator.clipboard.writeText(displayShareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not copy link to clipboard.');
    }
  }

  async function handleShare() {
    if (!displayShareUrl) return;
    const shareTitle = `${event.name_en} — Photo Gallery`;
    const shareText = `Scan this QR code or open the link to view "${event.name_en}":`;

    if (navigator.share) {
      try {
        if (qrDataUrl && navigator.canShare) {
          const blob = await (await fetch(qrDataUrl)).blob();
          const file = new File([blob], `${event.slug}-qr.png`, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: shareTitle,
              text: shareText,
              url: displayShareUrl,
              files: [file],
            });
            return;
          }
        }
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: displayShareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    const waUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${displayShareUrl}`)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-lg p-5 space-y-4 my-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-semibold text-sm text-slate-900 flex items-center gap-1.5">
              <QrCode className="w-4 h-4" />
              QR Access &amp; Share — {event.name_en}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Generate a time-limited QR code for clients to open this album.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="px-3 py-2 rounded bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-700">Valid Duration</label>
          <div className="flex flex-wrap gap-1.5">
            {DURATION_PRESETS.map((preset) => (
              <button
                key={preset.minutes}
                type="button"
                onClick={() => setMinutes(preset.minutes)}
                className={`px-2.5 py-1.5 rounded text-xs font-medium border cursor-pointer ${
                  minutes === preset.minutes
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <input
              type="number"
              min={1}
              value={minutes}
              onChange={(e) => setMinutes(Math.max(1, Number(e.target.value) || 1))}
              className="w-28 border border-slate-300 rounded px-2.5 py-1.5 text-xs"
            />
            <span className="text-xs text-slate-500">minutes</span>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded cursor-pointer disabled:opacity-60"
            >
              <QrCode className="w-3.5 h-3.5" />
              {generating ? 'Generating...' : 'Generate New QR'}
            </button>
          </div>
        </div>

        {activeLink && (
          <div className="border border-slate-200 rounded-lg p-4 bg-slate-50 flex flex-col items-center gap-3">
            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt={`QR code for ${event.name_en}`}
                className="w-48 h-48 rounded border border-slate-200 bg-white p-2"
              />
            )}
            <div className="text-center space-y-1 w-full">
              <div className="text-xs text-slate-600">
                Expires: <span className="font-medium text-slate-900">{new Date(activeLink.expires_at).toLocaleString()}</span>
              </div>
              <div className="text-[11px] font-mono text-slate-500 break-all bg-white border border-slate-200 rounded px-2 py-1">
                {displayShareUrl}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 w-full">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 bg-white rounded text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy Link'}
              </button>
              {qrDataUrl && (
                <a
                  href={qrDataUrl}
                  download={`${event.slug}-qr.png`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 bg-white rounded text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PNG
                </a>
              )}
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded text-xs font-medium hover:bg-emerald-700 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                Share
              </button>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-700">Recent QR Links</div>
          {loading ? (
            <div className="text-xs text-slate-400">Loading links...</div>
          ) : links.length === 0 ? (
            <div className="text-xs text-slate-400">No QR links generated yet.</div>
          ) : (
            <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded">
              {links.map((link) => {
                const expired = new Date(link.expires_at).getTime() <= Date.now();
                const statusLabel = link.is_revoked ? 'Revoked' : expired ? 'Expired' : 'Active';
                const statusColor = link.is_revoked
                  ? 'text-rose-600 bg-rose-50'
                  : expired
                    ? 'text-amber-700 bg-amber-50'
                    : 'text-emerald-700 bg-emerald-50';
                return (
                  <div
                    key={link.id}
                    className={`px-3 py-2 flex items-center justify-between gap-2 text-xs ${
                      activeLink?.id === link.id ? 'bg-slate-50' : 'bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveLink(link)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${statusColor}`}>
                          {statusLabel}
                        </span>
                        <span className="text-slate-600 truncate">
                          Expires {new Date(link.expires_at).toLocaleString()}
                        </span>
                      </div>
                    </button>
                    {!link.is_revoked && !expired && (
                      <button
                        type="button"
                        onClick={() => handleRevoke(link.id)}
                        disabled={revokingId === link.id}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-rose-600 border border-rose-200 rounded hover:bg-rose-50 cursor-pointer shrink-0"
                      >
                        <Ban className="w-3 h-3" />
                        {revokingId === link.id ? '...' : 'Revoke'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
