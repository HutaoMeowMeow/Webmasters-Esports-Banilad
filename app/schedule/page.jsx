import AdminGate from '../../src/components/AdminGate';
import ScheduleGenerator from '../../src/components/ScheduleGenerator';
import { buildAdminMetadata } from '../../src/lib/seo';

export const metadata = buildAdminMetadata({
  title: "Schedule Management",
  description: "Organizer tools for generating and managing the tournament schedule.",
});

export default function Page() {
  return (
    <AdminGate>
      <ScheduleGenerator />
    </AdminGate>
  );
}
