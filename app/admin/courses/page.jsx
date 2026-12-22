import AdminGate from '../../../src/components/AdminGate';
import CoursesAdminPage from '../../../src/components/admin/CoursesAdminPage';
import { buildAdminMetadata } from '../../../src/lib/seo';

export const metadata = buildAdminMetadata({
  title: "Courses Management",
  description: "Organizer tools for managing course directory entries and logos.",
});

export default function Page() {
  return (
    <AdminGate>
      <CoursesAdminPage />
    </AdminGate>
  );
}
