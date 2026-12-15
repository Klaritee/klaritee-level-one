import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";

import {
  __setApiKeySqlClientForTests,
  createApiKey,
  generateApiKey,
  listApiKeys,
  revokeApiKey,
  type ApiKeyOwner,
} from "../../lib/apiKeys/apiKeys";
import {
  handleContractAnalysis,
  handleContractAnalysisPreflight,
  type ContractAnalysisDependencies,
} from "../../lib/contractAnalysis/handleContractAnalysis";
import { runCraneShoreeTermAnalysis } from "../../src/craneShoree/engine/runCraneShoreeTermAnalysis";
import { buildTermGroups } from "../../src/craneShoree/presentation/buildTermHighlights";

/**
 * POST /api/analyze/contract under both ways of identifying the caller.
 *
 * Production code throughout: identity resolution, API-key authentication against real PostgreSQL
 * via PGlite with the real migration, and the contract engine. The only stand-in is the session
 * lookup, which records whether it was consulted.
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

const MIGRATIONS = ["008_focus_api_keys.sql"];

const CONTRACT = readFileSync(join(process.cwd(), "tests", "fixtures", "contracts", "saas-msa.txt"), "utf8");

function account(options: { sessionUserId: string | null }) {
  const calls = { session: 0 };
  const dependencies: ContractAnalysisDependencies = {
    getSessionUserId: async () => {
      calls.session += 1;
      return options.sessionUserId;
    },
  };
  return { dependencies, calls };
}

function analyzeRequest(options: { text?: string; authorization?: string }) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (options.authorization) headers.Authorization = options.authorization;
  return new Request("http://localhost/api/analyze/contract", {
    method: "POST",
    headers,
    body: JSON.stringify({ text: options.text ?? CONTRACT }),
  });
}

let ownerCounter = 0;
function nextOwner(): ApiKeyOwner {
  ownerCounter += 1;
  return { type: "user", id: `user_contract_${ownerCounter}` };
}

async function keyFor(owner: ApiKeyOwner): Promise<{ rawKey: string; id: string }> {
  const created = await createApiKey(owner, "Integration");
  if (!created.ok) throw new Error("expected key creation to succeed");
  return { rawKey: created.rawKey, id: created.apiKey.id };
}

before(async () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require("@electric-sql/pglite");
  db = await PGlite.create();
  for (const file of MIGRATIONS) {
    await db.exec(readFileSync(join(process.cwd(), "migrations", file), "utf8"));
  }
});

beforeEach(() => {
  const client = neonLikeClient(db);
  __setApiKeySqlClientForTests(client as unknown as Parameters<typeof __setApiKeySqlClientForTests>[0]);
});

after(async () => {
  __setApiKeySqlClientForTests(null);
  await db.close();
});

describe("session access", () => {
  it("analyzes for a signed-in user exactly as the engine does", async () => {
    const user = nextOwner().id;
    const { dependencies } = account({ sessionUserId: user });

    const response = await handleContractAnalysis(analyzeRequest({}), dependencies);
    assert.equal(response.status, 200);

    const engine = runCraneShoreeTermAnalysis(CONTRACT);
    const expected = JSON.parse(JSON.stringify({ ...engine, groups: buildTermGroups(engine.occurrences) }));
    assert.deepEqual(await response.json(), expected);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*");
  });

  it("returns byte-identical output for the same contract on repeated runs", async () => {
    const { dependencies } = account({ sessionUserId: nextOwner().id });
    const first = await (await handleContractAnalysis(analyzeRequest({}), dependencies)).text();
    const second = await (await handleContractAnalysis(analyzeRequest({}), dependencies)).text();
    assert.equal(second, first);
  });

  it("refuses a request with neither a session nor a key", async () => {
    const { dependencies } = account({ sessionUserId: null });
    const response = await handleContractAnalysis(analyzeRequest({}), dependencies);
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: "Sign in required", code: "UNAUTHORIZED" });
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*");
  });

  it("leaves a non-Focus bearer token, such as a Clerk session token, to the session path", async () => {
    const user = nextOwner().id;
    const { dependencies } = account({ sessionUserId: user });
    const response = await handleContractAnalysis(
      analyzeRequest({ authorization: "Bearer eyJhbGciOiJSUzI1NiJ9.e30.signature" }),
      dependencies,
    );
    assert.equal(response.status, 200);
  });

  it("requires contract text", async () => {
    const empty = await handleContractAnalysis(
      analyzeRequest({ text: "   " }),
      account({ sessionUserId: nextOwner().id }).dependencies,
    );
    assert.equal(empty.status, 400);
    assert.deepEqual(await empty.json(), { error: "Contract text is required." });
  });

  it("answers the CORS preflight", () => {
    const response = handleContractAnalysisPreflight();
    assert.equal(response.status, 204);
    assert.equal(response.headers.get("Access-Control-Allow-Headers"), "Content-Type, Authorization, Idempotency-Key");
    assert.equal(response.headers.get("Access-Control-Allow-Methods"), "POST, OPTIONS");
  });
});

describe("API key access", () => {
  it("analyzes for the key's owner, with no session", async () => {
    const owner = nextOwner();
    const key = await keyFor(owner);
    const { dependencies, calls } = account({ sessionUserId: null });

    const response = await handleContractAnalysis(
      analyzeRequest({ authorization: `Bearer ${key.rawKey}` }),
      dependencies,
    );
    assert.equal(response.status, 200);
    assert.equal(calls.session, 0, "a key request never consults the session");

    const [listed] = await listApiKeys(owner);
    assert.ok(listed.lastUsedAt, "use is recorded on the key");
  });

  it("returns the same analysis through a key as through the session", async () => {
    const owner = nextOwner();
    const key = await keyFor(owner);

    const viaSession = await handleContractAnalysis(
      analyzeRequest({}),
      account({ sessionUserId: owner.id }).dependencies,
    );
    const viaKey = await handleContractAnalysis(
      analyzeRequest({ authorization: `Bearer ${key.rawKey}` }),
      account({ sessionUserId: null }).dependencies,
    );

    assert.equal(viaSession.status, 200);
    assert.equal(viaKey.status, 200);
    assert.equal(await viaKey.text(), await viaSession.text());
  });

  it("refuses a bad key and never falls back to the session", async () => {
    const signedIn = nextOwner().id;
    const cases: { authorization: string; code: string; status: number }[] = [
      { authorization: "Bearer kf_contracts_tooShort", code: "API_KEY_MALFORMED", status: 401 },
      { authorization: `Bearer ${generateApiKey()}`, code: "API_KEY_INVALID", status: 401 },
    ];

    for (const testCase of cases) {
      const { dependencies, calls } = account({ sessionUserId: signedIn });
      const response = await handleContractAnalysis(analyzeRequest({ authorization: testCase.authorization }), dependencies);
      assert.equal(response.status, testCase.status);
      assert.equal((await response.json()).code, testCase.code);
      assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*");
      assert.equal(calls.session, 0, "a refused key never falls back to the session");
    }
  });

  it("stops working immediately after revocation", async () => {
    const owner = nextOwner();
    const key = await keyFor(owner);
    const { dependencies } = account({ sessionUserId: null });

    const before = await handleContractAnalysis(analyzeRequest({ authorization: `Bearer ${key.rawKey}` }), dependencies);
    assert.equal(before.status, 200);

    await revokeApiKey(owner, key.id);

    const afterRevoke = await handleContractAnalysis(analyzeRequest({ authorization: `Bearer ${key.rawKey}` }), dependencies);
    assert.equal(afterRevoke.status, 401);
    assert.deepEqual(await afterRevoke.json(), { error: "The API key has been revoked.", code: "API_KEY_REVOKED" });
  });

  it("logs no contract text and no key on an authentication fault", async () => {
    const owner = nextOwner();
    const key = await keyFor(owner);
    const logged: string[] = [];
    const originalError = console.error;
    console.error = (...args: unknown[]) => {
      logged.push(args.map(String).join(" "));
    };
    __setApiKeySqlClientForTests((async () => {
      throw new Error("database unreachable");
    }) as unknown as Parameters<typeof __setApiKeySqlClientForTests>[0]);

    try {
      const response = await handleContractAnalysis(
        analyzeRequest({ authorization: `Bearer ${key.rawKey}` }),
        account({ sessionUserId: null }).dependencies,
      );
      assert.equal(response.status, 503);
      assert.equal((await response.json()).code, "API_KEYS_UNAVAILABLE");
    } finally {
      console.error = originalError;
    }

    assert.ok(logged.length > 0);
    for (const line of logged) {
      assert.equal(line.includes(key.rawKey), false);
      assert.equal(line.includes(CONTRACT.slice(0, 40)), false);
    }
  });
});
