import AdminGate from '../../../src/components/AdminGate';
import MatchManagementPage from '../../../src/components/admin/MatchManagementPage';
import { buildAdminMetadata } from '../../../src/lib/seo';

export const metadata = buildAdminMetadata({
  title: "Match Management",
  description: "Organizer tools for managing matches, schedules and results.",
});

export default function Page() {
  return (
    <AdminGate>
      <MatchManagementPage />
    </AdminGate>
  );
}
