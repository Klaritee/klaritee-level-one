/**
 * Klaritee Focus MCP: the one analysis path every MCP analysis tool uses.
 *
 * Runs the Focus engine, runCraneShoreeTermAnalysis(), the call POST /api/analyze/contract makes.
 * The compact term index is built directly from the occurrence ledger by buildTermIndex(), which
 * shares its ordering rule with the Focus grouping, buildTermGroups(). No term groups are built.
 * The engine result is reduced at once to the StoredAnalysis below and then dropped.
 *
 * Nothing is derived beyond counting and ordering the engine's own ledger. Every receipt,
 * occurrence and term value is the engine's own.
 */

import { runCraneShoreeTermAnalysis } from "../../src/craneShoree/engine/runCraneShoreeTermAnalysis";
import { buildTermIndex } from "../../src/craneShoree/presentation/termOrder";
import { CONTRACT_TERM_CATEGORY_METADATA, type ContractTermCategory } from "../../src/craneShoree/terms/categories";
import { CRANE_SHOREE_REGISTRY_ID, CRANE_SHOREE_REGISTRY_VERSION } from "../../src/craneShoree/terms/registry";
import type { ContractTermOccurrence } from "../../src/craneShoree/terms/types";
import {
  ANALYSIS_ID_PREFIX,
  MAX_TEXT_INPUT_BYTES,
  QUERY_VIEWS,
  SCHEMA_VERSION,
  TERM_INDEX_PREVIEW_ITEMS,
  utf8ByteLength,
  type QueryView,
} from "../schemas";
import { toolError, type FocusToolError } from "../toolErrors";

export type Receipts = {
  inputHash: string;
  registryHash: string;
  occurrencesHash: string;
  deterministicOutputHash: string;
};

export type TermIndexItem = {
  termId: string;
  canonicalTerm: string;
  category: ContractTermCategory;
  occurrenceCount: number;
  firstStartOffset: number;
};

export type CategoryCount = { category: ContractTermCategory; termCount: number; occurrenceCount: number };

/** Everything the store keeps for one analysis. No sourceText, no groups, no path, no filename. */
export type StoredAnalysis = {
  readonly analysisId: string;
  readonly receipts: Readonly<Receipts>;
  readonly occurrenceCount: number;
  readonly uniqueTermCount: number;
  readonly categoryCounts: readonly CategoryCount[];
  /** The engine's ordered occurrence ledger. */
  readonly occurrences: readonly ContractTermOccurrence[];
  /** Compact term index in the authoritative term order shared with buildTermGroups(). */
  readonly termIndex: readonly TermIndexItem[];
  /** termId -> position in termIndex. */
  readonly termPosition: ReadonlyMap<string, number>;
};

export type AnalysisOverview = {
  schemaVersion: typeof SCHEMA_VERSION;
  analysisId: string;
  registry: { registryName: string; registryVersion: string };
  receipts: Receipts;
  counts: { occurrenceCount: number; uniqueTermCount: number; categoryCounts: CategoryCount[] };
  termIndexPreview: { items: TermIndexItem[]; totalTerms: number; hasMore: boolean };
  availableViews: QueryView[];
  nextStep: { tool: "focus_query_analysis"; instructions: string };
};

export const REGISTRY_IDENTITY = Object.freeze({
  registryName: CRANE_SHOREE_REGISTRY_ID,
  registryVersion: CRANE_SHOREE_REGISTRY_VERSION,
});

/**
 * The refusal for a text input, if any. The size is checked first so oversized input is refused
 * before any other work is done on it. Blank text is refused exactly as the API refuses it.
 */
export function checkTextInput(text: string): FocusToolError | undefined {
  if (utf8ByteLength(text) > MAX_TEXT_INPUT_BYTES) return toolError("INPUT_TOO_LARGE");
  if (!text.trim()) return toolError("TEXT_REQUIRED");
  return undefined;
}

export function analysisIdFor(deterministicOutputHash: string): string {
  return `${ANALYSIS_ID_PREFIX}${deterministicOutputHash}`;
}

/**
 * A copy of a string that shares no storage with the string it came from. V8 may represent a
 * substring as a view that keeps its parent string alive; matchedText is a substring of the
 * analyzed text, so it is copied before it is stored. UTF-16LE round-trips every code unit,
 * lone surrogates included, so the value is unchanged.
 */
function detachedCopy(value: string): string {
  return Buffer.from(value, "utf16le").toString("utf16le");
}

/** Runs the engine and reduces its result to a StoredAnalysis. May throw on engine failure. */
export function buildStoredAnalysis(text: string): StoredAnalysis {
  const result = runCraneShoreeTermAnalysis(text);

  const occurrences = Object.freeze(
    result.occurrences.map((occurrence) =>
      Object.freeze({
        occurrenceId: occurrence.occurrenceId,
        termId: occurrence.termId,
        canonicalTerm: occurrence.canonicalTerm,
        matchedText: detachedCopy(occurrence.matchedText),
        category: occurrence.category,
        startOffset: occurrence.startOffset,
        endOffset: occurrence.endOffset,
        aliasId: occurrence.aliasId,
        matchPriority: occurrence.matchPriority,
      }),
    ),
  );

  const termIndex = Object.freeze(
    buildTermIndex(result.occurrences).map((entry) =>
      Object.freeze({
        termId: entry.termId,
        canonicalTerm: entry.canonicalTerm,
        category: entry.category,
        occurrenceCount: entry.occurrenceCount,
        firstStartOffset: entry.firstStartOffset,
      }),
    ),
  );

  const termPosition = new Map(termIndex.map((item, position) => [item.termId, position]));

  const perCategory = new Map<ContractTermCategory, CategoryCount>();
  for (const item of termIndex) {
    const current = perCategory.get(item.category) ?? { category: item.category, termCount: 0, occurrenceCount: 0 };
    current.termCount += 1;
    current.occurrenceCount += item.occurrenceCount;
    perCategory.set(item.category, current);
  }
  const categoryCounts = Object.freeze(
    CONTRACT_TERM_CATEGORY_METADATA.flatMap((entry) => {
      const count = perCategory.get(entry.id);
      return count ? [Object.freeze(count)] : [];
    }),
  );

  return Object.freeze({
    analysisId: analysisIdFor(result.deterministicOutputHash),
    receipts: Object.freeze({
      inputHash: result.inputHash,
      registryHash: result.registryHash,
      occurrencesHash: result.occurrencesHash,
      deterministicOutputHash: result.deterministicOutputHash,
    }),
    occurrenceCount: result.occurrenceCount,
    uniqueTermCount: result.uniqueTermCount,
    categoryCounts,
    occurrences,
    termIndex,
    termPosition,
  });
}

export function receiptsOf(analysis: StoredAnalysis): Receipts {
  return { ...analysis.receipts };
}

/** The bounded overview an analysis tool returns. */
export function buildOverview(analysis: StoredAnalysis): AnalysisOverview {
  const preview = analysis.termIndex.slice(0, TERM_INDEX_PREVIEW_ITEMS).map((item) => ({ ...item }));
  return {
    schemaVersion: SCHEMA_VERSION,
    analysisId: analysis.analysisId,
    registry: { ...REGISTRY_IDENTITY },
    receipts: receiptsOf(analysis),
    counts: {
      occurrenceCount: analysis.occurrenceCount,
      uniqueTermCount: analysis.uniqueTermCount,
      categoryCounts: analysis.categoryCounts.map((count) => ({ ...count })),
    },
    termIndexPreview: {
      items: preview,
      totalTerms: analysis.termIndex.length,
      hasMore: analysis.termIndex.length > preview.length,
    },
    availableViews: [...QUERY_VIEWS],
    nextStep: {
      tool: "focus_query_analysis",
      instructions:
        "Call focus_query_analysis with this analysisId. Use view term_index to list recognized terms, filtered by categories or termIds when your task allows. Use view term_details with up to 20 termIds for registered definitions. Use view occurrences with termIds, categories or an offset range for exact occurrence records. Request further pages with nextCursor only when your task needs them. Call focus_release_analysis when you are done.",
    },
  };
}
