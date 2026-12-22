import AdminGate from '../../src/components/AdminGate';
import AccessControlPage from '../../src/components/AccessControlPage';
import { buildAdminMetadata } from '../../src/lib/seo';

export const metadata = buildAdminMetadata({
  title: "Access Control",
  description: "Organizer role and access management.",
});

export default function Page() {
  return (
    <AdminGate>
      <AccessControlPage />
    </AdminGate>
  );
}
