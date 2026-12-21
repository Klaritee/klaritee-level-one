/**
 * Klaritee Focus MCP: deterministic pagination cursors.
 *
 *   cursor   = base64url( canonicalJson({ v, analysisId, view, queryHash, next, checksum }) )
 *   checksum = sha256( canonicalJson({ v, analysisId, view, queryHash, next }) )
 *
 * The same page of the same query always yields the same cursor. A cursor holds no contract
 * content: only the analysisId (a receipt hash), the view name, the queryHash and the next index.
 *
 * The checksum detects corruption and accidental edits. It is not a signature, it is not keyed and
 * it authenticates nothing: anyone can compute a valid cursor. That is safe because a cursor only
 * selects a start position inside a query the caller is already allowed to run.
 *
 * Validation order and codes:
 *   CURSOR_MALFORMED            not canonical base64url, not canonical JSON, wrong shape, bad checksum
 *   CURSOR_VERSION_UNSUPPORTED  v is not CURSOR_VERSION
 *   CURSOR_ANALYSIS_MISMATCH    issued for another analysisId
 *   CURSOR_QUERY_MISMATCH       issued for another view or other filters
 *   CURSOR_OUT_OF_RANGE         next is not inside this query's results
 */

import { canonicalJson, hashCanonical } from "../../src/craneShoree/proof/canonicalHash";
import type { QueryView } from "../schemas";

export const CURSOR_VERSION = 1;

export type CursorState = { analysisId: string; view: QueryView; queryHash: string; next: number };

export type CursorErrorCode =
  | "CURSOR_MALFORMED"
  | "CURSOR_VERSION_UNSUPPORTED"
  | "CURSOR_ANALYSIS_MISMATCH"
  | "CURSOR_QUERY_MISMATCH"
  | "CURSOR_OUT_OF_RANGE";

const BASE64URL = /^[A-Za-z0-9_-]+$/;
const SHA256 = /^[0-9a-f]{64}$/;
const CURSOR_KEYS = ["analysisId", "checksum", "next", "queryHash", "v", "view"];

function checksumOf(state: CursorState & { v: number }): string {
  return hashCanonical({
    v: state.v,
    analysisId: state.analysisId,
    view: state.view,
    queryHash: state.queryHash,
    next: state.next,
  });
}

export function encodeCursor(state: CursorState): string {
  const body = { v: CURSOR_VERSION, ...state };
  return Buffer.from(canonicalJson({ ...body, checksum: checksumOf(body) }), "utf8").toString("base64url");
}

export type DecodeExpectation = {
  analysisId: string;
  view: QueryView;
  queryHash: string;
  totalMatchingItems: number;
};

export type DecodeResult = { ok: true; next: number } | { ok: false; code: CursorErrorCode };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function decodeCursor(cursor: string, expected: DecodeExpectation): DecodeResult {
  const malformed: DecodeResult = { ok: false, code: "CURSOR_MALFORMED" };
  if (!BASE64URL.test(cursor)) return malformed;

  const bytes = Buffer.from(cursor, "base64url");
  if (bytes.toString("base64url") !== cursor) return malformed;
  const json = bytes.toString("utf8");
  if (!Buffer.from(json, "utf8").equals(bytes)) return malformed;

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return malformed;
  }
  if (!isRecord(parsed)) return malformed;

  // The version is read first so a future cursor format is reported as unsupported, not malformed.
  if (typeof parsed.v !== "number") return malformed;
  if (parsed.v !== CURSOR_VERSION) return { ok: false, code: "CURSOR_VERSION_UNSUPPORTED" };

  const keys = Object.keys(parsed).sort();
  if (keys.length !== CURSOR_KEYS.length || keys.some((key, index) => key !== CURSOR_KEYS[index])) return malformed;
  const { analysisId, view, queryHash, next, checksum } = parsed;
  if (
    typeof analysisId !== "string" ||
    typeof view !== "string" ||
    typeof queryHash !== "string" ||
    !SHA256.test(queryHash) ||
    typeof checksum !== "string" ||
    typeof next !== "number" ||
    !Number.isSafeInteger(next)
  ) {
    return malformed;
  }

  let canonical: string;
  try {
    canonical = canonicalJson(parsed);
  } catch {
    return malformed;
  }
  if (canonical !== json) return malformed;

  const state = { v: CURSOR_VERSION, analysisId, view: view as QueryView, queryHash, next };
  if (checksum !== checksumOf(state)) return malformed;

  if (analysisId !== expected.analysisId) return { ok: false, code: "CURSOR_ANALYSIS_MISMATCH" };
  if (view !== expected.view || queryHash !== expected.queryHash) return { ok: false, code: "CURSOR_QUERY_MISMATCH" };
  // A cursor is only issued when more items exist, so next is always inside [1, total - 1].
  if (next < 1 || next >= expected.totalMatchingItems) return { ok: false, code: "CURSOR_OUT_OF_RANGE" };
  return { ok: true, next };
}
