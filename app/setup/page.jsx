import AdminGate from '../../src/components/AdminGate';
import TournamentSetup from '../../src/components/TournamentSetup';
import { buildAdminMetadata } from '../../src/lib/seo';

export const metadata = buildAdminMetadata({
  title: "Tournament Setup",
  description: "Organizer tools for tournament configuration and scoring settings.",
});

export default function Page() {
  return (
    <AdminGate>
      <TournamentSetup />
    </AdminGate>
  );
}
