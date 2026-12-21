import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Megaphone } from 'lucide-react';

export const announcementDate = (announcement) => {
  const timestamp =
    announcement?.createdAt?.toDate?.() ||
    (announcement?.createdAt ? new Date(announcement.createdAt) : null);
  if (!timestamp || Number.isNaN(timestamp.getTime())) return null;
  return timestamp.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export default function AnnouncementCard({ announcement, featured = false }) {
  const date = announcementDate(announcement);
  return (
    <article
      className={`esports-card group relative flex flex-col overflow-hidden ${
        featured ? 'md:col-span-2' : ''
      }`}
    >
      {announcement.image ? (
        <div className={`relative overflow-hidden ${featured ? 'h-56' : 'h-40'}`}>
          <img
            src={announcement.image}
            alt=""
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050814] via-[#050814]/20 to-transparent" />
        </div>
      ) : (
        <div className="relative flex h-24 items-center justify-center overflow-hidden border-b border-white/[0.06] bg-[#07101f]">
          <div className="wm-grid-overlay absolute inset-0 opacity-20" aria-hidden="true" />
          <Megaphone className="relative h-7 w-7 text-[#4dcdff]/70" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2 text-[9px] font-bold uppercase tracking-[0.18em]">
          <span className="rounded border border-[rgba(77,205,255,0.25)] bg-[rgba(77,205,255,0.08)] px-2 py-1 text-[#8ed8ff]">
            {announcement.category || 'Announcement'}
          </span>
          {announcement.featured && (
            <span className="rounded border border-amber-400/30 bg-amber-400/10 px-2 py-1 text-amber-200">
              Featured
            </span>
          )}
          {announcement.published === false && (
            <span className="rounded border border-rose-400/30 bg-rose-400/10 px-2 py-1 text-rose-200">
              Draft
            </span>
          )}
        </div>
        <h3 className={`mt-3 font-display font-black leading-tight text-white ${featured ? 'text-xl sm:text-2xl' : 'text-base'}`}>
          {announcement.title}
        </h3>
        {announcement.excerpt && (
          <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-400">
            {announcement.excerpt}
          </p>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          {date && (
            <span className="inline-flex items-center gap-1.5 text-[10px] text-slate-500">
              <CalendarDays className="h-3 w-3" /> {date}
            </span>
          )}
          <Link
            to={`/news/${announcement.id}`}
            className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8ed8ff] transition hover:text-white"
          >
            Read more <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </article>
  );
}
