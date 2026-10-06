import { useState } from 'react';
import { Routes, Route, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Trophy,
  Calendar,
  Users,
  ShieldCheck,
  Settings,
  Menu,
  X,
  Maximize2,
  Minimize2,
  LogOut,
} from 'lucide-react';
import TournamentSetup from './TournamentSetup';
import TeamManagement from './TeamManagement';
import ScheduleGenerator from './ScheduleGenerator';
import ControlRoomPage from './ControlRoomPage';
import TeamDetailPage from './TeamDetailPage';
import PublicTournamentView from './PublicTournamentView';
import LeagueStandingsPage from './LeagueStandingsPage';
import LandingPage from './LandingPage';
import PlayerStatsPage from './PlayerStatsPage';
import TeamCompetitionPage from './TeamCompetitionPage';
import AdminLoginPage from './AdminLoginPage';
import SocialLinks from './ui/SocialLinks';
import { useTournament } from '../context/TournamentContext';
import { useFirebaseAuth } from '../context/FirebaseAuthContext';

export default function EsportsLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { tournament } = useTournament();
  const {
    user: adminUser,
    loading: authLoading,
    isFirebaseConfigured,
    signIn,
    signOut,
  } = useFirebaseAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [loginError, setLoginError] = useState('');
  const isAdmin = Boolean(adminUser);

  const tournamentTitle = tournament?.name || 'WEBMASTERS ESPORTS BANILAD';
  const tournamentYear = tournament?.date?.slice(0, 4);
  const tournamentOrganizer = tournament?.organizer || 'University of Cebu – Banilad';

  const navItems = [
    { to: '/', label: 'HOME', icon: Trophy },
    { to: '/standings', label: 'MATCHES', icon: Trophy },
    { to: '/teams', label: 'TEAMS', icon: Users },
    { to: '/players', label: 'PLAYERS', icon: Users },
    { to: '/schedule', label: 'Schedule', icon: Calendar },
    { to: '/manage-teams', label: 'Manage Teams', icon: Users },
    { to: '/admin', label: 'Control Room', icon: ShieldCheck },
    { to: '/setup', label: 'Info', icon: Settings },
  ];

  const visibleNavItems = isAdmin
    ? navItems
    : navItems.filter((item) => ['/', '/standings', '/teams', '/players'].includes(item.to));

  const navigateToLandingSection = (sectionId) => {
    navigate('/', { state: { scrollToSection: sectionId } });
  };

  const handleAdminLogin = async (email, password) => {
    try {
      await signIn(email.trim(), password);
      setLoginError('');
      navigate(location.state?.from || '/admin', { replace: true });
    } catch (error) {
      const messages = {
        'auth/invalid-credential': 'That email or password did not match. Try again.',
        'auth/invalid-email': 'Enter a valid email address.',
        'auth/too-many-requests': 'Too many sign-in attempts. Try again later.',
        'auth/network-request-failed': 'Could not reach Firebase. Check your connection and try again.',
      };
      setLoginError(
        messages[error.code] ||
        (error.message || 'Sign-in failed. Check your Firebase Authentication setup.')
      );
    }
  };

  const handleAdminLogout = async () => {
    try {
      await signOut();
      setMobileMenuOpen(false);
      navigate('/', { replace: true });
    } catch (error) {
      console.error('Could not sign out of Firebase', error);
      setLoginError(error.message || 'Could not sign out. Try again.');
    }
  };

  const requireAdmin = (element) =>
    authLoading ? (
      <div role="status" className="grid min-h-[50vh] place-items-center text-sm text-slate-400">
        Checking organizer session...
      </div>
    ) : isAdmin ? element : (
      <Navigate to="/admin" replace state={{ from: location.pathname }} />
    );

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

      {/* Main Esports Header Navigation — WEBMASTERS reference style */}
      {!focusMode && (
        <header className="fixed inset-x-0 top-0 z-40 w-full border-b border-[rgba(77,205,255,0.22)] bg-[rgba(5,8,20,0.9)] shadow-lg shadow-black/20 backdrop-blur-[18px]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
            <div className="grid h-16 md:h-20 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
              {/* Brand Logo & Event Badge */}
              <div className="flex min-w-0 items-center gap-3.5">
                <NavLink
                  to="/"
                  className="flex min-w-0 items-center gap-2 sm:gap-3 shrink-0 group transition-transform active:scale-[0.98]"
                >
                  <div className="grid h-9 w-9 sm:h-10 sm:w-10 shrink-0 place-items-center">
                    <img src="/images/logo/logo-optimized.png" alt="Webmasters Esports crest" className="h-9 w-9 sm:h-10 sm:w-10 bg-transparent object-contain wm-crest-glow" />
                  </div>
                  <div className="leading-tight hidden sm:block min-w-0">
                    <p className="font-display text-sm tracking-wide text-white whitespace-nowrap">WEBMASTERS</p>
                    <p className="font-body-wm text-[11px] tracking-[0.25em] text-[color:var(--wm-cyan)] whitespace-nowrap">ESPORTS BANILAD</p>
                  </div>
                </NavLink>
              </div>

              {/* Center Navigation Links (Desktop) — WEBMASTERS Underline Style */}
              <nav className="hidden items-center justify-self-center gap-8 font-body-wm text-sm lg:flex" aria-label="Main navigation">
                {visibleNavItems.map((item) => {
                  const isActive =
                    item.to === '/'
                      ? location.pathname === '/'
                      : item.to === '/standings'
                        ? ['/standings', '/public'].includes(location.pathname)
                        : location.pathname.startsWith(item.to);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
                      className={`wm-nav-link font-body-wm text-sm font-semibold uppercase transition-colors hover:text-white ${
                        isActive ? 'active' : ''
                      }`}
                    >
                      {item.label}
                    </NavLink>
                  );
                })}
              </nav>

              {/* Right Side Utility Controls */}
              <div className="hidden items-center justify-self-end gap-3 lg:flex">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={handleAdminLogout}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-900 text-xs font-bold text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                )}
                <a
                  href="https://discord.gg/kJvXfFTs8s"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wm-btn-primary wm-clip font-display text-xs tracking-wide px-5 py-2.5 hover:opacity-95 transition whitespace-nowrap"
                >
                  JOIN DISCORD
                </a>

                {/* Stage Focus Mode Toggle */}
                <button
                  type="button"
                  onClick={() => setFocusMode(true)}
                  className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-colors"
                  title="Stage Broadcast Mode (Hide Navbar)"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>

              {/* Mobile Menu Hamburger */}
              <div className="flex items-center justify-self-end gap-2 lg:hidden">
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

          {/* Mobile Navigation Dropdown Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-slate-800/80 bg-slate-950/95 backdrop-blur-2xl px-4 py-4 space-y-2 animate-fadeIn">
              <div className="grid grid-cols-2 gap-2 pt-1">
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.to === '/'
                      ? ['/', '/standings', '/public'].includes(location.pathname)
                      : location.pathname.startsWith(item.to);
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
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
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-slate-700 bg-slate-900 text-slate-300 text-xs font-bold"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign out of admin</span>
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
            <Route path="/setup" element={requireAdmin(<TournamentSetup />)} />
            <Route path="/teams" element={<TeamCompetitionPage />} />
            <Route path="/manage-teams" element={requireAdmin(<TeamManagement />)} />
            <Route path="/schedule" element={requireAdmin(<ScheduleGenerator />)} />
            <Route path="/standings" element={<LeagueStandingsPage />} />
            <Route path="/players/:playerId" element={<PlayerStatsPage />} />
            <Route path="/players" element={<PlayerStatsPage />} />
            <Route path="/stats/:playerId" element={<PlayerStatsPage />} />
            <Route path="/stats" element={<PlayerStatsPage />} />
            <Route
              path="/admin"
              element={
                authLoading ? (
                  <div role="status" className="grid min-h-[50vh] place-items-center text-sm text-slate-400">
                    Checking organizer session...
                  </div>
                ) : isAdmin ? (
                  <ControlRoomPage />
                ) : (
                  <AdminLoginPage
                    onLogin={handleAdminLogin}
                    error={loginError}
                    isConfigured={isFirebaseConfigured}
                    loading={authLoading}
                  />
                )
              }
            />
            <Route path="/team/:teamId" element={<TeamDetailPage />} />
            <Route path="/public" element={<LeagueStandingsPage />} />
            <Route path="/legacy-public" element={<PublicTournamentView />} />
          </Routes>
        </div>
      </main>

      {/* Public esports footer — spec section 14 */}
      {!focusMode && location.pathname !== '/' && (
        <footer className="relative z-10 mt-auto border-t border-[rgba(148,163,184,0.16)] bg-[#02040d]/90 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="grid gap-8 md:grid-cols-[1.2fr_1fr_auto]">
              <div>
                <p className="font-display text-sm font-black tracking-[0.18em] text-white">WEBMASTERS</p>
                <p className="font-display text-[11px] font-bold tracking-[0.3em] text-[#7fb3ff]">ESPORTS BANILAD</p>
                <p className="mt-3 font-display text-[10px] tracking-[0.24em] text-slate-400">COMPETE. CONQUER. REPRESENT.</p>
                <p className="mt-3 text-xs text-slate-500">University of Cebu – Banilad</p>
                <p className="mt-1 text-[11px] text-slate-600">© 2026 WEBMASTERS ESPORTS BANILAD</p>
              </div>
              <nav className="flex flex-wrap items-start gap-x-5 gap-y-2 text-xs font-semibold text-slate-400" aria-label="Footer navigation">
                <NavLink to="/" className="hover:text-white transition-colors">HOME</NavLink>
                <NavLink to="/standings" className="hover:text-white transition-colors">MATCHES</NavLink>
                <NavLink to="/teams" className="hover:text-white transition-colors">TEAMS</NavLink>
                <NavLink to="/players" className="hover:text-white transition-colors">PLAYERS</NavLink>
                <button type="button" onClick={() => navigateToLandingSection('faq')} className="hover:text-white transition-colors">FAQ</button>
                <button type="button" onClick={() => navigateToLandingSection('contact')} className="hover:text-white transition-colors">CONTACT</button>
                {tournamentYear && <span className="text-slate-600">Season {tournamentYear}</span>}
              </nav>
              <SocialLinks />
            </div>
            {isAdmin && (
              <div className="mt-6 flex flex-wrap gap-4 border-t border-white/5 pt-4 text-[11px] text-slate-500">
                <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-bold text-amber-300">ADMIN</span>
                <NavLink to="/setup" className="hover:text-blue-400 transition-colors">Rules &amp; Settings</NavLink>
                <NavLink to="/admin" className="hover:text-blue-400 transition-colors">Match Control Room</NavLink>
              </div>
            )}
          </div>
        </footer>
      )}
    </div>
  );
}