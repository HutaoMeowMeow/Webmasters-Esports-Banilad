import {
  ArrowUpRight,
  CheckCircle2,
  Handshake,
  Megaphone,
  Trophy,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { SOCIAL_URLS, SPONSOR_TIERS } from '../modules/siteContent';
import { useAnnouncements } from '../hooks/useAnnouncements';
import PageHero from './ui/PageHero';

export default function SponsorsPage() {
  const { announcements } = useAnnouncements();
  const partnerUpdates = announcements
    .filter((item) => /sponsor|partner/i.test(`${item.category} ${item.title}`))
    .slice(0, 3);

  return (
    <div className="min-h-full bg-[#02040d] text-slate-100">
      <PageHero
        eyebrow="Community · Sponsors & Partners"
        title="PARTNER WITH"
        accent="WEBMASTERS"
        description="Campus esports reaches students across every college at University of Cebu – Banilad. Partner with the intramurals to put your brand at the center of the action."
        actions={
          <>
            <a
              href={SOCIAL_URLS.facebook}
              target="_blank"
              rel="noreferrer"
              className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-5 py-2.5 text-white hover:bg-[#1d4ed8]"
            >
              MESSAGE ON FACEBOOK <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href={SOCIAL_URLS.discord}
              target="_blank"
              rel="noreferrer"
              className="esports-btn inline-flex items-center gap-2 border border-white/20 bg-white/[0.04] px-5 py-2.5 text-white hover:border-[#1e63ff]"
            >
              DISCORD
            </a>
          </>
        }
      />

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        <section>
          <p className="esports-eyebrow">Partnership options</p>
          <h2 className="esports-h2 mt-2 text-xl sm:text-2xl">WAYS TO SUPPORT CAMPUS ESPORTS</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            The packages below describe how partners can work with the intramurals. Final packages,
            deliverables and pricing are agreed directly with the organizing team.
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {SPONSOR_TIERS.map((tier, index) => (
              <article key={tier.title} className="esports-card relative flex flex-col overflow-hidden p-5">
                <div className="absolute inset-x-0 top-0 h-0.5 bg-[#1e63ff]" aria-hidden="true" />
                <div className="flex items-center justify-between">
                  <Handshake className="h-5 w-5 text-[#7fb3ff]" />
                  <span className="font-mono text-[10px] font-bold text-slate-600">0{index + 1}</span>
                </div>
                <h3 className="mt-4 font-display text-base font-black tracking-[0.08em] text-white">
                  {tier.title}
                </h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-400">{tier.description}</p>
                <ul className="mt-4 space-y-1.5 border-t border-white/[0.07] pt-3">
                  {tier.items.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-[11px] text-slate-300">
                      <CheckCircle2 className="h-3 w-3 shrink-0 text-[#7fb3ff]" /> {item}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <div className="esports-card p-6">
            <p className="esports-eyebrow">Why partner with us</p>
            <h2 className="esports-h2 mt-2 text-lg">CAMPUS REACH, TOURNAMENT ENERGY</h2>
            <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-400">
              <p className="flex items-start gap-2.5">
                <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[#7fb3ff]" />
                Visibility across the public site, official announcements and match-day broadcasts.
              </p>
              <p className="flex items-start gap-2.5">
                <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-[#7fb3ff]" />
                Association with the largest student gaming event across UC Banilad colleges.
              </p>
              <p className="flex items-start gap-2.5">
                <Handshake className="mt-0.5 h-4 w-4 shrink-0 text-[#7fb3ff]" />
                Flexible support: cash, prizes, vouchers, equipment or in-kind services.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-white/[0.07] pt-4 text-[10px] font-bold uppercase tracking-wider">
              <Link to="/about" className="rounded-md border border-white/10 px-3 py-2 text-slate-300 hover:border-[#1e63ff] hover:text-white">
                About the organization
              </Link>
              <Link to="/contact" className="rounded-md border border-white/10 px-3 py-2 text-slate-300 hover:border-[#1e63ff] hover:text-white">
                Contact channels
              </Link>
            </div>
          </div>

          <div className="esports-card p-6">
            <p className="esports-eyebrow">Official partner updates</p>
            <h2 className="esports-h2 mt-2 text-lg">ANNOUNCEMENTS</h2>
            {partnerUpdates.length ? (
              <ul className="mt-4 divide-y divide-white/[0.06]">
                {partnerUpdates.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={`/news/${item.id}`}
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
                Partner announcements will appear here and on the News page once published by organizers.
                No sponsors have been announced yet — reach out if you would like to be the first.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
