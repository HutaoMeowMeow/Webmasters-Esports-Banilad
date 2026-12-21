# Firebase → Supabase Migration Checklist

Project: WEBMASTERS ESPORTS BANILAD (root React + Vite). The nested `webmasters-esports/`
Next.js scaffold is unrelated and is untouched. `README.md` is not modified. No commits.

## Firebase inventory (audit results)

### Dependencies / configuration
- [x] `package.json` — `firebase` removed; `@supabase/supabase-js` added.
- [x] `src/modules/firebase.js` — replaced by `src/lib/supabase.js` (client + config guard).
- [x] `firebase.json`, `.firebaserc`, `firestore.rules` — obsolete hosting/rules; removed
      once migration is verified (see "Verification" below).
- [x] `.env.example` — swapped Firebase keys for `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`.
- [x] `.gitignore` — already ignores `.env.local`; kept (no change needed).

### Authentication / authorization
- [ ] `src/context/FirebaseAuthContext.jsx` → `src/context/SupabaseAuthContext.jsx`
      (session persistence via Supabase storage, session refresh, password reset,
      loading/error states, organizer role from `user_roles`).
- [ ] `src/components/EsportsLayout.jsx` — admin login handling, auth errors, `isFirebaseConfigured`.
- [ ] `src/components/AdminLoginPage.jsx` — error code mapping (already generic).
- [ ] `src/components/accessService.js` — user directory, organizer grant/revoke (RLS + RPC).
- [ ] `src/components/AccessControlPage.jsx` — directory/org feeds, no self/last-organizer removal.
- [ ] `src/components/admin/NewsAdminPage.jsx` — author identity from session.
- [ ] `src/components/RegistrationsAdminPage.jsx` — `reviewed_by` from session.
- [ ] `firestore.rules` — replaced by PostgreSQL RLS in `supabase/migrations/`.

### Tournament data (Firestore-backed local → cloud sync)
- [ ] `src/context/TournamentContext.jsx` — `tournaments/current`, teams,
      `schedulesByGame`, `matchResultsByGame`, `matchMetaByGame`, `scoringConfig`.
- [ ] `src/modules/cloudTournamentService.js` — legacy single-document save/read.
- [ ] `src/modules/storageService.js` — localStorage mirroring is kept as a local
      cache only; authoritative state moves to Postgres.
- [ ] `src/components/TournamentSetup.jsx`, `ScheduleGenerator.jsx`, `ControlRoomPage.jsx`,
      `MatchResultEntry.jsx`, `admin/MatchManagementPage.jsx`, `TeamManagement.jsx`,
      `TeamRosterManager.jsx`, `admin/AdminDashboardPage.jsx` — state via context only.

### Public data services
- [ ] `src/modules/courseService.js` → `courses` (subscribe/list/create/update/delete).
- [ ] `src/modules/newsService.js` → `announcements` (published vs drafts, slug).
- [ ] `src/modules/registrationService.js` → `registrations` (public insert, organizer update).
- [ ] `src/hooks/useCourses.js`, `src/hooks/useAnnouncements.js` — error/loading states.

### Images / uploads (base64 in documents → Supabase Storage)
- [ ] `src/components/RegistrationPage.jsx` — team logo, team photo, player photos.
- [ ] `src/components/TeamManagement.jsx`, `TeamRosterManager.jsx` — team logo / player portrait.
- [ ] `src/components/admin/CoursesAdminPage.jsx` — course logo.
- [ ] `src/components/admin/NewsAdminPage.jsx` — news image.
- [ ] `src/modules/imageUtils.js` — client-side resize retained (now produces Blob/URL for Storage).

### Admin dashboard
- [ ] `src/components/admin/AdminDashboardPage.jsx` — stats from tables/registrations/news.
- [ ] `src/components/RegistrationsAdminPage.jsx` — approve/reject with group assignment.
- [ ] `src/components/admin/MatchManagementPage.jsx` — fixtures CRUD.
- [ ] `src/components/TeamManagement.jsx`, `TeamRosterManager.jsx` — teams/roster CRUD.
- [ ] `src/components/AccessControlPage.jsx` — organizer grants via RPC.
- [ ] `src/components/admin/AdminLayout.jsx` — cloud status → sync source indicator.

### Public pages consuming data
- [ ] Landing, Teams, Team detail, Players, Standings, Schedule, Courses, Course detail,
      News, News detail, Intramurals pages, Match Center — all read from the context/hooks
      migrated above.

## Security intent preserved (Firestore → RLS)
- `organizers/{uid}` allowlist → `user_roles` table; never assignable by the user.
- Public registration insert allowed (status `pending`, minimum fields) → RLS INSERT policy.
- Public read only for published announcements → RLS SELECT policy.
- Sign-in directory readable only by organizers → RLS on `profiles` select.
- No self role changes → no client UPDATE on `user_roles`; only a security-definer
  function granted to organizers can insert/update roles.

## Verification (before deleting Firebase files)
- [ ] `npm run lint` clean.
- [ ] `npm run build` clean.
- [ ] Registration flow works with a Supabase instance.
- [ ] Organizer gate: non-organizer cannot read admin data (RLS).
- [ ] Images upload/replace/delete in Storage.
- [ ] Match result save + standings recompute.