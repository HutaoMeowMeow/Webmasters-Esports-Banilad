// Shared editorial content for the public info pages. Keeping it in one module
// means the landing page and the dedicated pages (FAQ, Rules, About) never
// drift apart.

export const SOCIAL_URLS = {
  facebook: 'https://facebook.com/webmastersesports',
  discord: 'https://discord.gg/kJvXfFTs8s',
};

export const FAQ_ITEMS = [
  {
    group: 'Registration',
    question: 'Who can play in Intramurals?',
    answer:
      'Bonafide University of Cebu – Banilad students. Rosters are locked per team by tournament marshals.',
  },
  {
    group: 'Registration',
    question: 'How does team registration work?',
    answer:
      'The team OIC or representative submits the official registration form on the REGISTER page with the team name, tag, logo, course/department and a complete roster. Organizers review every submission in the admin dashboard and approve or reject it. Only approved teams appear in the public Teams directory and enter the schedule.',
  },
  {
    group: 'Registration',
    question: 'How many teams can enter per game?',
    answer:
      'Each game supports up to 12 teams split into two groups of six. One team per course/department per game keeps the bracket balanced across colleges.',
  },
  {
    group: 'Competition',
    question: 'What titles and format?',
    answer:
      'Mobile Legends: Bang Bang (5v5) and Valorant (tactical 5v5). Group stage to playoffs, tracked in Match Center.',
  },
  {
    group: 'Competition',
    question: 'What are the match statuses?',
    answer:
      'Every fixture is Upcoming, Ongoing (live), Completed (Final) or Postponed. A match becomes Final only after organizers record and verify the official result in the Match Control Room.',
  },
  {
    group: 'Competition',
    question: 'Where are fixtures and results?',
    answer:
      'Open Match Center for schedule, standings and bracket. Results are verified before publishing.',
  },
  {
    group: 'Competition',
    question: 'How are standings calculated?',
    answer:
      'Group standings use the tournament scoring rules configured by organizers: match wins, game points, and the time-based or standard scoring preset shown on the Match Center. Ties are separated by points, then wins and round difference tracked by the standings engine.',
  },
  {
    group: 'Support',
    question: 'How do I contact organizers?',
    answer:
      'Through the official Facebook and Discord links below. For disputes, bring your match ID to the Control Room.',
  },
  {
    group: 'Support',
    question: 'Can students help run the event?',
    answer:
      'Yes. The Volunteers page lists open roles such as marshal, scorekeeper, broadcast crew and community moderator, with instructions on how to apply through Discord.',
  },
];

export const FAQ_GROUPS = ['Registration', 'Competition', 'Support'].map((group) => ({
  group,
  items: FAQ_ITEMS.filter((item) => item.group === group),
}));

export const RULE_SECTIONS = [
  {
    title: 'Eligibility & Roster',
    points: [
      'All players must be bonafide students of University of Cebu – Banilad and enrolled for the current term.',
      'Each team registers a starting five and may list substitutes in the official registration form.',
      'A player may only appear on one roster per game. Playing under another course or team forfeits the affected match.',
      'Rosters are locked after organizer approval. Changes require an organizer review in the admin dashboard.',
      'Team names, tags and logos must be appropriate for a campus event; organizers may request revisions.',
    ],
  },
  {
    title: 'Match Format — Mobile Legends: Bang Bang',
    points: [
      '5v5 custom draft mode on the official tournament lobby. Default series format is Best of 1 unless labeled otherwise.',
      'Match duration, kills, objectives and player KDA are recorded by the assigned scorekeeper.',
      'A team that is not ready within 10 minutes of the scheduled start may forfeit the match at the organizer’s discretion.',
      'Pause requests are limited to technical issues and must be acknowledged by the opposing team.',
    ],
  },
  {
    title: 'Match Format — Valorant',
    points: [
      '5v5 standard competitive rules on the tournament server. Default series format is Best of 1 unless labeled otherwise.',
      'Rounds won, kills and player statistics are recorded from the official match scoreboard.',
      'Outside agents, scripts or third-party overlays are prohibited.',
      'Each team is responsible for its own account and connection stability before check-in.',
    ],
  },
  {
    title: 'Scheduling & Check-in',
    points: [
      'The published schedule in Match Center is the official source for dates, times, venues and stages.',
      'Fixtures may be marked Upcoming, Ongoing, Completed or Postponed. Postponed matches are rescheduled by organizers.',
      'Teams must check in with the tournament marshal at least 15 minutes before their scheduled match.',
      'Regenerating a game schedule resets results for that game only; organizers announce schedule changes on the News page.',
    ],
  },
  {
    title: 'Results, Standings & Disputes',
    points: [
      'Only results entered in the Match Control Room and marked with a winning team count as official.',
      'Standings update automatically from verified results using the configured scoring preset.',
      'Disputes must be raised with the Control Room immediately after the match, quoting the match ID and relevant screenshots.',
      'Organizers may correct a recorded result if evidence shows a scoring or reporting error.',
    ],
  },
  {
    title: 'Conduct',
    points: [
      'Respect opponents, teammates, marshals and viewers. Harassment, hate speech and threats are not tolerated.',
      'Cheating, account sharing or deliberate exploitation of bugs results in disqualification.',
      'Tournament marshals and organizers have final authority on rulings during the event.',
      'Repeated violations may lead to removal from the tournament and referral to the student affairs office.',
    ],
  },
];

export const VOLUNTEER_ROLES = [
  {
    title: 'Tournament Marshal',
    commitment: 'Match days · 3–4 hour shifts',
    description:
      'Own the floor for a game title: confirm team check-in, enforce the schedule, report delays and keep the Control Room informed.',
    duties: ['Team check-in', 'Schedule enforcement', 'Escalate disputes to organizers'],
  },
  {
    title: 'Match Observer / Scorekeeper',
    commitment: 'Match days · per series',
    description:
      'Spectate assigned lobbies, capture the official scoreboard and encode verified results into the Control Room.',
    duties: ['Lobby monitoring', 'Score & KDA entry', 'Screenshot verification'],
  },
  {
    title: 'Broadcast & Production',
    commitment: 'Match days · full block',
    description:
      'Run the stream, overlays and stage presentation so viewers can follow every match on official channels.',
    duties: ['Stream operation', 'Highlight capture', 'Stage setup'],
  },
  {
    title: 'Community Moderator',
    commitment: 'Flexible · remote',
    description:
      'Welcome participants on Discord and social channels, answer common questions and keep conversations respectful.',
    duties: ['Discord moderation', 'Answer FAQs', 'Share announcements'],
  },
];

export const SPONSOR_TIERS = [
  {
    title: 'Title Partner',
    description:
      'Lead branding across the event identity, stream overlays and main stage for the full intramurals season.',
    items: ['Event title placement', 'Stream & stage branding', 'Announcement features'],
  },
  {
    title: 'Official Partner',
    description:
      'Category-exclusive visibility beside a specific game title, including broadcast mentions and venue presence.',
    items: ['Game title association', 'Broadcast mentions', 'Venue booth space'],
  },
  {
    title: 'Community Partner',
    description:
      'Support student esports at UC Banilad through product vouchers, prizes or in-kind contributions for the community.',
    items: ['Community recognition', 'Social features', 'Prize pool contribution'],
  },
];

export const ABOUT_PILLARS = [
  {
    title: 'COMPETE',
    desc: 'Competitive gaming and organized tournaments for every college on campus.',
  },
  {
    title: 'CONNECT',
    desc: 'Bringing students, teams and the wider UC Banilad community together.',
  },
  {
    title: 'REPRESENT',
    desc: 'Representing University of Cebu – Banilad with pride on and off the stage.',
  },
];

export const ABOUT_TIMELINE = [
  {
    step: '01',
    title: 'Registration & Approval',
    desc: 'Course OICs submit rosters through the Register page. Organizers verify eligibility and approve teams.',
  },
  {
    step: '02',
    title: 'Group Stage',
    desc: 'Approved teams are placed into groups of up to six per title and play a round-robin schedule.',
  },
  {
    step: '03',
    title: 'Playoffs',
    desc: 'Top squads from each group advance to the elimination bracket shown in Match Center.',
  },
  {
    step: '04',
    title: 'Grand Finals',
    desc: 'The finalists meet on the main stage to crown the intramurals champion per game.',
  },
];
