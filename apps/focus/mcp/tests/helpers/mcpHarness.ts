/**
 * Test harness: a real MCP client and server connected in memory, result helpers, and the
 * exhaustive reconstruction helper.
 *
 * Every call crosses the MCP request path: JSON-RPC framing, input-schema validation, the handler
 * and output-schema validation. The engine, grouping and registry are the production modules.
 *
 * reconstructAnalysis() retrieves every page of every view. It exists to prove completeness in
 * tests. Ordinary agent use never does this.
 */

import assert from "node:assert/strict";

import { Client } from "@modelcontextprotocol/client";
import { InMemoryTransport, type CallToolResult } from "@modelcontextprotocol/server";

import { runCraneShoreeTermAnalysis } from "../../../src/craneShoree/engine/runCraneShoreeTermAnalysis";
import { buildTermGroups } from "../../../src/craneShoree/presentation/buildTermHighlights";
import { AnalysisStore } from "../../analysis/analysisStore";
import { createFocusMcpServer, type FocusMcpContext } from "../../createFocusMcpServer";
import { MAX_TERM_IDS_PER_QUERY } from "../../schemas";
import { parseToolErrorText } from "../../toolErrors";

/** Anything that can call a tool: the in-memory connection or a stdio client wrapper. */
export type ToolCaller = { call: (name: string, args: Record<string, unknown>) => Promise<CallToolResult> };

export type Connection = {
  client: Client;
  store: AnalysisStore;
  faults: string[];
  call: (name: string, args: Record<string, unknown>) => Promise<CallToolResult>;
  close: () => Promise<void>;
};

export async function connect(
  overrides: Partial<FocusMcpContext> = {},
  storeOptions: ConstructorParameters<typeof AnalysisStore>[0] = {},
): Promise<Connection> {
  const faults: string[] = [];
  const store = new AnalysisStore(storeOptions);
  const context: FocusMcpContext = {
    allowedRoots: { status: "NOT_CONFIGURED" },
    reportFault: (event) => faults.push(event),
    createStore: () => store,
    ...overrides,
  };
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const server = createFocusMcpServer(context);
  await server.connect(serverTransport);
  const client = new Client({ name: "focus-mcp-unit-test", version: "0.0.0" });
  await client.connect(clientTransport);
  return {
    client,
    store,
    faults,
    call: async (name, args) => (await client.callTool({ name, arguments: args })) as CallToolResult,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
}

export function structured(result: CallToolResult): Record<string, unknown> {
  assert.notEqual(result.isError, true, `tool returned an error: ${JSON.stringify(result.structuredContent)}`);
  assert.ok(result.structuredContent, "structuredContent is required");
  return result.structuredContent as Record<string, unknown>;
}

/** The refusal's code and message, read from its text block. A refusal carries no structuredContent. */
export function errorOf(result: CallToolResult): { code: string; message: string } {
  assert.equal(result.isError, true, "expected a tool error");
  assert.equal(result.structuredContent, undefined, "a refusal carries no structuredContent");
  const error = parseToolErrorText(textOf(result));
  assert.ok(error, "the refusal text has the form Error <CODE>: <message>");
  return { code: error.code, message: error.message };
}

export function textOf(result: CallToolResult): string {
  assert.equal(result.content.length, 1);
  const block = result.content[0];
  assert.equal(block.type, "text");
  return (block as { text: string }).text;
}

export function collectKeys(value: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((item) => collectKeys(item, keys));
  else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      keys.add(key);
      collectKeys(item, keys);
    }
  }
  return keys;
}

export const JUDGMENT_KEYS = [
  "severity",
  "risk",
  "riskScore",
  "score",
  "confidence",
  "verdict",
  "safe",
  "unsafe",
  "approve",
  "approved",
  "reject",
  "rejected",
  "blocker",
  "remediation",
  "recommendation",
  "negotiation",
  "conclusion",
  "advice",
];

/** Engine output plus groups exactly as POST /api/analyze/contract builds them, through JSON. */
export function engineProjection(text: string) {
  const engine = runCraneShoreeTermAnalysis(text);
  return JSON.parse(JSON.stringify({ ...engine, groups: buildTermGroups(engine.occurrences) })) as {
    sourceText: string;
    inputHash: string;
    registryHash: string;
    occurrencesHash: string;
    deterministicOutputHash: string;
    occurrenceCount: number;
    uniqueTermCount: number;
    occurrences: Record<string, unknown>[];
    groups: (Record<string, unknown> & { termId: string; occurrences: Record<string, unknown>[] })[];
  };
}

export type QueryPageOutput = {
  schemaVersion: string;
  analysisId: string;
  view: string;
  receipts: Record<string, string>;
  query: { filters: Record<string, unknown>; queryHash: string };
  page: {
    startIndex: number;
    itemCount: number;
    totalMatchingItems: number;
    hasMore: boolean;
    nextCursor?: string;
    payloadBytes: number;
    pageHash: string;
  };
  items: Record<string, unknown>[];
};

export async function analyzeText(connection: ToolCaller, text: string): Promise<Record<string, unknown>> {
  return structured(await connection.call("focus_analyze_contract_text", { text }));
}

export async function queryPage(connection: ToolCaller, args: Record<string, unknown>): Promise<QueryPageOutput> {
  return structured(await connection.call("focus_query_analysis", args)) as unknown as QueryPageOutput;
}

/** Follows nextCursor until the last page. Returns every page in order. */
export async function fetchAllPages(
  connection: ToolCaller,
  args: Record<string, unknown>,
): Promise<QueryPageOutput[]> {
  const pages: QueryPageOutput[] = [];
  let cursor: string | undefined;
  for (;;) {
    const page = await queryPage(connection, cursor === undefined ? args : { ...args, cursor });
    pages.push(page);
    if (!page.page.hasMore) {
      assert.equal(page.page.nextCursor, undefined, "the last page carries no cursor");
      return pages;
    }
    assert.ok(page.page.nextCursor, "a page with more items carries a cursor");
    cursor = page.page.nextCursor;
    assert.ok(pages.length < 100_000, "pagination must terminate");
  }
}

export type Reconstruction = {
  termIndex: Record<string, unknown>[];
  termDetails: Record<string, unknown>[];
  occurrences: Record<string, unknown>[];
  pages: QueryPageOutput[];
};

/** Exhaustive retrieval of every view. For completeness proofs only. */
export async function reconstructAnalysis(connection: ToolCaller, analysisId: string): Promise<Reconstruction> {
  const pages: QueryPageOutput[] = [];
  const termIndexPages = await fetchAllPages(connection, { analysisId, view: "term_index", maxItems: 100 });
  pages.push(...termIndexPages);
  const termIndex = termIndexPages.flatMap((page) => page.items);

  // term_details returns items in term-index order. Requesting termIds in term-index chunks of 20
  // keeps the concatenation in term-index order.
  const termDetails: Record<string, unknown>[] = [];
  for (let start = 0; start < termIndex.length; start += MAX_TERM_IDS_PER_QUERY) {
    const termIds = termIndex.slice(start, start + MAX_TERM_IDS_PER_QUERY).map((item) => item.termId as string);
    const detailPages = await fetchAllPages(connection, { analysisId, view: "term_details", termIds, maxItems: 100 });
    pages.push(...detailPages);
    termDetails.push(...detailPages.flatMap((page) => page.items));
  }

  const occurrencePages = await fetchAllPages(connection, { analysisId, view: "occurrences", maxItems: 100 });
  pages.push(...occurrencePages);
  return { termIndex, termDetails, occurrences: occurrencePages.flatMap((page) => page.items), pages };
}
