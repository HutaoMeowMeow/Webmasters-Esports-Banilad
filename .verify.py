import io

# Sanity-check that the new Teams page keeps player records inside team cards
# and no longer renders a standalone Players page.
path = 'src/components/TeamsPage.jsx'
text = io.open(path, encoding='utf-8', errors='ignore').read()
print('TeamCard component:', 'const TeamCard' in text)
print('roster per team:', 'Roster' in text and 'activePlayers' in text)
print('search teams or players:', 'Search teams or players' in text)
print('game filter:', 'All games' in text)
print('player profile route:', '/player/' in text)
print('no standalone players page:', 'export default function PlayerStatsPage' not in text)