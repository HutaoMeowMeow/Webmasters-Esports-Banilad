import AdminGate from '../../../src/components/AdminGate';
import NewsAdminPage from '../../../src/components/admin/NewsAdminPage';
import { buildAdminMetadata } from '../../../src/lib/seo';

export const metadata = buildAdminMetadata({
  title: "News & Updates Management",
  description: "Organizer tools for publishing and editing announcements.",
});

export default function Page() {
  return (
    <AdminGate>
      <NewsAdminPage />
    </AdminGate>
  );
}
