/**
 * Whether this installation uses Clerk sign-in.
 *
 * Clerk is optional. With both keys set, every page and endpoint requires a Clerk session exactly
 * as the hosted product does. With either key missing, the installation runs in local mode: there
 * is one user, the person running this copy, and no sign-in screen.
 *
 * The publishable key is read at build time by Next.js. After adding or removing the keys, rebuild
 * (or restart the dev server).
 */
export function isClerkConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);
}

/** The single owner of a local-mode installation. API keys created in local mode belong to it. */
export const LOCAL_USER_ID = "local";
