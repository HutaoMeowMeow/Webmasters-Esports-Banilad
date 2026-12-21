import { useEffect, useRef, useState } from 'react';
import { Routes, Route, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Maximize2,
  Menu,
  Minimize2,
  Newspaper,
  RefreshCw,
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
import TournamentSetup from './TournamentSetup';
import TeamManagement from './TeamManagement';
import ScheduleGenerator from './ScheduleGenerator';
import ControlRoomPage from './ControlRoomPage';
import TeamDetailPage from './TeamDetailPage';
import PublicTournamentView from './PublicTournamentView';
import LeagueStandingsPage from './LeagueStandingsPage';
import IntramuralsOverview from './IntramuralsOverview';
import IntramuralsSection from './IntramuralsSection';
import LandingPage from './LandingPage';
import PlayerStatsPage from './PlayerStatsPage';
import TeamCompetitionPage from './TeamCompetitionPage';
import AdminLoginPage from './AdminLoginPage';
import RegistrationPage from './RegistrationPage';
import RegistrationsAdminPage from './RegistrationsAdminPage';
import AccessControlPage from './AccessControlPage';
import CoursesPage from './CoursesPage';
import CourseDetailPage from './CourseDetailPage';
import NewsPage from './NewsPage';
import NewsDetailPage from './NewsDetailPage';
import AboutPage from './AboutPage';
import FaqPage from './FaqPage';
import ContactPage from './ContactPage';
import RulesPage from './RulesPage';
import VolunteersPage from './VolunteersPage';
import SponsorsPage from './SponsorsPage';
import AdminLayout from './admin/AdminLayout';
import AdminDashboardPage from './admin/AdminDashboardPage';
import CoursesAdminPage from './admin/CoursesAdminPage';
import NewsAdminPage from './admin/NewsAdminPage';
import MatchManagementPage from './admin/MatchManagementPage';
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
  { to: '/players', label: 'Players' },
  { to: '/volunteers', label: 'Volunteers' },
  { to: '/sponsors', label: 'Sponsors' },
];

const INFO_NAV_ITEMS = [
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
  { to: '/manage-teams', label: 'Team Management', icon: Users },
  { to: '/schedule', label: 'Schedule Management', icon: Calendar },
  { to: '/setup', label: 'Tournament Setup', icon: Settings },
  { to: '/access', label: 'Access Control', icon: UserCog },
];

const isItemActive = (item, pathname) =>
  item.end ? pathname === item.to : pathname === item.to || pathname.startsWith(`${item.to}/`);

const isGroupActive = (items, pathname) =>
  items.some((item) => isItemActive({ ...item, end: false }, pathname));

// True when both Supabase env values are present at build/runtime. Used only to
// pick between the config notice and the "checking session" state.
const isSupabaseConfiguredEnv = () =>
  Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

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
            {items.map((sub) => (
              <NavLink
                key={sub.to}
                to={sub.to}
                end={sub.end}
                role="menuitem"
                onClick={onClose}
                className={({ isActive }) =>
                  `block rounded px-3 py-2 text-[13px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-[rgba(30,99,255,0.16)] text-white'
                      : 'text-slate-300 hover:bg-[rgba(30,99,255,0.12)] hover:text-white'
                  }`
                }
              >
                {sub.label}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function EsportsLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { tournament } = useTournament();
  const {
    user: adminUser,
    loading: authLoading,
    isOrganizer,
    refreshRole,
    signIn,
    signOut,
    resetPassword,
  } = useSupabaseAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [resetSent, setResetSent] = useState(false);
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
  }, [location.pathname]);

  // Lock background scroll while the mobile panel is open
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (adminUser?.uid) setLoginError('');
  }, [adminUser?.uid]);

  const tournamentYear = tournament?.date?.slice(0, 4) || '2026';

  const publicNavItems = [
    { to: '/', label: 'HOME', icon: Trophy, end: true },
    { to: '/standings', label: 'MATCHES', icon: Swords, match: ['/standings', '/public'] },
    { to: '/teams', label: 'TEAMS', icon: Users },
    { to: '/players', label: 'PLAYERS', icon: Users },
    { to: '/register', label: 'REGISTER', icon: ClipboardList },
  ];

  const isAdminRoute = ADMIN_NAV_ITEMS.some((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
  );

  // Public pages must never be blanked out by auth bootstrap. The auth provider
  // resolves within a few seconds, but as a safety net we render the public
  // chrome immediately unless we are explicitly on an admin route.
  const showPublicChrome = !authLoading || !adminUser;

  const toggleDropdown = (name) =>
    setOpenDropdown((current) => (current === name ? null : name));

  const handlePasswordReset = async (email) => {
    if (!email) {
      setLoginError('Enter your organizer email first, then choose “Forgot your password?”.');
      return;
    }
    try {
      await resetPassword(email);
      setLoginError('');
      setResetSent(true);
    } catch (error) {
      setLoginError(error.message || 'Could not send the password reset email.');
    }
  };

  const handleAdminLogin = async (email, password) => {
    setLoginError('');
    try {
      await signIn(email.trim(), password);
      // The auth provider re-reads user_roles as soon as the session lands.
      // Non-organizer accounts see a clear access-denied panel instead of
      // dashboard access.
      refreshRole();
      navigate(location.state?.from || '/admin', { replace: true });
    } catch (error) {
      const messages = {
        'invalid_credentials': 'That email or password did not match. Try again.',
        'invalid_email': 'Enter a valid email address.',
        'over_request_rate_limit': 'Too many sign-in attempts. Try again later.',
        'network_error': 'Could not reach Supabase. Check your connection and try again.',
        'missing_supabase_config': 'Supabase is not configured. Add the Supabase URL and anon key to .env.local.',
      };
      setLoginError(
        messages[error.code] ||
          (error.message || 'Sign-in failed. Check your Supabase Authentication configuration.')
      );
    }
  };

  const handleAdminLogout = async () => {
    try {
      await signOut();
      setMobileMenuOpen(false);
      navigate('/', { replace: true });
    } catch (error) {
      console.error('Could not sign out of Supabase', error);
      setLoginError(error.message || 'Could not sign out. Try again.');
    }
  };

  const requireAdmin = (element) => {
    if (authLoading || (adminUser && roleLoading)) {
      return (
        <div role="status" className="grid min-h-[50vh] place-items-center text-sm text-slate-400">
          Checking organizer session...
        </div>
      );
    }
    if (isAdmin) return element;
    return <Navigate to="/admin" replace state={{ from: location.pathname }} />;
  };

  const adminLoginElement =
    // If Supabase is not configured, show the login form's config notice
    // immediately instead of an indefinite "Checking organizer session...".
    !isSupabaseConfiguredEnv() ? (
      <AdminLoginPage
        onLogin={handleAdminLogin}
        onLoginPasswordReset={handlePasswordReset}
        error={loginError}
        isConfigured={false}
        loading={false}
      />
    ) : authLoading || (adminUser && roleLoading) ? (
      <div role="status" className="grid min-h-[60vh] place-items-center text-sm text-slate-400">
        Checking organizer session...
      </div>
    ) : isAdmin ? (
      <AdminLayout>
        <AdminDashboardPage />
      </AdminLayout>
    ) : adminUser ? (
      <div className="mx-auto grid min-h-[60vh] max-w-lg place-items-center px-4 py-12">
        <section className="esports-card w-full p-6 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-md border border-amber-400/30 bg-amber-400/10 text-amber-300">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <p className="mt-4 font-display text-[10px] font-bold uppercase tracking-[0.28em] text-amber-300">
            Organizer access required
          </p>
          <h1 className="mt-2 font-display text-xl font-black text-white">Account not authorized</h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Signed in as <span className="font-semibold text-slate-200">{adminUser.email}</span>.
            This account does not have an organizer entry, so admin tools stay locked. Ask an
            existing organizer to grant access from the Access Control page.
          </p>
          {roleError && (
            <p role="alert" className="mt-3 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-200">
              {roleError}
            </p>
          )}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={refreshRole}
              className="esports-btn inline-flex items-center gap-2 border border-white/15 px-4 py-2 text-slate-200 hover:border-[#1e63ff] hover:text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Re-check access
            </button>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="esports-btn inline-flex items-center gap-2 bg-[#1e63ff] px-4 py-2 text-white hover:bg-[#1d4ed8]"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        </section>
      </div>
    ) : (
      <AdminLoginPage
        onLogin={handleAdminLogin}
        onLoginPasswordReset={handlePasswordReset}
        error={loginError || (resetSent ? 'Password reset email sent. Check your inbox.' : '')}
        isConfigured={isSupabaseConfiguredEnv()}
        loading={authLoading}
      />
    );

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
            <div className="grid h-16 md:h-20 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
              {/* Brand Logo & Event Badge */}
              <div className="flex min-w-0 items-center gap-3.5">
                <NavLink
                  to="/"
                  className="flex min-w-0 items-center gap-2 sm:gap-3 shrink-0 group transition-transform active:scale-[0.98]"
                >
                  <div className="grid h-9 w-9 sm:h-10 sm:w-10 shrink-0 place-items-center">
                    <img
                      src="/images/logo/logo-optimized.png"
                      alt="Webmasters Esports crest"
                      className="h-9 w-9 sm:h-10 sm:w-10 bg-transparent object-contain wm-crest-glow"
                    />
                  </div>
                  <div className="leading-tight hidden sm:block min-w-0">
                    <p className="font-display text-sm tracking-wide text-white whitespace-nowrap">WEBMASTERS</p>
                    <p className="font-body-wm text-[11px] tracking-[0.25em] text-[color:var(--wm-cyan)] whitespace-nowrap">
                      ESPORTS BANILAD
                    </p>
                  </div>
                </NavLink>
              </div>

              {/* Center Navigation Links (Desktop) */}
              <nav
                className="hidden items-center justify-self-center gap-4 font-body-wm xl:flex 2xl:gap-6"
                aria-label="Main navigation"
              >
                {publicNavItems.slice(0, 5).map((item) => {
                  const isActive = item.match
                    ? item.match.includes(location.pathname)
                    : item.end
                      ? location.pathname === item.to
                      : location.pathname.startsWith(item.to);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={`wm-nav-link font-body-wm text-[12px] font-semibold uppercase transition-colors hover:text-white xl:text-[13px] ${
                        isActive ? 'active' : ''
                      }`}
                    >
                      {item.label}
                    </NavLink>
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
                  pathname={location.pathname}
                />
                <NavDropdown
                  label="COMMUNITY"
                  eyebrow="COMMUNITY"
                  items={COMMUNITY_NAV_ITEMS}
                  open={openDropdown === 'community'}
                  onToggle={() => toggleDropdown('community')}
                  menuRef={communityMenuRef}
                  onClose={() => setOpenDropdown(null)}
                  pathname={location.pathname}
                />
                <NavLink
                  to="/news"
                  className={`wm-nav-link font-body-wm text-[12px] font-semibold uppercase transition-colors hover:text-white xl:text-[13px] ${
                    location.pathname.startsWith('/news') ? 'active' : ''
                  }`}
                >
                  NEWS
                </NavLink>
                <NavDropdown
                  label="INFO"
                  eyebrow="INFORMATION"
                  items={INFO_NAV_ITEMS}
                  open={openDropdown === 'info'}
                  onToggle={() => toggleDropdown('info')}
                  menuRef={infoMenuRef}
                  onClose={() => setOpenDropdown(null)}
                  pathname={location.pathname}
                />
              </nav>

              {/* Right Side Utility Controls */}
              <div className="hidden items-center justify-self-end gap-2 xl:flex">
                {isAdmin && (
                  <div ref={adminMenuRef} className="relative">
                    <button
                      type="button"
                      onClick={() => toggleDropdown('admin')}
                      aria-expanded={openDropdown === 'admin'}
                      aria-haspopup="menu"
                      className={`flex items-center gap-1.5 whitespace-nowrap rounded-md border px-3 py-2 font-display text-[11px] font-bold tracking-[0.12em] uppercase transition-colors ${
                        isAdminRoute || openDropdown === 'admin'
                          ? 'border-[rgba(30,99,255,0.6)] bg-[rgba(30,99,255,0.14)] text-white'
                          : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[#7fb3ff]" />
                      <span>Admin</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${openDropdown === 'admin' ? 'rotate-180' : ''}`}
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
                              ? location.pathname === item.to
                              : location.pathname.startsWith(item.to);
                            return (
                              <NavLink
                                key={item.to}
                                to={item.to}
                                end={item.end}
                                role="menuitem"
                                onClick={() => setOpenDropdown(null)}
                                className={`flex items-center gap-2.5 rounded px-3 py-2 text-[13px] font-semibold transition-colors ${
                                  active
                                    ? 'bg-[rgba(30,99,255,0.16)] text-white'
                                    : 'text-slate-300 hover:bg-[rgba(30,99,255,0.12)] hover:text-white'
                                }`}
                              >
                                <Icon className="h-4 w-4 text-[#7fb3ff]" />
                                <span>{item.label}</span>
                              </NavLink>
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
              <div className="flex items-center justify-self-end gap-2 xl:hidden">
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
                    ? item.match.includes(location.pathname)
                    : item.end
                      ? location.pathname === item.to
                      : location.pathname.startsWith(item.to);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-[#24384a] text-white'
                          : 'bg-slate-900/60 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
                <NavLink
                  to="/news"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`col-span-2 flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    location.pathname.startsWith('/news')
                      ? 'bg-[#24384a] text-white'
                      : 'bg-slate-900/60 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <Newspaper className="w-4 h-4" />
                  <span>NEWS</span>
                </NavLink>
              </div>

              {mobileGroups.map((group) => (
                <div key={group.title} className="rounded-xl border border-white/10 bg-white/[0.02] p-2">
                  <p className="px-2 py-1.5 font-display text-[10px] font-bold tracking-[0.22em] text-[#7fb3ff]">
                    {group.title}
                  </p>
                  {group.items.map((sub) => (
                    <NavLink
                      key={sub.to}
                      to={sub.to}
                      end={sub.end}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        `block rounded-lg px-3 py-2.5 text-xs font-bold transition-all ${
                          isActive ? 'bg-[rgba(30,99,255,0.18)] text-white' : 'text-slate-300 hover:bg-slate-800'
                        }`
                      }
                    >
                      {sub.label}
                    </NavLink>
                  ))}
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
                      ? location.pathname === item.to
                      : location.pathname.startsWith(item.to);
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-all ${
                          active ? 'bg-[rgba(30,99,255,0.18)] text-white' : 'text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </NavLink>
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
        <div key={location.pathname} className="animate-fadeIn">
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/register" element={<RegistrationPage />} />
            <Route path="/teams" element={<TeamCompetitionPage />} />
            <Route path="/team/:teamId" element={<TeamDetailPage />} />
            <Route path="/players" element={<PlayerStatsPage />} />
            <Route path="/players/:playerId" element={<PlayerStatsPage />} />
            <Route path="/stats" element={<PlayerStatsPage />} />
            <Route path="/stats/:playerId" element={<PlayerStatsPage />} />
            <Route path="/standings" element={<LeagueStandingsPage />} />
            <Route path="/public" element={<LeagueStandingsPage />} />
            <Route path="/legacy-public" element={<PublicTournamentView />} />

            {/* Community */}
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/courses/:courseId" element={<CourseDetailPage />} />
            <Route path="/volunteers" element={<VolunteersPage />} />
            <Route path="/sponsors" element={<SponsorsPage />} />

            {/* News */}
            <Route path="/news" element={<NewsPage />} />
            <Route path="/news/:newsId" element={<NewsDetailPage />} />

            {/* Info */}
            <Route path="/about" element={<AboutPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/rules" element={<RulesPage />} />

            {/* INTRAMURALS section */}
            <Route path="/intramurals" element={<IntramuralsOverview />} />
            <Route
              path="/intramurals/schedule"
              element={
                <IntramuralsSection
                  title={<>INTRAMURALS <span className="wm-hero-title">SCHEDULE</span></>}
                  eyebrow="Intramurals 2026 · Fixtures"
                  initialView="MATCHES"
                />
              }
            />
            <Route
              path="/intramurals/standings"
              element={
                <IntramuralsSection
                  title={<>INTRAMURALS <span className="wm-hero-title">STANDINGS</span></>}
                  eyebrow="Intramurals 2026 · Tables"
                  initialView="STANDINGS"
                />
              }
            />
            <Route
              path="/intramurals/bracket"
              element={
                <IntramuralsSection
                  title={<>INTRAMURALS <span className="wm-hero-title">BRACKET</span></>}
                  eyebrow="Intramurals 2026 · Playoffs"
                  initialView="BRACKET"
                  initialPhase="Playoffs"
                />
              }
            />
            <Route
              path="/intramurals/results"
              element={
                <IntramuralsSection
                  title={<>INTRAMURALS <span className="wm-hero-title">RESULTS</span></>}
                  eyebrow="Intramurals 2026 · Verified scores"
                  initialView="MATCHES"
                  resultsOnly
                />
              }
            />
            <Route path="/intramurals/rules" element={<Navigate to="/rules" replace />} />

            {/* Admin / organizer console */}
            <Route path="/admin" element={adminLoginElement} />
            <Route
              path="/admin/control-room"
              element={requireAdmin(
                <AdminLayout>
                  <ControlRoomPage />
                </AdminLayout>
              )}
            />
            <Route
              path="/admin/matches"
              element={requireAdmin(
                <AdminLayout>
                  <MatchManagementPage />
                </AdminLayout>
              )}
            />
            <Route
              path="/admin/courses"
              element={requireAdmin(
                <AdminLayout>
                  <CoursesAdminPage />
                </AdminLayout>
              )}
            />
            <Route
              path="/admin/news"
              element={requireAdmin(
                <AdminLayout>
                  <NewsAdminPage />
                </AdminLayout>
              )}
            />
            <Route
              path="/registrations"
              element={requireAdmin(
                <AdminLayout>
                  <RegistrationsAdminPage />
                </AdminLayout>
              )}
            />
            <Route
              path="/access"
              element={requireAdmin(
                <AdminLayout>
                  <AccessControlPage />
                </AdminLayout>
              )}
            />
            <Route
              path="/setup"
              element={requireAdmin(
                <AdminLayout>
                  <TournamentSetup />
                </AdminLayout>
              )}
            />
            <Route
              path="/manage-teams"
              element={requireAdmin(
                <AdminLayout>
                  <TeamManagement />
                </AdminLayout>
              )}
            />
            <Route
              path="/schedule"
              element={requireAdmin(
                <AdminLayout>
                  <ScheduleGenerator />
                </AdminLayout>
              )}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>

      {/* Public esports footer */}
      {!focusMode && location.pathname !== '/' && !isAdminRoute && (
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
                  <NavLink to="/standings" className="hover:text-white transition-colors">MATCHES</NavLink>
                  <NavLink to="/teams" className="hover:text-white transition-colors">TEAMS</NavLink>
                  <NavLink to="/players" className="hover:text-white transition-colors">PLAYERS</NavLink>
                  <NavLink to="/intramurals" className="hover:text-white transition-colors">INTRAMURALS</NavLink>
                  <NavLink to="/rules" className="hover:text-white transition-colors">RULES</NavLink>
                </div>
              </nav>
              <nav aria-label="Community links">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-[#7fb3ff]">
                  Community
                </p>
                <div className="mt-3 flex flex-col gap-2 text-xs font-semibold text-slate-400">
                  <NavLink to="/courses" className="hover:text-white transition-colors">COURSES</NavLink>
                  <NavLink to="/news" className="hover:text-white transition-colors">NEWS</NavLink>
                  <NavLink to="/volunteers" className="hover:text-white transition-colors">VOLUNTEERS</NavLink>
                  <NavLink to="/sponsors" className="hover:text-white transition-colors">SPONSORS</NavLink>
                  <NavLink to="/register" className="hover:text-white transition-colors">REGISTER</NavLink>
                </div>
              </nav>
              <nav aria-label="Information links">
                <p className="font-display text-[10px] font-bold uppercase tracking-[0.22em] text-[#7fb3ff]">
                  Information
                </p>
                <div className="mt-3 flex flex-col gap-2 text-xs font-semibold text-slate-400">
                  <NavLink to="/about" className="hover:text-white transition-colors">ABOUT</NavLink>
                  <NavLink to="/faq" className="hover:text-white transition-colors">FAQ</NavLink>
                  <NavLink to="/contact" className="hover:text-white transition-colors">CONTACT</NavLink>
                  <span className="text-slate-600">Season {tournamentYear}</span>
                </div>
              </nav>
            </div>
            {isAdmin && (
              <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-white/5 pt-4 text-[11px] text-slate-500">
                <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-bold text-amber-300">
                  ADMIN
                </span>
                <NavLink to="/admin" className="hover:text-blue-400 transition-colors">Organizer Dashboard</NavLink>
                <NavLink to="/setup" className="hover:text-blue-400 transition-colors">Rules &amp; Settings</NavLink>
                <NavLink to="/admin/control-room" className="hover:text-blue-400 transition-colors">Match Control Room</NavLink>
              </div>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}
