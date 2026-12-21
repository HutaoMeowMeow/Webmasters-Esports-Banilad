import { Link } from 'react-router-dom';
import { BookOpenCheck, ClipboardList, ShieldAlert } from 'lucide-react';
import { RULE_SECTIONS } from '../modules/siteContent';
import PageHero from './ui/PageHero';

export default function RulesPage() {
  return (
    <div className="min-h-full bg-[#02040d] text-slate-100">
      <PageHero
        eyebrow="Intramurals · Official Rulebook"
        title="TOURNAMENT"
        accent="RULES"
        description="Eligibility, match format, scheduling, results and conduct for the Webmasters Intramurals. Organizer rulings are final."
        actions={
          <>
            <Link
              to="/register"
              className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-5 py-2.5 text-white hover:bg-[#1d4ed8]"
            >
              <ClipboardList className="h-4 w-4" /> REGISTER A TEAM
            </Link>
            <Link
              to="/faq"
              className="esports-btn inline-flex items-center gap-2 border border-white/20 bg-white/[0.04] px-5 py-2.5 text-white hover:border-[#1e63ff]"
            >
              READ FAQ
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <nav
          aria-label="Rule sections"
          className="mb-6 flex flex-wrap gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.02] p-2"
        >
          {RULE_SECTIONS.map((section, index) => (
            <a
              key={section.title}
              href={`#rule-${index + 1}`}
              className="rounded-md border border-transparent px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 transition hover:border-white/10 hover:bg-white/[0.04] hover:text-white"
            >
              {String(index + 1).padStart(2, '0')} · {section.title}
            </a>
          ))}
        </nav>

        <div className="space-y-4">
          {RULE_SECTIONS.map((section, index) => (
            <section
              key={section.title}
              id={`rule-${index + 1}`}
              className="esports-card scroll-mt-28 p-5 sm:p-6"
            >
              <div className="flex items-center gap-3 border-b border-white/[0.07] pb-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-[rgba(30,99,255,0.4)] bg-[rgba(30,99,255,0.1)] font-mono text-[11px] font-black text-[#8ed8ff]">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h2 className="font-display text-sm font-black uppercase tracking-[0.14em] text-white">
                  {section.title}
                </h2>
              </div>
              <ul className="mt-4 space-y-2.5">
                {section.points.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-300">
                    <BookOpenCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7fb3ff]" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-8 flex items-start gap-3 rounded-lg border border-amber-400/25 bg-amber-400/[0.06] p-4 text-xs leading-relaxed text-amber-100/90">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <p>
            Organizers may update these rules before or during the season. Material changes are
            announced on the News page and in official channels. If a situation is not covered here,
            the tournament marshal and organizers decide based on fair play.
          </p>
        </div>
      </div>
    </div>
  );
}
