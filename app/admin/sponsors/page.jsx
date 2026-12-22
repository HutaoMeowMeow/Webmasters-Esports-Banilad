import AdminGate from '../../../src/components/AdminGate';
import SponsorsAdminPage from '../../../src/components/admin/SponsorsAdminPage';
import { buildAdminMetadata } from '../../../src/lib/seo';

export const metadata = buildAdminMetadata({
  title: "Sponsors Management",
  description: "Organizer tools for managing official sponsors and logos.",
});

export default function Page() {
  return (
    <AdminGate>
      <SponsorsAdminPage />
    </AdminGate>
  );
}
