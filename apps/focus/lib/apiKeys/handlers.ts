import { NextResponse } from "next/server";

import {
  MAX_ACTIVE_API_KEYS,
  createApiKey,
  listApiKeys,
  revokeApiKey,
  type ApiKeyOwner,
} from "./apiKeys";
import { API_KEY_NAME_MAX_LENGTH } from "./keyName";
import { logServerFault } from "../serverLog";

/**
 * Request handling for /api/api-keys and /api/api-keys/[keyId]/revoke.
 *
 * The route files supply the Clerk session lookup and nothing else, which keeps Clerk the only
 * thing a test has to stand in for. The owner always comes from that session. No request body or
 * URL field can name an owner, so a signed-in user can only ever reach their own keys.
 *
 * Responses follow the Focus convention { error, code } for failures. Every response is marked
 * no-store: one of them carries a secret, and none of them should be cached by anything.
 */

export type SessionLookup = () => Promise<string | null>;

const NO_STORE = { "Cache-Control": "no-store" };

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

function unauthorized() {
  return json({ error: "Sign in required", code: "UNAUTHORIZED" }, 401);
}

function unavailable() {
  return json(
    {
      error: "API keys are temporarily unavailable. Please try again shortly.",
      code: "API_KEYS_UNAVAILABLE",
    },
    503,
  );
}

async function sessionOwner(getSessionUserId: SessionLookup): Promise<ApiKeyOwner | null> {
  const userId = await getSessionUserId();
  return userId ? { type: "user", id: userId } : null;
}

/**
 * Database faults go through logServerFault, which records the event, the error class and a
 * machine code only. The driver's error can carry statement parameters, which include key hashes
 * and key names, so its message is never logged.
 */
function logFault(operation: "list" | "creation" | "revocation", error: unknown): void {
  logServerFault(`focus.api_keys.${operation}_failed`, error, { route: "/api/api-keys" });
}

/** GET /api/api-keys */
export async function handleListApiKeys(getSessionUserId: SessionLookup): Promise<Response> {
  const owner = await sessionOwner(getSessionUserId);
  if (!owner) return unauthorized();

  try {
    return json({ keys: await listApiKeys(owner) });
  } catch (error) {
    logFault("list", error);
    return unavailable();
  }
}

/** POST /api/api-keys  body: { name } */
export async function handleCreateApiKey(
  request: Request,
  getSessionUserId: SessionLookup,
): Promise<Response> {
  const owner = await sessionOwner(getSessionUserId);
  if (!owner) return unauthorized();

  const body: unknown = await request.json().catch(() => null);
  const name = body && typeof body === "object" && "name" in body ? body.name : undefined;

  try {
    const created = await createApiKey(owner, name);

    if (!created.ok && created.reason === "limit_reached") {
      return json(
        {
          error: `You have reached the limit of ${MAX_ACTIVE_API_KEYS} active API keys. Revoke an existing key before generating another.`,
          code: "API_KEY_LIMIT_REACHED",
        },
        409,
      );
    }

    if (!created.ok) {
      return json(
        {
          error: `Key name is required and must be ${API_KEY_NAME_MAX_LENGTH} characters or fewer.`,
          code: "INVALID_KEY_NAME",
        },
        400,
      );
    }

    // The only response that ever carries the raw key.
    return json({ key: created.rawKey, apiKey: created.apiKey }, 201);
  } catch (error) {
    logFault("creation", error);
    return unavailable();
  }
}

/** POST /api/api-keys/[keyId]/revoke */
export async function handleRevokeApiKey(
  keyId: string,
  getSessionUserId: SessionLookup,
): Promise<Response> {
  const owner = await sessionOwner(getSessionUserId);
  if (!owner) return unauthorized();

  try {
    const result = await revokeApiKey(owner, keyId);

    if (result.status === "not_found") {
      return json({ error: "API key not found.", code: "NOT_FOUND" }, 404);
    }

    return json({ status: result.status, apiKey: result.apiKey });
  } catch (error) {
    logFault("revocation", error);
    return unavailable();
  }
}
