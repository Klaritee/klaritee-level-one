import { requireSignedIn } from "@/lib/auth/session";
import FocusDashboard from "@/components/FocusDashboard";

export default async function AppPage() {
  await requireSignedIn();
  return <FocusDashboard />;
}
