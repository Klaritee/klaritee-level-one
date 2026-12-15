import { isClerkConfigured } from "@/lib/auth/mode";
import { requireSignedIn } from "@/lib/auth/session";
import SettingsPage from "./SettingsPage";

export default async function SettingsRoute() {
  await requireSignedIn();
  return <SettingsPage clerkEnabled={isClerkConfigured()} />;
}
