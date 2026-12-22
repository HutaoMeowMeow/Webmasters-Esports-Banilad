'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, HelpCircle, LifeBuoy, Search } from 'lucide-react';
import { FAQ_GROUPS } from '../modules/siteContent';
import PageHero from './ui/PageHero';
import EmptyState from './ui/EmptyState';

export default function FaqPage() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('all');

  const groups = useMemo(() => {
    const term = query.trim().toLowerCase();
    return FAQ_GROUPS.filter((section) => group === 'all' || section.group === group)
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) =>
            !term ||
            item.question.toLowerCase().includes(term) ||
            item.answer.toLowerCase().includes(term)
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [query, group]);

  const total = groups.reduce((sum, section) => sum + section.items.length, 0);

  return (
    <div className="min-h-full bg-[#02040d] text-slate-100">
      <PageHero
        eyebrow="Info · Frequently Asked Questions"
        title="NEED TO"
        accent="KNOW?"
        description="Quick answers about registration, eligibility, match formats, results and how to reach the organizers."
      />

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search frequently asked questions"
              aria-label="Search FAQ"
              className="w-full rounded-md border border-[#303640] bg-[#101317] py-2.5 pl-9 pr-3 text-xs text-white outline-none transition focus:border-sky-500"
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter FAQ by topic">
            {['all', ...FAQ_GROUPS.map((section) => section.group)].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setGroup(item)}
                aria-pressed={group === item}
                className={`rounded-md border px-3 py-2 text-[10px] font-bold uppercase tracking-wider transition ${
                  group === item
                    ? 'border-[rgba(30,99,255,0.5)] bg-[rgba(30,99,255,0.16)] text-white'
                    : 'border-[#303640] bg-[#101317] text-slate-500 hover:text-white'
                }`}
              >
                {item === 'all' ? 'All topics' : item}
              </button>
            ))}
          </div>
        </div>

        {total ? (
          <div className="space-y-8">
            {groups.map((section) => (
              <section key={section.group}>
                <h2 className="flex items-center gap-2 font-display text-xs font-black uppercase tracking-[0.22em] text-[#7fb3ff]">
                  <HelpCircle className="h-3.5 w-3.5" /> {section.group}
                </h2>
                <div className="esports-card mt-3 divide-y divide-white/[0.06] px-5">
                  {section.items.map((item) => (
                    <details key={item.question} className="group py-4">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-slate-200 marker:hidden">
                        {item.question}
                        <ChevronDown className="h-4 w-4 shrink-0 text-[#7fb3ff] transition group-open:rotate-180" />
                      </summary>
                      <p className="max-w-3xl pt-3 text-xs leading-relaxed text-slate-400">{item.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Search}
            heading="NO ANSWERS FOUND"
            description="Try a different keyword or browse all topics."
          />
        )}

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-lg border border-white/[0.08] bg-white/[0.02] p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <LifeBuoy className="mt-0.5 h-5 w-5 shrink-0 text-[#7fb3ff]" />
            <div>
              <p className="text-sm font-bold text-white">Still have a question?</p>
              <p className="mt-0.5 text-xs text-slate-400">
                Reach the organizers through official channels or read the full tournament rules.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/rules"
              className="esports-btn inline-flex items-center gap-2 border border-white/15 px-4 py-2 text-slate-200 hover:border-[#1e63ff] hover:text-white"
            >
              TOURNAMENT RULES
            </Link>
            <Link
              href="/contact"
              className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-4 py-2 text-white hover:bg-[#1d4ed8]"
            >
              CONTACT US
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
