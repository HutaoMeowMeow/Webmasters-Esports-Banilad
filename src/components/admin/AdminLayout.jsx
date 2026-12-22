'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  Handshake,
  LayoutDashboard,
  Newspaper,
  Radio,
  Settings,
  ShieldCheck,
  Swords,
  UserCog,
  Users,
} from 'lucide-react';
import { useSupabaseAuth } from '../../context/SupabaseAuthContext';
import { useTournament } from '../../context/TournamentContext';

const ADMIN_NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/registrations', label: 'Registrations', icon: ClipboardList },
  { to: '/admin/matches', label: 'Match Management', icon: Swords },
  { to: '/admin/control-room', label: 'Match Control', icon: Radio },
  { to: '/manage-teams', label: 'Teams & Players', icon: Users },
  { to: '/admin/courses', label: 'Courses', icon: GraduationCap },
  { to: '/admin/news', label: 'News & Updates', icon: Newspaper },
  { to: '/admin/sponsors', label: 'Sponsors', icon: Handshake },
  { to: '/schedule', label: 'Schedules', icon: CalendarDays },
  { to: '/setup', label: 'Tournament Setup', icon: Settings },
  { to: '/access', label: 'Access Control', icon: UserCog },
];

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  const { user } = useSupabaseAuth();
  const { cloudStatus } = useTournament();

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#02040d] text-slate-100">
      <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[232px_minmax(0,1fr)]">
          <aside className="min-w-0">
            <div className="lg:sticky lg:top-24">
              <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-[rgba(30,99,255,0.3)] bg-[#060d1c] px-3 py-2.5">
                <span className="inline-flex items-center gap-2 font-display text-[10px] font-black uppercase tracking-[0.22em] text-[#8ed8ff]">
                  <ShieldCheck className="h-3.5 w-3.5" /> Admin
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider ${
                    cloudStatus === 'synced'
                      ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
                      : cloudStatus === 'saving' || cloudStatus === 'loading'
                        ? 'border-sky-400/30 bg-sky-400/10 text-sky-200'
                        : cloudStatus === 'error'
                          ? 'border-rose-400/30 bg-rose-400/10 text-rose-200'
                          : 'border-amber-400/30 bg-amber-400/10 text-amber-200'
                  }`}
                >
                  {cloudStatus === 'synced' ? 'Synced' : cloudStatus === 'saving' ? 'Saving' : cloudStatus === 'loading' ? 'Connecting' : cloudStatus === 'error' ? 'Sync issue' : 'Local'}
                </span>
              </div>

              <nav
                className="flex gap-1 overflow-x-auto border-b border-white/[0.08] pb-2 lg:flex-col lg:overflow-visible lg:border-b-0 lg:pb-0"
                aria-label="Admin navigation"
              >
                {ADMIN_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.end
                    ? pathname === item.to
                    : pathname === item.to || pathname.startsWith(`${item.to}/`);
                  return (
                    <Link
                      key={item.to}
                      href={item.to}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-md border px-3 py-2 text-[11px] font-bold uppercase tracking-wider transition ${
                        isActive
                          ? 'border-[rgba(30,99,255,0.5)] bg-[rgba(30,99,255,0.14)] text-white'
                          : 'border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="mt-4 hidden rounded-lg border border-white/[0.07] bg-white/[0.02] p-3 lg:block">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-500">Signed in as</p>
                <p className="mt-1 truncate text-[11px] font-semibold text-slate-300">{user?.email || 'Organizer'}</p>
                <Link
                  href="/"
                  className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#8ed8ff] hover:text-white"
                >
                  <ArrowLeft className="h-3 w-3" /> Back to site
                </Link>
              </div>
            </div>
          </aside>

          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  );
}
