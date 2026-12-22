'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Megaphone, Search } from 'lucide-react';
import { useAnnouncements } from '../hooks/useAnnouncements';
import PageHero from './ui/PageHero';
import AnnouncementCard from './ui/AnnouncementCard';
import EmptyState from './ui/EmptyState';

export default function NewsPage() {
  const { announcements, loading, error, configured } = useAnnouncements();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const categories = useMemo(
    () => ['all', ...new Set(announcements.map((item) => item.category).filter(Boolean))],
    [announcements]
  );

  const filtered = announcements.filter((item) => {
    const term = query.trim().toLowerCase();
    const matchesCategory = category === 'all' || item.category === category;
    const matchesTerm =
      !term ||
      (item.title || '').toLowerCase().includes(term) ||
      (item.excerpt || '').toLowerCase().includes(term) ||
      (item.body || '').toLowerCase().includes(term);
    return matchesCategory && matchesTerm;
  });

  const featured = filtered.find((item) => item.featured) || filtered[0];
  const rest = filtered.filter((item) => item.id !== featured?.id);

  return (
    <div className="min-h-full bg-[#02040d] text-slate-100">
      <PageHero
        eyebrow="Newsroom · Official Updates"
        title="LATEST"
        accent="NEWS"
        description="Announcements, tournament updates, match highlights and intramural news published by the WEBMASTERS ESPORTS BANILAD organizers."
      />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {!configured && (
          <p className="mb-5 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            Supabase is not connected, so published announcements cannot load right now.
          </p>
        )}
        {error && (
          <p className="mb-5 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search news and announcements"
              aria-label="Search news"
              className="w-full rounded-md border border-[#303640] bg-[#101317] py-2.5 pl-9 pr-3 text-xs text-white outline-none transition focus:border-sky-500"
            />
          </div>
          {categories.length > 1 && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter news by category">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  aria-pressed={category === item}
                  className={`rounded-md border px-3 py-2 text-[10px] font-bold uppercase tracking-wider transition ${
                    category === item
                      ? 'border-[#36506a] bg-[#1a2732] text-sky-200'
                      : 'border-[#303640] bg-[#101317] text-slate-500 hover:text-white'
                  }`}
                >
                  {item === 'all' ? 'All' : item}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <div role="status" className="grid min-h-[30vh] place-items-center text-sm text-slate-400">
            Loading announcements…
          </div>
        ) : filtered.length ? (
          <div className="space-y-6">
            {featured && <AnnouncementCard announcement={featured} featured />}
            {rest.length > 0 && (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {rest.map((announcement) => (
                  <AnnouncementCard key={announcement.id} announcement={announcement} />
                ))}
              </div>
            )}
          </div>
        ) : (
          <EmptyState
            icon={Megaphone}
            heading="NO ANNOUNCEMENTS YET"
            description={
              query || category !== 'all'
                ? 'No published announcement matches these filters.'
                : 'Official updates will appear here once organizers publish them.'
            }
            actionTo="/"
            actionLabel="BACK TO HOME"
          />
        )}
      </div>
    </div>
  );
}
