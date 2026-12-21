import assert from "node:assert/strict";
import { spawn, spawnSync, type ChildProcessWithoutNullStreams } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";

import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import type { CallToolResult } from "@modelcontextprotocol/server";

import { extractDocumentText } from "../../lib/documentExtraction/extractDocumentText";
import { runCraneShoreeTermAnalysis } from "../../src/craneShoree/engine/runCraneShoreeTermAnalysis";
import { buildTermGroups } from "../../src/craneShoree/presentation/buildTermHighlights";
import { CRANE_SHOREE_REGISTRY_ID, CRANE_SHOREE_REGISTRY_VERSION } from "../../src/craneShoree/terms/registry";
import { FOCUS_MCP_TOOL_NAMES } from "../analysis/capabilities";
import { RESPONSE_HARD_BYTES } from "../schemas";
import { buildPdf, createFixtureDirectory, readFixtureText, type FixtureDirectory } from "./helpers/fixtureDocuments";
import { engineProjection, errorOf, reconstructAnalysis, structured, type ToolCaller } from "./helpers/mcpHarness";

/**
 * The real MCP boundary (H) and the context-size proxy (B).
 *
 * The compiled server (.mcp-build/mcp/server.js) runs as a child process, started with node
 * directly and with the network-deny preload. Two clients drive it:
 *   - the official MCP client (StdioClientTransport), for the end-to-end agent workflow;
 *   - a raw JSON-RPC driver that records every stdout line exactly as it crossed the pipe, for
 *     byte measurements and protocol checks.
 *
 * Measurements are UTF-8 bytes and characters of real stdout lines. No token counts are made.
 * The rejected monolithic response no longer exists in the code. Its size is computed with the
 * same serialization the SDK's stdio transport uses (JSON.stringify of the message plus "\n").
 */

const FOCUS_ROOT = process.cwd();
const SERVER = join(FOCUS_ROOT, ".mcp-build", "mcp", "server.js");
const DENY_NETWORK = join(FOCUS_ROOT, "mcp", "tests", "helpers", "denyNetwork.cjs");
const SELECTIVE_THRESHOLD_FRACTION = 0.1;

let scratch: string;
let marker: string;
let fixture: string;
let documents: FixtureDirectory;

before(() => {
  scratch = mkdtempSync(join(tmpdir(), "focus-mcp-stdio-"));
  marker = join(scratch, "network-attempts.log");
  writeFileSync(marker, "");
  fixture = readFixtureText();
  documents = createFixtureDirectory("focus-mcp-stdio-docs-");
});

after(() => {
  // Every server process in this file ran with the network-deny preload writing to this marker.
  assert.equal(readFileSync(marker, "utf8"), "", "no network entry point was called by any server process");
  rmSync(scratch, { recursive: true, force: true });
  documents.cleanup();
});

function serverEnvironment(roots?: string): Record<string, string> {
  const env: Record<string, string> = { FOCUS_DENY_NETWORK_MARKER: marker };
  if (roots !== undefined) env.KLARITEE_FOCUS_MCP_ALLOWED_ROOTS = roots;
  return env;
}

// ── Raw JSON-RPC driver ──────────────────────────────────────────────────────

type WireLine = { bytes: number; chars: number; message: Record<string, unknown> };

class RawServer {
  readonly child: ChildProcessWithoutNullStreams;
  readonly lines: WireLine[] = [];
  readonly sentBytes: number[] = [];
  stderr = "";
  private buffer = Buffer.alloc(0);
  private nextId = 0;
  private readonly waiting = new Map<number, (line: WireLine) => void>();
  readonly exited: Promise<{ code: number | null; signal: NodeJS.Signals | null }>;

  constructor(env: Record<string, string>) {
    this.child = spawn(process.execPath, ["--require", DENY_NETWORK, SERVER], {
      // A deliberately minimal environment. ProcessEnv declares NODE_ENV, which the server does not need.
      env: env as NodeJS.ProcessEnv,
      stdio: ["pipe", "pipe", "pipe"],
    });
    this.child.stderr.on("data", (chunk: Buffer) => (this.stderr += chunk.toString("utf8")));
    this.child.stdout.on("data", (chunk: Buffer) => this.receive(chunk));
    this.exited = new Promise((resolve) => this.child.once("exit", (code, signal) => resolve({ code, signal })));
  }

  private receive(chunk: Buffer): void {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    for (let end = this.buffer.indexOf(10); end >= 0; end = this.buffer.indexOf(10)) {
      const raw = this.buffer.subarray(0, end + 1);
      this.buffer = this.buffer.subarray(end + 1);
      const text = raw.toString("utf8");
      // Every stdout line must be one complete JSON-RPC 2.0 message. Anything else is a protocol
      // corruption and fails the test.
      const message = JSON.parse(text) as Record<string, unknown>;
      assert.equal(message.jsonrpc, "2.0", "stdout carries only JSON-RPC 2.0");
      const line = { bytes: raw.length, chars: text.length, message };
      this.lines.push(line);
      const resolve = typeof message.id === "number" ? this.waiting.get(message.id) : undefined;
      if (resolve) {
        this.waiting.delete(message.id as number);
        resolve(line);
      }
    }
  }

  private send(message: Record<string, unknown>): void {
    const serialized = `${JSON.stringify(message)}\n`;
    this.sentBytes.push(Buffer.byteLength(serialized, "utf8"));
    this.child.stdin.write(serialized);
  }

  request(method: string, params: Record<string, unknown>): Promise<WireLine> {
    this.nextId += 1;
    const id = this.nextId;
    const answer = new Promise<WireLine>((resolve) => this.waiting.set(id, resolve));
    this.send({ jsonrpc: "2.0", id, method, params });
    return answer;
  }

  async initialize(): Promise<void> {
    await this.request("initialize", {
      protocolVersion: "2025-11-25",
      capabilities: {},
      clientInfo: { name: "focus-mcp-raw-driver", version: "0.0.0" },
    });
    this.send({ jsonrpc: "2.0", method: "notifications/initialized" });
  }

  async call(name: string, args: Record<string, unknown>): Promise<WireLine & { result: CallToolResult }> {
    const line = await this.request("tools/call", { name, arguments: args });
    assert.ok(line.message.result, `tools/call ${name} returned a JSON-RPC result`);
    return { ...line, result: line.message.result as CallToolResult };
  }

  /** Ends stdin and waits for the process to exit. */
  async closeInput() {
    this.child.stdin.end();
    return this.exited;
  }
}

function resultOf(line: { result: CallToolResult }): Record<string, unknown> {
  return structured(line.result);
}

/** The rejected design's tools/call response for this text, serialized as the stdio transport does. */
function monolithicResponseBytes(text: string): number {
  const engine = runCraneShoreeTermAnalysis(text);
  const { sourceText: _omitted, ...withoutSource } = engine;
  void _omitted;
  const structuredContent = {
    ...withoutSource,
    registryId: CRANE_SHOREE_REGISTRY_ID,
    registryVersion: CRANE_SHOREE_REGISTRY_VERSION,
    groups: buildTermGroups(engine.occurrences),
  };
  const message = {
    jsonrpc: "2.0",
    id: 2,
    result: { content: [{ type: "text", text: JSON.stringify(structuredContent) }], structuredContent },
  };
  return Buffer.byteLength(`${JSON.stringify(message)}\n`, "utf8");
}

// ── Official client ──────────────────────────────────────────────────────────

describe("real MCP boundary through the official client (H)", () => {
  it("starts the compiled server, lists tools, analyzes, queries, traverses, releases and closes cleanly", async () => {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: ["--require", DENY_NETWORK, SERVER],
      env: serverEnvironment(JSON.stringify([documents.root])),
      stderr: "pipe",
    });
    let stderr = "";
    transport.stderr?.on("data", (chunk: Buffer) => (stderr += chunk.toString("utf8")));
    const client = new Client({ name: "focus-mcp-integration", version: "0.0.0" });
    await client.connect(transport);
    const pid = transport.pid;
    assert.ok(pid);
    const caller: ToolCaller = {
      call: async (name, args) => (await client.callTool({ name, arguments: args })) as CallToolResult,
    };

    try {
      const { tools } = await client.listTools();
      assert.deepEqual(tools.map((tool) => tool.name).sort(), [...FOCUS_MCP_TOOL_NAMES].sort());

      const overview = structured(await caller.call("focus_analyze_contract_text", { text: fixture }));
      const analysisId = overview.analysisId as string;
      const expected = engineProjection(fixture);
      assert.equal(analysisId, `fa1_${expected.deterministicOutputHash}`);

      // Targeted queries.
      const index = structured(
        await caller.call("focus_query_analysis", { analysisId, view: "term_index", categories: ["INDEMNIFICATION"] }),
      );
      const termIds = (index.items as { termId: string }[]).slice(0, 3).map((item) => item.termId);
      assert.equal(termIds.length, 3);
      const details = structured(await caller.call("focus_query_analysis", { analysisId, view: "term_details", termIds }));
      assert.equal((details.items as unknown[]).length, 3);
      const occurrences = structured(await caller.call("focus_query_analysis", { analysisId, view: "occurrences", termIds }));
      assert.deepEqual(
        occurrences.items,
        expected.occurrences.filter((occurrence) => termIds.includes(occurrence.termId as string)).slice(0, (occurrences.items as unknown[]).length),
      );

      // Exhaustive traversal, as an explicit audit would request it.
      const reconstruction = await reconstructAnalysis(caller, analysisId);
      assert.deepEqual(reconstruction.occurrences, expected.occurrences);
      assert.deepEqual(reconstruction.termIndex.map((item) => item.termId), expected.groups.map((group) => group.termId));

      // File analysis and verification over the same connection.
      const fileOverview = structured(await caller.call("focus_analyze_contract_file", { path: documents.pdf }));
      const verified = structured(
        await caller.call("focus_verify_receipt", { source: { kind: "file", path: documents.pdf }, expected: fileOverview.receipts }),
      );
      assert.equal(verified.verified, true);

      const released = structured(await caller.call("focus_release_analysis", { analysisId }));
      assert.equal(released.released, true);
      const after = (await caller.call("focus_query_analysis", { analysisId, view: "term_index" })) as CallToolResult;
      assert.equal(after.isError, true);
    } finally {
      await client.close();
    }

    assert.throws(() => process.kill(pid, 0), "the server process has exited after close");
    assert.equal(stderr, "", "a normal session writes nothing to stderr");
  });
});

// ── Raw wire measurements and protocol checks ────────────────────────────────

describe("wire sizes and context proxy (B, H)", () => {
  it("measures the monolithic response, the overview and a three-term selective workflow", async (t) => {
    const server = new RawServer(serverEnvironment());
    await server.initialize();

    const monolithic = monolithicResponseBytes(fixture);
    const analyze = await server.call("focus_analyze_contract_text", { text: fixture });
    const analyzeRequestBytes = server.sentBytes[server.sentBytes.length - 1];
    const overview = resultOf(analyze);
    const analysisId = overview.analysisId as string;

    // A realistic task: review indemnification, liability-cap and confidentiality language. For
    // each category, take the term with the most occurrences (ties by first appearance).
    const categories = ["INDEMNIFICATION", "LIABILITY_CAPS_AND_RISK_ALLOCATION", "CONFIDENTIALITY"];
    const index = await server.call("focus_query_analysis", { analysisId, view: "term_index", categories, maxItems: 100 });
    const indexItems = resultOf(index).items as { termId: string; category: string; occurrenceCount: number; firstStartOffset: number }[];
    assert.equal((resultOf(index).page as { hasMore: boolean }).hasMore, false);
    const termIds = categories.map((category) => {
      const [top] = indexItems
        .filter((item) => item.category === category)
        .sort((a, b) => b.occurrenceCount - a.occurrenceCount || a.firstStartOffset - b.firstStartOffset);
      assert.ok(top, `the fixture has a term in ${category}`);
      return top.termId;
    });
    const details = await server.call("focus_query_analysis", { analysisId, view: "term_details", termIds });
    const occurrencePages: WireLine[] = [];
    let cursor: string | undefined;
    for (;;) {
      const page = await server.call("focus_query_analysis", { analysisId, view: "occurrences", termIds, ...(cursor ? { cursor } : {}) });
      occurrencePages.push(page);
      const meta = resultOf(page).page as { hasMore: boolean; nextCursor?: string };
      if (!meta.hasMore) break;
      cursor = meta.nextCursor;
    }
    const release = await server.call("focus_release_analysis", { analysisId });

    const workflow = [analyze, index, details, ...occurrencePages, release];
    const workflowBytes = workflow.reduce((total, line) => total + line.bytes, 0);
    const workflowChars = workflow.reduce((total, line) => total + line.chars, 0);
    const exit = await server.closeInput();

    const measurements = {
      fixtureBytes: Buffer.byteLength(fixture, "utf8"),
      analyzeRequestBytes,
      monolithicResponseBytes: monolithic,
      overviewResponseBytes: analyze.bytes,
      overviewResponseChars: analyze.chars,
      selectiveTermIds: termIds,
      selectiveWorkflowResponses: workflow.map((line) => line.bytes),
      selectiveWorkflowResponseBytes: workflowBytes,
      selectiveWorkflowResponseChars: workflowChars,
      overviewFractionOfMonolithic: analyze.bytes / monolithic,
      selectiveFractionOfMonolithic: workflowBytes / monolithic,
      largestStdoutLineBytes: Math.max(...server.lines.map((line) => line.bytes)),
    };
    t.diagnostic(`measurements ${JSON.stringify(measurements)}`);
    if (process.env.FOCUS_MCP_MEASUREMENT_FILE) {
      writeFileSync(process.env.FOCUS_MCP_MEASUREMENT_FILE, `${JSON.stringify(measurements, null, 2)}\n`);
    }

    // Threshold, set from measurement: on this fixture the selective workflow returned about 1.6%
    // of the monolithic response bytes. The assertion requires at most 10%, which leaves room for
    // registry growth while still proving a reduction of at least ten times.
    assert.ok(workflowBytes <= monolithic * SELECTIVE_THRESHOLD_FRACTION, `selective ${workflowBytes} vs ${monolithic}`);
    assert.ok(analyze.bytes <= monolithic * SELECTIVE_THRESHOLD_FRACTION);
    for (const line of server.lines) assert.ok(line.bytes <= RESPONSE_HARD_BYTES, `stdout line of ${line.bytes} bytes`);
    assert.deepEqual(exit, { code: 0, signal: null }, "the server exits 0 when stdin closes");
    assert.equal(server.stderr, "");
  });

  it("keeps every stdout line of an exhaustive traversal under the complete-response ceiling", async (t) => {
    const server = new RawServer(serverEnvironment());
    await server.initialize();
    const overview = resultOf(await server.call("focus_analyze_contract_text", { text: fixture }));
    const analysisId = overview.analysisId as string;
    const raw: ToolCaller = { call: async (name, args) => (await server.call(name, args)).result };
    const before = server.lines.length;
    const reconstruction = await reconstructAnalysis(raw, analysisId);
    const traversal = server.lines.slice(before);
    assert.deepEqual(reconstruction.occurrences, engineProjection(fixture).occurrences);
    const traversalBytes = traversal.reduce((total, line) => total + line.bytes, 0);
    t.diagnostic(
      `exhaustive traversal ${JSON.stringify({ pages: traversal.length, bytes: traversalBytes, largestLineBytes: Math.max(...traversal.map((line) => line.bytes)) })}`,
    );
    for (const line of traversal) assert.ok(line.bytes <= RESPONSE_HARD_BYTES);
    assert.deepEqual(await server.closeInput(), { code: 0, signal: null });
    assert.equal(server.stderr, "");
  });
});

describe("protocol channel and logging confidentiality", () => {
  it("keeps stdout protocol-only when pdf.js prints a warning", async () => {
    // A PDF whose startxref offset is wrong. pdf.js recovers by indexing every object and prints
    // "Warning: Indexing all PDF objects" through the console while doing so.
    const pdf = Buffer.from(buildPdf(fixture)).toString("latin1").replace(/startxref\n\d+/, "startxref\n999999");
    const bytes = new Uint8Array(Buffer.from(pdf, "latin1"));
    const path = join(documents.root, "corrupt-xref.pdf");
    writeFileSync(path, bytes);

    const printed: string[] = [];
    const original = { log: console.log, warn: console.warn, info: console.info, error: console.error };
    for (const method of ["log", "warn", "info", "error"] as const) console[method] = (...args: unknown[]) => printed.push(args.join(" "));
    let extracted;
    try {
      extracted = await extractDocumentText({ extension: "pdf", bytes });
    } finally {
      Object.assign(console, original);
    }
    assert.ok(printed.length > 0, "this input makes pdf.js write to the console");
    assert.ok(extracted.ok);

    const server = new RawServer(serverEnvironment(JSON.stringify([documents.root])));
    await server.initialize();
    const response = await server.call("focus_analyze_contract_file", { path });
    assert.deepEqual(resultOf(response).receipts, {
      inputHash: runCraneShoreeTermAnalysis(extracted.text).inputHash,
      registryHash: runCraneShoreeTermAnalysis(extracted.text).registryHash,
      occurrencesHash: runCraneShoreeTermAnalysis(extracted.text).occurrencesHash,
      deterministicOutputHash: runCraneShoreeTermAnalysis(extracted.text).deterministicOutputHash,
    });
    assert.deepEqual(await server.closeInput(), { code: 0, signal: null });
    // RawServer.receive already parsed every stdout line as JSON-RPC 2.0.
    assert.equal(server.lines.length, 2, "stdout held exactly the two responses");
    assert.equal(server.stderr, "", "the warning reached neither stdout nor stderr");
  });

  it("writes no contract text, path, filename or argument to stderr or to any response", async () => {
    const sentinel = "focus-sentinel-c0nf1d3nt1al";
    const root = join(scratch, `${sentinel}-root`);
    mkdirSync(root);
    const named = join(root, `${sentinel}-contract.txt`);
    copyFileSync(documents.txt, named);
    const text = `${fixture}\n${sentinel} indemnify`;

    const server = new RawServer(serverEnvironment(JSON.stringify([root])));
    await server.initialize();
    const responses = [
      await server.call("focus_analyze_contract_text", { text }),
      await server.call("focus_analyze_contract_file", { path: named }),
      await server.call("focus_analyze_contract_file", { path: join(root, `${sentinel}-missing.txt`) }),
      await server.call("focus_analyze_contract_file", { path: join(documents.root, "contract.txt") }),
      await server.call("focus_analyze_contract_file", { path: `${root}/../${sentinel}.txt` }),
      await server.call("focus_verify_receipt", { source: { kind: "text", text }, expected: { inputHash: "0".repeat(64), registryHash: "0".repeat(64), occurrencesHash: "0".repeat(64), deterministicOutputHash: "0".repeat(64) } }),
      await server.call("focus_query_analysis", { analysisId: `fa1_${"0".repeat(64)}`, view: "term_index" }),
    ];
    assert.deepEqual(await server.closeInput(), { code: 0, signal: null });

    assert.equal(server.stderr.includes(sentinel), false, "stderr holds no sentinel");
    assert.equal(server.stderr.includes(fixture.slice(0, 60)), false);
    for (const response of responses) {
      const serialized = JSON.stringify(response.message);
      assert.equal(serialized.includes(sentinel), false, "no response echoes text, path or filename");
      assert.equal(serialized.includes(root), false);
    }
  });

  it("reports invalid roots on stderr with a fixed line that does not contain the value", async () => {
    const sentinel = "focus-sentinel-r00t";
    const server = new RawServer(serverEnvironment(JSON.stringify([`relative/${sentinel}`])));
    await server.initialize();
    const capabilities = resultOf(await server.call("focus_get_capabilities", {}));
    assert.equal((capabilities.input as { allowedRootsStatus: string }).allowedRootsStatus, "INVALID");
    const refused = await server.call("focus_analyze_contract_file", { path: documents.txt });
    assert.equal(errorOf(refused.result).code, "ALLOWED_ROOTS_INVALID");
    const text = resultOf(await server.call("focus_analyze_contract_text", { text: fixture }));
    assert.ok(text.analysisId, "text analysis keeps working");
    assert.deepEqual(await server.closeInput(), { code: 0, signal: null });

    const stderrLines = server.stderr.trimEnd().split("\n");
    assert.equal(stderrLines.length, 1);
    assert.deepEqual(JSON.parse(stderrLines[0]), {
      component: "focus-mcp",
      level: "error",
      event: "focus.mcp.allowed_roots_invalid",
      reason: "ENTRY_NOT_ABSOLUTE",
      entryIndex: 0,
    });
    assert.equal(server.stderr.includes(sentinel), false);
  });
});

describe("shutdown", () => {
  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    it(`exits 0 on ${signal} with an analysis in memory`, async () => {
      const server = new RawServer(serverEnvironment());
      await server.initialize();
      resultOf(await server.call("focus_analyze_contract_text", { text: fixture }));
      server.child.kill(signal);
      assert.deepEqual(await server.exited, { code: 0, signal: null });
      assert.equal(server.stderr, "");
    });
  }

  it("exits 0 when stdin closes", async () => {
    const server = new RawServer(serverEnvironment());
    await server.initialize();
    resultOf(await server.call("focus_analyze_contract_text", { text: fixture }));
    assert.deepEqual(await server.closeInput(), { code: 0, signal: null });
  });
});

describe("network-deny preload", () => {
  it("records and refuses each patched entry point (sanity check of the evidence)", () => {
    const probeMarker = join(scratch, "probe.log");
    writeFileSync(probeMarker, "");
    const script = [
      "const attempts = [",
      "  () => fetch('http://127.0.0.1:9/'),",
      "  () => require('node:net').connect(9, '127.0.0.1'),",
      "  () => new (require('node:net').Socket)().connect(9, '127.0.0.1'),",
      "  () => require('node:tls').connect(9, '127.0.0.1'),",
      "  () => require('node:http').get('http://127.0.0.1:9/'),",
      "  () => require('node:https').request('https://127.0.0.1:9/'),",
      "  () => require('node:dns').lookup('localhost', () => {}),",
      "  () => require('node:dns').promises.resolve4('localhost'),",
      "  () => require('node:dgram').createSocket('udp4'),",
      "];",
      "let refused = 0;",
      "for (const attempt of attempts) { try { attempt(); } catch { refused += 1; } }",
      "process.stdout.write(String(refused));",
    ].join("\n");
    const result = spawnSync(process.execPath, ["--require", DENY_NETWORK, "-e", script], {
      env: { FOCUS_DENY_NETWORK_MARKER: probeMarker } as Record<string, string> as NodeJS.ProcessEnv,
      encoding: "utf8",
    });
    assert.equal(result.status, 0);
    assert.equal(result.stdout, "9");
    assert.deepEqual(readFileSync(probeMarker, "utf8").trimEnd().split("\n"), [
      "fetch",
      "net.connect",
      "net.Socket.connect",
      "tls.connect",
      "http.get",
      "https.request",
      "dns.lookup",
      "dns.promises.resolve4",
      "dgram.createSocket",
    ]);
  });
});
