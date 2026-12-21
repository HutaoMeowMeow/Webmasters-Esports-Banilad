import { gameShort } from './games';

const normalize = (value) => String(value || '').trim().toLowerCase();

const activePlayers = (team) =>
  (team.players || []).filter((player) => player.active !== false);

/**
 * Merge the organizer-managed courses collection with the departments that
 * actually appear on registered teams. Existing teams only store a department
 * name, so derived entries keep the public directory complete without
 * duplicating data or inventing courses.
 */
export function buildCourseDirectory(courses = [], teams = []) {
  const directory = courses.map((course) => ({
    ...course,
    key: course.id,
    source: 'courses',
    teams: [],
    players: 0,
    games: {},
  }));

  const findMatch = (department, courseId) =>
    directory.find(
      (course) =>
        (courseId && course.id === courseId) ||
        normalize(course.name) === normalize(department) ||
        normalize(course.abbr) === normalize(department)
    );

  teams.forEach((team) => {
    const department = String(team.department || team.name || '').trim();
    if (!department) return;

    let course = findMatch(department, team.courseId);
    if (!course) {
      const key = `dept:${department}`;
      course = {
        id: key,
        key,
        source: 'teams',
        name: department,
        abbr: (team.tag || department.slice(0, 4)).toUpperCase(),
        logo: null,
        description: '',
        teams: [],
        players: 0,
        games: {},
      };
      directory.push(course);
    }

    course.teams.push(team);
    course.players += activePlayers(team).length;
    const game = team.game || 'mlbb';
    course.games[game] = (course.games[game] || 0) + 1;
  });

  return directory.sort((a, b) => {
    if (b.teams.length !== a.teams.length) return b.teams.length - a.teams.length;
    return String(a.name).localeCompare(String(b.name));
  });
}

export function findCourseByKey(directory, key) {
  if (!key) return null;
  let decoded = key;
  try {
    decoded = decodeURIComponent(key);
  } catch {
    decoded = key;
  }
  return (
    directory.find((course) => course.key === decoded) ||
    directory.find((course) => course.id === decoded) ||
    directory.find((course) => normalize(course.name) === normalize(decoded)) ||
    directory.find((course) => normalize(course.abbr) === normalize(decoded)) ||
    null
  );
}

export function courseGameSummary(course) {
  return Object.entries(course.games || {})
    .map(([game, count]) => `${gameShort(game)} ${count}`)
    .join(' · ');
}
