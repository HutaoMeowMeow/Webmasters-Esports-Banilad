'use client';

import { AlertTriangle, ArrowUpRight, Handshake, Megaphone, ShieldCheck, Smartphone, Users } from 'lucide-react';
import Link from 'next/link';
import { SOCIAL_URLS } from '../modules/siteContent';
import { useAnnouncements } from '../hooks/useAnnouncements';
import { useSponsors } from '../hooks/useSponsors';
import PageHero from './ui/PageHero';

const LOGO_STANDARDS = [
  'Only official sponsors of WEBMASTERS ESPORTS BANILAD are listed here.',
  'Logos are uploaded by the organizers through the admin dashboard.',
  'Accepted logo files: PNG, JPG, JPEG or WebP.',
  'Logos keep their original aspect ratio and are never stretched.',
];

export default function SponsorsPage() {
  const { sponsors, loading, error, configured } = useSponsors({ activeOnly: true });
  const { announcements } = useAnnouncements();
  const partnerUpdates = announcements
    .filter((item) => /sponsor|partner/i.test(`${item.category} ${item.title}`))
    .slice(0, 3);
  const activeSponsors = sponsors.filter((sponsor) => sponsor.isActive !== false);

  return (
    <div className="min-h-full bg-[#02040d] text-slate-100">
      <PageHero
        eyebrow="Community · Sponsors"
        title="OFFICIAL"
        accent="SPONSORS"
        description="The official sponsors of WEBMASTERS ESPORTS BANILAD. Every partner listed here is confirmed and published by the organizers."
        actions={
          <>
            <a
              href={SOCIAL_URLS.discord}
              target="_blank"
              rel="noreferrer"
              className="esports-btn inline-flex items-center gap-2 border border-white/20 bg-white/[0.04] px-5 py-2.5 text-white hover:border-[#1e63ff]"
            >
              ASK ABOUT SPONSORSHIP
            </a>
            <a
              href={SOCIAL_URLS.facebook}
              target="_blank"
              rel="noreferrer"
              className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-5 py-2.5 text-white hover:bg-[#1d4ed8]"
            >
              MESSAGE ON FACEBOOK <ArrowUpRight className="h-4 w-4" />
            </a>
          </>
        }
      />

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        <section aria-labelledby="sponsor-logos-title">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="esports-eyebrow">Official partners</p>
              <h2 id="sponsor-logos-title" className="esports-h2 mt-2 text-xl sm:text-2xl">
                SPONSOR SHOWCASE
              </h2>
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              {activeSponsors.length
                ? `${activeSponsors.length} active ${activeSponsors.length === 1 ? 'sponsor' : 'sponsors'}`
                : 'Official partners only'}
            </p>
          </div>

          {!configured && (
            <p className="mt-5 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-semibold text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              Supabase is not connected, so official sponsors cannot load right now.
            </p>
          )}
          {error && (
            <p className="mt-5 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> Sponsors are temporarily
              unavailable. Please try again later.
            </p>
          )}

          {loading ? (
            <div
              role="status"
              className="sponsor-showcase-grid mt-5"
              aria-label="Loading sponsors"
            >
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="sponsor-showcase-card esports-card justify-center"
                >
                  <div className="sponsor-showcase-logo">
                    <span className="h-full w-full animate-pulse rounded-md bg-white/[0.05]" />
                  </div>
                  <span className="mt-2 h-3 w-24 shrink-0 animate-pulse rounded bg-white/[0.05] sm:mt-3" />
                </div>
              ))}
            </div>
          ) : activeSponsors.length ? (
            <ul className="sponsor-showcase-grid mt-5">
              {activeSponsors.map((sponsor) => (
                <li key={sponsor.id} className="min-w-0">
                  <article className="sponsor-showcase-card esports-card group transition duration-300 hover:-translate-y-1 hover:border-[rgba(30,99,255,0.5)]">
                    <div
                      className="absolute inset-x-0 top-0 h-0.5 bg-[#1e63ff]"
                      aria-hidden="true"
                    />
                    <div className="sponsor-showcase-logo">
                      {sponsor.logoUrl ? (
                        <img
                          src={sponsor.logoUrl}
                          alt={`${sponsor.name} logo`}
                          loading="lazy"
                          className="object-contain transition duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <span className="break-words px-2 text-center font-display text-base font-black leading-tight tracking-wide text-[#7fb3ff] sm:text-xl lg:text-2xl">
                          {sponsor.name}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 line-clamp-2 min-h-[2.5em] w-full shrink-0 break-words text-center font-display text-[10px] font-black uppercase leading-tight tracking-[0.12em] text-white sm:mt-3 sm:text-xs">
                      {sponsor.name}
                    </p>
                  </article>
                </li>
              ))}
            </ul>
          ) : configured && !error ? (
            <div className="esports-empty fade-in-section mx-auto mt-5 flex max-w-xl flex-col items-center px-6 py-10 text-center">
              <span className="grid h-11 w-11 place-items-center rounded-md border border-[rgba(30,99,255,0.35)] bg-[rgba(30,99,255,0.08)] text-[#7fb3ff]">
                <Handshake className="h-5 w-5" />
              </span>
              <h3 className="esports-h2 mt-4 text-sm tracking-[0.14em]">NO SPONSORS PUBLISHED YET</h3>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
                Official WEBMASTERS ESPORTS BANILAD sponsors will appear here as soon as the organizers
                publish them. Check back soon or follow our channels for partner announcements.
              </p>
            </div>
          ) : null}

          <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
            Only official partners of WEBMASTERS ESPORTS BANILAD are listed. Partner logos are managed by
            the organizing team and shown at their original proportions.
          </p>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <div className="esports-card p-6">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-[#7fb3ff]" />
              <p className="esports-eyebrow">Logo standards</p>
            </div>
            <h2 className="esports-h2 mt-2 text-lg">CLEAR, RESPONSIVE LOGOS</h2>
            <ul className="mt-4 space-y-2.5">
              {LOGO_STANDARDS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-[11px] leading-relaxed text-slate-400">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1e63ff]" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-white/[0.07] pt-4 text-[10px] font-bold uppercase tracking-wider">
              <Link href="/about" className="rounded-md border border-white/10 px-3 py-2 text-slate-300 hover:border-[#1e63ff] hover:text-white">
                About the organization
              </Link>
              <Link href="/contact" className="rounded-md border border-white/10 px-3 py-2 text-slate-300 hover:border-[#1e63ff] hover:text-white">
                Contact channels
              </Link>
            </div>
          </div>

          <div className="esports-card p-6">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-[#7fb3ff]" />
              <p className="esports-eyebrow">Official partner updates</p>
            </div>
            <h2 className="esports-h2 mt-2 text-lg">ANNOUNCEMENTS</h2>
            {partnerUpdates.length ? (
              <ul className="mt-4 divide-y divide-white/[0.06]">
                {partnerUpdates.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/news/${item.id}`}
                      className="block py-3 text-xs font-bold text-slate-200 transition hover:text-white"
                    >
                      <span className="block text-[9px] font-bold uppercase tracking-wider text-[#7fb3ff]">
                        {item.category || 'Update'}
                      </span>
                      <span className="mt-1 block">{item.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 rounded-md border border-dashed border-white/10 px-4 py-5 text-xs leading-relaxed text-slate-500">
                Sponsor announcements will appear here and on the News page once published by
                organizers. Confirmed logos are listed in the showcase above.
              </p>
            )}
            <Link
              href="/news"
              className="mt-4 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8ed8ff] hover:text-white"
            >
              View all news <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </section>

        <section className="esports-card flex items-start gap-3 p-5">
          <Users className="mt-0.5 h-5 w-5 shrink-0 text-[#7fb3ff]" />
          <div className="text-xs leading-relaxed text-slate-400">
            <p className="flex items-center gap-2 font-bold text-white">
              <ShieldCheck className="h-4 w-4 text-[#7fb3ff]" /> Official partnership only
            </p>
            <p className="mt-1">
              WEBMASTERS ESPORTS BANILAD publishes only its own confirmed sponsors. Unsolicited or
              unapproved logos are not shown, and partners are never listed under another
              organization&apos;s name.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
