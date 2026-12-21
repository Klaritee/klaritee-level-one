/**
 * Klaritee Focus MCP: server factory.
 *
 * Builds one McpServer with its own connection-local AnalysisStore and registers the six Focus
 * tools. serveStdio builds one instance per connection, so one connection never sees another
 * connection's analyses. The store is cleared when the connection closes.
 *
 * Every tool is read-only, non-destructive, idempotent and closed-world: it reads at most one local
 * file, changes nothing outside this connection's transient memory, gives the same answer for the
 * same input, and contacts no external system.
 *
 * The tools are a thin adapter. Analysis runs through runCraneShoreeTermAnalysis(), the engine POST
 * /api/analyze/contract uses, and terms are ordered by the shared rule in termOrder.ts that the
 * API's buildTermGroups() also uses. The MCP server never calls the Focus HTTP API.
 */

import { McpServer, type CallToolResult, type ToolAnnotations } from "@modelcontextprotocol/server";

import { extractDocumentText } from "../lib/documentExtraction/extractDocumentText";
import { AnalysisStore } from "./analysis/analysisStore";
import { FOCUS_MCP_SERVER_NAME, FOCUS_MCP_SERVER_VERSION, buildCapabilities } from "./analysis/capabilities";
import { buildOverview, buildStoredAnalysis, checkTextInput } from "./analysis/projectAnalysis";
import { queryAnalysis } from "./analysis/queryAnalysis";
import {
  renderCapabilities,
  renderOverview,
  renderQueryPage,
  renderRelease,
  renderVerification,
} from "./analysis/renderContent";
import { verifyReceipt } from "./analysis/verifyReceipt";
import {
  RESPONSE_HARD_BYTES,
  SCHEMA_VERSION,
  analysisOverviewSchema,
  analyzeFileInputSchema,
  analyzeTextInputSchema,
  capabilitiesInputSchema,
  capabilitiesOutputSchema,
  queryInputSchema,
  queryPageSchema,
  releaseInputSchema,
  releaseOutputSchema,
  utf8ByteLength,
  verifyReceiptInputSchema,
  verifyReceiptOutputSchema,
} from "./schemas";
import type { AllowedRootsState } from "./security/allowedRoots";
import { readContractFile } from "./security/readContractFile";
import { toolError, toolErrorResult, type FocusToolError } from "./toolErrors";

export type FocusMcpContext = {
  /** Resolved once at startup from KLARITEE_FOCUS_MCP_ALLOWED_ROOTS. */
  allowedRoots: AllowedRootsState;
  /**
   * Records an operational fault. Receives a fixed event name and the error; the implementation
   * must record only the error's class and code (lib/serverLog.ts formatServerFault), never its
   * message, so no request content can reach a log.
   */
  reportFault: (event: string, error: unknown) => void;
  /** Builds this connection's store. Tests inject a store with a controlled clock. */
  createStore?: () => AnalysisStore;
};

export const FOCUS_TOOL_ANNOTATIONS: ToolAnnotations = Object.freeze({
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
});

/**
 * Reserve for the JSON-RPC envelope around a result: {"jsonrpc":"2.0","id":<id>,"result":...}.
 * Covers request ids up to 1,000 bytes. The result itself must fit in what remains.
 */
export const JSON_RPC_ENVELOPE_RESERVE_BYTES = 1024;

/** The result unchanged, or RESPONSE_TOO_LARGE when it could break the complete-response ceiling. */
export function enforceResponseCeiling(
  result: CallToolResult,
  ceilingBytes: number = RESPONSE_HARD_BYTES,
): CallToolResult {
  const resultBytes = utf8ByteLength(JSON.stringify(result));
  if (resultBytes + JSON_RPC_ENVELOPE_RESERVE_BYTES > ceilingBytes) {
    return toolErrorResult(toolError("RESPONSE_TOO_LARGE"));
  }
  return result;
}

function success(structuredContent: Record<string, unknown>, text: string): CallToolResult {
  return enforceResponseCeiling({ content: [{ type: "text", text }], structuredContent });
}

type FileTextResult = { ok: true; text: string } | { ok: false; error: FocusToolError };

export function createFocusMcpServer(context: FocusMcpContext): McpServer {
  const store = context.createStore ? context.createStore() : new AnalysisStore();

  const server = new McpServer(
    { name: FOCUS_MCP_SERVER_NAME, version: FOCUS_MCP_SERVER_VERSION },
    {
      capabilities: { tools: {} },
      instructions:
        "Klaritee Focus gives you a deterministic first step before you reason or act on a contract. Call focus_analyze_contract_text or focus_analyze_contract_file first. It returns a bounded summary with an analysisId. Then call focus_query_analysis to retrieve only the terms and occurrences relevant to your task. Do not enumerate all pages unless the user requests exhaustive review. Call focus_release_analysis when the task is complete. Focus recognizes registered legal terms, maps every exact occurrence, supplies registered definitions and produces SHA-256 receipts. Term recognition is not a legal conclusion. Focus does not rate severity or risk, judge a contract safe or unsafe, approve or reject, recommend remediation or negotiation, or give legal advice.",
    },
  );

  const previousOnClose = server.server.onclose;
  server.server.onclose = () => {
    store.close();
    previousOnClose?.();
  };

  /** Path security, then shared extraction. Never returns the path, filename or text to the caller. */
  async function readFileText(path: string): Promise<FileTextResult> {
    const file = await readContractFile(path, context.allowedRoots, context.reportFault);
    if (!file.ok) return { ok: false, error: file.error };
    const extracted = await extractDocumentText({ extension: file.extension, bytes: file.bytes });
    if (!extracted.ok) return { ok: false, error: { code: extracted.code, message: extracted.error } };
    return { ok: true, text: extracted.text };
  }

  /** Runs the engine, stores the reduced analysis, and returns the bounded overview. */
  function analyzeAndStore(text: string): CallToolResult {
    let overview;
    try {
      const analysis = buildStoredAnalysis(text);
      store.put(analysis);
      overview = buildOverview(analysis);
    } catch (error) {
      context.reportFault("focus.mcp.engine_failed", error);
      return toolErrorResult(toolError("ENGINE_FAILURE"));
    }
    return success(overview, renderOverview(overview));
  }

  const ANALYZE_GUIDANCE =
    "Call this first to obtain deterministic structural evidence before reasoning or acting. This returns a bounded summary: analysisId, SHA-256 receipts, counts, category counts and a preview of at most 20 recognized terms. Use focus_query_analysis to retrieve only the terms and occurrences relevant to the task. The analyzed text is not returned. Term recognition is not a legal conclusion, and no severity, risk, verdict, recommendation or legal advice is produced.";

  server.registerTool(
    "focus_analyze_contract_text",
    {
      title: "Analyze contract text with Klaritee Focus",
      description: `${ANALYZE_GUIDANCE} Input: contract text, non-blank, at most 8 MiB as UTF-8.`,
      inputSchema: analyzeTextInputSchema,
      outputSchema: analysisOverviewSchema,
      annotations: { ...FOCUS_TOOL_ANNOTATIONS, title: "Analyze contract text with Klaritee Focus" },
    },
    async ({ text }) => {
      const refusal = checkTextInput(text);
      if (refusal) return toolErrorResult(refusal);
      return analyzeAndStore(text);
    },
  );

  server.registerTool(
    "focus_analyze_contract_file",
    {
      title: "Analyze a contract file with Klaritee Focus",
      description: `${ANALYZE_GUIDANCE} Input: the absolute path of one local PDF, DOCX, TXT or Markdown file, at most 10 MB, inside a directory listed in KLARITEE_FOCUS_MCP_ALLOWED_ROOTS. Offsets refer to the text extracted from the file. The path, the filename and the extracted text are neither returned nor retained.`,
      inputSchema: analyzeFileInputSchema,
      outputSchema: analysisOverviewSchema,
      annotations: { ...FOCUS_TOOL_ANNOTATIONS, title: "Analyze a contract file with Klaritee Focus" },
    },
    async ({ path }) => {
      const file = await readFileText(path);
      if (!file.ok) return toolErrorResult(file.error);
      return analyzeAndStore(file.text);
    },
  );

  server.registerTool(
    "focus_query_analysis",
    {
      title: "Query a Klaritee Focus analysis",
      description:
        "Retrieve exact evidence from an existing deterministic analysis. Prefer filters and specific term IDs. Do not enumerate all pages unless the user requests exhaustive review. Views: term_index lists recognized terms (filters: termIds, categories). term_details returns registered definitions once per term (termIds required, at most 20). occurrences returns exact occurrence records with character offsets in engine order (filters: termIds, categories, offsetStart, offsetEnd). Each page is bounded in bytes and carries the analysis receipts, a queryHash and a pageHash. When more items exist the page includes nextCursor. Pass it back with the same analysisId, view and filters to get the next page.",
      inputSchema: queryInputSchema,
      outputSchema: queryPageSchema,
      annotations: { ...FOCUS_TOOL_ANNOTATIONS, title: "Query a Klaritee Focus analysis" },
    },
    async (request) => {
      const analysis = store.get(request.analysisId);
      if (!analysis) return toolErrorResult(toolError("ANALYSIS_NOT_AVAILABLE"));
      const result = queryAnalysis(analysis, request);
      if (!result.ok) return toolErrorResult(result.error);
      return success(result.page, renderQueryPage(result.page));
    },
  );

  server.registerTool(
    "focus_verify_receipt",
    {
      title: "Verify a Klaritee Focus receipt",
      description:
        "Independently verify a Focus receipt. Runs the engine fresh on the supplied source, a text or one file inside an allowed root, and compares the four recomputed hashes (inputHash, registryHash, occurrencesHash, deterministicOutputHash) with the expected hashes. Stored analyses are never consulted. Returns each expected and recomputed hash, a per-field match and verified = true only when all four match. The text and the path are not returned.",
      inputSchema: verifyReceiptInputSchema,
      outputSchema: verifyReceiptOutputSchema,
      annotations: { ...FOCUS_TOOL_ANNOTATIONS, title: "Verify a Klaritee Focus receipt" },
    },
    async ({ source, expected }) => {
      let text: string;
      if (source.kind === "text") {
        const refusal = checkTextInput(source.text);
        if (refusal) return toolErrorResult(refusal);
        text = source.text;
      } else {
        const file = await readFileText(source.path);
        if (!file.ok) return toolErrorResult(file.error);
        text = file.text;
      }
      let verification;
      try {
        verification = verifyReceipt(text, expected);
      } catch (error) {
        context.reportFault("focus.mcp.engine_failed", error);
        return toolErrorResult(toolError("ENGINE_FAILURE"));
      }
      return success(verification, renderVerification(verification));
    },
  );

  server.registerTool(
    "focus_release_analysis",
    {
      title: "Release a Klaritee Focus analysis",
      description:
        "Release transient local analysis state when the task is complete. Removes the analysis from this connection's memory. Always returns released = true with code ANALYSIS_RELEASED, also when the analysis was already released or expired, so repeating the call is safe. Changes nothing outside this connection's memory.",
      inputSchema: releaseInputSchema,
      outputSchema: releaseOutputSchema,
      annotations: { ...FOCUS_TOOL_ANNOTATIONS, title: "Release a Klaritee Focus analysis" },
    },
    async ({ analysisId }) => {
      store.release(analysisId);
      const result = { schemaVersion: SCHEMA_VERSION, analysisId, released: true, code: "ANALYSIS_RELEASED" };
      return success(result, renderRelease(analysisId));
    },
  );

  server.registerTool(
    "focus_get_capabilities",
    {
      title: "Klaritee Focus capabilities",
      description:
        "Describe the Focus MCP server: the intended agent workflow, registry identity and hashes, term and alias counts, supported formats, input limits, page and response byte ceilings, analysis-state policy, allowed-roots status, receipt and page-hash meaning, proof limits, and what Focus does and does not provide. Takes no arguments.",
      inputSchema: capabilitiesInputSchema,
      outputSchema: capabilitiesOutputSchema,
      annotations: { ...FOCUS_TOOL_ANNOTATIONS, title: "Klaritee Focus capabilities" },
    },
    async () => {
      const capabilities = buildCapabilities(context.allowedRoots);
      return success(capabilities, renderCapabilities(capabilities));
    },
  );

  return server;
}
