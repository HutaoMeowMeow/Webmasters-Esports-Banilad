import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BadgeCheck,
  Camera,
  CheckCircle2,
  ClipboardList,
  Flame,
  Gamepad2,
  GraduationCap,
  MessagesSquare,
  Send,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useToast } from './ui/Toast';
import { gameLabel } from '../modules/games';
import { DISCORD_INVITE_URL, UC_DEPARTMENTS } from '../modules/departments';
import { starterRolesFor } from '../modules/playerRoles';
import {
  FORMAT_CHIPS,
  KEY_DATES,
  MAX_SUBSTITUTES,
  STARTERS_PER_TEAM,
} from '../modules/tournamentFormat';
import { submitRegistration } from '../services/registrationService';
import { isSupabaseReady } from '../lib/supabase';
import { optimizeImageFile } from '../modules/imageUtils';
import { storageService } from '../services/storageService';

const blankStarter = () => ({ name: '', studentNumber: '', ign: '', role: '', photo: null });
const blankSub = () => ({ name: '', studentNumber: '', ign: '', customRole: '', photo: null });

const initialOic = {
  fullName: '',
  studentNumber: '',
  department: '',
  customDepartment: '',
  email: '',
  contactNumber: '',
  discordUsername: '',
};

const initialTeam = { game: 'mlbb', teamName: '', tag: '', logo: null, teamPhoto: null };

const ELIGIBILITY_REQUIREMENTS = [
  {
    key: 'enrolled',
    icon: GraduationCap,
    title: 'Enrolled at UC',
    desc: 'I am a currently enrolled, bonafide student of the University of Cebu.',
  },
  {
    key: 'oic',
    icon: BadgeCheck,
    title: 'Official OIC',
    desc: 'I am the official Officer-in-Charge (OIC) of my department for Intramurals 2026.',
  },
  {
    key: 'discord',
    icon: MessagesSquare,
    title: 'Discord Member',
    desc: 'I have joined the official Webmasters Esports Discord server.',
    link: DISCORD_INVITE_URL,
  },
];

const inputClass =
  'w-full px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-white text-sm focus:outline-none focus:border-blue-500 shadow-inner';
const labelClass = 'block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5';

function Section({ step, title, subtitle, children }) {
  return (
    <section className="rounded-lg border border-[#252a31] bg-[#101317] p-4 sm:p-5">
      <div className="mb-4 flex items-start gap-3 border-b border-[#252a31] pb-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-[#35495d] bg-[#172431] font-display text-xs font-black text-sky-300">
          {step}
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-black text-white sm:text-base">{title}</h2>
          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{subtitle}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export default function RegistrationPage() {
  const toast = useToast();
  const [attest, setAttest] = useState({ enrolled: false, oic: false, discord: false });
  const [oic, setOic] = useState({ ...initialOic });
  const [team, setTeam] = useState({ ...initialTeam });
  const [teamTouched, setTeamTouched] = useState({ name: false, tag: false });
  const [starters, setStarters] = useState(() =>
    Array.from({ length: STARTERS_PER_TEAM }, blankStarter)
  );
  const [subs, setSubs] = useState([]);
  const [errors, setErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);

  const eligible = attest.enrolled && attest.oic && attest.discord;
  const resolvedDepartment =
    oic.department === 'OTHER' ? oic.customDepartment.trim() : oic.department;
  const starterRoles = starterRolesFor(team.game);

  const updateOic = (field, value) => setOic((prev) => ({ ...prev, [field]: value }));

  const handleDepartmentChange = (value) => {
    updateOic('department', value);
    const preset = UC_DEPARTMENTS.find((dept) => dept.name === value);
    setTeam((prev) => ({
      ...prev,
      teamName: teamTouched.name ? prev.teamName : preset?.name || '',
      tag: teamTouched.tag ? prev.tag : preset?.tag || '',
    }));
  };

  const handleGameChange = (game) => {
    setTeam((prev) => ({ ...prev, game }));
    // Roles differ per title — force re-pick so no MLBB role leaks into Valorant.
    setStarters((prev) => prev.map((player) => ({ ...player, role: '' })));
    setSubs((prev) => prev.map((player) => ({ ...player, customRole: '' })));
  };

  const handleLogoChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const blob = await optimizeImageFile(file, 400, { square: true });
      const uploaded = await storageService.upload({
        file: blob,
        bucket: 'team-logos',
        path: `registrations/${Date.now()}`,
      });
      setTeam((prev) => ({ ...prev, logo: uploaded.url }));
    } catch (error) {
      toast.error(error.message || 'Could not load that logo.');
    }
  };

  const handleTeamPhotoChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const blob = await optimizeImageFile(file, 960, { square: false });
      const uploaded = await storageService.upload({
        file: blob,
        bucket: 'team-logos',
        path: `registrations/photos/${Date.now()}`,
      });
      setTeam((prev) => ({ ...prev, teamPhoto: uploaded.url }));
    } catch (error) {
      toast.error(error.message || 'Could not load that team photo.');
    }
  };

  const updateStarter = (index, field, value) =>
    setStarters((prev) =>
      prev.map((player, i) => (i === index ? { ...player, [field]: value } : player))
    );

  const updateSub = (index, field, value) =>
    setSubs((prev) =>
      prev.map((player, i) => (i === index ? { ...player, [field]: value } : player))
    );

  const handlePlayerPhotoChange = async (list, index, file) => {
    if (!file) return;
    const update = list === 'starter' ? updateStarter : updateSub;
    try {
      const blob = await optimizeImageFile(file, 320, { square: true });
      const uploaded = await storageService.upload({
        file: blob,
        bucket: 'player-avatars',
        path: `registrations/${Date.now()}-${index}`,
      });
      update(index, 'photo', uploaded.url);
    } catch (error) {
      toast.error(error.message || 'Could not load that player photo.');
    }
  };

  const validate = () => {
    const problems = [];
    if (!eligible) problems.push('Confirm all three eligibility requirements in Step 1.');
    if (!oic.fullName.trim()) problems.push('OIC full name is required.');
    if (!oic.studentNumber.trim()) problems.push('OIC UC student number is required.');
    if (!resolvedDepartment) problems.push('Select your department.');
    if (!oic.email.trim()) problems.push('A contact email is required.');
    if (!oic.contactNumber.trim()) problems.push('A contact number is required.');
    if (oic.discordUsername.trim().length < 2) {
      problems.push('Your Discord username is required for verification.');
    }
    if (!team.teamName.trim()) problems.push('Team name is required.');
    if (!team.tag.trim()) problems.push('Team tag / acronym is required.');
    starters.forEach((player, index) => {
      if (
        !player.name.trim() ||
        !player.studentNumber.trim() ||
        !player.ign.trim() ||
        !player.role
      ) {
        problems.push(`Player ${index + 1}: complete the name, UC student number, IGN, and role.`);
      }
    });
    subs.forEach((player, index) => {
      if (!player.name.trim() || !player.studentNumber.trim() || !player.ign.trim()) {
        problems.push(`Substitute ${index + 1}: complete the name, UC student number, and IGN.`);
      }
    });
    return problems;
  };

  const resetAll = () => {
    setAttest({ enrolled: false, oic: false, discord: false });
    setOic({ ...initialOic });
    setTeam({ ...initialTeam });
    setTeamTouched({ name: false, tag: false });
    setStarters(Array.from({ length: STARTERS_PER_TEAM }, blankStarter));
    setSubs([]);
    setErrors([]);
    setSubmitted(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const problems = validate();
    setErrors(problems);
    if (problems.length) {
      toast.error('Some required details are missing. Review the list above the submit button.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        source: 'oic-registration',
        game: team.game,
        teamName: team.teamName.trim(),
        tag: team.tag.trim().toUpperCase(),
        logo: team.logo || null,
        teamPhoto: team.teamPhoto || null,
        department: resolvedDepartment,
        courseId: null,
        oic: {
          fullName: oic.fullName.trim(),
          studentNumber: oic.studentNumber.trim(),
          department: resolvedDepartment,
          email: oic.email.trim(),
          contactNumber: oic.contactNumber.trim(),
          discordUsername: oic.discordUsername.trim(),
        },
        attestations: {
          enrolledAtUC: attest.enrolled,
          officialOIC: attest.oic,
          discordMember: attest.discord,
          attestedAt: new Date().toISOString(),
        },
        roster: [
          ...starters.map((player) => ({
            slot: 'starter',
            name: player.name.trim(),
            studentNumber: player.studentNumber.trim(),
            ign: player.ign.trim(),
            role: player.role,
            customRole: '',
            photo: player.photo || null,
          })),
          ...subs.map((player) => ({
            slot: 'sub',
            name: player.name.trim(),
            studentNumber: player.studentNumber.trim(),
            ign: player.ign.trim(),
            role: 'Sub',
            customRole: player.customRole.trim(),
            photo: player.photo || null,
          })),
        ],
      };

      // Images are stored in Supabase Storage, so the registration document stays small.
      const ref = await submitRegistration(payload);
      setSubmitted({
        id: ref.id,
        teamName: payload.teamName,
        tag: payload.tag,
        game: payload.game,
        department: payload.department,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error('Registration submission failed', error);
      toast.error(error.message || 'Submission failed. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isSupabaseReady()) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center animate-fadeIn">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-300" />
        <h1 className="mt-4 font-display text-xl font-black text-white">REGISTRATION OFFLINE</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
          Supabase is not configured. Add <code className="rounded bg-slate-800 px-1 py-0.5 text-xs">VITE_SUPABASE_URL</code> and{' '}
          <code className="rounded bg-slate-800 px-1 py-0.5 text-xs">VITE_SUPABASE_ANON_KEY</code> to{' '}
          <code className="rounded bg-slate-800 px-1 py-0.5 text-xs">.env.local</code> and restart the site.
          Alternatively, contact the organizers in the official Discord server.
        </p>
        <a
          href={DISCORD_INVITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#1e63ff] px-6 py-3 font-display text-xs font-bold tracking-wide text-white hover:opacity-95"
        >
          JOIN DISCORD
        </a>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 animate-fadeIn">
        <section className="rounded-lg border border-emerald-500/30 bg-emerald-500/[0.06] p-6 text-center sm:p-10">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-300" />
          <h1 className="mt-4 font-display text-2xl font-black tracking-wide text-white">
            REGISTRATION <span className="text-emerald-300">SUBMITTED</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-300">
            <span className="font-bold text-white">{submitted.teamName} ({submitted.tag})</span> of{' '}
            {submitted.department} is now queued for {gameLabel(submitted.game)} verification.
          </p>
          <div className="mx-auto mt-6 max-w-md space-y-2 rounded-lg border border-[#252a31] bg-[#101317] p-4 text-left text-xs text-slate-400">
            <p className="font-bold uppercase tracking-wider text-slate-300">What happens next</p>
            <p>1. Tournament marshals verify your enrollment, OIC status, and Discord membership.</p>
            <p>2. Approved teams are slotted into Group A or B — 6 teams per group, 12 per title.</p>
            <p>3. Approval and group assignments are announced in the Discord server.</p>
          </div>
          <p className="mt-4 text-[11px] text-slate-500">Reference ID: {submitted.id}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={resetAll}
              className="rounded-md bg-sky-800 px-6 py-2.5 text-xs font-black text-white shadow-lg transition-all hover:bg-sky-700 active:scale-95"
            >
              Register Another Team
            </button>
            <Link
              to="/intramurals"
              className="rounded-md border border-slate-700 bg-slate-900/80 px-6 py-2.5 text-xs font-bold text-slate-300 transition-colors hover:border-slate-500 hover:text-white"
            >
              View Intramurals Hub
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-4 py-6 sm:px-6 sm:py-8 animate-fadeIn">
      {/* Page header + rulebook format summary */}
      <header className="rounded-lg border border-[#252a31] bg-[#101317] p-4 sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <div className="mb-1.5 flex items-center gap-2.5">
              <span className="rounded-md border border-[#35495d] bg-[#172431] p-2 text-sky-300">
                <ClipboardList className="h-5 w-5" />
              </span>
              <h1 className="text-lg font-extrabold text-slate-100 sm:text-xl">
                Team Registration — OIC Only
              </h1>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              Intramurals 2026 · {FORMAT_CHIPS.join(' · ')}. Only the official OIC of each
              department may register a team — one entry per department per title.
            </p>
          </div>
          <div className="shrink-0 rounded-lg border border-[#252a31] bg-[#0b0d10] p-3">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Rulebook key dates
            </p>
            <ul className="space-y-1 text-[11px] text-slate-400">
              {KEY_DATES.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-4">
                  <span>{item.label}</span>
                  <span className="font-semibold text-slate-200">{item.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate={false}>
        {/* STEP 1 — Eligibility gate */}
        <Section
          step="01"
          title="Eligibility Confirmation"
          subtitle="All three requirements are mandatory. The registration form unlocks only for verified official OICs."
        >
          <div className="grid gap-3 md:grid-cols-3">
            {ELIGIBILITY_REQUIREMENTS.map((requirement) => {
              const Icon = requirement.icon;
              const checked = attest[requirement.key];
              return (
                <label
                  key={requirement.key}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                    checked
                      ? 'border-emerald-500/40 bg-emerald-500/[0.08]'
                      : 'border-[#303640] bg-[#0b0d10] hover:border-slate-600'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) =>
                      setAttest((prev) => ({ ...prev, [requirement.key]: event.target.checked }))
                    }
                    className="mt-1 h-4 w-4 shrink-0 accent-emerald-500"
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
                      <Icon className={`h-3.5 w-3.5 ${checked ? 'text-emerald-300' : 'text-sky-300'}`} />
                      {requirement.title}
                    </span>
                    <span className="mt-1 block text-[11px] leading-relaxed text-slate-400">
                      {requirement.desc}
                    </span>
                    {requirement.link && (
                      <a
                        href={requirement.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-block text-[11px] font-bold text-sky-300 hover:text-sky-200"
                      >
                        Join the Discord server →
                      </a>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
          {!eligible && (
            <p className="mt-3 flex items-center gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-200">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              Tick all three boxes to unlock the registration form below.
            </p>
          )}
        </Section>

        <fieldset
          disabled={!eligible || submitting}
          className={`space-y-4 ${eligible ? '' : 'pointer-events-none select-none opacity-40'}`}
        >
          {/* STEP 2 — OIC identity */}
          <Section
            step="02"
            title="Officer-in-Charge (OIC) Information"
            subtitle="Marshals use these details to verify that you are enrolled at UC, the official department OIC, and a member of the Discord server."
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={labelClass} htmlFor="oic-name">OIC Full Name</label>
                <input
                  id="oic-name"
                  type="text"
                  value={oic.fullName}
                  onChange={(event) => updateOic('fullName', event.target.value)}
                  placeholder="e.g. Juan D. Dela Cruz"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="oic-student-number">UC Student Number</label>
                <input
                  id="oic-student-number"
                  type="text"
                  value={oic.studentNumber}
                  onChange={(event) => updateOic('studentNumber', event.target.value)}
                  placeholder="As shown on your UC ID"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="oic-department">Department</label>
                <select
                  id="oic-department"
                  value={oic.department}
                  onChange={(event) => handleDepartmentChange(event.target.value)}
                  className={inputClass}
                >
                  <option value="">Select department</option>
                  {UC_DEPARTMENTS.map((dept) => (
                    <option key={dept.tag} value={dept.name}>
                      {dept.name} ({dept.tag})
                    </option>
                  ))}
                  <option value="OTHER">Other / Not listed</option>
                </select>
              </div>
              {oic.department === 'OTHER' && (
                <div>
                  <label className={labelClass} htmlFor="oic-department-custom">Department Name</label>
                  <input
                    id="oic-department-custom"
                    type="text"
                    value={oic.customDepartment}
                    onChange={(event) => updateOic('customDepartment', event.target.value)}
                    placeholder="Enter your department"
                    className={inputClass}
                  />
                </div>
              )}
              <div>
                <label className={labelClass} htmlFor="oic-email">Contact Email</label>
                <input
                  id="oic-email"
                  type="email"
                  value={oic.email}
                  onChange={(event) => updateOic('email', event.target.value)}
                  placeholder="name@uc-bcf.edu.ph"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="oic-contact">Contact Number</label>
                <input
                  id="oic-contact"
                  type="tel"
                  value={oic.contactNumber}
                  onChange={(event) => updateOic('contactNumber', event.target.value)}
                  placeholder="09xx xxx xxxx"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="oic-discord">Discord Username</label>
                <input
                  id="oic-discord"
                  type="text"
                  value={oic.discordUsername}
                  onChange={(event) => updateOic('discordUsername', event.target.value)}
                  placeholder="e.g. webmaster_oic"
                  className={inputClass}
                />
                <p className="mt-1 text-[10px] text-slate-600">
                  Must match your account in the official server.
                </p>
              </div>
            </div>
          </Section>

          {/* STEP 3 — Team details */}
          <Section
            step="03"
            title="Team Information"
            subtitle="Pick the title this squad will compete in. Group stage is a single round robin (BO1) — two groups of six per title."
          >
            {/* Game picker */}
            <div className="mb-5 grid grid-cols-2 gap-2 sm:max-w-md">
              <button
                type="button"
                onClick={() => handleGameChange('mlbb')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                  team.game === 'mlbb'
                    ? 'border-[#36506a] bg-[#1a2732] text-sky-200'
                    : 'border-slate-800 bg-[#090b0e] text-slate-500 hover:text-white'
                }`}
              >
                <Gamepad2 className="h-4 w-4" /> MLBB
              </button>
              <button
                type="button"
                onClick={() => handleGameChange('valorant')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition-all ${
                  team.game === 'valorant'
                    ? 'border-[#36506a] bg-[#1a2732] text-sky-200'
                    : 'border-slate-800 bg-[#090b0e] text-slate-500 hover:text-white'
                }`}
              >
                <Flame className="h-4 w-4" /> VALORANT
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className={labelClass} htmlFor="team-name">Team Name</label>
                <input
                  id="team-name"
                  type="text"
                  value={team.teamName}
                  onChange={(event) => {
                    setTeamTouched((prev) => ({ ...prev, name: true }));
                    setTeam((prev) => ({ ...prev, teamName: event.target.value }));
                  }}
                  placeholder="Usually your department name"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="team-tag">Acronym / Tag</label>
                <input
                  id="team-tag"
                  type="text"
                  value={team.tag}
                  maxLength={8}
                  onChange={(event) => {
                    setTeamTouched((prev) => ({ ...prev, tag: true }));
                    setTeam((prev) => ({ ...prev, tag: event.target.value.toUpperCase() }));
                  }}
                  placeholder="e.g. CCS"
                  className={`${inputClass} font-mono uppercase`}
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="team-logo">Team Crest / Logo (optional)</label>
                <input
                  id="team-logo"
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  className="w-full text-xs text-slate-400 file:mr-3 file:rounded-xl file:border-0 file:bg-slate-800 file:px-4 file:py-2 file:text-xs file:font-bold file:text-slate-200 hover:file:bg-slate-700"
                />
                {team.logo && (
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={team.logo}
                      alt="Team logo preview"
                      className="h-10 w-10 rounded-xl border border-slate-700 object-cover shadow"
                    />
                    <span className="text-xs text-slate-400">Logo ready</span>
                  </div>
                )}
              </div>

              <div>
                <label className={labelClass} htmlFor="team-photo">Team Photo (optional)</label>
                <input
                  id="team-photo"
                  type="file"
                  accept="image/*"
                  onChange={handleTeamPhotoChange}
                  className="w-full text-xs text-slate-400 file:mr-3 file:rounded-xl file:border-0 file:bg-slate-800 file:px-4 file:py-2 file:text-xs file:font-bold file:text-slate-200 hover:file:bg-slate-700"
                />
                {team.teamPhoto ? (
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={team.teamPhoto}
                      alt="Team photo preview"
                      className="h-20 w-32 rounded-xl border border-slate-700 object-cover shadow"
                    />
                    <button
                      type="button"
                      onClick={() => setTeam((prev) => ({ ...prev, teamPhoto: null }))}
                      className="inline-flex items-center gap-1 text-xs font-bold text-rose-300 hover:text-rose-200"
                    >
                      <X className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                ) : (
                  <p className="mt-1 text-[10px] text-slate-600">
                    A group shot of the squad — shown on the team page.
                  </p>
                )}
              </div>
            </div>
          </Section>

          {/* STEP 4 — Roster */}
          <Section
            step="04"
            title={`Competing Roster — ${STARTERS_PER_TEAM} Starters${MAX_SUBSTITUTES ? ` + up to ${MAX_SUBSTITUTES} Subs` : ''}`}
            subtitle="Every player must be a bonafide UC student. Marshals verify student numbers before clearing the roster."
          >
            <div className="space-y-3">
              {starters.map((player, index) => (
                <div
                  key={`starter-${index}`}
                  className="rounded-lg border border-[#252a31] bg-[#0b0d10] p-3"
                >
                  <div className="mb-3 flex items-center gap-3">
                    <label
                      className="block h-12 w-12 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-dashed border-[#39414c] bg-[#11151a] text-slate-600 transition-colors hover:border-sky-500/60"
                      title="Upload player photo"
                    >
                      {player.photo ? (
                        <img src={player.photo} alt={`Player ${index + 1} portrait`} className="h-full w-full object-cover" />
                      ) : (
                        <span className="grid h-full w-full place-items-center">
                          <Camera className="h-4 w-4" />
                        </span>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        aria-label={`Player ${index + 1} photo`}
                        onChange={(event) =>
                          handlePlayerPhotoChange('starter', index, event.target.files?.[0])
                        }
                      />
                    </label>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-black text-sky-300">
                        P{index + 1} · STARTER
                      </p>
                      <p className="text-[10px] text-slate-600">
                        {player.photo ? 'Photo ready — tap to replace' : 'Tap the frame to add a photo (optional)'}
                      </p>
                    </div>
                    {player.photo && (
                      <button
                        type="button"
                        onClick={() => updateStarter(index, 'photo', null)}
                        title="Remove photo"
                        className="ml-auto grid h-7 w-7 shrink-0 place-items-center rounded-md text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className={labelClass} htmlFor={`starter-name-${index}`}>
                      Player {index + 1} — Full Name
                    </label>
                    <input
                      id={`starter-name-${index}`}
                      type="text"
                      value={player.name}
                      onChange={(event) => updateStarter(index, 'name', event.target.value)}
                      placeholder="Student name"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor={`starter-snum-${index}`}>UC Student No.</label>
                    <input
                      id={`starter-snum-${index}`}
                      type="text"
                      value={player.studentNumber}
                      onChange={(event) => updateStarter(index, 'studentNumber', event.target.value)}
                      placeholder="Student number"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor={`starter-ign-${index}`}>In-Game Name</label>
                    <input
                      id={`starter-ign-${index}`}
                      type="text"
                      value={player.ign}
                      onChange={(event) => updateStarter(index, 'ign', event.target.value)}
                      placeholder="IGN"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor={`starter-role-${index}`}>Role</label>
                    <select
                      id={`starter-role-${index}`}
                      value={player.role}
                      onChange={(event) => updateStarter(index, 'role', event.target.value)}
                      className={inputClass}
                    >
                      <option value="">Choose role</option>
                      {starterRoles.map((role) => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>
                  </div>
                </div>
              ))}

              {subs.map((player, index) => (
                <div
                  key={`sub-${index}`}
                  className="rounded-lg border border-amber-500/20 bg-amber-500/[0.04] p-3"
                >
                  <div className="mb-3 flex items-center gap-3">
                    <label
                      className="block h-12 w-12 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-dashed border-amber-500/40 bg-[#151310] text-amber-500/60 transition-colors hover:border-amber-400/70"
                      title="Upload substitute photo"
                    >
                      {player.photo ? (
                        <img src={player.photo} alt={`Substitute ${index + 1} portrait`} className="h-full w-full object-cover" />
                      ) : (
                        <span className="grid h-full w-full place-items-center">
                          <Camera className="h-4 w-4" />
                        </span>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        aria-label={`Substitute ${index + 1} photo`}
                        onChange={(event) =>
                          handlePlayerPhotoChange('sub', index, event.target.files?.[0])
                        }
                      />
                    </label>
                    <div className="min-w-0">
                      <p className="font-display text-xs font-black text-amber-300">
                        S{index + 1} · SUBSTITUTE
                      </p>
                      <p className="text-[10px] text-slate-600">
                        {player.photo ? 'Photo ready — tap to replace' : 'Tap the frame to add a photo (optional)'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSubs((prev) => prev.filter((_, i) => i !== index))}
                      title="Remove substitute"
                      className="ml-auto grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className={labelClass} htmlFor={`sub-name-${index}`}>Substitute {index + 1} — Full Name</label>
                    <input
                      id={`sub-name-${index}`}
                      type="text"
                      value={player.name}
                      onChange={(event) => updateSub(index, 'name', event.target.value)}
                      placeholder="Student name"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor={`sub-snum-${index}`}>UC Student No.</label>
                    <input
                      id={`sub-snum-${index}`}
                      type="text"
                      value={player.studentNumber}
                      onChange={(event) => updateSub(index, 'studentNumber', event.target.value)}
                      placeholder="Student number"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor={`sub-ign-${index}`}>In-Game Name</label>
                    <input
                      id={`sub-ign-${index}`}
                      type="text"
                      value={player.ign}
                      onChange={(event) => updateSub(index, 'ign', event.target.value)}
                      placeholder="IGN"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor={`sub-role-${index}`}>Covers Role (optional)</label>
                    <select
                      id={`sub-role-${index}`}
                      value={player.customRole}
                      onChange={(event) => updateSub(index, 'customRole', event.target.value)}
                      className={inputClass}
                    >
                      <option value="">Any role</option>
                      {starterRoles.map((role) => (
                        <option key={role} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>
                  </div>
                </div>
              ))}

              {subs.length < MAX_SUBSTITUTES && (
                <button
                  type="button"
                  onClick={() => setSubs((prev) => [...prev, blankSub()])}
                  className="inline-flex items-center gap-2 rounded-md border border-dashed border-[#35495d] bg-[#0e1420] px-4 py-2.5 text-xs font-bold text-sky-200 transition-colors hover:border-sky-500/50 hover:text-white"
                >
                  <UserPlus className="h-4 w-4" />
                  Add Substitute ({subs.length}/{MAX_SUBSTITUTES})
                </button>
              )}
            </div>
          </Section>

          {/* Validation summary */}
          {errors.length > 0 && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/[0.06] p-4" role="alert">
              <p className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-rose-300">
                <AlertTriangle className="h-4 w-4" /> Complete these before submitting
              </p>
              <ul className="mt-2 list-inside list-disc space-y-1 text-[11px] text-rose-200">
                {errors.map((problem) => (
                  <li key={problem}>{problem}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Submit */}
          <div className="flex flex-col items-end gap-3 rounded-lg border border-[#252a31] bg-[#101317] p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] leading-relaxed text-slate-500">
              Submitting confirms the roster is final pending marshal verification. One entry per
              department per title — duplicate submissions are rejected.
            </p>
            <button
              type="submit"
              disabled={!eligible || submitting}
              className="inline-flex shrink-0 items-center gap-2 rounded-md bg-sky-800 px-6 py-3 text-xs font-black text-white shadow-lg transition-all hover:bg-sky-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Submitting…' : `Submit ${team.game === 'valorant' ? 'VALORANT' : 'MLBB'} Registration`}
            </button>
          </div>
        </fieldset>
      </form>
    </div>
  );
}
