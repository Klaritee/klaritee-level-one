import { createHash, randomBytes } from "node:crypto";

import { neon } from "@neondatabase/serverless";

import { localSql, type SqlTag } from "../database/localDatabase";

import { validateApiKeyName } from "./keyName";

/**
 * Klaritee Focus API keys.
 *
 * The one place a key is generated, hashed, stored, listed, revoked and authenticated. Routes call
 * into this module and never touch focus_api_keys themselves, so there is exactly one definition
 * of what a valid key is.
 *
 * Security model:
 *
 *   - A key is kf_contracts_ followed by 32 bytes from Node's CSPRNG, base64url encoded
 *     (43 characters, no padding).
 *   - The database holds only SHA-256(complete key), the non-secret prefix, the final four
 *     characters and metadata. The raw key exists in memory for the duration of the create request
 *     and is returned to its owner once. Nothing here logs it, and no function returns it twice.
 *   - Every owner-facing operation is filtered by (owner_type, owner_id) taken from the server-side
 *     session, never from the request. A key belonging to another owner is indistinguishable from
 *     a key that does not exist.
 *   - Revocation is a single UPDATE. Authentication reads is_active in the same statement that
 *     records last use, so a revoked key stops authenticating on the next request.
 *
 * Errors raised by the database propagate to the caller unchanged. Callers log a fixed message and
 * never the error's parameters, because those carry key hashes.
 */

export const API_KEY_SCOPE = "focus_contracts";
export type ApiKeyScope = typeof API_KEY_SCOPE;

/** The prefix each scope's keys are issued with. The prefix is how a key announces its scope. */
export const API_KEY_PREFIXES: Record<ApiKeyScope, string> = {
  focus_contracts: "kf_contracts_",
};

/** Every Focus key, of any present or future scope, begins with this. */
export const API_KEY_NAMESPACE = "kf_";

export const API_KEY_RANDOM_BYTES = 32;

/**
 * Active keys one owner may hold per scope. Revoked keys do not count. Also the 1..10 CHECK on
 * active_slot in migrations/008_focus_api_keys.sql. Change both together.
 */
export const MAX_ACTIVE_API_KEYS = 10;

/** base64url of 32 bytes: ceil(32 * 4 / 3) characters, unpadded. */
const ENCODED_RANDOM_LENGTH = 43;

export type ApiKeyOwner = { type: "user"; id: string };

/** What an owner may see about a key. Never the hash, never the secret. */
export type ApiKeySummary = {
  id: string;
  name: string;
  scope: ApiKeyScope;
  prefix: string;
  last4: string;
  status: "active" | "revoked";
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
};

// ---------------------------------------------------------------------------
// Database access.
//
// DATABASE_URL set: the Neon serverless driver against that PostgreSQL database.
// DATABASE_URL not set: the built-in local database (lib/database/localDatabase.ts), so API keys
// work with no setup. Both receive exactly the same parameterised statements.
// ---------------------------------------------------------------------------

type SqlClient = SqlTag;

/**
 * Test-only seam. The application never sets this. It lets the tests run these exact statements
 * against a real PostgreSQL engine and the real migration.
 */
let sqlClientOverride: SqlClient | null = null;

export function __setApiKeySqlClientForTests(client: SqlClient | null): void {
  sqlClientOverride = client;
}

function getSql(): SqlClient {
  if (sqlClientOverride) return sqlClientOverride;
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) return neon(databaseUrl) as unknown as SqlClient;
  return localSql;
}

// ---------------------------------------------------------------------------
// Generation and hashing.
// ---------------------------------------------------------------------------

export function generateApiKey(scope: ApiKeyScope = API_KEY_SCOPE): string {
  return API_KEY_PREFIXES[scope] + randomBytes(API_KEY_RANDOM_BYTES).toString("base64url");
}

/** SHA-256 of the complete key, lowercase hex. This is the only form of a key that is stored. */
export function hashApiKey(rawKey: string): string {
  return createHash("sha256").update(rawKey, "utf8").digest("hex");
}

/** Exactly the shape generateApiKey produces for this scope, and nothing else. */
export function isWellFormedApiKey(rawKey: string, scope: ApiKeyScope = API_KEY_SCOPE): boolean {
  const prefix = API_KEY_PREFIXES[scope];
  if (!rawKey.startsWith(prefix)) return false;
  const random = rawKey.slice(prefix.length);
  return random.length === ENCODED_RANDOM_LENGTH && /^[A-Za-z0-9_-]+$/.test(random);
}

// ---------------------------------------------------------------------------
// Row mapping.
// ---------------------------------------------------------------------------

type ApiKeyRow = {
  id: unknown;
  name: unknown;
  scope: unknown;
  key_prefix: unknown;
  key_last4: unknown;
  is_active: unknown;
  created_at: unknown;
  last_used_at: unknown;
  revoked_at: unknown;
};

function toIsoString(value: unknown): string {
  const date = value instanceof Date ? value : new Date(String(value));
  return date.toISOString();
}

function toNullableIsoString(value: unknown): string | null {
  return value === null || value === undefined ? null : toIsoString(value);
}

function toSummary(row: ApiKeyRow): ApiKeySummary {
  return {
    id: String(row.id),
    name: String(row.name),
    scope: String(row.scope) as ApiKeyScope,
    prefix: String(row.key_prefix),
    last4: String(row.key_last4),
    status: row.is_active === true ? "active" : "revoked",
    createdAt: toIsoString(row.created_at),
    lastUsedAt: toNullableIsoString(row.last_used_at),
    revokedAt: toNullableIsoString(row.revoked_at),
  };
}

// ---------------------------------------------------------------------------
// Owner operations.
// ---------------------------------------------------------------------------

export type CreateApiKeyResult =
  | { ok: true; rawKey: string; apiKey: ApiKeySummary }
  | { ok: false; reason: "invalid_name" | "limit_reached" };

/**
 * Generate, store and return a new key. The returned rawKey is the only copy that will ever exist
 * outside the caller's response.
 *
 * The active-key limit is enforced by the database, not by this function's arithmetic. The insert
 * claims the lowest free active_slot for this owner and scope in one statement, and the partial
 * unique index on (owner_type, owner_id, scope, active_slot) WHERE is_active, together with the
 * 1..10 CHECK, makes an eleventh active key impossible however requests interleave.
 *
 * An empty result has two causes, told apart by re-reading:
 *   - no free slot: the owner holds MAX_ACTIVE_API_KEYS active keys, reported as limit_reached
 *   - the chosen slot was taken by a concurrent creation that committed first (ON CONFLICT DO
 *     NOTHING), in which case the next attempt chooses again under a fresh snapshot
 *
 * Each lost race means another request took a slot, so after MAX_ACTIVE_API_KEYS + 1 attempts the
 * slots are full.
 */
export async function createApiKey(
  owner: ApiKeyOwner,
  name: unknown,
  scope: ApiKeyScope = API_KEY_SCOPE,
): Promise<CreateApiKeyResult> {
  const validName = validateApiKeyName(name);
  if (!validName.ok) return { ok: false, reason: "invalid_name" };

  const sql = getSql();
  const rawKey = generateApiKey(scope);
  const keyHash = hashApiKey(rawKey);

  for (let attempt = 0; attempt <= MAX_ACTIVE_API_KEYS; attempt += 1) {
    const rows = (await sql`
      WITH free_slot AS (
        SELECT slot
        FROM generate_series(1, ${MAX_ACTIVE_API_KEYS}::int) AS slot
        WHERE NOT EXISTS (
          SELECT 1
          FROM focus_api_keys
          WHERE owner_type = ${owner.type}
            AND owner_id = ${owner.id}
            AND scope = ${scope}
            AND is_active
            AND active_slot = slot
        )
        ORDER BY slot
        LIMIT 1
      )
      INSERT INTO focus_api_keys
        (owner_type, owner_id, scope, name, key_hash, key_prefix, key_last4, active_slot)
      SELECT ${owner.type}, ${owner.id}, ${scope}, ${validName.name},
             ${keyHash}, ${API_KEY_PREFIXES[scope]}, ${rawKey.slice(-4)}, free_slot.slot
      FROM free_slot
      ON CONFLICT (owner_type, owner_id, scope, active_slot) WHERE is_active
        DO NOTHING
      RETURNING id, name, scope, key_prefix, key_last4, is_active, created_at, last_used_at, revoked_at
    `) as ApiKeyRow[];

    if (rows.length > 0) return { ok: true, rawKey, apiKey: toSummary(rows[0]) };

    if ((await countActiveApiKeys(owner, scope)) >= MAX_ACTIVE_API_KEYS) {
      return { ok: false, reason: "limit_reached" };
    }
    // A concurrent creation took the chosen slot. Choose again.
  }

  return { ok: false, reason: "limit_reached" };
}

/** Active, non-revoked keys this owner holds for this scope. */
export async function countActiveApiKeys(
  owner: ApiKeyOwner,
  scope: ApiKeyScope = API_KEY_SCOPE,
): Promise<number> {
  const sql = getSql();
  const rows = (await sql`
    SELECT COUNT(*)::int AS active
    FROM focus_api_keys
    WHERE owner_type = ${owner.type}
      AND owner_id = ${owner.id}
      AND scope = ${scope}
      AND is_active
  `) as { active: unknown }[];
  return Number(rows[0]?.active ?? 0);
}

/** Every key this owner holds, active and revoked, newest first. */
export async function listApiKeys(owner: ApiKeyOwner): Promise<ApiKeySummary[]> {
  const sql = getSql();

  const rows = (await sql`
    SELECT id, name, scope, key_prefix, key_last4, is_active, created_at, last_used_at, revoked_at
    FROM focus_api_keys
    WHERE owner_type = ${owner.type}
      AND owner_id = ${owner.id}
    ORDER BY created_at DESC, id
  `) as ApiKeyRow[];

  return rows.map(toSummary);
}

export type RevokeApiKeyResult =
  | { status: "revoked"; apiKey: ApiKeySummary }
  | { status: "already_revoked"; apiKey: ApiKeySummary }
  | { status: "not_found" };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Revoke one of this owner's keys. Safe to repeat: a second call reports already_revoked and
 * leaves the original revocation time unchanged. A key that does not exist and a key owned by
 * someone else both report not_found.
 */
export async function revokeApiKey(owner: ApiKeyOwner, keyId: string): Promise<RevokeApiKeyResult> {
  // Not a UUID cannot name any row, and is answered without asking the database to cast it.
  if (!UUID_PATTERN.test(keyId)) return { status: "not_found" };

  const sql = getSql();

  const revoked = (await sql`
    UPDATE focus_api_keys
    SET is_active = FALSE, revoked_at = NOW()
    WHERE id = ${keyId}::uuid
      AND owner_type = ${owner.type}
      AND owner_id = ${owner.id}
      AND is_active
    RETURNING id, name, scope, key_prefix, key_last4, is_active, created_at, last_used_at, revoked_at
  `) as ApiKeyRow[];

  if (revoked.length > 0) return { status: "revoked", apiKey: toSummary(revoked[0]) };

  const existing = (await sql`
    SELECT id, name, scope, key_prefix, key_last4, is_active, created_at, last_used_at, revoked_at
    FROM focus_api_keys
    WHERE id = ${keyId}::uuid
      AND owner_type = ${owner.type}
      AND owner_id = ${owner.id}
  `) as ApiKeyRow[];

  if (existing.length === 0) return { status: "not_found" };
  return { status: "already_revoked", apiKey: toSummary(existing[0]) };
}

// ---------------------------------------------------------------------------
// Bearer authentication.
// ---------------------------------------------------------------------------

export type ApiKeyFailureCode =
  | "API_KEY_MISSING"
  | "API_KEY_MALFORMED"
  | "API_KEY_INVALID"
  | "API_KEY_REVOKED"
  | "API_KEY_SCOPE_MISMATCH";

export type ApiKeyAuthentication =
  | { ok: true; keyId: string; owner: ApiKeyOwner; scope: ApiKeyScope }
  | { ok: false; code: ApiKeyFailureCode; status: 401 | 403; message: string };

const FAILURES: Record<ApiKeyFailureCode, { status: 401 | 403; message: string }> = {
  API_KEY_MISSING: { status: 401, message: "An API key is required." },
  API_KEY_MALFORMED: { status: 401, message: "The API key is not in the expected format." },
  API_KEY_INVALID: { status: 401, message: "The API key is not valid." },
  API_KEY_REVOKED: { status: 401, message: "The API key has been revoked." },
  API_KEY_SCOPE_MISMATCH: { status: 403, message: "The API key is not authorized for this endpoint." },
};

function fail(code: ApiKeyFailureCode): ApiKeyAuthentication {
  return { ok: false, code, ...FAILURES[code] };
}

/** The credential in `Authorization: Bearer <credential>`, or null when there is none. */
export function readBearerCredential(authorizationHeader: string | null): string | null {
  if (!authorizationHeader) return null;
  const match = /^Bearer[ ]+(\S+)[ ]*$/i.exec(authorizationHeader);
  return match ? match[1] : null;
}

/**
 * Does this request present a Focus API key, as opposed to no credential or a Clerk session token?
 *
 * Clerk also accepts `Authorization: Bearer <session token>`. Only a credential in the kf_
 * namespace is claimed as an API key, so a Clerk token is left to Clerk exactly as before.
 */
export function presentsApiKey(authorizationHeader: string | null): boolean {
  const credential = readBearerCredential(authorizationHeader);
  return credential !== null && credential.startsWith(API_KEY_NAMESPACE);
}

/**
 * Authenticate `Authorization: Bearer <key>` for one scope.
 *
 * Missing, malformed, unknown, revoked and wrong-scope keys each fail with their own stable code.
 * On success the owner is returned and last_used_at is recorded. The UPDATE that records use is
 * also the statement that checks is_active, so a key revoked a moment earlier fails here.
 */
export async function authenticateApiKey(
  authorizationHeader: string | null,
  requiredScope: ApiKeyScope = API_KEY_SCOPE,
): Promise<ApiKeyAuthentication> {
  const credential = readBearerCredential(authorizationHeader);
  if (credential === null) return fail("API_KEY_MISSING");
  if (!isWellFormedApiKey(credential, requiredScope)) return fail("API_KEY_MALFORMED");

  const sql = getSql();
  const keyHash = hashApiKey(credential);

  const used = (await sql`
    UPDATE focus_api_keys
    SET last_used_at = NOW()
    WHERE key_hash = ${keyHash}
      AND is_active
      AND scope = ${requiredScope}
    RETURNING id, owner_type, owner_id, scope
  `) as { id: unknown; owner_type: unknown; owner_id: unknown; scope: unknown }[];

  if (used.length > 0) {
    const row = used[0];
    // The only owner type the schema allows today. A future type must be mapped deliberately,
    // so an unrecognized one fails closed rather than being treated as a Clerk user.
    if (row.owner_type !== "user") throw new Error("Unsupported API key owner type.");
    return {
      ok: true,
      keyId: String(row.id),
      owner: { type: "user", id: String(row.owner_id) },
      scope: String(row.scope) as ApiKeyScope,
    };
  }

  // Not usable. Say why, to the holder of the key, without changing anything.
  const known = (await sql`
    SELECT is_active, scope
    FROM focus_api_keys
    WHERE key_hash = ${keyHash}
  `) as { is_active: unknown; scope: unknown }[];

  if (known.length === 0) return fail("API_KEY_INVALID");
  if (known[0].is_active !== true) return fail("API_KEY_REVOKED");
  return fail("API_KEY_SCOPE_MISMATCH");
}
