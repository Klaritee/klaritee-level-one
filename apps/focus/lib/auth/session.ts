import "server-only";

import { auth } from "@clerk/nextjs/server";

import { LOCAL_USER_ID, isClerkConfigured } from "./mode";

/**
 * The user a server request acts for.
 *
 * Clerk mode: the signed-in Clerk user, or null when nobody is signed in.
 * Local mode: always the installation's single local user.
 */
export async function getSessionUserId(): Promise<string | null> {
  if (!isClerkConfigured()) return LOCAL_USER_ID;
  const { userId } = await auth();
  return userId;
}

/**
 * Pages that require a signed-in user call this first.
 *
 * Clerk mode: redirects to sign-in when nobody is signed in (Clerk's auth.protect()).
 * Local mode: does nothing, because the person running the installation is its user.
 */
export async function requireSignedIn(): Promise<void> {
  if (!isClerkConfigured()) return;
  await auth.protect();
}
