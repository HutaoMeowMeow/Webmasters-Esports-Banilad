'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, CalendarDays, Megaphone, UserRound } from 'lucide-react';
import { useAnnouncements } from '../hooks/useAnnouncements';
import { announcementDate } from './ui/AnnouncementCard';
import EmptyState from './ui/EmptyState';

export default function NewsDetailPage() {
  const { newsId } = useParams();
  const { announcements, loading } = useAnnouncements();
  const announcement = announcements.find((item) => item.id === newsId);

  if (loading) {
    return (
      <div role="status" className="grid min-h-[50vh] place-items-center text-sm text-slate-400">
        Loading announcement…
      </div>
    );
  }

  if (!announcement) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={Megaphone}
          heading="ANNOUNCEMENT NOT FOUND"
          description="This announcement may have been unpublished or removed."
          actionTo="/news"
          actionLabel="BACK TO NEWS"
        />
      </div>
    );
  }

  const date = announcementDate(announcement);
  const related = announcements
    .filter((item) => item.id !== announcement.id)
    .slice(0, 3);

  return (
    <div className="min-h-full bg-[#02040d] text-slate-100">
      <header className="relative overflow-hidden border-b border-[rgba(77,205,255,0.22)] bg-[#050814]">
        <div className="wm-grid-overlay absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="wm-glow-radial absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <Link
            href="/news"
            className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All news
          </Link>
          <p className="mt-5 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-[#7fb3ff]">
            {announcement.category || 'Announcement'}
          </p>
          <h1 className="mt-2 font-display text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">
            {announcement.title}
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-slate-400">
            {date && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 text-[#7fb3ff]" /> {date}
              </span>
            )}
            {announcement.author && (
              <span className="inline-flex items-center gap-1.5">
                <UserRound className="h-3.5 w-3.5 text-[#7fb3ff]" /> {announcement.author}
              </span>
            )}
            {announcement.featured && (
              <span className="rounded border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-200">
                Featured
              </span>
            )}
          </div>
        </div>
      </header>

      <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {announcement.image && (
          <img
            src={announcement.image}
            alt=""
            className="mb-6 max-h-[26rem] w-full rounded-xl border border-white/10 object-cover"
          />
        )}
        {announcement.excerpt && (
          <p className="border-l-2 border-[#1e63ff] pl-4 text-sm font-semibold leading-relaxed text-slate-300">
            {announcement.excerpt}
          </p>
        )}
        <div className="mt-6 whitespace-pre-line text-sm leading-7 text-slate-300">
          {announcement.body || 'No additional details were provided.'}
        </div>

        {related.length > 0 && (
          <section className="mt-12 border-t border-white/[0.08] pt-6">
            <h2 className="font-display text-xs font-black tracking-[0.2em] text-white">MORE NEWS</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {related.map((item) => (
                <Link
                  key={item.id}
                  href={`/news/${item.id}`}
                  className="esports-card p-4 transition hover:border-[#1e63ff]"
                >
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[#7fb3ff]">
                    {item.category || 'Update'}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs font-bold text-white">{item.title}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
