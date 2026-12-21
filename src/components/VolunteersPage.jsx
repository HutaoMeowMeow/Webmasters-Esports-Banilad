import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  HeartHandshake,
  Megaphone,
  Mic,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { SOCIAL_URLS, VOLUNTEER_ROLES } from '../modules/siteContent';
import PageHero from './ui/PageHero';

const ROLE_ICONS = [ShieldCheck, Mic, Megaphone, Users];

const STEPS = [
  {
    step: '01',
    title: 'Join the Discord',
    desc: 'Use the official invite link and read the server rules and announcements channel.',
  },
  {
    step: '02',
    title: 'Express your interest',
    desc: 'Message the organizers with your name, course, year level and the role you prefer.',
  },
  {
    step: '03',
    title: 'Briefing & assignment',
    desc: 'Organizers confirm availability, assign match-day shifts and walk you through the tools.',
  },
];

export default function VolunteersPage() {
  return (
    <div className="min-h-full bg-[#02040d] text-slate-100">
      <PageHero
        eyebrow="Community · Volunteers"
        title="JOIN THE"
        accent="CREW"
        description="Intramurals run on student power. Marshals, scorekeepers, broadcast crew and moderators help every match day run on time and on the record."
        actions={
          <a
            href={SOCIAL_URLS.discord}
            target="_blank"
            rel="noreferrer"
            className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-5 py-2.5 text-white hover:bg-[#1d4ed8]"
          >
            APPLY ON DISCORD <ArrowUpRight className="h-4 w-4" />
          </a>
        }
      />

      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        <section>
          <p className="esports-eyebrow">Open roles</p>
          <h2 className="esports-h2 mt-2 text-xl sm:text-2xl">WHERE YOU CAN HELP</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {VOLUNTEER_ROLES.map((role, index) => {
              const Icon = ROLE_ICONS[index] || HeartHandshake;
              return (
                <article key={role.title} className="esports-card flex flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-md border border-[rgba(30,99,255,0.35)] bg-[rgba(30,99,255,0.1)] text-[#8ed8ff]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                      <Clock className="h-3 w-3" /> {role.commitment}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-black tracking-[0.08em] text-white">
                    {role.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">{role.description}</p>
                  <ul className="mt-4 space-y-1.5 border-t border-white/[0.07] pt-3">
                    {role.duties.map((duty) => (
                      <li key={duty} className="flex items-center gap-2 text-[11px] text-slate-300">
                        <CheckCircle2 className="h-3 w-3 shrink-0 text-[#7fb3ff]" /> {duty}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <div className="esports-card p-6">
            <p className="esports-eyebrow">What we look for</p>
            <h2 className="esports-h2 mt-2 text-lg">GOOD CREW CHECKLIST</h2>
            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-300">
              {[
                'Currently enrolled UC Banilad student with a valid school ID.',
                'Reliable and punctual — match days start and end on schedule.',
                'Comfortable communicating with teams and organizers in English or Cebuano.',
                'Fair and neutral: no cheering for one course while on duty.',
                'Scorekeepers should know the basics of MLBB or Valorant scoreboards; training is provided.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7fb3ff]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="esports-card p-6">
            <p className="esports-eyebrow">How to apply</p>
            <h2 className="esports-h2 mt-2 text-lg">THREE STEPS</h2>
            <ol className="mt-4 space-y-4">
              {STEPS.map((item) => (
                <li key={item.step} className="flex items-start gap-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-[rgba(30,99,255,0.4)] bg-[rgba(30,99,255,0.1)] font-mono text-[10px] font-black text-[#8ed8ff]">
                    {item.step}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-white">{item.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{item.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
            <a
              href={SOCIAL_URLS.discord}
              target="_blank"
              rel="noreferrer"
              className="esports-btn mt-5 inline-flex items-center gap-2 bg-[#1e63ff] px-5 py-2.5 text-white hover:bg-[#1d4ed8]"
            >
              OPEN DISCORD <ArrowUpRight className="h-4 w-4" />
            </a>
            <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
              Volunteer sign-ups are coordinated through the official Discord server. Only organizers
              listed in the site&apos;s Access Control dashboard can assign official roles.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
