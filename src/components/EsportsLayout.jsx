'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Calendar,
  ChevronDown,
  ClipboardList,
  GraduationCap,
  Handshake,
  LayoutDashboard,
  LogOut,
  Maximize2,
  Menu,
  Minimize2,
  Newspaper,
  Settings,
  ShieldCheck,
  Swords,
  Trophy,
  UserCog,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useTournament } from '../context/TournamentContext';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';
import {
  attachGlobalSoundFx,
  isSfxEnabled,
  onSfxChange,
  setSfxEnabled,
} from '../modules/soundFx';

const INTRAMURALS_NAV_ITEMS = [
  { to: '/intramurals', label: 'Overview', end: true },
  { to: '/intramurals/bracket', label: 'Brackets' },
  { to: '/intramurals/standings', label: 'Standings' },
  { to: '/intramurals/schedule', label: 'Schedule' },
  { to: '/rules', label: 'Rules' },
];

const COMMUNITY_NAV_ITEMS = [
  { to: '/courses', label: 'Courses' },
  { to: '/sponsors', label: 'Sponsors' },
];

const INFO_NAV_ITEMS = [
  { to: '/news', label: 'News' },
  { to: '/about', label: 'About' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

const ADMIN_NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/registrations', label: 'Registrations', icon: ClipboardList },
  { to: '/admin/matches', label: 'Match Management', icon: Swords },
  { to: '/admin/control-room', label: 'Match Control', icon: ShieldCheck },
  { to: '/admin/courses', label: 'Courses', icon: GraduationCap },
  { to: '/admin/news', label: 'News & Updates', icon: Newspaper },
  { to: '/admin/sponsors', label: 'Sponsors', icon: Handshake },
  { to: '/manage-teams', label: 'Team Management', icon: Users },
  { to: '/schedule', label: 'Schedule Management', icon: Calendar },
  { to: '/setup', label: 'Tournament Setup', icon: Settings },
  { to: '/access', label: 'Access Control', icon: UserCog },
];

const isItemActive = (item, pathname) =>
  item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);

const isGroupActive = (items, pathname) =>
  items.some((item) => isItemActive({ ...item, end: false }, pathname));

function NavDropdown({ label, eyebrow, items, open, onToggle, menuRef, onClose, pathname, width = 'w-56' }) {
  const active = isGroupActive(items, pathname);
  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`wm-nav-link flex items-center gap-1 whitespace-nowrap font-body-wm text-[12px] font-semibold uppercase transition-colors hover:text-white xl:text-[13px] ${
          active ? 'active' : ''
        }`}
      >
        {label}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={eyebrow}
          className={`animate-pop-in wm-dropdown-center absolute left-1/2 top-[calc(100%+14px)] z-50 ${width} -translate-x-1/2 overflow-hidden rounded-md border border-[rgba(30,99,255,0.35)] bg-[#060b18] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)]`}
        >
          <p className="border-b border-white/[0.07] px-4 py-2.5 font-display text-[10px] font-bold tracking-[0.22em] text-[#7fb3ff]">
            {eyebrow}
          </p>
          <div className="p-1.5">
            {items.map((sub) => {
              const isActive = isItemActive(sub, pathname);
              return (
                <Link
                  key={sub.to}
                  href={sub.to}
                  role="menuitem"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={onClose}
                  className={`block rounded px-3 py-2 text-[13px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-[rgba(30,99,255,0.16)] text-white'
                      : 'text-slate-300 hover:bg-[rgba(30,99,255,0.12)] hover:text-white'
                  }`}
                >
                  {sub.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function EsportsLayout({ children }) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { tournament } = useTournament();
  const {
    user: adminUser,
    isOrganizer,
    signOut,
  } = useSupabaseAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const adminMenuRef = useRef(null);
  const intramuralsMenuRef = useRef(null);
  const communityMenuRef = useRef(null);
  const infoMenuRef = useRef(null);
  // Organizer access is granted by a user_roles row, not by merely having a
  // Supabase Auth account.
  const isAdmin = Boolean(adminUser && isOrganizer);
  const [sfxOn, setSfxOn] = useState(isSfxEnabled);

  // Global UI sound effects — one delegated listener pair for the whole app.
  useEffect(() => attachGlobalSoundFx(), []);
  useEffect(() => onSfxChange(setSfxOn), []);

  // Close dropdowns on outside click / Escape / route change
  useEffect(() => {
    if (!openDropdown) return undefined;
    const refs = {
      admin: adminMenuRef,
      intramurals: intramuralsMenuRef,
      community: communityMenuRef,
      info: infoMenuRef,
    };
    const onPointerDown = (event) => {
      const ref = refs[openDropdown];
      if (ref?.current && !ref.current.contains(event.target)) setOpenDropdown(null);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') setOpenDropdown(null);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [openDropdown]);

  useEffect(() => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
  }, [pathname]);

  // Lock background scroll while the mobile panel is open
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  const tournamentYear = tournament?.date?.slice(0, 4) || '2026';

  const publicNavItems = [
    { to: '/', label: 'HOME', icon: Trophy, end: true },
    { to: '/standings', label: 'MATCHES', icon: Swords, match: ['/standings', '/public'] },
    { to: '/teams', label: 'TEAMS', icon: Users },
  ];

  const isAdminRoute = ADMIN_NAV_ITEMS.some((item) =>
    item.end ? pathname === item.to : pathname.startsWith(item.to)
  );

  const toggleDropdown = (name) =>
    setOpenDropdown((current) => (current === name ? null : name));

  const handleAdminLogout = async () => {
    try {
      await signOut();
      setMobileMenuOpen(false);
      router.replace('/');
    } catch (error) {
      console.error('Could not sign out of Supabase', error);
    }
  };

  const mobileGroups = [
    { title: 'INTRAMURALS', items: INTRAMURALS_NAV_ITEMS },
    { title: 'COMMUNITY', items: COMMUNITY_NAV_ITEMS },
    { title: 'INFO', items: INFO_NAV_ITEMS },
  ];

  return (
    <div className="app-shell min-h-screen bg-[#090a0c] text-slate-100 flex flex-col font-sans selection:bg-sky-700/40 selection:text-white">
      {/* Focus Mode floating restore pill */}
      {focusMode && (
        <button
          type="button"
          onClick={() => setFocusMode(false)}
          className="fixed top-4 right-4 z-50 flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80 text-xs font-semibold text-slate-300 shadow-2xl backdrop-blur-md hover:bg-slate-800 hover:text-white transition-all group"
        >
          <Minimize2 className="w-3.5 h-3.5 text-sky-300 group-hover:scale-110 transition-transform" />
          <span>Exit Stage Mode</span>
        </button>
      )}

      {/* Main Esports Header Navigation */}
      {!focusMode && (
        <header className="fixed inset-x-0 top-0 z-40 w-full border-b border-[rgba(77,205,255,0.22)] bg-[rgba(5,8,20,0.9)] shadow-lg shadow-black/20 backdrop-blur-[18px]">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <div className="flex h-16 md:h-20 items-center gap-[8px] 2xl:gap-[12px]">
              {/* Brand Logo & Event Badge */}
              <div className="flex min-w-0 shrink-0 items-center gap-3.5">
                <Link
                  href="/"
                  className="flex min-w-0 items-center gap-2 sm:gap-3 shrink-0 group transition-transform active:scale-[0.98]"
                >
                  <div className="grid h-9 w-9 sm:h-10 sm:w-10 shrink-0 place-items-center">
                    <img
                      src="/images/logo/logo-optimized.png"
                      alt="WEBMASTERS ESPORTS BANILAD crest"
                      className="h-9 w-9 sm:h-10 sm:w-10 bg-transparent object-contain wm-crest-glow"
                    />
                  </div>
                  <div className="leading-tight hidden sm:block min-w-0">
                    <p className="font-display text-sm tracking-wide text-white whitespace-nowrap">WEBMASTERS</p>
                    <p className="font-body-wm text-[11px] tracking-[0.25em] text-[color:var(--wm-cyan)] whitespace-nowrap">
                      ESPORTS BANILAD
                    </p>
                  </div>
                </Link>
              </div>

              {/* Center Navigation Links (Desktop) */}
              <nav
                className="hidden items-center justify-center gap-[12px] font-body-wm xl:flex xl:flex-1 2xl:gap-[16px]"
                aria-label="Main navigation"
              >
                {publicNavItems.map((item) => {
                  const isActive = item.match
                    ? item.match.includes(pathname)
                    : item.end
                      ? pathname === item.to
                      : pathname === item.to || pathname.startsWith(`${item.to}/`);
                  return (
                    <Link
                      key={item.to}
                      href={item.to}
                      aria-current={isActive ? 'page' : undefined}
                      className={`wm-nav-link font-body-wm text-[12px] font-semibold uppercase transition-colors hover:text-white xl:text-[13px] ${
                        isActive ? 'active' : ''
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}

                <NavDropdown
                  label="INTRAMURALS"
                  eyebrow={`INTRAMURALS ${tournamentYear}`}
                  items={INTRAMURALS_NAV_ITEMS}
                  open={openDropdown === 'intramurals'}
                  onToggle={() => toggleDropdown('intramurals')}
                  menuRef={intramuralsMenuRef}
                  onClose={() => setOpenDropdown(null)}
                  pathname={pathname}
                />
                <NavDropdown
                  label="COMMUNITY"
                  eyebrow="COMMUNITY"
                  items={COMMUNITY_NAV_ITEMS}
                  open={openDropdown === 'community'}
                  onToggle={() => toggleDropdown('community')}
                  menuRef={communityMenuRef}
                  onClose={() => setOpenDropdown(null)}
                  pathname={pathname}
                />
                <NavDropdown
                  label="INFO"
                  eyebrow="INFORMATION"
                  items={INFO_NAV_ITEMS}
                  open={openDropdown === 'info'}
                  onToggle={() => toggleDropdown('info')}
                  menuRef={infoMenuRef}
                  onClose={() => setOpenDropdown(null)}
                  pathname={pathname}
                />
              </nav>

              {/* Right Side Utility Controls */}
              <div className="hidden shrink-0 items-center gap-[8px] xl:flex">
                {isAdmin && (
                  <div ref={adminMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => toggleDropdown('admin')}
                      aria-expanded={openDropdown === 'admin'}
                      aria-haspopup="menu"
                      className={`inline-flex shrink-0 items-center justify-center gap-[8px] whitespace-nowrap rounded-md border px-[12px] py-[8px] font-display text-[11px] font-bold leading-none tracking-[0.12em] uppercase transition-colors ${
                        isAdminRoute || openDropdown === 'admin'
                          ? 'border-[rgba(30,99,255,0.6)] bg-[rgba(30,99,255,0.14)] text-white'
                          : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#7fb3ff]" />
                      <span className="leading-none">Admin</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 transition-transform ${openDropdown === 'admin' ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {openDropdown === 'admin' && (
                      <div
                        role="menu"
                        aria-label="Admin panel"
                        className="animate-pop-in absolute right-0 top-[calc(100%+10px)] z-50 w-64 overflow-hidden rounded-md border border-[rgba(30,99,255,0.35)] bg-[#060b18] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)]"
                      >
                        <p className="flex items-center gap-2 border-b border-white/[0.07] px-4 py-2.5 font-display text-[10px] font-bold tracking-[0.22em] text-[#7fb3ff]">
                          <ShieldCheck className="h-3.5 w-3.5" /> ADMIN PANEL
                        </p>
                        <div className="max-h-[60vh] overflow-y-auto p-1.5">
                          {ADMIN_NAV_ITEMS.map((item) => {
                            const Icon = item.icon;
                            const active = item.end
                              ? pathname === item.to
                              : pathname === item.to || pathname.startsWith(`${item.to}/`);
                            return (
                              <Link
                                key={item.to}
                                href={item.to}
                                role="menuitem"
                                aria-current={active ? 'page' : undefined}
                                onClick={() => setOpenDropdown(null)}
                                className={`flex items-center gap-2.5 rounded px-3 py-2 text-[13px] font-semibold transition-colors ${
                                  active
                                    ? 'bg-[rgba(30,99,255,0.16)] text-white'
                                    : 'text-slate-300 hover:bg-[rgba(30,99,255,0.12)] hover:text-white'
                                }`}
                              >
                                <Icon className="h-4 w-4 text-[#7fb3ff]" />
                                <span>{item.label}</span>
                              </Link>
                            );
                          })}
                        </div>
                        <div className="border-t border-white/[0.07] p-1.5">
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenDropdown(null);
                              handleAdminLogout();
                            }}
                            className="flex w-full items-center gap-2.5 rounded px-3 py-2 text-[13px] font-semibold text-slate-300 transition-colors hover:bg-rose-500/10 hover:text-white"
                          >
                            <LogOut className="h-4 w-4" />
                            <span>Sign Out</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                <a
                  href="https://discord.gg/kJvXfFTs8s"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wm-btn-primary wm-clip font-display text-[11px] tracking-wide px-3.5 py-2.5 hover:opacity-95 transition whitespace-nowrap"
                >
                  JOIN DISCORD
                </a>

                <div className="hidden items-center gap-2 2xl:flex">
                  <button
                    type="button"
                    onClick={() => setSfxEnabled(!sfxOn)}
                    aria-pressed={sfxOn}
                    className={`p-2 rounded-xl border transition-all active:scale-90 ${
                      sfxOn
                        ? 'bg-[#17212b] border-[#385a77] text-sky-300'
                        : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-white hover:border-slate-700'
                    }`}
                    title={sfxOn ? 'Mute interface sounds' : 'Enable interface sounds'}
                  >
                    {sfxOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => setFocusMode(true)}
                    className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-all active:scale-90"
                    title="Stage Broadcast Mode (Hide Navbar)"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Mobile / tablet menu button */}
              <div className="ml-auto flex items-center gap-2 xl:hidden">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-2 text-slate-300 backdrop-blur-md transition-colors hover:border-slate-500 hover:text-white"
                  aria-label="Toggle Navigation Menu"
                  aria-expanded={mobileMenuOpen}
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Navigation Drawer */}
          {mobileMenuOpen && (
            <div className="xl:hidden max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-slate-800/80 bg-slate-950/95 backdrop-blur-2xl px-4 py-4 space-y-3 animate-fadeIn">
              <div className="grid grid-cols-2 gap-2 pt-1">
                {publicNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.match
                    ? item.match.includes(pathname)
                    : item.end
                      ? pathname === item.to
                      : pathname === item.to || pathname.startsWith(`${item.to}/`);
                  return (
                    <Link
                      key={item.to}
                      href={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-[#24384a] text-white'
                          : 'bg-slate-900/60 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>

              {mobileGroups.map((group) => (
                <div key={group.title} className="rounded-xl border border-white/10 bg-white/[0.02] p-2">
                  <p className="px-2 py-1.5 font-display text-[10px] font-bold tracking-[0.22em] text-[#7fb3ff]">
                    {group.title}
                  </p>
                  {group.items.map((sub) => {
                    const isActive = isItemActive(sub, pathname);
                    return (
                      <Link
                        key={sub.to}
                        href={sub.to}
                        onClick={() => setMobileMenuOpen(false)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`block rounded-lg px-3 py-2.5 text-xs font-bold transition-all ${
                          isActive ? 'bg-[rgba(30,99,255,0.18)] text-white' : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {sub.label}
                      </Link>
                    );
                  })}
                </div>
              ))}

              {isAdmin && (
                <div className="rounded-xl border border-[rgba(30,99,255,0.3)] bg-[rgba(30,99,255,0.06)] p-2">
                  <p className="flex items-center gap-2 px-2 py-1.5 font-display text-[10px] font-bold tracking-[0.22em] text-[#7fb3ff]">
                    <ShieldCheck className="h-3.5 w-3.5" /> ADMIN
                  </p>
                  {ADMIN_NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = item.end
                      ? pathname === item.to
                      : pathname === item.to || pathname.startsWith(`${item.to}/`);
                    return (
                      <Link
                        key={item.to}
                        href={item.to}
                        onClick={() => setMobileMenuOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-all ${
                          active ? 'bg-[rgba(30,99,255,0.18)] text-white' : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}

              <div className="flex gap-2">
                <a
                  href="https://discord.gg/kJvXfFTs8s"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-1 items-center justify-center gap-2 py-2.5 rounded-xl bg-[#1e63ff] text-white text-xs font-bold"
                >
                  JOIN DISCORD
                </a>
                <button
                  type="button"
                  onClick={() => setSfxEnabled(!sfxOn)}
                  aria-pressed={sfxOn}
                  title={sfxOn ? 'Mute interface sounds' : 'Enable interface sounds'}
                  className={`grid w-11 place-items-center rounded-xl border transition-all active:scale-90 ${
                    sfxOn
                      ? 'border-[#385a77] bg-[#17212b] text-sky-300'
                      : 'border-slate-700 bg-slate-900 text-slate-400'
                  }`}
                >
                  {sfxOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-700 bg-slate-900 text-slate-300 text-xs font-bold"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          )}
        </header>
      )}

      {/* Main Content Area — offset for fixed header so nothing hides underneath */}
      <main className="flex-1 relative z-10 w-full pt-16 md:pt-20">
        <div key={pathname} className="animate-fadeIn">
          {children}
        </div>
      </main>

      {/* Public esports footer */}
      {!focusMode && pathname !== '/' && !isAdminRoute && (
        <footer className="relative z-10 mt-auto border-t border-[rgba(148,163,184,0.16)] bg-[#02040d]/90 backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="grid gap-8 md:grid-cols-[1.3fr_repeat(3,minmax(0,1fr))]">
              <div>
                <p className="font-display text-sm font-black tracking-[0.18em] text-white">WEBMASTERS</p>
                <p className="font-display text-[11px] font-bold tracking-[0.3em] text-[#7fb3ff]">
                  ESPORTS BANILAD
                </p>
                <p className="mt-3 font-display text-[10px] tracking-[0.24em] text-slate-400">
                  COMPETE. CONQUER. REPRESENT.
                </p>
                <p className="mt-3 text-xs text-slate-500">University of Cebu – Banilad</p>
                <p className="mt-1 text-[11px] text-slate-600">© 2026 WEBMASTERS ESPORTS BANILAD</p>
              </div>
              <nav aria-label="Competition links">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-[#7fb3ff]">
                  Competition
                </p>
                <div className="mt-3 flex flex-col gap-2 text-xs font-semibold text-slate-400">
                  <Link href="/standings" className="hover:text-white transition-colors">MATCHES</Link>
                  <Link href="/teams" className="hover:text-white transition-colors">TEAMS</Link>
                  <Link href="/intramurals" className="hover:text-white transition-colors">INTRAMURALS</Link>
                  <Link href="/rules" className="hover:text-white transition-colors">RULES</Link>
                </div>
              </nav>
              <nav aria-label="Community links">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-[#7fb3ff]">
                  Community
                </p>
                <div className="mt-3 flex flex-col gap-2 text-xs font-semibold text-slate-400">
                  <Link href="/courses" className="hover:text-white transition-colors">COURSES</Link>
                  <Link href="/sponsors" className="hover:text-white transition-colors">SPONSORS</Link>
                </div>
              </nav>
              <nav aria-label="Information links">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-[#7fb3ff]">
                  Information
                </p>
                <div className="mt-3 flex flex-col gap-2 text-xs font-semibold text-slate-400">
                  <Link href="/news" className="hover:text-white transition-colors">NEWS</Link>
                  <Link href="/about" className="hover:text-white transition-colors">ABOUT</Link>
                  <Link href="/faq" className="hover:text-white transition-colors">FAQ</Link>
                  <Link href="/contact" className="hover:text-white transition-colors">CONTACT</Link>
                  <span className="text-slate-600">Season {tournamentYear}</span>
                </div>
              </nav>
            </div>
            {isAdmin && (
              <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-white/5 pt-4 text-[11px] text-slate-500">
                <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-bold text-amber-300">
                  ADMIN
                </span>
                <Link href="/admin" className="hover:text-blue-400 transition-colors">Organizer Dashboard</Link>
                <Link href="/setup" className="hover:text-blue-400 transition-colors">Rules &amp; Settings</Link>
                <Link href="/admin/control-room" className="hover:text-blue-400 transition-colors">Match Control Room</Link>
              </div>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}
