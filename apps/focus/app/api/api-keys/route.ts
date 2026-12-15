import { getSessionUserId } from "@/lib/auth/session";

import { handleCreateApiKey, handleListApiKeys } from "@/lib/apiKeys/handlers";

/**
 * GET  /api/api-keys  The signed-in user's API keys, active and revoked. Safe metadata only.
 * POST /api/api-keys  Generate a key. Body: { name }. The raw key is returned once.
 *
 * Handling lives in lib/apiKeys/handlers.ts. This file only binds it to the session
 * (lib/auth/session.ts: the Clerk user, or the local user when Clerk is not configured).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";


export async function GET() {
  return handleListApiKeys(getSessionUserId);
}

export async function POST(request: Request) {
  return handleCreateApiKey(request, getSessionUserId);
}
