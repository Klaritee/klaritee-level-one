import assert from "node:assert/strict";
import { copyFileSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";

import type { CallToolResult } from "@modelcontextprotocol/server";

import { EXTRACTION_MESSAGES, extractDocumentText } from "../../lib/documentExtraction/extractDocumentText";
import { handleContractAnalysis } from "../../lib/contractAnalysis/handleContractAnalysis";
import { formatServerFault } from "../../lib/serverLog";
import { runCraneShoreeTermAnalysis } from "../../src/craneShoree/engine/runCraneShoreeTermAnalysis";
import { CONTRACT_TERM_CATEGORY_METADATA } from "../../src/craneShoree/terms/categories";
import { hashTermRegistry } from "../../src/craneShoree/terms/hashRegistry";
import {
  CRANE_SHOREE_REGISTRY_ID,
  CRANE_SHOREE_REGISTRY_VERSION,
  CRANE_SHOREE_TERM_REGISTRY,
} from "../../src/craneShoree/terms/registry";
import { ANALYSIS_IDLE_EXPIRY_MS, MAX_STORED_ANALYSES } from "../analysis/analysisStore";
import { FOCUS_MCP_SERVER_NAME, FOCUS_MCP_SERVER_VERSION, FOCUS_MCP_TOOL_NAMES } from "../analysis/capabilities";
import { buildOverview, buildStoredAnalysis } from "../analysis/projectAnalysis";
import { FOCUS_TOOL_ANNOTATIONS } from "../createFocusMcpServer";
import {
  MAX_TEXT_INPUT_BYTES,
  PAGE_HARD_BYTES,
  PAGE_TARGET_BYTES,
  RESPONSE_HARD_BYTES,
  SCHEMA_VERSION,
  TERM_INDEX_PREVIEW_ITEMS,
} from "../schemas";
import { resolveAllowedRoots } from "../security/allowedRoots";
import {
  TOOL_ERROR_MESSAGES,
  parseToolErrorText,
  toolErrorResult,
  type FocusToolErrorCode,
} from "../toolErrors";
import { createFixtureDirectory, readFixtureText, type FixtureDirectory } from "./helpers/fixtureDocuments";
import {
  JUDGMENT_KEYS,
  collectKeys,
  connect,
  engineProjection,
  errorOf,
  structured,
  textOf,
  type Connection,
} from "./helpers/mcpHarness";

/**
 * Tool contracts through a real MCP client and server connected in memory: the six-tool list,
 * the bounded analysis overview (test group A), file analysis, receipt verification, release and
 * capabilities. Pagination, targeted retrieval and proof are in query.test.ts. Lifecycle is in
 * store.test.ts. Reconstruction is in reconstruction.test.ts.
 */

const HASHES = ["inputHash", "registryHash", "occurrencesHash", "deterministicOutputHash"] as const;
const OVERVIEW_KEYS = [
  "analysisId",
  "availableViews",
  "counts",
  "nextStep",
  "receipts",
  "registry",
  "schemaVersion",
  "termIndexPreview",
];

// The compiled tests are CommonJS. loadModule returns the same module instance the server code uses.
const loadModule = createRequire(__filename);

let fixture: string;
let connection: Connection;

before(async () => {
  fixture = readFixtureText();
  connection = await connect();
});

after(async () => {
  await connection.close();
});

function receiptOf(text: string): Record<(typeof HASHES)[number], string> {
  const engine = runCraneShoreeTermAnalysis(text);
  return Object.fromEntries(HASHES.map((field) => [field, engine[field]])) as Record<(typeof HASHES)[number], string>;
}

describe("tool list", () => {
  it("lists exactly the six Focus tools with read-only, closed-world annotations", async () => {
    const { tools } = await connection.client.listTools();
    assert.deepEqual(tools.map((tool) => tool.name).sort(), [...FOCUS_MCP_TOOL_NAMES].sort());
    assert.equal(tools.length, 6);
    for (const tool of tools) {
      const annotations = tool.annotations as Record<string, unknown>;
      for (const [hint, value] of Object.entries(FOCUS_TOOL_ANNOTATIONS)) {
        assert.equal(annotations[hint], value, `${tool.name} ${hint}`);
      }
      assert.ok(tool.outputSchema, `${tool.name} declares an output schema`);
    }
  });

  it("tells the agent the intended sequence in the tool descriptions", async () => {
    const { tools } = await connection.client.listTools();
    const description = new Map(tools.map((tool) => [tool.name, tool.description ?? ""]));
    for (const name of ["focus_analyze_contract_text", "focus_analyze_contract_file"]) {
      const text = description.get(name) ?? "";
      assert.ok(text.includes("Call this first to obtain deterministic structural evidence before reasoning or acting."));
      assert.ok(text.includes("This returns a bounded summary"));
      assert.ok(text.includes("Use focus_query_analysis to retrieve only the terms and occurrences relevant to the task."));
    }
    const query = description.get("focus_query_analysis") ?? "";
    assert.ok(query.includes("Retrieve exact evidence from an existing deterministic analysis."));
    assert.ok(query.includes("Prefer filters and specific term IDs."));
    assert.ok(query.includes("Do not enumerate all pages unless the user requests exhaustive review."));
    assert.ok(
      (description.get("focus_release_analysis") ?? "").includes(
        "Release transient local analysis state when the task is complete.",
      ),
    );
    for (const text of description.values()) {
      assert.equal(/acceptable|decides whether/i.test(text), false, "no tool claims Focus decides acceptability");
    }
  });
});

describe("focus_analyze_contract_text: bounded overview (A)", () => {
  let result: CallToolResult;
  let overview: Record<string, unknown>;

  before(async () => {
    result = await connection.call("focus_analyze_contract_text", { text: fixture });
    overview = structured(result);
  });

  it("returns only the overview fields, with the engine's receipts and counts", () => {
    assert.deepEqual(Object.keys(overview).sort(), OVERVIEW_KEYS);
    const engine = runCraneShoreeTermAnalysis(fixture);
    assert.equal(overview.schemaVersion, SCHEMA_VERSION);
    assert.equal(overview.analysisId, `fa1_${engine.deterministicOutputHash}`);
    assert.deepEqual(overview.registry, {
      registryName: CRANE_SHOREE_REGISTRY_ID,
      registryVersion: CRANE_SHOREE_REGISTRY_VERSION,
    });
    assert.deepEqual(overview.receipts, receiptOf(fixture));
    const counts = overview.counts as Record<string, unknown>;
    assert.equal(counts.occurrenceCount, engine.occurrenceCount);
    assert.equal(counts.uniqueTermCount, engine.uniqueTermCount);
    assert.deepEqual(overview.availableViews, ["term_index", "term_details", "occurrences"]);
    assert.equal((overview.nextStep as Record<string, unknown>).tool, "focus_query_analysis");
  });

  it("matches POST /api/analyze/contract receipts and counts", async () => {
    const response = await handleContractAnalysis(
      new Request("http://localhost/api/analyze/contract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: fixture }),
      }),
      { getSessionUserId: async () => "local" },
    );
    assert.equal(response.status, 200);
    const api = (await response.json()) as Record<string, unknown>;
    for (const field of HASHES) assert.equal((overview.receipts as Record<string, unknown>)[field], api[field]);
    const counts = overview.counts as Record<string, unknown>;
    assert.equal(counts.occurrenceCount, api.occurrenceCount);
    assert.equal(counts.uniqueTermCount, api.uniqueTermCount);
  });

  it("derives category counts from the API groups, in registry category order", () => {
    const groups = engineProjection(fixture).groups;
    const expected = CONTRACT_TERM_CATEGORY_METADATA.flatMap((category) => {
      const inCategory = groups.filter((group) => group.category === category.id);
      if (inCategory.length === 0) return [];
      return [
        {
          category: category.id,
          termCount: inCategory.length,
          occurrenceCount: inCategory.reduce((total, group) => total + (group.occurrenceCount as number), 0),
        },
      ];
    });
    assert.deepEqual((overview.counts as Record<string, unknown>).categoryCounts, expected);
  });

  it("previews the first 20 terms in API group order and says more exist", () => {
    const groups = engineProjection(fixture).groups;
    const preview = overview.termIndexPreview as { items: Record<string, unknown>[]; totalTerms: number; hasMore: boolean };
    assert.equal(preview.items.length, TERM_INDEX_PREVIEW_ITEMS);
    assert.equal(preview.totalTerms, groups.length);
    assert.equal(preview.hasMore, true);
    assert.deepEqual(
      preview.items,
      groups.slice(0, TERM_INDEX_PREVIEW_ITEMS).map((group) => ({
        termId: group.termId,
        canonicalTerm: group.canonicalTerm,
        category: group.category,
        occurrenceCount: group.occurrenceCount,
        firstStartOffset: group.firstStartOffset,
      })),
    );
  });

  it("builds its term index from the ledger without building term groups, in the API group order", () => {
    // Replace buildTermGroups with a function that fails. buildStoredAnalysis must not call it.
    const highlights = loadModule("../../src/craneShoree/presentation/buildTermHighlights") as {
      buildTermGroups: (...args: unknown[]) => unknown;
    };
    const original = highlights.buildTermGroups;
    let stored: ReturnType<typeof buildStoredAnalysis>;
    highlights.buildTermGroups = () => {
      throw new Error("buildTermGroups must not be called by the MCP analysis path");
    };
    try {
      stored = buildStoredAnalysis(fixture);
    } finally {
      highlights.buildTermGroups = original;
    }
    const groups = engineProjection(fixture).groups;
    assert.deepEqual(
      stored.termIndex.map((item) => ({ ...item })),
      groups.map((group) => ({
        termId: group.termId,
        canonicalTerm: group.canonicalTerm,
        category: group.category,
        occurrenceCount: group.occurrenceCount,
        firstStartOffset: group.firstStartOffset,
      })),
    );
  });

  it("contains no sourceText, ledger, definitions, groups, file information or judgment field", () => {
    const keys = collectKeys(overview);
    for (const key of [
      "sourceText",
      "occurrences",
      "groups",
      "technicalDefinition",
      "plainDefinition",
      "whyItMatters",
      "inspectNearby",
      "matchedText",
      "document",
      "path",
      "filename",
      ...JUDGMENT_KEYS,
    ]) {
      assert.equal(keys.has(key), false, `overview contains "${key}"`);
    }
    assert.equal(JSON.stringify(result).includes(fixture.slice(0, 120)), false, "no source text in the response");
  });

  it("stays below the page target and far below the complete-response ceiling", () => {
    const resultBytes = Buffer.byteLength(JSON.stringify(result), "utf8");
    assert.ok(resultBytes < RESPONSE_HARD_BYTES, `overview result ${resultBytes} bytes`);
    assert.ok(Buffer.byteLength(JSON.stringify(overview), "utf8") < PAGE_HARD_BYTES);
    assert.ok(Buffer.byteLength(textOf(result), "utf8") < PAGE_TARGET_BYTES);
  });

  it("renders a concise text block that names the analysis and the next call, without duplicating the JSON", () => {
    const text = textOf(result);
    assert.ok(text.includes(overview.analysisId as string));
    assert.ok(text.includes("focus_query_analysis"));
    assert.ok(text.includes((overview.receipts as Record<string, string>).deterministicOutputHash));
    assert.equal(text.includes(JSON.stringify(overview)), false);
    assert.equal(text.trimStart().startsWith("{"), false);
  });

  it("is byte-identical on repeated calls and over 100 in-process runs", async () => {
    const serialized = new Set<string>();
    for (let i = 0; i < 3; i += 1) {
      serialized.add(JSON.stringify(await connection.call("focus_analyze_contract_text", { text: fixture })));
    }
    assert.equal(serialized.size, 1);
    const inProcess = new Set<string>();
    for (let i = 0; i < 100; i += 1) inProcess.add(JSON.stringify(buildOverview(buildStoredAnalysis(fixture))));
    assert.equal(inProcess.size, 1);
  });

  it("refuses blank text with TEXT_REQUIRED", async () => {
    for (const text of ["", "   ", "\n\t \r\n"]) {
      const error = errorOf(await connection.call("focus_analyze_contract_text", { text }));
      assert.deepEqual(error, { code: "TEXT_REQUIRED", message: TOOL_ERROR_MESSAGES.TEXT_REQUIRED });
    }
  });

  it("measures the 8 MiB limit in UTF-8 bytes: accepts exactly the limit and refuses one byte more", async () => {
    const atLimit = "é".repeat(MAX_TEXT_INPUT_BYTES / 2);
    assert.equal(Buffer.byteLength(atLimit, "utf8"), MAX_TEXT_INPUT_BYTES);
    assert.notEqual((await connection.call("focus_analyze_contract_text", { text: atLimit })).isError, true);
    const refused = errorOf(await connection.call("focus_analyze_contract_text", { text: `${atLimit}a` }));
    assert.deepEqual(refused, { code: "INPUT_TOO_LARGE", message: TOOL_ERROR_MESSAGES.INPUT_TOO_LARGE });
  });

  it("rejects malformed arguments at the schema boundary without running the engine", async () => {
    for (const args of [{}, { text: 42 }, { text: null }, { text: "x", extra: true }, { body: "x" }]) {
      const outcome = await connection.client
        .callTool({ name: "focus_analyze_contract_text", arguments: args as Record<string, unknown> })
        .catch((error: unknown) => ({ thrown: error }));
      assert.ok("thrown" in outcome || (outcome as CallToolResult).isError === true, JSON.stringify(args));
    }
    assert.deepEqual(connection.faults, []);
  });

  it("does not echo the submitted text in a refusal", async () => {
    const sentinel = "CONFIDENTIAL-SENTINEL-41c9";
    const refused = await connection.call("focus_analyze_contract_text", {
      text: `${"é".repeat(MAX_TEXT_INPUT_BYTES / 2)}${sentinel}`,
    });
    assert.equal(JSON.stringify(refused).includes(sentinel), false);
  });
});

describe("focus_analyze_contract_file", () => {
  let documents: FixtureDirectory;
  let files: Connection;

  before(async () => {
    documents = createFixtureDirectory("focus-mcp-tools-");
    files = await connect({ allowedRoots: resolveAllowedRoots(JSON.stringify([documents.root])) });
  });

  after(async () => {
    await files.close();
    documents.cleanup();
  });

  it("returns exactly the text tool's overview for TXT and MD", async () => {
    const text = await files.call("focus_analyze_contract_text", { text: fixture });
    for (const path of [documents.txt, documents.md]) {
      const file = await files.call("focus_analyze_contract_file", { path });
      assert.deepEqual(structured(file), structured(text));
      assert.equal(textOf(file), textOf(text));
    }
  });

  it("analyzes DOCX and PDF as the engine analyzes the shared module's extracted text", async () => {
    for (const [path, format] of [
      [documents.docx, "docx"],
      [documents.pdf, "pdf"],
    ] as const) {
      const extracted = await extractDocumentText({ extension: format, bytes: new Uint8Array(readFileSync(path)) });
      if (!extracted.ok) assert.fail(extracted.code);
      const output = structured(await files.call("focus_analyze_contract_file", { path }));
      assert.deepEqual(output, buildOverview(buildStoredAnalysis(extracted.text)));
      assert.deepEqual(output.receipts, receiptOf(extracted.text));
      assert.ok((output.counts as unknown as Record<string, number>).occurrenceCount > 0);
    }
  });

  it("has the same output keys as the text tool: no file information", async () => {
    const output = structured(await files.call("focus_analyze_contract_file", { path: documents.pdf }));
    assert.deepEqual(Object.keys(output).sort(), OVERVIEW_KEYS);
    for (const key of ["document", "format", "byteLength", "pageCount", "extractedCharCount", "path", "filename"]) {
      assert.equal(collectKeys(output).has(key), false, `file overview contains "${key}"`);
    }
  });

  it("never returns the path, the filename or the text", async () => {
    const marker = "focus-filename-marker-6d0b";
    for (const source of [documents.txt, documents.docx, documents.pdf]) {
      const path = join(documents.root, `${marker}${source.slice(source.lastIndexOf("."))}`);
      copyFileSync(source, path);
      const result = await files.call("focus_analyze_contract_file", { path });
      const serialized = JSON.stringify(result);
      assert.notEqual(result.isError, true);
      assert.equal(serialized.includes(documents.root), false);
      assert.equal(serialized.includes(marker), false);
      assert.equal(serialized.includes(fixture.slice(0, 120)), false);
    }
  });

  it("refuses every file call when roots are not configured", async () => {
    const error = errorOf(await connection.call("focus_analyze_contract_file", { path: documents.txt }));
    assert.deepEqual(error, {
      code: "ALLOWED_ROOTS_NOT_CONFIGURED",
      message: TOOL_ERROR_MESSAGES.ALLOWED_ROOTS_NOT_CONFIGURED,
    });
  });
});

describe("focus_verify_receipt", () => {
  let documents: FixtureDirectory;
  let files: Connection;

  before(async () => {
    documents = createFixtureDirectory("focus-mcp-verify-");
    files = await connect({ allowedRoots: resolveAllowedRoots(JSON.stringify([documents.root])) });
  });

  after(async () => {
    await files.close();
    documents.cleanup();
  });

  const verifyText = (text: string, expected: Record<string, string>) =>
    connection.call("focus_verify_receipt", { source: { kind: "text", text }, expected });

  it("verifies a receipt returned by focus_analyze_contract_text, with expected and recomputed values", async () => {
    const overview = structured(await connection.call("focus_analyze_contract_text", { text: fixture }));
    const expected = overview.receipts as Record<string, string>;
    const result = await verifyText(fixture, expected);
    const output = structured(result);
    assert.equal(output.verified, true);
    assert.deepEqual(
      output.checks,
      HASHES.map((field) => ({ field, expected: expected[field], actual: expected[field], match: true })),
    );
    assert.deepEqual(output.registry, {
      registryName: CRANE_SHOREE_REGISTRY_ID,
      registryVersion: CRANE_SHOREE_REGISTRY_VERSION,
    });
    assert.ok(textOf(result).startsWith("Receipt verification: VERIFIED."));
    assert.equal(JSON.stringify(result).includes(fixture.slice(0, 120)), false);
  });

  it("fails exactly the check whose expected hash was altered", async () => {
    const genuine = receiptOf(fixture);
    for (const altered of HASHES) {
      const output = structured(await verifyText(fixture, { ...genuine, [altered]: "0".repeat(64) }));
      assert.equal(output.verified, false);
      for (const check of output.checks as { field: string; match: boolean; actual: string }[]) {
        assert.equal(check.match, check.field !== altered, `${altered}: check ${check.field}`);
        assert.equal(check.actual, genuine[check.field as (typeof HASHES)[number]]);
      }
    }
  });

  it("recomputes from the source instead of trusting stored state (F)", async () => {
    // The stored analysis for the fixture holds the genuine receipts. A different source must fail
    // even though its expected hashes equal those stored receipts.
    const overview = structured(await connection.call("focus_analyze_contract_text", { text: fixture }));
    const stored = overview.receipts as Record<string, string>;
    const edited = fixture.replace("indemnif", "xndemnif");
    assert.notEqual(edited, fixture);
    const output = structured(await verifyText(edited, stored));
    assert.equal(output.verified, false);
    const byField = new Map((output.checks as { field: string; match: boolean }[]).map((check) => [check.field, check.match]));
    assert.equal(byField.get("inputHash"), false);
    assert.equal(byField.get("registryHash"), true);
    assert.equal(byField.get("occurrencesHash"), false);
    assert.equal(byField.get("deterministicOutputHash"), false);

    // Verification also works when nothing is stored on the connection, and stores nothing.
    const fresh = await connect();
    try {
      assert.equal(fresh.store.size, 0);
      const verified = structured(
        await fresh.call("focus_verify_receipt", { source: { kind: "text", text: fixture }, expected: stored }),
      );
      assert.equal(verified.verified, true);
      assert.equal(fresh.store.size, 0, "verification stores nothing");
    } finally {
      await fresh.close();
    }
  });

  it("verifies a file source through path security and shared extraction", async () => {
    for (const path of [documents.txt, documents.docx, documents.pdf]) {
      const overview = structured(await files.call("focus_analyze_contract_file", { path }));
      const result = await files.call("focus_verify_receipt", {
        source: { kind: "file", path },
        expected: overview.receipts as Record<string, string>,
      });
      assert.equal(structured(result).verified, true);
      assert.equal(JSON.stringify(result).includes(documents.root), false);
    }
    const refused = errorOf(
      await connection.call("focus_verify_receipt", {
        source: { kind: "file", path: documents.txt },
        expected: receiptOf(fixture),
      }),
    );
    assert.equal(refused.code, "ALLOWED_ROOTS_NOT_CONFIGURED");
  });

  it("refuses malformed sources and hashes at the schema boundary", async () => {
    const genuine = receiptOf(fixture);
    const bad: Record<string, unknown>[] = [
      { source: { kind: "text", text: fixture }, expected: { ...genuine, inputHash: "A".repeat(64) } },
      { source: { kind: "text", text: fixture }, expected: { ...genuine, inputHash: "0".repeat(63) } },
      { source: { kind: "text", text: fixture }, expected: { inputHash: genuine.inputHash } },
      { source: { kind: "url", text: fixture }, expected: genuine },
      { source: { kind: "text", path: "/x" }, expected: genuine },
      { source: { kind: "file", path: "/x", text: fixture }, expected: genuine },
      { sourceText: fixture, expected: genuine },
    ];
    for (const args of bad) {
      const outcome = await connection.client
        .callTool({ name: "focus_verify_receipt", arguments: args })
        .catch((error: unknown) => ({ thrown: error }));
      assert.ok("thrown" in outcome || (outcome as CallToolResult).isError === true, JSON.stringify(Object.keys(args)));
    }
  });

  it("refuses blank and oversized text with the documented codes", async () => {
    const genuine = receiptOf(fixture);
    assert.equal(errorOf(await verifyText("  ", genuine)).code, "TEXT_REQUIRED");
    assert.equal(errorOf(await verifyText("é".repeat(MAX_TEXT_INPUT_BYTES / 2 + 1), genuine)).code, "INPUT_TOO_LARGE");
  });
});

describe("focus_release_analysis", () => {
  it("returns the same stable result whether or not the analysis exists", async () => {
    const own = await connect();
    try {
      const overview = structured(await own.call("focus_analyze_contract_text", { text: fixture }));
      const analysisId = overview.analysisId as string;
      const unknownId = `fa1_${"0".repeat(64)}`;
      const first = await own.call("focus_release_analysis", { analysisId });
      const second = await own.call("focus_release_analysis", { analysisId });
      const unknown = await own.call("focus_release_analysis", { analysisId: unknownId });
      assert.deepEqual(structured(first), {
        schemaVersion: SCHEMA_VERSION,
        analysisId,
        released: true,
        code: "ANALYSIS_RELEASED",
      });
      assert.deepEqual(second, first);
      assert.deepEqual(structured(unknown), { ...structured(first), analysisId: unknownId });
      const after = errorOf(await own.call("focus_query_analysis", { analysisId, view: "term_index" }));
      assert.equal(after.code, "ANALYSIS_NOT_AVAILABLE");
    } finally {
      await own.close();
    }
  });

  it("refuses an analysisId that is not in the documented form", async () => {
    for (const analysisId of ["", "fa1_", "abc", `fa1_${"A".repeat(64)}`, `fa2_${"0".repeat(64)}`]) {
      const outcome = await connection.client
        .callTool({ name: "focus_release_analysis", arguments: { analysisId } })
        .catch((error: unknown) => ({ thrown: error }));
      assert.ok("thrown" in outcome || (outcome as CallToolResult).isError === true, analysisId);
    }
  });
});

describe("focus_get_capabilities", () => {
  it("reports registry identity, hashes and counts computed from the live registry", async () => {
    const output = structured(await connection.call("focus_get_capabilities", {}));
    const registry = output.registry as Record<string, unknown>;
    const enabled = CRANE_SHOREE_TERM_REGISTRY.filter((entry) => entry.enabled);
    const hashes = hashTermRegistry(CRANE_SHOREE_TERM_REGISTRY);
    assert.equal(registry.registryName, CRANE_SHOREE_REGISTRY_ID);
    assert.equal(registry.registryVersion, CRANE_SHOREE_REGISTRY_VERSION);
    assert.equal(registry.registryHash, hashes.registryHash);
    assert.equal(registry.registryContentHash, hashes.registryContentHash);
    assert.equal(registry.enabledTermCount, enabled.length);
    assert.equal(registry.aliasCount, enabled.reduce((total, entry) => total + entry.aliases.length, 0));
    assert.equal(registry.registryHash, runCraneShoreeTermAnalysis(fixture).registryHash);
  });

  it("states the workflow, the enforced limits and the boundaries", async () => {
    const result = await connection.call("focus_get_capabilities", {});
    const output = structured(result);
    const workflow = (output.workflow as string[]).join(" ");
    for (const phrase of [
      "Analyze once",
      "Query only the evidence",
      "Do not enumerate every page",
      "focus_verify_receipt",
      "focus_release_analysis",
    ]) {
      assert.ok(workflow.includes(phrase), `workflow mentions ${phrase}`);
    }
    const input = output.input as Record<string, unknown>;
    assert.equal(input.maxTextBytes, 8 * 1024 * 1024);
    assert.equal(input.maxFileBytes, 10 * 1024 * 1024);
    assert.equal(input.maxTermIdsPerQuery, 20);
    assert.deepEqual(input.supportedFileFormats, ["pdf", "docx", "txt", "md"]);
    assert.equal(input.allowedRootsStatus, "NOT_CONFIGURED");
    const pagination = output.pagination as Record<string, unknown>;
    assert.deepEqual(
      { ...pagination, cursor: undefined },
      {
        pageTargetBytes: 16384,
        pageHardBytes: 49152,
        responseHardBytes: 131072,
        defaultPageItems: 25,
        maxPageItems: 100,
        termIndexPreviewItems: 20,
        cursor: undefined,
      },
    );
    const state = output.analysisState as Record<string, unknown>;
    assert.equal(state.maxAnalyses, MAX_STORED_ANALYSES);
    assert.equal(state.idleExpirySeconds, ANALYSIS_IDLE_EXPIRY_MS / 1000);
    assert.ok((output.contextUse as string[]).some((line) => line.includes("Pagination alone does not reduce")));
    assert.ok((output.contextUse as string[]).some((line) => line.includes("does not count tokens")));
    const boundaries = output.boundaries as { doesNotProvide: string[] };
    for (const item of [
      "Severity ratings",
      "Risk scores",
      "Safe or unsafe judgments",
      "Approve or reject decisions",
      "Negotiation recommendations",
      "Remediation",
      "Legal conclusions",
      "Legal advice",
      "Model-generated interpretation",
    ]) {
      assert.ok(boundaries.doesNotProvide.includes(item), `boundary missing: ${item}`);
    }
    assert.ok((output.proofLimits as string[]).some((line) => line.includes("no Merkle tree")));
    assert.deepEqual(
      (output.tools as { name: string }[]).map((tool) => tool.name),
      [...FOCUS_MCP_TOOL_NAMES],
    );
    assert.equal(textOf(result).trimStart().startsWith("{"), false, "the text block is not a JSON copy");
  });

  it("is identical on repeated calls", async () => {
    const first = JSON.stringify(await connection.call("focus_get_capabilities", {}));
    const second = JSON.stringify(await connection.call("focus_get_capabilities", {}));
    assert.equal(second, first);
  });

  it("reports INVALID roots without exposing them", async () => {
    const invalid = await connect({ allowedRoots: { status: "INVALID", reason: "ENTRY_NOT_ABSOLUTE", entryIndex: 0 } });
    try {
      const output = structured(await invalid.call("focus_get_capabilities", {}));
      assert.equal((output.input as Record<string, unknown>).allowedRootsStatus, "INVALID");
    } finally {
      await invalid.close();
    }
  });
});

describe("server identity", () => {
  it("uses the apps/focus package version as the MCP implementation version", () => {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), "package.json"), "utf8")) as { version: string };
    assert.equal(FOCUS_MCP_SERVER_VERSION, pkg.version);
    assert.equal(FOCUS_MCP_SERVER_NAME, "klaritee-focus");
  });

  it("advertises the server name and version in the handshake", () => {
    assert.deepEqual(connection.client.getServerVersion(), {
      name: FOCUS_MCP_SERVER_NAME,
      version: FOCUS_MCP_SERVER_VERSION,
    });
  });
});

describe("refusal contract", () => {
  const extractionCodes: Record<keyof typeof EXTRACTION_MESSAGES, string> = {
    emptyFile: "EMPTY_FILE",
    fileTooLarge: "FILE_TOO_LARGE",
    pdfParseFailed: "PDF_PARSE_FAILED",
    pdfNoText: "PDF_NO_TEXT",
    docxParseFailed: "DOCX_PARSE_FAILED",
    docxNoText: "DOCX_NO_TEXT",
    legacyDoc: "LEGACY_DOC_UNSUPPORTED",
    unsupported: "UNSUPPORTED_FILE_TYPE",
    unexpected: "EXTRACTION_FAILED",
  };
  const everyRefusal = [
    ...Object.entries(TOOL_ERROR_MESSAGES).map(([code, message]) => ({ code, message })),
    ...Object.entries(EXTRACTION_MESSAGES).map(([key, message]) => ({
      code: extractionCodes[key as keyof typeof EXTRACTION_MESSAGES],
      message,
    })),
  ] as { code: FocusToolErrorCode; message: string }[];

  it("renders every refusal as isError with exactly one line, Error <CODE>: <message>, and no structuredContent", () => {
    for (const refusal of everyRefusal) {
      const result = toolErrorResult(refusal);
      assert.equal(result.isError, true);
      assert.equal(result.structuredContent, undefined);
      assert.equal(result.content.length, 1);
      const text = textOf(result);
      assert.equal(text, `Error ${refusal.code}: ${refusal.message}`);
      assert.match(text, /^Error [A-Z][A-Z0-9_]*: [^\r\n]+$/);
      assert.deepEqual(parseToolErrorText(text), refusal);
    }
  });

  it("keeps codes machine-stable and messages free of paths, separators and line breaks", () => {
    for (const refusal of everyRefusal) {
      assert.match(refusal.code, /^[A-Z][A-Z0-9_]*$/);
      assert.doesNotMatch(refusal.message, /[\r\n\\/]/, refusal.code);
    }
  });

  it("does not parse a multi-line or malformed text as a refusal", () => {
    assert.equal(parseToolErrorText("Error TEXT_REQUIRED: first line\nsecond line"), undefined);
    assert.equal(parseToolErrorText("error TEXT_REQUIRED: lower case"), undefined);
    assert.equal(parseToolErrorText("Error : no code"), undefined);
  });

  it("returns the fixed ENGINE_FAILURE line when the engine throws, without the exception's message", async () => {
    // Make the engine throw an error whose message carries the submitted text and a path, as an
    // engine error could. Neither may reach the result, the text block or the fault record.
    const secret = "SENTINEL-ENGINE-SECRET /private/contracts/acme-msa.pdf";
    const engine = loadModule("../../src/craneShoree/engine/runCraneShoreeTermAnalysis") as {
      runCraneShoreeTermAnalysis: (...args: unknown[]) => unknown;
    };
    const original = engine.runCraneShoreeTermAnalysis;
    const recorded: unknown[] = [];
    const failing = await connect({
      reportFault: (event, error) => {
        recorded.push(error);
        failing.faults.push(event);
      },
    });
    engine.runCraneShoreeTermAnalysis = () => {
      throw new TypeError(secret);
    };
    try {
      const result = await failing.call("focus_analyze_contract_text", { text: `indemnify ${secret}` });
      assert.deepEqual(errorOf(result), { code: "ENGINE_FAILURE", message: TOOL_ERROR_MESSAGES.ENGINE_FAILURE });
      assert.ok(!JSON.stringify(result).includes("SENTINEL-ENGINE-SECRET"));
      assert.ok(!JSON.stringify(result).includes("/private/"));
      assert.equal(failing.store.size, 0, "nothing is stored when the engine fails");
      assert.deepEqual(failing.faults, ["focus.mcp.engine_failed"]);
      assert.equal(recorded.length, 1);
      const line = formatServerFault("focus.mcp.engine_failed", recorded[0]);
      assert.deepEqual(JSON.parse(line), {
        level: "error",
        event: "focus.mcp.engine_failed",
        errorType: "TypeError",
        errorCode: null,
      });
      assert.ok(!line.includes("SENTINEL-ENGINE-SECRET"));
    } finally {
      engine.runCraneShoreeTermAnalysis = original;
      await failing.close();
    }
  });
});
