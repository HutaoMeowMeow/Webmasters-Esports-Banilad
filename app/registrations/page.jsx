import AdminGate from '../../src/components/AdminGate';
import RegistrationsAdminPage from '../../src/components/RegistrationsAdminPage';
import { buildAdminMetadata } from '../../src/lib/seo';

export const metadata = buildAdminMetadata({
  title: "Registrations",
  description: "Organizer view of team registration submissions.",
});

export default function Page() {
  return (
    <AdminGate>
      <RegistrationsAdminPage />
    </AdminGate>
  );
}
