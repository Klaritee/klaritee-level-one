import { getSessionUserId } from "@/lib/auth/session";

import { handleRevokeApiKey } from "@/lib/apiKeys/handlers";

/**
 * POST /api/api-keys/[keyId]/revoke
 *
 * Revoke one of the signed-in user's keys. The row is kept for audit. Repeating the call is safe.
 * Handling lives in lib/apiKeys/handlers.ts. This file only binds it to the session
 * (lib/auth/session.ts: the Clerk user, or the local user when Clerk is not configured).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";


export async function POST(
  _request: Request,
  { params }: { params: Promise<{ keyId: string }> },
) {
  const { keyId } = await params;
  return handleRevokeApiKey(keyId, getSessionUserId);
}
