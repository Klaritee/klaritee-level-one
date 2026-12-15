import { SignIn } from "@clerk/nextjs";
import { redirect } from "next/navigation";

import { isClerkConfigured } from "@/lib/auth/mode";

/** Without Clerk there is nothing to sign in to, so the page opens the workspace. */
export default function SignInPage() {
  if (!isClerkConfigured()) redirect("/app");
  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-5 py-10">
      <SignIn
        path="/sign-in"
        routing="path"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/app"
      />
    </main>
  );
}
