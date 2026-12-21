// Match status + schedule helpers.
// Results remain the single source of truth for completed matches; the
// per-match metadata stored in the tournament document adds scheduling
// details and the ongoing/postponed states.

export const MATCH_STATUSES = ['upcoming', 'ongoing', 'completed', 'postponed'];

export const MATCH_STATUS_LABELS = {
  upcoming: 'Upcoming',
  ongoing: 'Live',
  completed: 'Final',
  postponed: 'Postponed',
};

export const MATCH_STATUS_STYLES = {
  upcoming: 'border-sky-400/25 bg-sky-400/10 text-sky-200',
  ongoing: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
  completed: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
  postponed: 'border-rose-400/30 bg-rose-400/10 text-rose-200',
};

export const isValidMatchStatus = (status) => MATCH_STATUSES.includes(status);

/**
 * Resolve the public status of a match.
 * A saved winner always wins over manual metadata. "completed" metadata
 * without a score falls back to upcoming so the site never shows a final
 * result that does not exist.
 */
export function resolveMatchStatus(match, result, meta) {
  if (result?.winnerTeamId) return 'completed';
  const status = meta?.status;
  if (status === 'ongoing' || status === 'postponed') return status;
  if (status === 'completed') return 'upcoming';
  return 'upcoming';
}

const toDate = (value) => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

export function formatMatchDateTime(value, { withYear = false } = {}) {
  const date = toDate(value);
  if (!date) return null;
  const datePart = date.toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
  });
  const timePart = date.toLocaleTimeString('en-PH', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return { date: datePart.toUpperCase(), time: timePart.toUpperCase(), dateObject: date };
}

/**
 * Merge a raw schedule (rounds of matches) with results and metadata into a
 * flat, presentation-ready list. `schedule` should already be resolved by
 * resolveSchedule so teamA/teamB are live team objects.
 */
export function collectMatches({ game, schedule = [], results = {}, meta = {}, timeSlots = [] }) {
  const rows = [];
  (schedule || []).forEach((round, roundIndex) => {
    (round || []).forEach((match) => {
      const matchMeta = meta[match.id] || {};
      const result = results[match.id] || null;
      const slot = timeSlots[roundIndex];
      const scheduledAt =
        toDate(matchMeta.scheduledAt) ||
        (slot?.startTime ? toDate(slot.startTime) : null);
      rows.push({
        ...match,
        game,
        roundNumber: roundIndex + 1,
        meta: matchMeta,
        result,
        status: resolveMatchStatus(match, result, matchMeta),
        scheduledAt,
        venue: matchMeta.venue || '',
        stage: matchMeta.stage || (match.group ? `Group ${match.group}` : `Round ${roundIndex + 1}`),
        bestOf: matchMeta.bestOf || 'BO1',
      });
    });
  });
  return rows.sort((a, b) => {
    if (a.scheduledAt && b.scheduledAt) return a.scheduledAt - b.scheduledAt;
    if (a.scheduledAt) return -1;
    if (b.scheduledAt) return 1;
    return a.roundNumber - b.roundNumber;
  });
}

export function summarizeMatchStatuses(matches = []) {
  return matches.reduce(
    (tally, match) => {
      tally[match.status] = (tally[match.status] || 0) + 1;
      tally.total += 1;
      return tally;
    },
    { upcoming: 0, ongoing: 0, completed: 0, postponed: 0, total: 0 }
  );
}
