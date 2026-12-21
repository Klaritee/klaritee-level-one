/**
 * Klaritee Focus MCP: targeted, byte-bounded retrieval from a stored analysis.
 *
 * Views
 *   term_index    termId, canonicalTerm, category, occurrenceCount, firstStartOffset
 *   term_details  the term_index fields plus technicalDefinition, plainDefinition, whyItMatters,
 *                 inspectNearby, joined from the registry by termId exactly as buildTermGroups() does
 *   occurrences   the engine's occurrence records, unchanged, in ledger order
 *
 * Filters are normalized before use (termIds de-duplicated and sorted by UTF-16 code unit,
 * categories de-duplicated in registry order, absent filters omitted), so the same request always
 * has the same identity. A filter that does not apply to the view is refused, never ignored.
 *
 * Page payload = the canonical JSON of the complete structured page (envelope, receipts, query,
 * page metadata including nextCursor, and items), without the payloadBytes field itself, measured
 * in UTF-8 bytes. Items are appended one at a time and the proposed page is serialized and measured
 * before each append. A page stops before it would exceed PAGE_TARGET_BYTES. A single item larger than the target is returned
 * alone when it fits PAGE_HARD_BYTES. A single item larger than PAGE_HARD_BYTES is refused with
 * ITEM_TOO_LARGE. Nothing is truncated.
 *
 *   queryHash = sha256(canonicalJson({ schemaVersion, analysisId, view, filters }))
 *   pageHash  = sha256(canonicalJson({ schemaVersion, analysisId, view, filters, startIndex,
 *                                      itemCount, totalMatchingItems, items, nextCursor? }))
 */

import { canonicalJson, hashCanonical } from "../../src/craneShoree/proof/canonicalHash";
import { CONTRACT_TERM_CATEGORY_METADATA, type ContractTermCategory } from "../../src/craneShoree/terms/categories";
import { CRANE_SHOREE_TERM_REGISTRY } from "../../src/craneShoree/terms/registry";
import type { ContractTermEntry, ContractTermOccurrence } from "../../src/craneShoree/terms/types";
import {
  DEFAULT_PAGE_ITEMS,
  MAX_TERM_IDS_PER_QUERY,
  PAGE_HARD_BYTES,
  PAGE_TARGET_BYTES,
  SCHEMA_VERSION,
  utf8ByteLength,
  type QueryView,
} from "../schemas";
import { toolError, type FocusToolError } from "../toolErrors";
import { decodeCursor, encodeCursor } from "./cursor";
import { receiptsOf, type Receipts, type StoredAnalysis, type TermIndexItem } from "./projectAnalysis";

export type QueryRequest = {
  analysisId: string;
  view: QueryView;
  termIds?: string[];
  categories?: ContractTermCategory[];
  offsetStart?: number;
  offsetEnd?: number;
  cursor?: string;
  maxItems?: number;
};

export type QueryFilters = {
  termIds?: string[];
  categories?: ContractTermCategory[];
  offsetStart?: number;
  offsetEnd?: number;
};

export type TermDetailItem = TermIndexItem & {
  technicalDefinition: string;
  plainDefinition: string;
  whyItMatters: string;
  inspectNearby: string[];
};

export type OccurrenceItem = ContractTermOccurrence;

export type QueryItem = TermIndexItem | TermDetailItem | OccurrenceItem;

export type QueryPage = {
  schemaVersion: typeof SCHEMA_VERSION;
  analysisId: string;
  view: QueryView;
  receipts: Receipts;
  query: { filters: QueryFilters; queryHash: string };
  page: {
    startIndex: number;
    itemCount: number;
    totalMatchingItems: number;
    hasMore: boolean;
    nextCursor?: string;
    payloadBytes: number;
    pageHash: string;
  };
  items: QueryItem[];
};

export type QueryResult = { ok: true; page: QueryPage } | { ok: false; error: FocusToolError };

const SUPPORTED_FILTERS: Record<QueryView, ReadonlySet<keyof QueryFilters>> = {
  term_index: new Set(["termIds", "categories"]),
  term_details: new Set(["termIds"]),
  occurrences: new Set(["termIds", "categories", "offsetStart", "offsetEnd"]),
};

const CATEGORY_ORDER = new Map(CONTRACT_TERM_CATEGORY_METADATA.map((entry, index) => [entry.id, index]));

let registryById: ReadonlyMap<string, ContractTermEntry> | undefined;
function registryEntry(termId: string): ContractTermEntry | undefined {
  registryById ??= new Map(CRANE_SHOREE_TERM_REGISTRY.map((entry) => [entry.termId, entry]));
  return registryById.get(termId);
}

const compareCodeUnits = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Normalizes and validates filters against the view and the analysis. */
export function normalizeFilters(
  analysis: StoredAnalysis,
  request: QueryRequest,
): { ok: true; filters: QueryFilters } | { ok: false; error: FocusToolError } {
  const supported = SUPPORTED_FILTERS[request.view];
  const given: (keyof QueryFilters)[] = [];
  if (request.termIds !== undefined) given.push("termIds");
  if (request.categories !== undefined) given.push("categories");
  if (request.offsetStart !== undefined) given.push("offsetStart");
  if (request.offsetEnd !== undefined) given.push("offsetEnd");
  if (given.some((filter) => !supported.has(filter))) {
    return { ok: false, error: toolError("FILTER_NOT_SUPPORTED_FOR_VIEW") };
  }

  const filters: QueryFilters = {};

  if (request.termIds !== undefined) {
    const termIds = [...new Set(request.termIds)].sort(compareCodeUnits);
    if (termIds.length > MAX_TERM_IDS_PER_QUERY) return { ok: false, error: toolError("TOO_MANY_TERM_IDS") };
    if (termIds.some((termId) => !analysis.termPosition.has(termId))) {
      return { ok: false, error: toolError("INVALID_TERM_ID") };
    }
    filters.termIds = termIds;
  } else if (request.view === "term_details") {
    return { ok: false, error: toolError("TERM_IDS_REQUIRED") };
  }

  if (request.categories !== undefined) {
    filters.categories = [...new Set(request.categories)].sort(
      (a, b) => (CATEGORY_ORDER.get(a) ?? 0) - (CATEGORY_ORDER.get(b) ?? 0),
    );
  }

  if (request.offsetStart !== undefined && request.offsetEnd !== undefined && request.offsetStart > request.offsetEnd) {
    return { ok: false, error: toolError("INVALID_OFFSET_RANGE") };
  }
  if (request.offsetStart !== undefined) filters.offsetStart = request.offsetStart;
  if (request.offsetEnd !== undefined) filters.offsetEnd = request.offsetEnd;

  return { ok: true, filters };
}

export function computeQueryHash(analysisId: string, view: QueryView, filters: QueryFilters): string {
  return hashCanonical({ schemaVersion: SCHEMA_VERSION, analysisId, view, filters });
}

function termDetail(item: TermIndexItem): TermDetailItem {
  // Same join and same fallback as buildTermGroups().
  const entry = registryEntry(item.termId);
  return {
    ...item,
    technicalDefinition: entry?.technicalDefinition ?? "",
    plainDefinition: entry?.plainDefinition ?? "",
    whyItMatters: entry?.whyItMatters ?? "",
    inspectNearby: [...(entry?.inspectNearby ?? [])],
  };
}

function occurrenceItem(occurrence: ContractTermOccurrence): OccurrenceItem {
  return {
    occurrenceId: occurrence.occurrenceId,
    termId: occurrence.termId,
    canonicalTerm: occurrence.canonicalTerm,
    matchedText: occurrence.matchedText,
    category: occurrence.category,
    startOffset: occurrence.startOffset,
    endOffset: occurrence.endOffset,
    aliasId: occurrence.aliasId,
    matchPriority: occurrence.matchPriority,
  };
}

/**
 * The ordered list of positions that match the filters. Items are built lazily per page so a
 * query never materializes more than one page of output.
 */
function matchingSource(
  analysis: StoredAnalysis,
  view: QueryView,
  filters: QueryFilters,
): { total: number; itemAt: (index: number) => QueryItem } {
  const termSet = filters.termIds ? new Set(filters.termIds) : undefined;
  const categorySet = filters.categories ? new Set(filters.categories) : undefined;

  if (view === "occurrences") {
    const matches: ContractTermOccurrence[] = [];
    for (const occurrence of analysis.occurrences) {
      if (termSet && !termSet.has(occurrence.termId)) continue;
      if (categorySet && !categorySet.has(occurrence.category)) continue;
      if (filters.offsetStart !== undefined && occurrence.startOffset < filters.offsetStart) continue;
      if (filters.offsetEnd !== undefined && occurrence.endOffset > filters.offsetEnd) continue;
      matches.push(occurrence);
    }
    return { total: matches.length, itemAt: (index) => occurrenceItem(matches[index]) };
  }

  const terms = analysis.termIndex.filter(
    (item) => (!termSet || termSet.has(item.termId)) && (!categorySet || categorySet.has(item.category)),
  );
  if (view === "term_details") return { total: terms.length, itemAt: (index) => termDetail(terms[index]) };
  return { total: terms.length, itemAt: (index) => ({ ...terms[index] }) };
}

export function computePageHash(input: {
  analysisId: string;
  view: QueryView;
  filters: QueryFilters;
  startIndex: number;
  itemCount: number;
  totalMatchingItems: number;
  items: readonly QueryItem[];
  nextCursor?: string;
}): string {
  const body: Record<string, unknown> = {
    schemaVersion: SCHEMA_VERSION,
    analysisId: input.analysisId,
    view: input.view,
    filters: input.filters,
    startIndex: input.startIndex,
    itemCount: input.itemCount,
    totalMatchingItems: input.totalMatchingItems,
    items: input.items,
  };
  if (input.nextCursor !== undefined) body.nextCursor = input.nextCursor;
  return hashCanonical(body);
}

export type PageLimits = { targetBytes: number; hardBytes: number };

const PAGE_HASH_PLACEHOLDER = "0".repeat(64);

/**
 * The page payload size: UTF-8 bytes of the canonical JSON of the complete structured page, with
 * the payloadBytes field itself left out (a value cannot contain its own size).
 */
export function measurePayload(page: QueryPage): number {
  const { payloadBytes: _omitted, ...pageFields } = page.page;
  void _omitted;
  return utf8ByteLength(canonicalJson({ ...page, page: pageFields }));
}

const DEFAULT_LIMITS: PageLimits = { targetBytes: PAGE_TARGET_BYTES, hardBytes: PAGE_HARD_BYTES };

/** Runs one query against a stored analysis. Never fetches a following page by itself. */
export function queryAnalysis(
  analysis: StoredAnalysis,
  request: QueryRequest,
  limits: PageLimits = DEFAULT_LIMITS,
): QueryResult {
  const normalized = normalizeFilters(analysis, request);
  if (!normalized.ok) return normalized;
  const { filters } = normalized;
  const { view } = request;
  const queryHash = computeQueryHash(analysis.analysisId, view, filters);
  const source = matchingSource(analysis, view, filters);

  let startIndex = 0;
  if (request.cursor !== undefined) {
    const decoded = decodeCursor(request.cursor, {
      analysisId: analysis.analysisId,
      view,
      queryHash,
      totalMatchingItems: source.total,
    });
    if (!decoded.ok) return { ok: false, error: toolError(decoded.code) };
    startIndex = decoded.next;
  }

  const maxItems = request.maxItems ?? DEFAULT_PAGE_ITEMS;

  // Builds the complete structured page for the given items. pageHash is a placeholder of the same
  // length while measuring, so the measured size equals the final size exactly.
  const assemble = (items: QueryItem[], finalHash: boolean): QueryPage => {
    const next = startIndex + items.length;
    const nextCursor =
      next < source.total ? encodeCursor({ analysisId: analysis.analysisId, view, queryHash, next }) : undefined;
    const pageHash = finalHash
      ? computePageHash({
          analysisId: analysis.analysisId,
          view,
          filters,
          startIndex,
          itemCount: items.length,
          totalMatchingItems: source.total,
          items,
          nextCursor,
        })
      : PAGE_HASH_PLACEHOLDER;
    return {
      schemaVersion: SCHEMA_VERSION,
      analysisId: analysis.analysisId,
      view,
      receipts: receiptsOf(analysis),
      query: { filters, queryHash },
      page: {
        startIndex,
        itemCount: items.length,
        totalMatchingItems: source.total,
        hasMore: nextCursor !== undefined,
        ...(nextCursor !== undefined ? { nextCursor } : {}),
        payloadBytes: 0,
        pageHash,
      },
      items,
    };
  };

  const items: QueryItem[] = [];
  let payloadBytes = measurePayload(assemble(items, false));
  for (let index = startIndex; index < source.total && items.length < maxItems; index += 1) {
    const proposedItems = [...items, source.itemAt(index)];
    const proposed = measurePayload(assemble(proposedItems, false));
    if (proposed > limits.targetBytes) {
      if (items.length > 0) break;
      if (proposed > limits.hardBytes) return { ok: false, error: toolError("ITEM_TOO_LARGE") };
      items.push(proposedItems[0]);
      payloadBytes = proposed;
      break;
    }
    items.push(proposedItems[proposedItems.length - 1]);
    payloadBytes = proposed;
  }

  const page = assemble(items, true);
  page.page.payloadBytes = payloadBytes;
  return { ok: true, page };
}
