import AdminLoginGate from '../../src/components/AdminLoginGate';
import { buildAdminMetadata } from '../../src/lib/seo';

export const metadata = buildAdminMetadata({
  title: "Organizer Sign In",
  description: "Secure organizer sign-in for the WEBMASTERS ESPORTS BANILAD admin dashboard.",
});

export default function Page() {
  return <AdminLoginGate />;
}
