import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";

import {
  API_KEY_PREFIXES,
  API_KEY_RANDOM_BYTES,
  API_KEY_SCOPE,
  MAX_ACTIVE_API_KEYS,
  __setApiKeySqlClientForTests,
  authenticateApiKey,
  countActiveApiKeys,
  createApiKey,
  generateApiKey,
  hashApiKey,
  isWellFormedApiKey,
  listApiKeys,
  presentsApiKey,
  readBearerCredential,
  revokeApiKey,
  type ApiKeyOwner,
} from "../../lib/apiKeys/apiKeys";
import { handleCreateApiKey, handleListApiKeys, handleRevokeApiKey } from "../../lib/apiKeys/handlers";
import { API_KEY_NAME_MAX_LENGTH, validateApiKeyName } from "../../lib/apiKeys/keyName";

/**
 * API keys, exercised against a real PostgreSQL engine and the real migration.
 *
 * PGlite runs genuine PostgreSQL in process, so the CHECK constraints, unique index and UPDATE
 * semantics under test are the database's own. Key generation, hashing, validation and the
 * request handlers are the production code. The only stand-in is the Clerk session lookup, which
 * the handlers take as a function.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PGliteDatabase = any;

let db: PGliteDatabase;

function neonLikeClient(database: PGliteDatabase) {
  return async (strings: TemplateStringsArray, ...values: unknown[]) => {
    const text = strings.reduce(
      (acc, part, index) => acc + part + (index < values.length ? `$${index + 1}` : ""),
      "",
    );
    const result = await database.query(text, values);
    return result.rows;
  };
}

type SqlSeam = Parameters<typeof __setApiKeySqlClientForTests>[0];

async function createDatabase(): Promise<PGliteDatabase> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require("@electric-sql/pglite");
  const database = await PGlite.create();
  await database.exec(readFileSync(join(process.cwd(), "migrations", "008_focus_api_keys.sql"), "utf8"));
  return database;
}

let ownerCounter = 0;
function nextOwner(): ApiKeyOwner {
  ownerCounter += 1;
  return { type: "user", id: `user_test_${ownerCounter}` };
}

function bearer(key: string): string {
  return `Bearer ${key}`;
}

async function mustCreate(owner: ApiKeyOwner, name = "Production") {
  const created = await createApiKey(owner, name);
  if (!created.ok) throw new Error("expected key creation to succeed");
  return created;
}

before(async () => {
  db = await createDatabase();
  __setApiKeySqlClientForTests(neonLikeClient(db) as unknown as SqlSeam);
});

after(() => {
  __setApiKeySqlClientForTests(null);
});

describe("key format and generation", () => {
  it("issues kf_contracts_ keys carrying 32 random bytes, base64url encoded", () => {
    const key = generateApiKey();
    assert.equal(API_KEY_PREFIXES.focus_contracts, "kf_contracts_");
    assert.ok(key.startsWith("kf_contracts_"));

    const random = key.slice("kf_contracts_".length);
    assert.match(random, /^[A-Za-z0-9_-]+$/, "URL-safe alphabet, no padding");
    assert.equal(API_KEY_RANDOM_BYTES, 32);
    assert.equal(Buffer.from(random, "base64url").length, 32);
    assert.equal(Buffer.from(random, "base64url").toString("base64url"), random, "canonical encoding");
    assert.ok(isWellFormedApiKey(key));
  });

  it("never repeats across many generations", () => {
    const keys = new Set(Array.from({ length: 2000 }, () => generateApiKey()));
    assert.equal(keys.size, 2000);
  });

  it("hashes with SHA-256 over the complete key", () => {
    const key = generateApiKey();
    const expected = createHash("sha256").update(key, "utf8").digest("hex");
    assert.equal(hashApiKey(key), expected);
    assert.match(hashApiKey(key), /^[0-9a-f]{64}$/);
  });

  it("recognizes only the exact issued shape", () => {
    const key = generateApiKey();
    assert.equal(isWellFormedApiKey(key.slice(0, -1)), false, "too short");
    assert.equal(isWellFormedApiKey(key + "A"), false, "too long");
    assert.equal(isWellFormedApiKey(key.slice(0, -1) + "+"), false, "outside base64url");
    assert.equal(isWellFormedApiKey(key.replace("kf_contracts_", "kv_contracts_")), false, "Verify prefix");
    assert.equal(isWellFormedApiKey(key.replace("kf_contracts_", "kf_other_")), false, "other scope");
  });

  it("reads bearer credentials and claims only the kf_ namespace", () => {
    assert.equal(readBearerCredential(null), null);
    assert.equal(readBearerCredential("Basic abc"), null);
    assert.equal(readBearerCredential("Bearer"), null);
    assert.equal(readBearerCredential("Bearer kf_contracts_abc"), "kf_contracts_abc");
    assert.equal(readBearerCredential("bearer kf_contracts_abc"), "kf_contracts_abc");
    assert.equal(presentsApiKey("Bearer kf_contracts_abc"), true);
    assert.equal(presentsApiKey("Bearer eyJhbGciOiJSUzI1NiJ9.payload.signature"), false, "Clerk token");
    assert.equal(presentsApiKey(null), false);
  });
});

describe("key names", () => {
  it("normalizes whitespace and accepts ordinary names", () => {
    assert.deepEqual(validateApiKeyName("  Production   server \t1 "), { ok: true, name: "Production server 1" });
    assert.deepEqual(validateApiKeyName("Équipe juridique"), { ok: true, name: "Équipe juridique" });
  });

  it("rejects blank, non-string, overlong and control-character names", () => {
    assert.deepEqual(validateApiKeyName(""), { ok: false, reason: "empty" });
    assert.deepEqual(validateApiKeyName("   \n\t "), { ok: false, reason: "empty" });
    assert.deepEqual(validateApiKeyName(undefined), { ok: false, reason: "empty" });
    assert.deepEqual(validateApiKeyName(42), { ok: false, reason: "empty" });
    assert.deepEqual(validateApiKeyName("x".repeat(API_KEY_NAME_MAX_LENGTH + 1)), { ok: false, reason: "too_long" });
    assert.deepEqual(validateApiKeyName("Prod\u0000"), { ok: false, reason: "invalid_characters" });
    assert.deepEqual(validateApiKeyName("Prod\u0007bell"), { ok: false, reason: "invalid_characters" });
  });

  it("counts length in code points, as the database does", async () => {
    const atLimit = "🔑".repeat(API_KEY_NAME_MAX_LENGTH);
    assert.equal(validateApiKeyName(atLimit).ok, true);
    const created = await createApiKey(nextOwner(), atLimit);
    assert.equal(created.ok, true, "the CHECK accepts what the validator accepts");
  });

  it("refuses to store an invalid name", async () => {
    const owner = nextOwner();
    assert.deepEqual(await createApiKey(owner, "   "), { ok: false, reason: "invalid_name" });
    assert.deepEqual(await listApiKeys(owner), []);
  });
});

describe("storage", () => {
  it("stores the hash and safe metadata, never the raw key", async () => {
    const owner = nextOwner();
    const created = await mustCreate(owner, "Staging");

    const rows = (await db.query("SELECT * FROM focus_api_keys WHERE id = $1", [created.apiKey.id])).rows;
    assert.equal(rows.length, 1);
    const row = rows[0];

    const serialized = JSON.stringify(row);
    const random = created.rawKey.slice("kf_contracts_".length);
    assert.equal(serialized.includes(created.rawKey), false);
    assert.equal(serialized.includes(random), false);

    assert.equal(row.key_hash, createHash("sha256").update(created.rawKey).digest("hex"));
    assert.equal(row.key_prefix, "kf_contracts_");
    assert.equal(row.key_last4, created.rawKey.slice(-4));
    assert.equal(row.name, "Staging");
    assert.equal(row.scope, "focus_contracts");
    assert.equal(row.owner_type, "user");
    assert.equal(row.owner_id, owner.id);
    assert.equal(row.is_active, true);
    assert.ok(row.created_at instanceof Date);
    assert.equal(row.last_used_at, null);
    assert.equal(row.revoked_at, null);
  });

  it("returns safe metadata only, with no hash", async () => {
    const created = await mustCreate(nextOwner());
    assert.deepEqual(Object.keys(created.apiKey).sort(), [
      "createdAt", "id", "last4", "lastUsedAt", "name", "prefix", "revokedAt", "scope", "status",
    ]);
    assert.equal(JSON.stringify(created.apiKey).includes(hashApiKey(created.rawKey)), false);
    assert.equal(created.apiKey.status, "active");
  });

  it("lets the database refuse a revocation state that disagrees with itself", async () => {
    const created = await mustCreate(nextOwner());
    await assert.rejects(
      db.query("UPDATE focus_api_keys SET is_active = FALSE WHERE id = $1", [created.apiKey.id]),
      /focus_api_keys_revocation_state/,
    );
  });
});

describe("listing, ownership and revocation", () => {
  it("lists only the owner's keys, newest first", async () => {
    const owner = nextOwner();
    const other = nextOwner();
    const first = await mustCreate(owner, "First");
    const second = await mustCreate(owner, "Second");
    await mustCreate(other, "Someone else");

    const listed = await listApiKeys(owner);
    assert.deepEqual(listed.map((key) => key.id).sort(), [first.apiKey.id, second.apiKey.id].sort());
    assert.ok(listed.every((key) => key.name !== "Someone else"));
    assert.ok(Date.parse(listed[0].createdAt) >= Date.parse(listed[1].createdAt));
  });

  it("revokes, keeps the record, and is safe to repeat", async () => {
    const owner = nextOwner();
    const created = await mustCreate(owner);

    const first = await revokeApiKey(owner, created.apiKey.id);
    assert.equal(first.status, "revoked");
    if (!("apiKey" in first)) throw new Error("expected a revoked key");
    assert.equal(first.apiKey.status, "revoked");
    assert.ok(first.apiKey.revokedAt);

    const second = await revokeApiKey(owner, created.apiKey.id);
    assert.equal(second.status, "already_revoked");
    if (!("apiKey" in second)) throw new Error("expected a revoked key");
    assert.equal(second.apiKey.revokedAt, first.apiKey.revokedAt, "original revocation time is kept");

    const rows = (await db.query("SELECT is_active, revoked_at FROM focus_api_keys WHERE id = $1", [created.apiKey.id])).rows;
    assert.equal(rows.length, 1, "revocation never deletes");
    assert.equal(rows[0].is_active, false);
  });

  it("cannot revoke another owner's key, and cannot tell it exists", async () => {
    const owner = nextOwner();
    const intruder = nextOwner();
    const created = await mustCreate(owner);

    assert.deepEqual(await revokeApiKey(intruder, created.apiKey.id), { status: "not_found" });
    assert.deepEqual(
      await revokeApiKey(intruder, "00000000-0000-4000-8000-000000000000"),
      { status: "not_found" },
      "same answer as a key that does not exist",
    );
    assert.deepEqual(await revokeApiKey(intruder, "not-a-uuid"), { status: "not_found" });

    const auth = await authenticateApiKey(bearer(created.rawKey));
    assert.equal(auth.ok, true, "the owner's key is untouched");
  });
});

describe("bearer authentication", () => {
  it("rejects a missing key", async () => {
    const result = await authenticateApiKey(null);
    assert.deepEqual(result, { ok: false, code: "API_KEY_MISSING", status: 401, message: "An API key is required." });
  });

  it("rejects malformed keys without consulting the database", async () => {
    const key = generateApiKey();
    for (const header of [
      bearer(key.slice(0, -1)),
      bearer("kf_contracts_short"),
      bearer(key.replace("kf_contracts_", "kv_contracts_")),
      bearer(key.replace("kf_contracts_", "kf_other_")),
    ]) {
      const result = await authenticateApiKey(header);
      assert.equal(result.ok, false);
      if (result.ok) continue;
      assert.equal(result.code, "API_KEY_MALFORMED");
      assert.equal(result.status, 401);
    }
  });

  it("rejects an unknown key", async () => {
    const result = await authenticateApiKey(bearer(generateApiKey()));
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.code, "API_KEY_INVALID");
  });

  it("accepts a valid key, returns its owner and scope, and records last use", async () => {
    const owner = nextOwner();
    const created = await mustCreate(owner);

    const result = await authenticateApiKey(bearer(created.rawKey));
    assert.deepEqual(result, { ok: true, keyId: created.apiKey.id, owner, scope: API_KEY_SCOPE });

    const [afterFirst] = await listApiKeys(owner);
    assert.ok(afterFirst.lastUsedAt, "last_used_at set by successful authentication");

    await new Promise((resolve) => setTimeout(resolve, 5));
    await authenticateApiKey(bearer(created.rawKey));
    const [afterSecond] = await listApiKeys(owner);
    assert.ok(Date.parse(afterSecond.lastUsedAt ?? "") >= Date.parse(afterFirst.lastUsedAt ?? ""));
  });

  it("does not record use for a failed authentication", async () => {
    const owner = nextOwner();
    const created = await mustCreate(owner);
    await revokeApiKey(owner, created.apiKey.id);
    await authenticateApiKey(bearer(created.rawKey));
    const [listed] = await listApiKeys(owner);
    assert.equal(listed.lastUsedAt, null);
  });

  it("stops accepting a key the moment it is revoked", async () => {
    const owner = nextOwner();
    const created = await mustCreate(owner);
    assert.equal((await authenticateApiKey(bearer(created.rawKey))).ok, true);

    await revokeApiKey(owner, created.apiKey.id);

    const result = await authenticateApiKey(bearer(created.rawKey));
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.code, "API_KEY_REVOKED");
      assert.equal(result.status, 401);
    }
  });

  it("rejects a stored key whose scope is not the one required", async () => {
    // Only focus_contracts exists today, so the schema cannot hold another scope. A second
    // database widens the scope CHECK exactly as a future migration would, then stores a key
    // under that other scope. The production authentication path must refuse it.
    const widened = await createDatabase();
    await widened.exec(`
      ALTER TABLE focus_api_keys DROP CONSTRAINT focus_api_keys_scope_check;
      ALTER TABLE focus_api_keys ADD CONSTRAINT focus_api_keys_scope_check
        CHECK (scope IN ('focus_contracts', 'focus_other'));
    `);
    const key = generateApiKey();
    await widened.query(
      `INSERT INTO focus_api_keys (owner_type, owner_id, scope, name, key_hash, key_prefix, key_last4, active_slot)
       VALUES ('user', 'user_scope_test', 'focus_other', 'Other scope', $1, 'kf_contracts_', $2, 1)`,
      [hashApiKey(key), key.slice(-4)],
    );

    __setApiKeySqlClientForTests(neonLikeClient(widened) as unknown as SqlSeam);
    try {
      const result = await authenticateApiKey(bearer(key));
      assert.equal(result.ok, false);
      if (!result.ok) {
        assert.equal(result.code, "API_KEY_SCOPE_MISMATCH");
        assert.equal(result.status, 403);
      }
      const rows = (await widened.query("SELECT last_used_at FROM focus_api_keys")).rows;
      assert.equal(rows[0].last_used_at, null);
    } finally {
      __setApiKeySqlClientForTests(neonLikeClient(db) as unknown as SqlSeam);
      await widened.close();
    }
  });
});

describe("active key limit", () => {
  async function createMany(owner: ApiKeyOwner, count: number, label = "Key") {
    const created = [];
    for (let index = 1; index <= count; index += 1) created.push(await mustCreate(owner, `${label} ${index}`));
    return created;
  }

  async function totalRows(owner: ApiKeyOwner): Promise<number> {
    const rows = (await db.query("SELECT COUNT(*)::int AS n FROM focus_api_keys WHERE owner_id = $1", [owner.id])).rows;
    return rows[0].n;
  }

  it("is ten, matching the database CHECK", () => {
    assert.equal(MAX_ACTIVE_API_KEYS, 10);
  });

  it("allows 9 keys, then the 10th, then refuses the 11th", async () => {
    const owner = nextOwner();

    await createMany(owner, 9);
    assert.equal(await countActiveApiKeys(owner), 9);

    const tenth = await createApiKey(owner, "Key 10");
    assert.equal(tenth.ok, true);
    assert.equal(await countActiveApiKeys(owner), 10);

    const eleventh = await createApiKey(owner, "Key 11");
    assert.deepEqual(eleventh, { ok: false, reason: "limit_reached" });
    assert.equal(await countActiveApiKeys(owner), 10);
    assert.equal(await totalRows(owner), 10, "a refused creation writes nothing");
  });

  it("allows a new key after one is revoked, and keeps the revoked record", async () => {
    const owner = nextOwner();
    const created = await createMany(owner, 10);
    assert.deepEqual(await createApiKey(owner, "Over the limit"), { ok: false, reason: "limit_reached" });

    await revokeApiKey(owner, created[3].apiKey.id);
    assert.equal(await countActiveApiKeys(owner), 9, "revoked keys do not count");

    const replacement = await createApiKey(owner, "Replacement");
    assert.equal(replacement.ok, true);
    assert.equal(await countActiveApiKeys(owner), 10);
    assert.equal(await totalRows(owner), 11, "the revoked key is still recorded");

    const revoked = (await listApiKeys(owner)).find((key) => key.id === created[3].apiKey.id);
    assert.equal(revoked?.status, "revoked");
  });

  it("counts per owner and scope only", async () => {
    const full = nextOwner();
    const other = nextOwner();
    await createMany(full, 10);
    assert.equal((await createApiKey(other, "Unaffected")).ok, true);
  });

  it("lets only one of two simultaneous creations take the last slot", async () => {
    const owner = nextOwner();
    await createMany(owner, 9);

    const results = await Promise.all([createApiKey(owner, "Racer A"), createApiKey(owner, "Racer B")]);
    assert.equal(results.filter((result) => result.ok).length, 1);
    assert.deepEqual(results.filter((result) => !result.ok), [{ ok: false, reason: "limit_reached" }]);
    assert.equal(await countActiveApiKeys(owner), 10);
  });

  it("retries after losing a slot race and stops at the limit", async () => {
    // PGlite runs one session, so two transactions cannot truly overlap here. This reproduces the
    // losing side of a race exactly: a competing creation commits into the chosen slot, and the
    // claim statement's ON CONFLICT DO NOTHING returns no row. The code must re-read and choose
    // again rather than fail, report or overfill.
    const realClient = neonLikeClient(db);

    async function raceOnce(owner: ApiKeyOwner, existing: number) {
      await createMany(owner, existing, "Existing");
      let competed = false;
      __setApiKeySqlClientForTests((async (strings: TemplateStringsArray, ...values: unknown[]) => {
        if (!competed && strings.join("").includes("WITH free_slot AS")) {
          competed = true;
          await createApiKey(owner, "Competitor");
          return [];
        }
        return realClient(strings, ...values);
      }) as unknown as SqlSeam);
      try {
        return await createApiKey(owner, "Loser of first race");
      } finally {
        __setApiKeySqlClientForTests(realClient as unknown as SqlSeam);
      }
    }

    const roomLeft = nextOwner();
    const retried = await raceOnce(roomLeft, 5);
    assert.equal(retried.ok, true, "with room left, the retry takes the next slot");
    assert.equal(await countActiveApiKeys(roomLeft), 7);

    const lastSlot = nextOwner();
    const refused = await raceOnce(lastSlot, 9);
    assert.deepEqual(refused, { ok: false, reason: "limit_reached" }, "the competitor took the last slot");
    assert.equal(await countActiveApiKeys(lastSlot), 10);
  });

  it("is enforced by the database itself, not only by the application", async () => {
    const owner = nextOwner();
    await mustCreate(owner, "Holds slot 1");

    const insertSlot = (slot: number) =>
      db.query(
        `INSERT INTO focus_api_keys (owner_type, owner_id, scope, name, key_hash, key_prefix, key_last4, active_slot)
         VALUES ('user', $1, 'focus_contracts', 'Direct', $2, 'kf_contracts_', 'abcd', $3)
         ON CONFLICT (owner_type, owner_id, scope, active_slot) WHERE is_active DO NOTHING
         RETURNING id`,
        [owner.id, hashApiKey(generateApiKey()), slot],
      );

    assert.equal((await insertSlot(1)).rows.length, 0, "an occupied active slot is refused by the unique index");
    await assert.rejects(insertSlot(11), /active_slot_check/, "an eleventh slot is refused by the CHECK");
  });

  it("answers the 11th request with API_KEY_LIMIT_REACHED through the handler", async () => {
    const owner = nextOwner();
    await createMany(owner, 10);

    const response = await handleCreateApiKey(
      new Request("http://localhost/api/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Eleventh" }),
      }),
      async () => owner.id,
    );
    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), {
      error: "You have reached the limit of 10 active API keys. Revoke an existing key before generating another.",
      code: "API_KEY_LIMIT_REACHED",
    });
  });
});

describe("key-management handlers", () => {
  const signedIn = (id: string) => async () => id;
  const signedOut = async () => null;

  function postJson(body: unknown): Request {
    return new Request("http://localhost/api/api-keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  it("requires a session for every operation", async () => {
    for (const response of [
      await handleListApiKeys(signedOut),
      await handleCreateApiKey(postJson({ name: "Production" }), signedOut),
      await handleRevokeApiKey("00000000-0000-4000-8000-000000000000", signedOut),
    ]) {
      assert.equal(response.status, 401);
      assert.deepEqual(await response.json(), { error: "Sign in required", code: "UNAUTHORIZED" });
    }
  });

  it("creates a key, returns it once, and lists safe metadata afterwards", async () => {
    const owner = nextOwner();

    const created = await handleCreateApiKey(postJson({ name: "  CI   pipeline " }), signedIn(owner.id));
    assert.equal(created.status, 201);
    assert.equal(created.headers.get("Cache-Control"), "no-store");
    const createdBody = await created.json();
    assert.ok(isWellFormedApiKey(createdBody.key));
    assert.equal(createdBody.apiKey.name, "CI pipeline");
    assert.equal("keyHash" in createdBody.apiKey || "key_hash" in createdBody.apiKey, false);

    const listed = await handleListApiKeys(signedIn(owner.id));
    assert.equal(listed.status, 200);
    const listedText = await listed.text();
    assert.equal(listedText.includes(createdBody.key), false, "the raw key is never returned again");
    assert.equal(listedText.includes(hashApiKey(createdBody.key)), false, "the hash is never returned");
    const listedBody = JSON.parse(listedText);
    assert.equal(listedBody.keys.length, 1);
    assert.equal(listedBody.keys[0].last4, createdBody.key.slice(-4));
  });

  it("rejects an invalid name with a stable code", async () => {
    for (const body of [{ name: "" }, { name: "   " }, { name: "x".repeat(65) }, {}, null]) {
      const response = await handleCreateApiKey(postJson(body), signedIn(nextOwner().id));
      assert.equal(response.status, 400);
      assert.equal((await response.json()).code, "INVALID_KEY_NAME");
    }
  });

  it("revokes through the handler, repeats safely, and hides other owners' keys", async () => {
    const owner = nextOwner();
    const created = await mustCreate(owner);

    const first = await handleRevokeApiKey(created.apiKey.id, signedIn(owner.id));
    assert.equal(first.status, 200);
    assert.equal((await first.json()).status, "revoked");

    const again = await handleRevokeApiKey(created.apiKey.id, signedIn(owner.id));
    assert.equal(again.status, 200);
    assert.equal((await again.json()).status, "already_revoked");

    const foreign = await handleRevokeApiKey(created.apiKey.id, signedIn(nextOwner().id));
    assert.equal(foreign.status, 404);
    assert.deepEqual(await foreign.json(), { error: "API key not found.", code: "NOT_FOUND" });
  });

  it("answers a database fault with 503 and logs neither the key nor its hash", async () => {
    const owner = nextOwner();
    const created = await mustCreate(owner);
    const hash = hashApiKey(created.rawKey);

    const logged: string[] = [];
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      logged.push(args.map((arg) => (arg instanceof Error ? `${arg.message} ${arg.stack}` : String(arg))).join(" "));
    };
    __setApiKeySqlClientForTests((async () => {
      throw Object.assign(new Error(`connection refused while running with ${hash}`), { name: "NeonDbError" });
    }) as unknown as SqlSeam);

    try {
      const listed = await handleListApiKeys(signedIn(owner.id));
      assert.equal(listed.status, 503);
      assert.equal((await listed.json()).code, "API_KEYS_UNAVAILABLE");

      const createdResponse = await handleCreateApiKey(postJson({ name: "Production" }), signedIn(owner.id));
      assert.equal(createdResponse.status, 503);
    } finally {
      console.error = originalError;
      __setApiKeySqlClientForTests(neonLikeClient(db) as unknown as SqlSeam);
    }

    assert.ok(logged.length > 0);
    for (const line of logged) {
      assert.equal(line.includes(hash), false);
      assert.equal(line.includes(created.rawKey), false);
    }
  });
});

beforeEach(() => {
  // Every test reaches the shared database unless it says otherwise.
  __setApiKeySqlClientForTests(neonLikeClient(db) as unknown as SqlSeam);
});
