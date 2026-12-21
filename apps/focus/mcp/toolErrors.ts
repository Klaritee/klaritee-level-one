/**
 * Klaritee Focus MCP: fixed tool refusals.
 *
 * Every refusal a Focus MCP tool returns is one of these codes with its fixed message. A message
 * never quotes the request: no contract text, no extracted text, no path, no filename, no
 * environment value, no cursor content. Where the caller can recover, the message says how. The
 * codes are part of the documented contract in MCP.md.
 */

import type { CallToolResult } from "@modelcontextprotocol/server";

import { EXTRACTION_MESSAGES, type DocumentExtractionFailureCode } from "../lib/documentExtraction/extractDocumentText";
import { MAX_TERM_IDS_PER_QUERY, MAX_TEXT_INPUT_BYTES, PAGE_HARD_BYTES, RESPONSE_HARD_BYTES } from "./schemas";

export const TOOL_ERROR_MESSAGES = {
  TEXT_REQUIRED: "Contract text is required.",
  INPUT_TOO_LARGE: `Text input exceeds the limit of ${MAX_TEXT_INPUT_BYTES} bytes (8 MiB) measured as UTF-8.`,
  ALLOWED_ROOTS_NOT_CONFIGURED:
    "File analysis is disabled because KLARITEE_FOCUS_MCP_ALLOWED_ROOTS is not set. Set it to a JSON array of absolute directory paths.",
  ALLOWED_ROOTS_INVALID:
    "File analysis is disabled because KLARITEE_FOCUS_MCP_ALLOWED_ROOTS is invalid. See the server's stderr for the rule that failed.",
  PATH_NOT_ABSOLUTE: "The path must be an absolute local file path.",
  PATH_FORM_REJECTED:
    "The path form is not accepted. URLs, device paths, glob patterns and paths containing NUL characters are refused.",
  PATH_OUTSIDE_ALLOWED_ROOTS: "The file is outside the configured allowed roots.",
  FILE_NOT_FOUND: "The file does not exist.",
  NOT_A_REGULAR_FILE: "The path does not refer to a regular file.",
  FILE_UNREADABLE: "The file could not be read.",
  UNSUPPORTED_FILE_TYPE: EXTRACTION_MESSAGES.unsupported,
  ENGINE_FAILURE: "Contract analysis failed.",
  ANALYSIS_NOT_AVAILABLE:
    "This analysis is not available on this connection. It was released, expired after 30 idle minutes, was evicted, or was never created here. Run focus_analyze_contract_text or focus_analyze_contract_file again to get a new analysisId.",
  TERM_IDS_REQUIRED: "The term_details view requires termIds. Take termIds from the term_index view.",
  INVALID_TERM_ID:
    "One or more termIds were not recognized in this analysis. Take termIds from the term_index view of the same analysisId.",
  FILTER_NOT_SUPPORTED_FOR_VIEW:
    "A filter was given that this view does not support. term_index accepts termIds and categories. term_details accepts termIds only. occurrences accepts termIds, categories, offsetStart and offsetEnd.",
  INVALID_OFFSET_RANGE: "offsetStart must be less than or equal to offsetEnd.",
  TOO_MANY_TERM_IDS: `At most ${MAX_TERM_IDS_PER_QUERY} termIds are accepted per query.`,
  CURSOR_MALFORMED: "The cursor is malformed. Use nextCursor exactly as a previous page returned it, or omit cursor to start from the first page.",
  CURSOR_VERSION_UNSUPPORTED: "The cursor version is not supported by this server. Omit cursor to start from the first page.",
  CURSOR_ANALYSIS_MISMATCH: "The cursor was issued for a different analysisId.",
  CURSOR_QUERY_MISMATCH:
    "The cursor was issued for a different view or different filters. Repeat the exact view and filters of the page that returned it, or omit cursor to start a new query.",
  CURSOR_OUT_OF_RANGE: "The cursor points outside this query's results. Omit cursor to start from the first page.",
  ITEM_TOO_LARGE: `A single result item exceeds the page ceiling of ${PAGE_HARD_BYTES} bytes and cannot be returned without truncation.`,
  RESPONSE_TOO_LARGE: `The response would exceed the ceiling of ${RESPONSE_HARD_BYTES} bytes. Request fewer items with maxItems.`,
} as const;

export type FocusToolErrorCode = keyof typeof TOOL_ERROR_MESSAGES | DocumentExtractionFailureCode;

export type FocusToolError = { code: FocusToolErrorCode; message: string };

export function toolError(code: keyof typeof TOOL_ERROR_MESSAGES): FocusToolError {
  return { code, message: TOOL_ERROR_MESSAGES[code] };
}

/** The fixed text form of a refusal: "Error <CODE>: <message>". Parse it with parseToolErrorText. */
export function toolErrorText(error: FocusToolError): string {
  return `Error ${error.code}: ${error.message}`;
}

/**
 * An MCP tool error result: isError with one text block and no structuredContent. The MCP
 * specification requires any structuredContent to conform to the tool's outputSchema, and some
 * clients validate error results too, so a refusal carries its code in the text block only.
 */
export function toolErrorResult(error: FocusToolError): CallToolResult {
  return { isError: true, content: [{ type: "text", text: toolErrorText(error) }] };
}

/**
 * Reads the code and message back from a refusal's text block, or undefined when it is not exactly
 * one line of the form "Error <CODE>: <message>".
 */
export function parseToolErrorText(text: string): FocusToolError | undefined {
  const match = /^Error ([A-Z][A-Z0-9_]*): ([^\r\n]+)$/.exec(text);
  if (!match) return undefined;
  return { code: match[1] as FocusToolErrorCode, message: match[2] };
}
