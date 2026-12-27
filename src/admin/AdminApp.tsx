import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck2, FolderOpen, Images, Layers, LogOut, Package, Pencil, Plus, QrCode, UploadCloud, X } from 'lucide-react';
import { apiFetch, clearTokens, getAccessToken } from '../api/adminClient';
import { AdminLogin } from './AdminLogin';
import { AlbumPhotosView } from './components/AlbumPhotosView';
import { EventQrModal } from './components/EventQrModal';
import type { BookingInquiry, BookingStatus, StudioEvent, StudioPackage, UploadBatch } from './types';
import { uploadBulkPhotosToDjango, type BulkUploadProgress } from './uploader';

type Tab = 'events' | 'photos' | 'packages' | 'upload' | 'batches' | 'bookings';

export function AdminApp() {
  const [authed, setAuthed] = useState(Boolean(getAccessToken()));
  const [tab, setTab] = useState<Tab>('events');
  const [events, setEvents] = useState<StudioEvent[]>([]);
  const [packages, setPackages] = useState<StudioPackage[]>([]);
  const [batches, setBatches] = useState<UploadBatch[]>([]);
  const [bookings, setBookings] = useState<BookingInquiry[]>([]);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [uploadItems, setUploadItems] = useState<BulkUploadProgress[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Album create/edit modal state
  const [albumModal, setAlbumModal] = useState<'create' | 'edit' | null>(null);
  const [editingAlbumSlug, setEditingAlbumSlug] = useState<string | null>(null);
  const [qrEvent, setQrEvent] = useState<StudioEvent | null>(null);
  const [albumForm, setAlbumForm] = useState({
    name_en: '',
    name_ar: '',
    venue_en: 'Doha, Qatar',
    event_date: new Date().toISOString().slice(0, 10),
    access_mode: 'public',
    access_pin: '',
    watermark_enabled: true,
    is_published: true,
  });

  // Package create/edit modal state
  const [pkgModal, setPkgModal] = useState<'create' | 'edit' | null>(null);
  const [editingPkgId, setEditingPkgId] = useState<number | null>(null);
  const [pkgForm, setPkgForm] = useState({
    name_en: '',
    name_ar: '',
    tag_en: '',
    price_qar: 3500,
    is_featured: false,
    is_active: true,
    items_en_text: '',
    items_ar_text: '',
  });

  const loadData = useCallback(async () => {
    const [ev, pk, ba, bk] = await Promise.all([
      apiFetch<{ results: StudioEvent[] }>('/api/v1/studio/events/'),
      apiFetch<{ results: StudioPackage[] }>('/api/v1/studio/packages/'),
      apiFetch<{ results: UploadBatch[] }>('/api/v1/studio/batches/'),
      apiFetch<{ results: BookingInquiry[] }>('/api/v1/studio/bookings/'),
    ]);
    setEvents(ev.results || []);
    setPackages(pk.results || []);
    setBatches(ba.results || []);
    setBookings(bk.results || []);
    if (!selectedSlug && ev.results?.[0]?.slug) {
      setSelectedSlug(ev.results[0].slug);
    }
  }, [selectedSlug]);

  useEffect(() => {
    if (authed) {
      loadData().catch(() => {
        clearTokens();
        setAuthed(false);
      });
    }
  }, [authed, loadData]);

  async function saveAlbum(e: React.FormEvent) {
    e.preventDefault();
    const payload: Record<string, unknown> = { ...albumForm };
    if (albumModal === 'edit' && !albumForm.access_pin) delete payload.access_pin;
    const path = albumModal === 'edit' && editingAlbumSlug ? `/api/v1/studio/events/${editingAlbumSlug}/` : '/api/v1/studio/events/';
    await apiFetch(path, { method: albumModal === 'edit' ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
    setAlbumModal(null);
    await loadData();
  }

  async function savePackage(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      name_en: pkgForm.name_en.trim(),
      name_ar: (pkgForm.name_ar || pkgForm.name_en).trim(),
      tag_en: pkgForm.tag_en.trim(),
      price_qar: Number(pkgForm.price_qar) || 0,
      is_featured: pkgForm.is_featured,
      is_active: pkgForm.is_active,
      items_en: pkgForm.items_en_text.split('\n').map((s) => s.trim()).filter(Boolean),
      items_ar: pkgForm.items_ar_text.split('\n').map((s) => s.trim()).filter(Boolean),
    };
    const path = pkgModal === 'edit' && editingPkgId !== null ? `/api/v1/studio/packages/${editingPkgId}/` : '/api/v1/studio/packages/';
    await apiFetch(path, { method: pkgModal === 'edit' ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
    setPkgModal(null);
    await loadData();
  }

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (!files.length || !selectedSlug) return;
    setUploading(true);
    setUploadError(null);
    try {
      await uploadBulkPhotosToDjango(selectedSlug, files, setUploadItems, 6, false);
      await loadData();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Bulk upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function updateBooking(id: string, status: BookingStatus) {
    await apiFetch(`/api/v1/studio/bookings/${id}/`, { method: 'PATCH', body: JSON.stringify({ status }) });
    await loadData();
  }

  if (!authed) return <AdminLogin onSuccess={() => setAuthed(true)} />;

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-60 bg-slate-900 text-slate-100 flex flex-col shrink-0">
        <div className="h-14 px-5 flex items-center border-b border-slate-800 font-display font-semibold">
          Suhail Admin
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {[
            { id: 'events', label: 'Albums & Events', icon: FolderOpen },
            { id: 'photos', label: 'Album Photos', icon: Images },
            { id: 'packages', label: 'Packages', icon: Package },
            { id: 'upload', label: 'Bulk Upload', icon: UploadCloud },
            { id: 'batches', label: 'Upload Batches', icon: Layers },
            { id: 'bookings', label: 'Bookings', icon: CalendarCheck2 },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id as Tab)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium cursor-pointer ${
                  tab === item.id ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-slate-800">
          <button
            onClick={() => {
              clearTokens();
              setAuthed(false);
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:text-white cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8 max-w-6xl space-y-6">
        {tab === 'events' && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-sm">Albums &amp; Events</span>
              <button
                onClick={() => {
                  setEditingAlbumSlug(null);
                  setAlbumForm({ name_en: '', name_ar: '', venue_en: 'Doha, Qatar', event_date: new Date().toISOString().slice(0, 10), access_mode: 'public', access_pin: '', watermark_enabled: true, is_published: true });
                  setAlbumModal('create');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New Album
              </button>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 text-left">
                <tr>
                  <th className="px-5 py-2.5">Code</th>
                  <th className="px-4 py-2.5">Album</th>
                  <th className="px-4 py-2.5">Access</th>
                  <th className="px-4 py-2.5 text-right">Indexed</th>
                  <th className="px-5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-5 py-3 font-mono text-xs">{ev.code}</td>
                    <td className="px-4 py-3 font-medium">{ev.name_en}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{ev.access_mode}</td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums">{ev.indexed_count}/{ev.photo_count}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setQrEvent(ev)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded text-xs cursor-pointer"
                        >
                          <QrCode className="w-3 h-3" /> QR Share
                        </button>
                        <button
                          onClick={() => {
                            setSelectedSlug(ev.slug);
                            setTab('photos');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded text-xs cursor-pointer"
                        >
                          <Images className="w-3 h-3" /> Photos
                        </button>
                        <button
                          onClick={() => {
                            setEditingAlbumSlug(ev.slug);
                            setAlbumForm({
                              name_en: ev.name_en,
                              name_ar: ev.name_ar,
                              venue_en: ev.venue_en,
                              event_date: ev.event_date || '',
                              access_mode: 'public',
                              access_pin: '',
                              watermark_enabled: ev.watermark_enabled,
                              is_published: ev.is_published,
                            });
                            setAlbumModal('edit');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-300 rounded text-xs cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" /> Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'photos' && (
          <AlbumPhotosView
            events={events}
            selectedSlug={selectedSlug}
            onSelectSlug={setSelectedSlug}
            onPhotosChanged={loadData}
            onAuthError={() => {
              clearTokens();
              setAuthed(false);
            }}
          />
        )}

        {tab === 'packages' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-sm">Wedding Packages</h2>
              <button
                onClick={() => {
                  setEditingPkgId(null);
                  setPkgForm({ name_en: '', name_ar: '', tag_en: '', price_qar: 3500, is_featured: false, is_active: true, items_en_text: '', items_ar_text: '' });
                  setPkgModal('create');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white text-xs font-medium rounded-md cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New Package
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {packages.map((pkg) => (
                <div key={pkg.id} className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-slate-900">{pkg.name_en}</div>
                      <div className="text-xs text-slate-500">{pkg.name_ar}</div>
                    </div>
                    <button
                      onClick={() => {
                        setEditingPkgId(pkg.id);
                        setPkgForm({
                          name_en: pkg.name_en,
                          name_ar: pkg.name_ar,
                          tag_en: pkg.tag_en,
                          price_qar: pkg.price_qar,
                          is_featured: pkg.is_featured,
                          is_active: pkg.is_active,
                          items_en_text: pkg.items_en.join('\n'),
                          items_ar_text: pkg.items_ar.join('\n'),
                        });
                        setPkgModal('edit');
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 border border-slate-300 rounded text-xs cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" /> Edit
                    </button>
                  </div>
                  <div className="mt-3 text-xl font-semibold tabular-nums">{pkg.price_qar.toLocaleString()} QAR</div>
                  <ul className="mt-3 space-y-1 text-xs text-slate-600">
                    {pkg.items_en.map((item) => (
                      <li key={item}>— {item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'upload' && (
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <select value={selectedSlug} onChange={(e) => setSelectedSlug(e.target.value)} className="border border-slate-300 rounded-md px-3 py-2 text-sm bg-white">
                {events.map((ev) => (
                  <option key={ev.slug} value={ev.slug}>
                    {ev.code} — {ev.name_en}
                  </option>
                ))}
              </select>
              <label className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-md cursor-pointer">
                {uploading ? 'Uploading...' : 'Select Photos for Bulk Upload'}
                <input type="file" multiple accept="image/*" onChange={handleFiles} className="hidden" disabled={uploading} />
              </label>
            </div>
            {uploadError && (
              <div className="px-4 py-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {uploadError}
              </div>
            )}
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
              {uploadItems.map((u) => (
                <div key={u.clientId} className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs">
                  <span className="font-mono truncate">{u.filename}</span>
                  <span className={`tabular-nums shrink-0 ${u.status === 'error' ? 'text-rose-600' : ''}`}>
                    {u.status} · {u.progress}%{u.error ? ` — ${u.error}` : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'batches' && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 font-semibold text-sm">Upload Batches</div>
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 text-left">
                <tr>
                  <th className="px-5 py-2.5">Device</th>
                  <th className="px-4 py-2.5 text-right">Files</th>
                  <th className="px-5 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batches.map((b) => (
                  <tr key={b.id}>
                    <td className="px-5 py-3 text-xs">{b.source_device}</td>
                    <td className="px-4 py-3 text-right text-xs tabular-nums">{b.confirmed_files}/{b.total_files}</td>
                    <td className="px-5 py-3 text-xs">{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'bookings' && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 font-semibold text-sm">Booking Inquiries</div>
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 text-left">
                <tr>
                  <th className="px-5 py-2.5">Customer</th>
                  <th className="px-4 py-2.5">WhatsApp</th>
                  <th className="px-4 py-2.5">Package</th>
                  <th className="px-5 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="px-5 py-3 font-medium">{b.customer_name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{b.phone_whatsapp}</td>
                    <td className="px-4 py-3 text-xs">{b.package_name_snapshot}</td>
                    <td className="px-5 py-3">
                      <select value={b.status} onChange={(e) => updateBooking(b.id, e.target.value as BookingStatus)} className="border border-slate-300 rounded px-2 py-1 text-xs bg-white">
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="archived">Archived</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {albumModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form onSubmit={saveAlbum} className="bg-white border border-slate-200 rounded-lg w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">{albumModal === 'edit' ? 'Edit Album' : 'New Album'}</h3>
              <button type="button" onClick={() => setAlbumModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input required placeholder="Name (EN)" value={albumForm.name_en} onChange={(e) => setAlbumForm({ ...albumForm, name_en: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 text-sm" />
            <input dir="rtl" placeholder="Name (AR)" value={albumForm.name_ar} onChange={(e) => setAlbumForm({ ...albumForm, name_ar: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 text-sm" />
            <input placeholder="Venue" value={albumForm.venue_en} onChange={(e) => setAlbumForm({ ...albumForm, venue_en: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 text-sm" />
            <input type="date" value={albumForm.event_date} onChange={(e) => setAlbumForm({ ...albumForm, event_date: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 text-sm" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAlbumModal(null)} className="px-3 py-1.5 border border-slate-300 rounded text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="px-3 py-1.5 bg-slate-900 text-white rounded text-xs cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}

      {qrEvent && (
        <EventQrModal event={qrEvent} onClose={() => setQrEvent(null)} />
      )}

      {pkgModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form onSubmit={savePackage} className="bg-white border border-slate-200 rounded-lg w-full max-w-md p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">{pkgModal === 'edit' ? 'Edit Package' : 'New Package'}</h3>
              <button type="button" onClick={() => setPkgModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <input required placeholder="Package Name (EN)" value={pkgForm.name_en} onChange={(e) => setPkgForm({ ...pkgForm, name_en: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 text-sm" />
            <input dir="rtl" placeholder="Package Name (AR)" value={pkgForm.name_ar} onChange={(e) => setPkgForm({ ...pkgForm, name_ar: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 text-sm" />
            <input type="number" required placeholder="Price (QAR)" value={pkgForm.price_qar} onChange={(e) => setPkgForm({ ...pkgForm, price_qar: Number(e.target.value) })} className="w-full border border-slate-300 rounded px-3 py-2 text-sm" />
            <textarea rows={3} placeholder="Items EN (one per line)" value={pkgForm.items_en_text} onChange={(e) => setPkgForm({ ...pkgForm, items_en_text: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 text-xs" />
            <textarea rows={3} dir="rtl" placeholder="Items AR (one per line)" value={pkgForm.items_ar_text} onChange={(e) => setPkgForm({ ...pkgForm, items_ar_text: e.target.value })} className="w-full border border-slate-300 rounded px-3 py-2 text-xs" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPkgModal(null)} className="px-3 py-1.5 border border-slate-300 rounded text-xs cursor-pointer">Cancel</button>
              <button type="submit" className="px-3 py-1.5 bg-slate-900 text-white rounded text-xs cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
