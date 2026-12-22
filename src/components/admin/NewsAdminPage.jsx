'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  ImagePlus,
  Megaphone,
  Newspaper,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useSupabaseAuth } from '../../context/SupabaseAuthContext';
import { useAnnouncements } from '../../hooks/useAnnouncements';
import {
  createAnnouncement,
  deleteAnnouncement,
  updateAnnouncement,
} from '../../services/newsService';
import { optimizeImageFile } from '../../modules/imageUtils';
import { storageService } from '../../services/storageService';
import { announcementDate } from '../ui/AnnouncementCard';
import ConfirmModal from '../ui/ConfirmModal';
import EmptyState from '../ui/EmptyState';
import { useToast } from '../ui/Toast';

const CATEGORIES = ['Announcement', 'Tournament Update', 'Match Recap', 'Registration', 'Community'];

const emptyForm = (author = '') => ({
  title: '',
  category: 'Announcement',
  excerpt: '',
  body: '',
  image: '',
  author,
  published: true,
  featured: false,
});

const slugifyTitle = (title) =>
  String(title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || `announcement-${Date.now()}`;

export default function NewsAdminPage() {
  const { announcements, loading, error, configured } = useAnnouncements({ publishedOnly: false });
  const { user } = useSupabaseAuth();
  const toast = useToast();
  const defaultAuthor = user?.email || 'WEBMASTERS ESPORTS BANILAD';
  const [form, setForm] = useState(() => emptyForm(defaultAuthor));
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [oldImage, setOldImage] = useState(null);

  const startCreate = () => {
    setEditingId(null);
    setForm(emptyForm(defaultAuthor));
    setFormError('');
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title || '',
      category: item.category || 'Announcement',
      excerpt: item.excerpt || '',
      body: item.body || '',
      image: item.image || '',
      author: item.author || defaultAuthor,
      published: item.published !== false,
      featured: Boolean(item.featured),
    });
    setOldImage(item.image || null);
    setFormError('');
  };

  const handleImageFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setFormError('');
    try {
      const dataUrl = await optimizeImageFile(file, 1200, { square: false });
      const uploaded = await storageService.upload({
        file: dataUrl,
        bucket: 'news-images',
        path: `announcements/${Date.now()}`,
        replace: Boolean(editingId),
        oldPath: oldImage || null,
      });
      setForm((prev) => ({ ...prev, image: uploaded.url }));
      setOldImage(uploaded.path);
    } catch (uploadError) {
      setFormError(uploadError.message || 'Could not process that image.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const title = form.title.trim();
    if (!title) {
      setFormError('A headline is required.');
      return;
    }
    if (!configured) {
      setFormError('Connect Supabase to publish announcements.');
      return;
    }
    setSaving(true);
    setFormError('');
    const payload = {
      title,
      slug: slugifyTitle(title),
      category: form.category || 'Announcement',
      excerpt: form.excerpt.trim(),
      body: form.body.trim(),
      image: form.image || '',
      published: Boolean(form.published),
      featured: Boolean(form.featured),
    };
    try {
      if (editingId) {
        await updateAnnouncement(editingId, payload);
        toast.success('Announcement updated.');
      } else {
        await createAnnouncement(payload, user?.id || null);
        toast.success(payload.published ? 'Announcement published.' : 'Draft saved.');
      }
      setEditingId(null);
      setOldImage(null);
      setForm(emptyForm(defaultAuthor));
    } catch (submitError) {
      setFormError(submitError.message || 'Could not save the announcement.');
      toast.error('Could not save the announcement.');
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (item) => {
    setBusyId(item.id);
    try {
      await updateAnnouncement(item.id, { published: item.published === false });
      toast.success(item.published === false ? 'Announcement published.' : 'Announcement moved to drafts.');
    } catch (toggleError) {
      toast.error(toggleError.message || 'Could not update publish status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteAnnouncement(deleteTarget.id);
      toast.success('Announcement deleted.');
      if (editingId === deleteTarget.id) {
        setEditingId(null);
        setForm(emptyForm(defaultAuthor));
      }
    } catch (deleteError) {
      toast.error(deleteError.message || 'Could not delete the announcement.');
    } finally {
      setSaving(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-[color:var(--wm-cyan)]">
            Newsroom
          </p>
          <h1 className="mt-1 font-display text-2xl font-black tracking-tight text-white">NEWS & UPDATES</h1>
          <p className="mt-1 text-xs text-slate-400">
            Publish announcements to the public News page and the homepage. Drafts stay hidden from the
            public site.
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="esports-btn inline-flex items-center gap-2 border border-[rgba(30,99,255,0.45)] bg-[rgba(30,99,255,0.1)] px-4 py-2.5 text-white hover:bg-[rgba(30,99,255,0.2)]"
        >
          <Plus className="h-4 w-4" /> NEW POST
        </button>
      </header>

      {!configured && (
        <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          Supabase is not connected. Announcements cannot be loaded or published until the Supabase URL and anon key are added to .env.local.
        </p>
      )}
      {error && (
        <p className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <form onSubmit={handleSubmit} className="esports-card h-fit space-y-4 p-5">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <h2 className="font-display text-xs font-black uppercase tracking-[0.2em] text-white">
              {editingId ? 'Edit post' : 'New post'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={startCreate}
                className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400 hover:text-white"
              >
                <X className="h-3 w-3" /> Cancel edit
              </button>
            )}
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Headline
            </span>
            <input
              value={form.title}
              onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              placeholder="Intramurals 2026 group stage fixtures released"
              className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Category
              </span>
              <select
                value={form.category}
                onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
                className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Author
              </span>
              <input
                value={form.author}
                onChange={(event) => setForm((prev) => ({ ...prev, author: event.target.value }))}
                className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
              />
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Excerpt
            </span>
            <textarea
              value={form.excerpt}
              onChange={(event) => setForm((prev) => ({ ...prev, excerpt: event.target.value }))}
              rows={2}
              placeholder="One or two sentences shown on cards."
              className="w-full resize-y rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Body
            </span>
            <textarea
              value={form.body}
              onChange={(event) => setForm((prev) => ({ ...prev, body: event.target.value }))}
              rows={7}
              placeholder="Full announcement text. Line breaks are preserved."
              className="w-full resize-y rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs leading-relaxed text-white outline-none focus:border-sky-500"
            />
          </label>

          <div>
            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Cover image
            </span>
            {form.image && (
              <img
                src={form.image}
                alt=""
                className="mb-2 h-32 w-full rounded-md border border-white/10 object-cover"
              />
            )}
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white">
                <ImagePlus className="h-3.5 w-3.5" />
                {uploading ? 'Processing…' : form.image ? 'Replace image' : 'Upload image'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  className="hidden"
                  onChange={(event) => handleImageFile(event.target.files?.[0])}
                />
              </label>
              {form.image && (
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, image: '' }))}
                  className="rounded-md border border-white/10 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:border-rose-500/50 hover:text-rose-200"
                >
                  Remove image
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 rounded-md border border-white/[0.07] bg-white/[0.02] px-3 py-3">
            <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-300">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(event) => setForm((prev) => ({ ...prev, published: event.target.checked }))}
                className="h-4 w-4 accent-[#1e63ff]"
              />
              Published
            </label>
            <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-300">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(event) => setForm((prev) => ({ ...prev, featured: event.target.checked }))}
                className="h-4 w-4 accent-[#1e63ff]"
              />
              Feature on News page
            </label>
          </div>

          {formError && (
            <p role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] font-semibold text-rose-200">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={saving || uploading || !configured}
            className="esports-btn inline-flex w-full items-center justify-center gap-2 bg-[#1e63ff] px-4 py-3 text-white hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving…' : editingId ? 'UPDATE POST' : form.published ? 'PUBLISH POST' : 'SAVE DRAFT'}
          </button>
        </form>

        <section className="esports-card min-w-0 p-5">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <h2 className="font-display text-xs font-black uppercase tracking-[0.2em] text-white">
              All announcements
            </h2>
            <span className="font-mono text-[11px] text-slate-500">{announcements.length} total</span>
          </div>
          {loading ? (
            <div role="status" className="grid min-h-[24vh] place-items-center text-xs text-slate-400">
              Loading announcements…
            </div>
          ) : announcements.length ? (
            <ul className="mt-3 divide-y divide-white/[0.06]">
              {announcements.map((item) => {
                const date = announcementDate(item);
                const published = item.published !== false;
                return (
                  <li key={item.id} className="py-3">
                    <div className="flex flex-wrap items-start gap-3">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt=""
                          className="h-14 w-20 shrink-0 rounded-md border border-white/10 object-cover"
                        />
                      ) : (
                        <span className="grid h-14 w-20 shrink-0 place-items-center rounded-md border border-white/10 bg-[#07101f] text-[#4dcdff]/70">
                          <Megaphone className="h-4 w-4" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold leading-snug text-white">{item.title}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                          <span>{item.category || 'Announcement'}</span>
                          {date && <span>· {date}</span>}
                          <span
                            className={`rounded border px-1.5 py-0.5 ${
                              published
                                ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
                                : 'border-amber-400/30 bg-amber-400/10 text-amber-200'
                            }`}
                          >
                            {published ? 'Published' : 'Draft'}
                          </span>
                          {item.featured && (
                            <span className="rounded border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 text-amber-200">
                              Featured
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => togglePublished(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white disabled:opacity-50"
                        >
                          {published ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                          {published ? 'Unpublish' : 'Publish'}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:border-rose-500/50 hover:text-rose-200"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon={Newspaper}
              heading="NO ANNOUNCEMENTS YET"
              description="Create the first post to share tournament news on the public News page."
            />
          )}
        </section>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Announcement"
        message={`Delete "${deleteTarget?.title || ''}" permanently? This cannot be undone.`}
        confirmText="Delete"
        isDestructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
