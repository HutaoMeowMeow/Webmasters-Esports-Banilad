import AdminGate from '../../src/components/AdminGate';
import TeamManagement from '../../src/components/TeamManagement';
import { buildAdminMetadata } from '../../src/lib/seo';

export const metadata = buildAdminMetadata({
  title: "Team Management",
  description: "Organizer tools for managing teams, rosters and players.",
});

export default function Page() {
  return (
    <AdminGate>
      <TeamManagement />
    </AdminGate>
  );
}
