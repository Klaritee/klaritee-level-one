import { SignUp } from "@clerk/nextjs";
import { redirect } from "next/navigation";

import { isClerkConfigured } from "@/lib/auth/mode";

/** Without Clerk there is nothing to sign up to, so the page opens the workspace. */
export default function SignUpPage() {
  if (!isClerkConfigured()) redirect("/app");
  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-5 py-10">
      <SignUp
        path="/sign-up"
        routing="path"
        signInUrl="/sign-in"
        fallbackRedirectUrl="/app"
      />
    </main>
  );
}
