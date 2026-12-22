'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  GraduationCap,
  ImagePlus,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useCourses } from '../../hooks/useCourses';
import { createCourse, deleteCourse, updateCourse } from '../../services/courseService';
import { optimizeImageFile } from '../../modules/imageUtils';
import { storageService } from '../../services/storageService';
import ConfirmModal from '../ui/ConfirmModal';
import EmptyState from '../ui/EmptyState';
import { useToast } from '../ui/Toast';

const EMPTY_FORM = { name: '', abbr: '', description: '', logo: '' };

export default function CoursesAdminPage() {
  const { courses, loading, error, configured } = useCourses({ admin: true });
  const toast = useToast();
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [oldLogo, setOldLogo] = useState(null);

  const startCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
  };

  const startEdit = (course) => {
    setEditingId(course.id);
    setForm({
      name: course.name || '',
      abbr: course.abbr || '',
      description: course.description || '',
      logo: course.logo || '',
    });
    setOldLogo(course.logo || null);
    setFormError('');
  };

  const handleLogoFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setFormError('');
    try {
      const dataUrl = await optimizeImageFile(file, 400, { square: true });
      const uploaded = await storageService.upload({
        file: dataUrl,
        bucket: 'course-logos',
        path: `courses/${Date.now()}`,
        replace: Boolean(editingId),
        oldPath: oldLogo || null,
      });
      setForm((prev) => ({ ...prev, logo: uploaded.url }));
      setOldLogo(uploaded.path);
    } catch (uploadError) {
      setFormError(uploadError.message || 'Could not process that image.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const name = form.name.trim();
    const abbr = form.abbr.trim().toUpperCase();
    if (!name || !abbr) {
      setFormError('Course name and abbreviation are required.');
      return;
    }
    if (!configured) {
      setFormError('Connect Supabase to create or update course records.');
      return;
    }
    setSaving(true);
    setFormError('');
    const payload = {
      name,
      abbr,
      description: form.description.trim(),
      logo: form.logo || '',
    };
    try {
      if (editingId) {
        await updateCourse(editingId, payload);
        toast.success(`${name} updated.`);
      } else {
        await createCourse(payload);
        toast.success(`${name} added to the course directory.`);
      }
      setEditingId(null);
      setForm(EMPTY_FORM);
    } catch (submitError) {
      setFormError(submitError.message || 'Could not save the course.');
      toast.error('Could not save the course.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteCourse(deleteTarget.id);
      toast.success(`${deleteTarget.name} removed.`);
      if (editingId === deleteTarget.id) {
        setEditingId(null);
        setForm(EMPTY_FORM);
      }
    } catch (deleteError) {
      toast.error(deleteError.message || 'Could not delete the course.');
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
            Community
          </p>
          <h1 className="mt-1 font-display text-2xl font-black tracking-tight text-white">COURSE DIRECTORY</h1>
          <p className="mt-1 text-xs text-slate-400">
            Courses published here appear on the public Courses page alongside teams from the live
            tournament data.
          </p>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="esports-btn inline-flex items-center gap-2 border border-[rgba(30,99,255,0.45)] bg-[rgba(30,99,255,0.1)] px-4 py-2.5 text-white hover:bg-[rgba(30,99,255,0.2)]"
        >
          <Plus className="h-4 w-4" /> NEW COURSE
        </button>
      </header>

      {!configured && (
        <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          Supabase is not connected. Course records cannot be saved until the Supabase URL and anon key are added to{' '}
          <code className="rounded bg-black/30 px-1">.env.local</code>.
        </p>
      )}
      {error && (
        <p className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
        <form onSubmit={handleSubmit} className="esports-card h-fit space-y-4 p-5">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <h2 className="font-display text-xs font-black uppercase tracking-[0.2em] text-white">
              {editingId ? 'Edit course' : 'Add course'}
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
              Course name
            </span>
            <input
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="BS in Information Technology"
              className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Abbreviation
            </span>
            <input
              value={form.abbr}
              onChange={(event) => setForm((prev) => ({ ...prev, abbr: event.target.value }))}
              placeholder="BSIT"
              maxLength={12}
              className="w-full rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs uppercase text-white outline-none focus:border-sky-500"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Description
            </span>
            <textarea
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              rows={3}
              placeholder="Short description shown on the course page."
              className="w-full resize-y rounded-md border border-[#303640] bg-[#101317] px-3 py-2.5 text-xs text-white outline-none focus:border-sky-500"
            />
          </label>

          <div>
            <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Course logo
            </span>
            <div className="flex items-center gap-3">
              {form.logo ? (
                <img
                  src={form.logo}
                  alt=""
                  className="h-14 w-14 rounded-lg border border-white/10 bg-[#0b1220] object-cover"
                />
              ) : (
                <span className="grid h-14 w-14 place-items-center rounded-lg border border-dashed border-white/15 bg-white/[0.02] text-[10px] font-black text-slate-500">
                  {(form.abbr || 'UC').slice(0, 4).toUpperCase()}
                </span>
              )}
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white">
                  <ImagePlus className="h-3.5 w-3.5" />
                  {uploading ? 'Processing…' : 'Upload logo'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    className="hidden"
                    onChange={(event) => handleLogoFile(event.target.files?.[0])}
                  />
                </label>
                {form.logo && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, logo: '' }))}
                    className="rounded-md border border-white/10 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:border-rose-500/50 hover:text-rose-200"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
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
            <Save className="h-4 w-4" /> {saving ? 'Saving…' : editingId ? 'UPDATE COURSE' : 'PUBLISH COURSE'}
          </button>
        </form>

        <section className="esports-card min-w-0 p-5">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
            <h2 className="font-display text-xs font-black uppercase tracking-[0.2em] text-white">
              Published courses
            </h2>
            <span className="font-mono text-[11px] text-slate-500">{courses.length} total</span>
          </div>
          {loading ? (
            <div role="status" className="grid min-h-[24vh] place-items-center text-xs text-slate-400">
              Loading courses…
            </div>
          ) : courses.length ? (
            <ul className="mt-3 divide-y divide-white/[0.06]">
              {courses.map((course) => (
                <li key={course.id} className="flex flex-wrap items-center gap-3 py-3">
                  {course.logo ? (
                    <img
                      src={course.logo}
                      alt=""
                      className="h-11 w-11 shrink-0 rounded-lg border border-white/10 bg-[#0b1220] object-cover"
                    />
                  ) : (
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/10 bg-[#0b1a2c] font-display text-[10px] font-black text-[#8ed8ff]">
                      {(course.abbr || course.name || 'UC').slice(0, 4).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-white">{course.name}</p>
                    <p className="mt-0.5 truncate text-[10px] text-slate-500">
                      {course.abbr} {course.description ? `· ${course.description}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(course)}
                      className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:border-[#1e63ff] hover:text-white"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(course)}
                      className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:border-rose-500/50 hover:text-rose-200"
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={GraduationCap}
              heading="NO COURSES YET"
              description="Add the first course to populate the public course directory. Teams registered under a department still appear automatically."
            />
          )}
        </section>
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Course"
        message={`Delete "${deleteTarget?.name || ''}" from the course directory? Registered teams are not affected.`}
        confirmText="Delete"
        isDestructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
