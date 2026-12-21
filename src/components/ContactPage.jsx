import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ClipboardCheck,
  Handshake,
  MapPin,
  MessageCircle,
  ShieldAlert,
  ThumbsUp,
} from 'lucide-react';
import { SOCIAL_URLS } from '../modules/siteContent';
import PageHero from './ui/PageHero';

const REASONS = [
  {
    icon: ClipboardCheck,
    title: 'Registration questions',
    desc: 'Before submitting, review the Register page and FAQ. For roster corrections after submission, message organizers on Discord with your team name and course.',
    action: { to: '/register', label: 'Registration form' },
  },
  {
    icon: ShieldAlert,
    title: 'Match disputes',
    desc: 'Raise concerns with the Control Room right after the match. Include the match ID, game title and screenshots of the official scoreboard.',
    action: { to: '/standings', label: 'Open Match Center' },
  },
  {
    icon: ThumbsUp,
    title: 'Volunteering',
    desc: 'Students who want to help run match days can apply for marshal, scorekeeper, broadcast or moderation roles.',
    action: { to: '/volunteers', label: 'Volunteer roles' },
  },
  {
    icon: Handshake,
    title: 'Partnerships & sponsorship',
    desc: 'Brands and organizations interested in supporting campus esports can review the partnership options and reach out on Facebook or Discord.',
    action: { to: '/sponsors', label: 'Partnership options' },
  },
];

export default function ContactPage() {
  return (
    <div className="min-h-full bg-[#02040d] text-slate-100">
      <PageHero
        eyebrow="Info · Contact"
        title="REACH THE"
        accent="ORGANIZERS"
        description="Official Webmasters Esports Banilad channels for announcements, registration support, match disputes and partnerships."
      />

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        <section className="grid gap-4 md:grid-cols-3">
          <a
            href={SOCIAL_URLS.facebook}
            target="_blank"
            rel="noreferrer"
            className="esports-card group p-5 transition hover:border-[#1e63ff]"
          >
            <span className="grid h-10 w-10 place-items-center rounded-md border border-[rgba(30,99,255,0.35)] bg-[rgba(30,99,255,0.1)] text-[#8ed8ff]">
              <i className="bi bi-facebook text-lg" aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-[10px] font-bold uppercase tracking-[0.24em] text-[#7fb3ff]">
              Facebook
            </p>
            <h2 className="mt-1 text-base font-black text-white">@webmastersesports</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Official announcements, galleries and event updates.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8ed8ff] group-hover:text-white">
              Open Facebook <ArrowUpRight className="h-3 w-3" />
            </span>
          </a>
          <a
            href={SOCIAL_URLS.discord}
            target="_blank"
            rel="noreferrer"
            className="esports-card group p-5 transition hover:border-[#1e63ff]"
          >
            <span className="grid h-10 w-10 place-items-center rounded-md border border-[rgba(30,99,255,0.35)] bg-[rgba(30,99,255,0.1)] text-[#8ed8ff]">
              <i className="bi bi-discord text-lg" aria-hidden="true" />
            </span>
            <p className="mt-4 font-display text-[10px] font-bold uppercase tracking-[0.24em] text-[#7fb3ff]">
              Discord
            </p>
            <h2 className="mt-1 text-base font-black text-white">Official Community Server</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Fastest way to reach organizers, marshals and other teams on match days.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8ed8ff] group-hover:text-white">
              Join Discord <ArrowUpRight className="h-3 w-3" />
            </span>
          </a>
          <div className="esports-card p-5">
            <span className="grid h-10 w-10 place-items-center rounded-md border border-[rgba(30,99,255,0.35)] bg-[rgba(30,99,255,0.1)] text-[#8ed8ff]">
              <MapPin className="h-5 w-5" />
            </span>
            <p className="mt-4 font-display text-[10px] font-bold uppercase tracking-[0.24em] text-[#7fb3ff]">
              Campus
            </p>
            <h2 className="mt-1 text-base font-black text-white">University of Cebu – Banilad</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Gov. M. Cuenco Ave, Banilad, Cebu City. Match venues and schedules are published in Match
              Center.
            </p>
          </div>
        </section>

        <section>
          <p className="esports-eyebrow">Where to go</p>
          <h2 className="esports-h2 mt-2 text-xl sm:text-2xl">WHO TO CONTACT FOR WHAT</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {REASONS.map((reason) => (
              <article key={reason.title} className="esports-card flex flex-col p-5">
                <reason.icon className="h-5 w-5 text-[#7fb3ff]" />
                <h3 className="mt-3 font-display text-sm font-black tracking-[0.1em] text-white">
                  {reason.title}
                </h3>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-slate-400">{reason.desc}</p>
                <Link
                  to={reason.action.to}
                  className="mt-4 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#8ed8ff] hover:text-white"
                >
                  {reason.action.label} <ArrowUpRight className="h-3 w-3" />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="esports-card flex items-start gap-3 p-5">
          <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#7fb3ff]" />
          <div className="text-xs leading-relaxed text-slate-400">
            <p className="font-bold text-white">Before messaging on match day</p>
            <p className="mt-1">
              Have your team name, course, game title and match ID ready. For in-game disputes, alert
              the assigned marshal immediately — decisions are handled at the Control Room while the
              match is still in progress.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
