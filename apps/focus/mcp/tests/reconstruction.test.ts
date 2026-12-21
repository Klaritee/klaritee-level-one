import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";

import { extractDocumentText } from "../../lib/documentExtraction/extractDocumentText";
import { handleContractAnalysis } from "../../lib/contractAnalysis/handleContractAnalysis";
import { hashCanonical } from "../../src/craneShoree/proof/canonicalHash";
import { CRANE_SHOREE_TERM_REGISTRY } from "../../src/craneShoree/terms/registry";
import { resolveAllowedRoots } from "../security/allowedRoots";
import { createFixtureDirectory, readFixtureText, type FixtureDirectory } from "./helpers/fixtureDocuments";
import {
  connect,
  engineProjection,
  reconstructAnalysis,
  structured,
  type Connection,
  type Reconstruction,
} from "./helpers/mcpHarness";

/**
 * Complete reconstruction (G). Every page of every view is retrieved and reassembled, then
 * compared with the authoritative engine result and the POST /api/analyze/contract response:
 * no missing or duplicated occurrence or term, the exact ledger in engine order, definitions equal
 * to the registry, groups equal to the API groups, counts equal, and occurrencesHash and
 * deterministicOutputHash recomputed from the reassembled ledger.
 *
 * This exhaustive retrieval exists only to prove completeness. Ordinary agent use never does it.
 */

type Projection = ReturnType<typeof engineProjection>;

/** Rebuilds the API's groups from the reassembled term details and occurrence ledger. */
function groupsFrom(reconstruction: Reconstruction): Record<string, unknown>[] {
  const byTerm = new Map<string, Record<string, unknown>[]>();
  for (const occurrence of reconstruction.occurrences) {
    const termId = occurrence.termId as string;
    const bucket = byTerm.get(termId);
    if (bucket) bucket.push(occurrence);
    else byTerm.set(termId, [occurrence]);
  }
  return reconstruction.termDetails.map((detail) => ({
    termId: detail.termId,
    canonicalTerm: detail.canonicalTerm,
    category: detail.category,
    occurrenceCount: detail.occurrenceCount,
    firstStartOffset: detail.firstStartOffset,
    // The ledger is in engine order. Within one term, the API orders by startOffset asc, endOffset
    // desc, occurrenceId asc.
    occurrences: [...(byTerm.get(detail.termId as string) ?? [])].sort(
      (a, b) =>
        (a.startOffset as number) - (b.startOffset as number) ||
        (b.endOffset as number) - (a.endOffset as number) ||
        (a.occurrenceId as string).localeCompare(b.occurrenceId as string),
    ),
    technicalDefinition: detail.technicalDefinition,
    plainDefinition: detail.plainDefinition,
    whyItMatters: detail.whyItMatters,
    inspectNearby: detail.inspectNearby,
  }));
}

function assertReconstructs(reconstruction: Reconstruction, expected: Projection, overview: Record<string, unknown>): void {
  const receipts = overview.receipts as Record<string, string>;

  // Occurrences: the exact ledger, nothing missing, nothing duplicated, engine order.
  assert.deepEqual(reconstruction.occurrences, expected.occurrences);
  const occurrenceIds = reconstruction.occurrences.map((occurrence) => occurrence.occurrenceId);
  assert.equal(new Set(occurrenceIds).size, occurrenceIds.length, "no duplicated occurrence");
  assert.equal(reconstruction.occurrences.length, expected.occurrenceCount);

  // Terms: every term once, in API group order.
  const termIds = reconstruction.termIndex.map((item) => item.termId);
  assert.equal(new Set(termIds).size, termIds.length, "no duplicated term");
  assert.deepEqual(termIds, expected.groups.map((group) => group.termId));
  assert.equal(termIds.length, expected.uniqueTermCount);
  assert.deepEqual(reconstruction.termDetails.map((item) => item.termId), termIds);

  // Definitions: equal to the registry.
  const registry = new Map(CRANE_SHOREE_TERM_REGISTRY.map((entry) => [entry.termId, entry]));
  for (const detail of reconstruction.termDetails) {
    const entry = registry.get(detail.termId as string);
    assert.ok(entry, `registry entry for ${String(detail.termId)}`);
    assert.equal(detail.technicalDefinition, entry.technicalDefinition);
    assert.equal(detail.plainDefinition, entry.plainDefinition);
    assert.equal(detail.whyItMatters, entry.whyItMatters);
    assert.deepEqual(detail.inspectNearby, [...entry.inspectNearby]);
  }

  // Groups: the API's grouped result, field for field.
  assert.deepEqual(groupsFrom(reconstruction), expected.groups);

  // Receipts: recomputed from the reassembled ledger, not copied.
  const occurrencesHash = hashCanonical(reconstruction.occurrences);
  assert.equal(occurrencesHash, expected.occurrencesHash);
  assert.equal(occurrencesHash, receipts.occurrencesHash);
  const deterministicOutputHash = hashCanonical({
    inputHash: receipts.inputHash,
    registryHash: receipts.registryHash,
    occurrencesHash,
    occurrenceCount: reconstruction.occurrences.length,
    uniqueTermCount: new Set(reconstruction.occurrences.map((occurrence) => occurrence.termId)).size,
  });
  assert.equal(deterministicOutputHash, expected.deterministicOutputHash);
  assert.equal(deterministicOutputHash, receipts.deterministicOutputHash);
  assert.equal(receipts.inputHash, expected.inputHash);
  assert.equal(receipts.registryHash, expected.registryHash);

  // Every page carries the same complete-analysis receipts.
  for (const page of reconstruction.pages) assert.deepEqual(page.receipts, receipts);
}

let fixture: string;
let documents: FixtureDirectory;
let connection: Connection;

before(async () => {
  fixture = readFixtureText();
  documents = createFixtureDirectory("focus-mcp-reconstruction-");
  connection = await connect({ allowedRoots: resolveAllowedRoots(JSON.stringify([documents.root])) });
});

after(async () => {
  await connection.close();
  documents.cleanup();
});

describe("complete reconstruction (G)", () => {
  it("reassembles the engine result and the API response for contract text", async () => {
    const overview = structured(await connection.call("focus_analyze_contract_text", { text: fixture }));
    const reconstruction = await reconstructAnalysis(connection, overview.analysisId as string);
    assertReconstructs(reconstruction, engineProjection(fixture), overview);

    const response = await handleContractAnalysis(
      new Request("http://localhost/api/analyze/contract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: fixture }),
      }),
      { getSessionUserId: async () => "local" },
    );
    assert.equal(response.status, 200);
    const api = (await response.json()) as Projection;
    assert.deepEqual(reconstruction.occurrences, api.occurrences);
    assert.deepEqual(groupsFrom(reconstruction), api.groups);
    assert.equal(reconstruction.occurrences.length, api.occurrenceCount);
    assert.equal(reconstruction.termIndex.length, api.uniqueTermCount);
  });

  for (const format of ["txt", "md", "docx", "pdf"] as const) {
    it(`reassembles the engine result for a ${format.toUpperCase()} file`, async () => {
      const path = documents[format];
      const extracted = await extractDocumentText({ extension: format, bytes: new Uint8Array(readFileSync(path)) });
      if (!extracted.ok) assert.fail(extracted.code);
      const overview = structured(await connection.call("focus_analyze_contract_file", { path }));
      const reconstruction = await reconstructAnalysis(connection, overview.analysisId as string);
      assertReconstructs(reconstruction, engineProjection(extracted.text), overview);
      await connection.call("focus_release_analysis", { analysisId: overview.analysisId });
    });
  }

  it("reassembles identically on a second traversal", async () => {
    const overview = structured(await connection.call("focus_analyze_contract_text", { text: fixture }));
    const first = await reconstructAnalysis(connection, overview.analysisId as string);
    const second = await reconstructAnalysis(connection, overview.analysisId as string);
    assert.equal(JSON.stringify(second), JSON.stringify(first));
  });
});
