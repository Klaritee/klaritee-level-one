import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { pathToFileURL } from "node:url";

import {
  __setApiKeySqlClientForTests,
  authenticateApiKey,
  createApiKey,
  listApiKeys,
  revokeApiKey,
} from "../../lib/apiKeys/apiKeys";
import { LOCAL_USER_ID, isClerkConfigured } from "../../lib/auth/mode";
import { toParameterisedQuery } from "../../lib/database/parameterisedQuery";
import { renderWordAddinManifest, wordAddinId } from "../../lib/wordAddin/manifest";

// The tests compile to CommonJS, which would turn import() into require(). This keeps a real
// dynamic import so the ES module lib/extension/extensionZip.mjs can be loaded.
const importModule = new Function("specifier", "return import(specifier)") as (
  specifier: string,
) => Promise<typeof import("../../lib/extension/extensionZip.mjs")>;

function withEnv(values: Record<string, string | undefined>, run: () => void): void {
  const previous = Object.fromEntries(Object.keys(values).map((key) => [key, process.env[key]]));
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    run();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

describe("sign-in mode", () => {
  it("is local unless both Clerk keys are set", () => {
    withEnv({ NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: undefined, CLERK_SECRET_KEY: undefined }, () => {
      assert.equal(isClerkConfigured(), false);
    });
    withEnv({ NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_placeholder", CLERK_SECRET_KEY: undefined }, () => {
      assert.equal(isClerkConfigured(), false);
    });
    withEnv({ NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: undefined, CLERK_SECRET_KEY: "sk_test_placeholder" }, () => {
      assert.equal(isClerkConfigured(), false);
    });
    withEnv({ NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_placeholder", CLERK_SECRET_KEY: "sk_test_placeholder" }, () => {
      assert.equal(isClerkConfigured(), true);
    });
  });

  it("uses one fixed local user id", () => {
    assert.equal(LOCAL_USER_ID, "local");
  });
});

describe("tagged-template SQL", () => {
  it("sends every interpolated value as a numbered parameter, never inside the statement", () => {
    const hostile = "x'); DROP TABLE focus_api_keys; --";
    const tag = (strings: TemplateStringsArray, ...values: unknown[]) => toParameterisedQuery(strings, values);
    const query = tag`SELECT * FROM focus_api_keys WHERE owner_id = ${hostile} AND scope = ${"focus_contracts"}`;
    assert.equal(query.text, "SELECT * FROM focus_api_keys WHERE owner_id = $1 AND scope = $2");
    assert.deepEqual(query.params, [hostile, "focus_contracts"]);
  });
});

describe("built-in database", () => {
  let dataDirectory: string;
  const saved = { DATABASE_URL: process.env.DATABASE_URL, FOCUS_DATA_DIR: process.env.FOCUS_DATA_DIR };

  before(() => {
    dataDirectory = mkdtempSync(join(tmpdir(), "focus-data-"));
    delete process.env.DATABASE_URL;
    process.env.FOCUS_DATA_DIR = dataDirectory;
    __setApiKeySqlClientForTests(null);
  });

  after(() => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    rmSync(dataDirectory, { recursive: true, force: true });
  });

  it("creates, lists, authenticates and revokes keys with no DATABASE_URL, stored in FOCUS_DATA_DIR", async () => {
    const owner = { type: "user" as const, id: LOCAL_USER_ID };

    const created = await createApiKey(owner, "Local integration");
    assert.equal(created.ok, true);
    if (!created.ok) return;

    const listed = await listApiKeys(owner);
    assert.equal(listed.length, 1);
    assert.equal(listed[0].name, "Local integration");
    assert.equal(listed[0].status, "active");

    const authenticated = await authenticateApiKey(`Bearer ${created.rawKey}`);
    assert.equal(authenticated.ok, true);

    const revoked = await revokeApiKey(owner, listed[0].id);
    assert.equal(revoked.status, "revoked");
    const refused = await authenticateApiKey(`Bearer ${created.rawKey}`);
    assert.equal(refused.ok, false);

    assert.ok(readdirSync(dataDirectory).length > 0, "the database files are written to FOCUS_DATA_DIR");
  });
});

describe("Word add-in manifest", () => {
  const template = readFileSync(join(process.cwd(), "word-addin", "manifest.template.xml"), "utf8");

  it("points every address at the server it was downloaded from", () => {
    const manifest = renderWordAddinManifest(template, "https://review.example.org");
    assert.equal(manifest.includes("__FOCUS_ORIGIN__"), false);
    assert.equal(manifest.includes("__ADDIN_ID__"), false);
    assert.equal(manifest.includes("klaritee.com"), false);
    assert.equal(manifest.split("https://review.example.org").length - 1, 8);
    assert.ok(manifest.includes('<SourceLocation DefaultValue="https://review.example.org/word-addin" />'));
  });

  it("derives a stable GUID per origin and a different one for another origin", () => {
    const first = wordAddinId("https://review.example.org");
    assert.match(first, /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    assert.equal(wordAddinId("https://review.example.org"), first);
    assert.notEqual(wordAddinId("https://localhost:3002"), first);
    assert.ok(renderWordAddinManifest(template, "https://review.example.org").includes(`<Id>${first}</Id>`));
  });

  it("refuses an origin that is not http or https", () => {
    assert.throws(() => renderWordAddinManifest(template, "javascript:alert(1)"));
  });
});

describe("Chrome extension download", () => {
  it("writes the server origin into the extension and is byte-identical for the same origin", async () => {
    const { buildExtensionZip, EXTENSION_FILES } = await importModule(
      pathToFileURL(join(process.cwd(), "lib", "extension", "extensionZip.mjs")).href,
    );
    const extensionDir = join(process.cwd(), "browser-extension");

    const first = await buildExtensionZip({ extensionDir, origin: "https://contracts.example.com/ignored/path" });
    const second = await buildExtensionZip({ extensionDir, origin: "https://contracts.example.com" });
    assert.equal(
      createHash("sha256").update(first).digest("hex"),
      createHash("sha256").update(second).digest("hex"),
    );

    const text = first.toString("latin1");
    assert.ok(text.includes('"https://contracts.example.com/*"'));
    assert.ok(text.includes('const API_URL = "https://contracts.example.com/api/analyze/contract";'));
    assert.equal(text.includes("localhost:3002"), false);
    assert.equal(text.includes("klaritee.com"), false);
    for (const file of EXTENSION_FILES) assert.ok(text.includes(file), file);

    await assert.rejects(buildExtensionZip({ extensionDir, origin: "file:///etc/passwd" }));
  });
});
