'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Handshake,
  ImagePlus,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useSponsors } from '../../hooks/useSponsors';
import {
  SPONSOR_LOGO_BUCKET,
  createSponsor,
  deleteSponsor,
  extractSponsorLogoPath,
  sponsorService,
  updateSponsor,
} from '../../services/sponsorService';
import { optimizeImageFile } from '../../modules/imageUtils';
import { storageService } from '../../services/storageService';
import ConfirmModal from '../ui/ConfirmModal';
import EmptyState from '../ui/EmptyState';
import { useToast } from '../ui/Toast';

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const ACCEPT_FILE = 'image/png,image/jpeg,image/jpg,image/webp';
const MAX_FILE_BYTES = 2 * 1024 * 1024;

const EMPTY_FORM = {
  name: '',
  logoUrl: '',
  logoPath: '',
  isActive: true,
  pendingFile: null,
  previewUrl: '',
};

const formatDateAdded = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
};

const validateLogoFile = (file) => {
  if (!file) return 'Choose an image file.';
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return 'Only PNG, JPG, JPEG or WebP images are allowed.';
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'That logo is too large. Choose an image under 2 MB.';
  }
  return '';
};

const SponsorMark = ({ name, logoUrl, className = 'h-12 w-20' }) => {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${name} logo`}
        className={`${className} shrink-0 rounded-md border border-white/10 bg-[#0b1220] object-contain p-1.5`}
      />
    );
  }
  return (
    <span
      className={`${className} grid shrink-0 place-items-center rounded-md border border-white/10 bg-[#0b1a2c] font-display text-[10px] font-black text-[#8ed8ff]`}
      aria-hidden="true"
    >
      {(name || 'SP').slice(0, 3).toUpperCase()}
    </span>
  );
};

export default function SponsorsAdminPage() {
  const { sponsors, loading, error, configured } = useSponsors({ activeOnly: false });
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savingStage, setSavingStage] = useState('');
  const [formError, setFormError] = useState('');
  const [query, setQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const formRef = useRef(null);
  const fileInputRef = useRef(null);

  // Release the local preview object URL when it is replaced or the page closes.
  useEffect(() => {
    return () => {
      if (form.previewUrl) URL.revokeObjectURL(form.previewUrl);
    };
  }, [form.previewUrl]);

  const editingSponsor = useMemo(
    () => (editingId ? sponsors.find((item) => item.id === editingId) || null : null),
    [editingId, sponsors]
  );

  const filteredSponsors = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return sponsors;
    return sponsors.filter((sponsor) => sponsor.name.toLowerCase().includes(term));
  }, [sponsors, query]);

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setSavingStage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const startCreate = () => {
    resetForm();
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const startEdit = (sponsor) => {
    if (form.previewUrl) URL.revokeObjectURL(form.previewUrl);
    setEditingId(sponsor.id);
    setForm({
      name: sponsor.name || '',
      logoUrl: sponsor.logoUrl || '',
      logoPath: sponsor.logoPath || extractSponsorLogoPath(sponsor.logoUrl) || '',
      isActive: sponsor.isActive !== false,
      pendingFile: null,
      previewUrl: '',
    });
    setFormError('');
    setSavingStage('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleLogoFile = (file) => {
    if (!file) return;
    const validationError = validateLogoFile(file);
    if (validationError) {
      setFormError(validationError);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (form.previewUrl) URL.revokeObjectURL(form.previewUrl);
    setForm((prev) => ({
      ...prev,
      pendingFile: file,
      previewUrl: URL.createObjectURL(file),
    }));
    setFormError('');
  };

  const clearSelectedLogo = () => {
    if (form.previewUrl) URL.revokeObjectURL(form.previewUrl);
    setForm((prev) => ({ ...prev, pendingFile: null, previewUrl: '' }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const name = form.name.trim();
    if (!name) {
      setFormError('Sponsor name is required.');
      return;
    }
    if (name.length > 80) {
      setFormError('Sponsor name must be 80 characters or fewer.');
      return;
    }
    if (!configured) {
      setFormError('Connect Supabase to save sponsors.');
      return;
    }
    setSaving(true);
    setFormError('');

    let uploaded = null;
    try {
      if (form.pendingFile) {
        setSavingStage('Uploading logo…');
        const optimized = await optimizeImageFile(form.pendingFile, 800, { square: false });
        const uploadFile =
          typeof File === 'function'
            ? new File([optimized], `sponsor-${Date.now()}.webp`, { type: 'image/webp' })
            : optimized;
        uploaded = await storageService.upload({
          file: uploadFile,
          bucket: SPONSOR_LOGO_BUCKET,
          path: 'sponsors',
        });
      }

      setSavingStage('Saving sponsor…');
      const logoUrl = uploaded ? uploaded.url : form.logoUrl || null;
      const logoPath = uploaded ? uploaded.path : form.logoPath || null;

      if (editingId) {
        const previousLogoPath =
          editingSponsor?.logoPath || extractSponsorLogoPath(editingSponsor?.logoUrl) || form.logoPath || null;
        await updateSponsor(editingId, {
          name,
          logoUrl,
          logoPath,
          isActive: Boolean(form.isActive),
        });
        if (uploaded && previousLogoPath && previousLogoPath !== uploaded.path) {
          try {
            await sponsorService.removeLogoIfUnused(previousLogoPath, editingId);
          } catch (cleanupError) {
            console.warn('Could not clean up replaced sponsor logo', cleanupError);
          }
        }
        toast.success(`${name} updated.`);
      } else {
        await createSponsor({
          name,
          logoUrl,
          logoPath,
          isActive: Boolean(form.isActive),
        });
        toast.success(`${name} added.`);
      }

      if (form.previewUrl) URL.revokeObjectURL(form.previewUrl);
      setEditingId(null);
      setForm(EMPTY_FORM);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (submitError) {
      // Never leave an uploaded file orphaned when the database write fails.
      if (uploaded?.path) {
        try {
          await storageService.remove(uploaded.path, SPONSOR_LOGO_BUCKET);
        } catch (cleanupError) {
          console.warn('Could not remove failed sponsor upload', cleanupError);
        }
      }
      setFormError(submitError.message || 'Could not save the sponsor.');
      toast.error('Could not save the sponsor.');
    } finally {
      setSaving(false);
      setSavingStage('');
    }
  };

  const toggleActive = async (sponsor) => {
    if (busyId) return;
    setBusyId(sponsor.id);
    const nextActive = !sponsor.isActive;
    try {
      await sponsorService.setSponsorActive(sponsor.id, nextActive);
      toast.success(nextActive ? `${sponsor.name} activated.` : `${sponsor.name} deactivated.`);
    } catch (toggleError) {
      toast.error(toggleError.message || 'Could not update sponsor status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || saving) return;
    setSaving(true);
    const logoPath = deleteTarget.logoPath || extractSponsorLogoPath(deleteTarget.logoUrl) || null;
    try {
      await deleteSponsor(deleteTarget.id);
      if (logoPath) {
        try {
          await sponsorService.removeLogoIfUnused(logoPath);
        } catch (cleanupError) {
          console.warn('Could not clean up deleted sponsor logo', cleanupError);
        }
      }
      toast.success(`${deleteTarget.name} deleted.`);
      if (editingId === deleteTarget.id) resetForm();
    } catch (deleteError) {
      toast.error(deleteError.message || 'Could not delete the sponsor.');
    } finally {
      setSaving(false);
      setDeleteTarget(null);
    }
  };

  const previewSrc = form.previewUrl || form.logoUrl || '';
  const activeCount = sponsors.filter((sponsor) => sponsor.isActive).length;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-display text-[10px] font-bold uppercase tracking-[0.28em] text-[color:var(--wm-cyan)]">
            Community · Official Partners
          </p>
          <h1 className="mt-1 font-display text-2xl font-black tracking-tight text-white">SPONSORS</h1>
          <p className="mt-1 text-xs text-slate-400">
            Manage the official WEBMASTERS ESPORTS BANILAD sponsors shown on the public Sponsors page. Only
            active sponsors appear publicly.
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="esports-btn inline-flex items-center gap-2 border border-[rgba(30,99,255,0.45)] bg-[rgba(30,99,255,0.1)] px-4 py-2.5 text-white hover:bg-[rgba(30,99,255,0.2)]"
        >
          <Plus className="h-4 w-4" /> NEW SPONSOR
        </button>
      </header>

      {!configured && (
        <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          Supabase is not connected. Sponsors cannot be loaded or saved until the Supabase URL and anon key are added to{' '}
          <code className="rounded bg-black/30 px-1">.env.local</code>.
        </p>
      )}
      {error && (
        <p className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        <form ref={formRef} onSubmit={handleSubmit} className="esports-card h-fit space-y-4 p-5">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <h2 className="font-display text-xs font-black uppercase tracking-[0.2em] text-white">
              {editingId ? 'Edit sponsor' : 'Add sponsor'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="inline-flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400 hover:text-white disabled:opacity-50"
              >
                <X className="h-3 w-3" /> Cancel edit
              </button>
            )}
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Sponsor name <span className="text-rose-300">*</span>
            </span>
            <input
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="Official sponsor name"
              maxLength={80}
              required
              aria-required="true"
              className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
            />
          </label>

          <div>
            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Sponsor logo
            </span>
            <div className="flex items-start gap-3">
              <div className="grid h-24 w-36 shrink-0 place-items-center overflow-hidden rounded-lg border border-white/10 bg-[#0b1220] p-2">
                {previewSrc ? (
                  <img
                    src={previewSrc}
                    alt="Selected sponsor logo preview"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-slate-600">
                    No logo
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white">
                    <ImagePlus className="h-3.5 w-3.5" />
                    {form.previewUrl ? 'Choose another' : form.logoUrl ? 'Replace logo' : 'Upload logo'}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={ACCEPT_FILE}
                      className="hidden"
                      onChange={(event) => handleLogoFile(event.target.files?.[0])}
                    />
                  </label>
                  {form.previewUrl && (
                    <button
                      type="button"
                      onClick={clearSelectedLogo}
                      className="rounded-md border border-white/10 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:border-rose-500/50 hover:text-rose-200"
                    >
                      Undo
                    </button>
                  )}
                </div>
                <p className="text-[10px] leading-relaxed text-slate-500">
                  PNG, JPG, JPEG or WebP. Maximum 2 MB. The preview keeps the original proportions.
                </p>
                {form.previewUrl && (
                  <p className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-300">
                    <Upload className="h-3 w-3" /> New logo preview — uploads when you save.
                  </p>
                )}
              </div>
            </div>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Sponsor status
            </span>
            <select
              value={form.isActive ? 'active' : 'inactive'}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, isActive: event.target.value === 'active' }))
              }
              className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
            >
              <option value="active">Active — visible on the public Sponsors page</option>
              <option value="inactive">Inactive — hidden from the public page</option>
            </select>
          </label>

          {formError && (
            <p role="alert" className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] font-semibold text-rose-200">
              {formError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={saving || !configured}
              className="esports-btn inline-flex flex-1 items-center justify-center gap-2 bg-[#1e63ff] px-4 py-3 text-white hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? savingStage || 'Saving…' : editingId ? 'UPDATE SPONSOR' : 'SAVE SPONSOR'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="esports-btn border border-white/10 px-4 py-3 text-slate-300 hover:border-[#1e63ff] hover:text-white disabled:opacity-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className="esports-card min-w-0 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3">
            <h2 className="font-display text-xs font-black uppercase tracking-[0.2em] text-white">
              All sponsors
            </h2>
            <span className="font-mono text-[11px] text-slate-500">
              {sponsors.length} total · {activeCount} active
            </span>
          </div>

          <div className="relative mt-3">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search sponsors by name"
              aria-label="Search sponsors by name"
              className="w-full rounded-md border border-[#303640] bg-[#101317] py-2.5 pl-9 pr-3 text-xs text-white outline-none focus:border-sky-500"
            />
          </div>

          {loading ? (
            <div role="status" className="grid min-h-[24vh] place-items-center text-xs text-slate-400">
              Loading sponsors…
            </div>
          ) : filteredSponsors.length ? (
            <ul className="mt-3 divide-y divide-white/[0.06]">
              {filteredSponsors.map((sponsor) => {
                const dateAdded = formatDateAdded(sponsor.createdAt);
                const isBusy = busyId === sponsor.id;
                return (
                  <li key={sponsor.id} className="py-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <SponsorMark name={sponsor.name} logoUrl={sponsor.logoUrl} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-white">{sponsor.name}</p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                          <span
                            className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 ${
                              sponsor.isActive
                                ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
                                : 'border-slate-500/30 bg-slate-500/10 text-slate-300'
                            }`}
                          >
                            {sponsor.isActive ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : (
                              <PowerOff className="h-3 w-3" />
                            )}
                            {sponsor.isActive ? 'Active' : 'Inactive'}
                          </span>
                          {dateAdded && <span>Added {dateAdded}</span>}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => toggleActive(sponsor)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white disabled:opacity-50"
                        >
                          {sponsor.isActive ? (
                            <>
                              <PowerOff className="h-3 w-3" /> Deactivate
                            </>
                          ) : (
                            <>
                              <Power className="h-3 w-3" /> Activate
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(sponsor)}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(sponsor)}
                          aria-label={`Delete ${sponsor.name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:border-rose-500/50 hover:text-rose-200"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : sponsors.length ? (
            <EmptyState
              icon={Search}
              heading="NO SPONSORS MATCH THIS SEARCH"
              description="Try a different sponsor name."
            />
          ) : (
            <EmptyState
              icon={Handshake}
              heading="NO SPONSORS YET"
              description="Add the first official sponsor to show it on the public Sponsors page."
            />
          )}
        </section>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Sponsor"
        message={`Delete "${deleteTarget?.name || ''}" permanently? Its logo is removed from Storage when no other sponsor uses it.`}
        confirmText="Delete"
        isDestructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
