import assert from "node:assert/strict";
import { copyFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";

import {
  ANALYSIS_IDLE_EXPIRY_MS,
  AnalysisStore,
  MAX_STORED_ANALYSES,
} from "../analysis/analysisStore";
import { buildStoredAnalysis, type StoredAnalysis } from "../analysis/projectAnalysis";
import { resolveAllowedRoots } from "../security/allowedRoots";
import { createFixtureDirectory, readFixtureText, type FixtureDirectory } from "./helpers/fixtureDocuments";
import { analyzeText, collectKeys, connect, errorOf, queryPage, structured } from "./helpers/mcpHarness";

/**
 * Analysis state lifecycle (E): creation, release, repeated release, idle expiry and eviction under
 * a controlled clock, connection close, and what the stored state does and does not contain.
 */

let fixture: string;
const variants: string[] = [];

before(() => {
  fixture = readFixtureText();
  // Five distinct contracts: each variant changes the text, so each has its own analysisId.
  for (let i = 0; i < MAX_STORED_ANALYSES + 1; i += 1) variants.push(`${fixture}\n\nSchedule ${i}.`);
});

class ManualClock {
  time = 1_000_000;
  now = (): number => this.time;
  advance(ms: number): void {
    this.time += ms;
  }
}

describe("AnalysisStore", () => {
  let analyses: StoredAnalysis[];

  before(() => {
    analyses = variants.map((text) => buildStoredAnalysis(text));
    assert.equal(new Set(analyses.map((analysis) => analysis.analysisId)).size, variants.length);
  });

  it("returns a stored analysis and refreshes, never duplicates, the same analysisId", () => {
    const store = new AnalysisStore({ now: new ManualClock().now });
    store.put(analyses[0]);
    store.put(analyses[0]);
    assert.equal(store.size, 1);
    assert.equal(store.get(analyses[0].analysisId), analyses[0]);
    store.close();
  });

  it(`keeps at most ${MAX_STORED_ANALYSES} analyses and evicts the least recently used`, () => {
    const store = new AnalysisStore({ now: new ManualClock().now });
    for (const analysis of analyses.slice(0, MAX_STORED_ANALYSES)) store.put(analysis);
    store.get(analyses[0].analysisId); // analyses[1] is now the least recently used
    store.put(analyses[MAX_STORED_ANALYSES]);
    assert.equal(store.size, MAX_STORED_ANALYSES);
    assert.equal(store.get(analyses[1].analysisId), undefined, "least recently used was evicted");
    assert.ok(store.get(analyses[0].analysisId));
    assert.ok(store.get(analyses[MAX_STORED_ANALYSES].analysisId));
    store.close();
  });

  it("expires an analysis idle for 30 minutes and keeps one used within that time", () => {
    const clock = new ManualClock();
    const store = new AnalysisStore({ now: clock.now });
    store.put(analyses[0]);
    store.put(analyses[1]);
    clock.advance(ANALYSIS_IDLE_EXPIRY_MS - 1);
    assert.ok(store.get(analyses[1].analysisId), "used one millisecond before expiry");
    clock.advance(1);
    assert.equal(store.get(analyses[0].analysisId), undefined, "idle for exactly 30 minutes");
    assert.ok(store.get(analyses[1].analysisId));
    clock.advance(ANALYSIS_IDLE_EXPIRY_MS);
    assert.equal(store.size, 0);
    store.close();
  });

  it("removes expired entries in the background sweep, without a query", async () => {
    const clock = new ManualClock();
    const store = new AnalysisStore({ now: clock.now, sweepIntervalMs: 5 });
    store.put(analyses[0]);
    clock.advance(ANALYSIS_IDLE_EXPIRY_MS);
    await new Promise((resolve) => setTimeout(resolve, 30));
    assert.deepEqual(store.ids(), []);
    store.close();
  });

  it("release is safe to repeat, and close empties the store and refuses later entries", () => {
    const store = new AnalysisStore({ now: new ManualClock().now });
    store.put(analyses[0]);
    store.release(analyses[0].analysisId);
    store.release(analyses[0].analysisId);
    store.release("fa1_unknown");
    assert.equal(store.size, 0);
    store.put(analyses[1]);
    store.close();
    assert.equal(store.size, 0);
    assert.equal(store.put(analyses[2]), false);
    assert.equal(store.size, 0);
  });

  it("stores no sourceText, groups, path or filename", () => {
    const analysis = analyses[0];
    const keys = collectKeys({ ...analysis, termPosition: [...analysis.termPosition.entries()] });
    for (const key of ["sourceText", "groups", "path", "filename", "document", "text"]) {
      assert.equal(keys.has(key), false, `stored state contains "${key}"`);
    }
    const serialized = JSON.stringify({ ...analysis, termPosition: [...analysis.termPosition.entries()] });
    assert.equal(serialized.includes(fixture.slice(0, 120)), false, "no run of the source text is stored");
    assert.ok(Object.isFrozen(analysis) && Object.isFrozen(analysis.occurrences) && Object.isFrozen(analysis.termIndex));
  });
});

describe("analysis lifecycle through MCP", () => {
  it("can be queried after creation and not after release", async () => {
    const connection = await connect();
    try {
      const analysisId = (await analyzeText(connection, fixture)).analysisId as string;
      assert.equal((await queryPage(connection, { analysisId, view: "term_index" })).analysisId, analysisId);
      structured(await connection.call("focus_release_analysis", { analysisId }));
      structured(await connection.call("focus_release_analysis", { analysisId }));
      assert.equal(connection.store.size, 0);
      const error = errorOf(await connection.call("focus_query_analysis", { analysisId, view: "term_index" }));
      assert.equal(error.code, "ANALYSIS_NOT_AVAILABLE");
    } finally {
      await connection.close();
    }
  });

  it("returns the same ANALYSIS_NOT_AVAILABLE for unknown, released, expired and evicted analyses", async () => {
    const clock = new ManualClock();
    const connection = await connect({}, { now: clock.now });
    try {
      const ids: string[] = [];
      for (const text of variants) ids.push((await analyzeText(connection, text)).analysisId as string);
      const evicted = ids[0];
      const released = ids[1];
      await connection.call("focus_release_analysis", { analysisId: released });
      const errors = [];
      for (const analysisId of [evicted, released, `fa1_${"0".repeat(64)}`]) {
        errors.push(errorOf(await connection.call("focus_query_analysis", { analysisId, view: "term_index" })));
      }
      clock.advance(ANALYSIS_IDLE_EXPIRY_MS);
      errors.push(errorOf(await connection.call("focus_query_analysis", { analysisId: ids[4], view: "term_index" })));
      assert.equal(new Set(errors.map((error) => JSON.stringify(error))).size, 1);
      assert.equal(errors[0].code, "ANALYSIS_NOT_AVAILABLE");
      assert.equal(connection.store.size, 0);
      // Recovery: the same text analyzed again gives the same analysisId.
      assert.equal((await analyzeText(connection, variants[4])).analysisId, ids[4]);
    } finally {
      await connection.close();
    }
  });

  it("keeps connections apart: one connection cannot query another connection's analysis", async () => {
    const first = await connect();
    const second = await connect();
    try {
      const analysisId = (await analyzeText(first, fixture)).analysisId as string;
      const error = errorOf(await second.call("focus_query_analysis", { analysisId, view: "term_index" }));
      assert.equal(error.code, "ANALYSIS_NOT_AVAILABLE");
    } finally {
      await first.close();
      await second.close();
    }
  });

  it("clears the store when the connection closes", async () => {
    const connection = await connect();
    await analyzeText(connection, fixture);
    await analyzeText(connection, variants[0]);
    assert.equal(connection.store.size, 2);
    await connection.close();
    assert.equal(connection.store.size, 0);
  });

  describe("file analysis", () => {
    let documents: FixtureDirectory;

    before(() => {
      documents = createFixtureDirectory("focus-mcp-store-");
    });

    after(() => documents.cleanup());

    it("stores no path or filename", async () => {
      const connection = await connect({ allowedRoots: resolveAllowedRoots(JSON.stringify([documents.root])) });
      try {
        const marker = "focus-store-marker-93e1";
        for (const source of [documents.txt, documents.docx, documents.pdf]) {
          const path = join(documents.root, `${marker}${source.slice(source.lastIndexOf("."))}`);
          copyFileSync(source, path);
          structured(await connection.call("focus_analyze_contract_file", { path }));
        }
        assert.equal(connection.store.size, 3);
        for (const analysisId of connection.store.ids()) {
          const analysis = connection.store.get(analysisId);
          assert.ok(analysis);
          const serialized = JSON.stringify({ ...analysis, termPosition: [...analysis.termPosition.entries()] });
          assert.equal(serialized.includes(documents.root), false);
          assert.equal(serialized.includes(marker), false);
          assert.equal(collectKeys(analysis).has("sourceText"), false);
        }
      } finally {
        await connection.close();
      }
    });
  });
});
