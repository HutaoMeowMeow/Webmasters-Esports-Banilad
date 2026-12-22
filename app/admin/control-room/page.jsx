import AdminGate from '../../../src/components/AdminGate';
import ControlRoomPage from '../../../src/components/ControlRoomPage';
import { buildAdminMetadata } from '../../../src/lib/seo';

export const metadata = buildAdminMetadata({
  title: "Match Control Room",
  description: "Organizer match control room for live fixtures, scores and results.",
});

export default function Page() {
  return (
    <AdminGate>
      <ControlRoomPage />
    </AdminGate>
  );
}
