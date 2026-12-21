/**
 * Klaritee Focus MCP: the text content block of each successful result.
 *
 * Some MCP hosts show the model only the text content block, so the text must carry the bounded
 * result itself: which analysis, which view, the items on this page, whether more exist and the
 * exact next call. It is a compact line rendering of the same bounded result, never a second copy
 * of the JSON. It is deterministic: the same result always renders to the same text.
 *
 * Strings that can contain line breaks or quotes are rendered with JSON string escaping.
 */

import { canonicalJson } from "../../src/craneShoree/proof/canonicalHash";
import { occurrenceCountLabel } from "../../src/craneShoree/presentation/buildTermHighlights";
import type { FocusCapabilities } from "./capabilities";
import type { ReceiptVerification } from "./verifyReceipt";
import type { AnalysisOverview } from "./projectAnalysis";
import type { OccurrenceItem, QueryPage, TermDetailItem } from "./queryAnalysis";
import type { TermIndexItem } from "./projectAnalysis";

const quote = (value: string): string => JSON.stringify(value);

function receiptLines(receipts: AnalysisOverview["receipts"]): string[] {
  return [
    `inputHash ${receipts.inputHash}`,
    `registryHash ${receipts.registryHash}`,
    `occurrencesHash ${receipts.occurrencesHash}`,
    `deterministicOutputHash ${receipts.deterministicOutputHash}`,
  ];
}

function termIndexLine(item: TermIndexItem): string {
  return `${item.termId} | ${quote(item.canonicalTerm)} | ${item.category} | ${occurrenceCountLabel(item.occurrenceCount)} | first at ${item.firstStartOffset}`;
}

function termDetailLines(item: TermDetailItem): string[] {
  return [
    termIndexLine(item),
    `  technicalDefinition ${quote(item.technicalDefinition)}`,
    `  plainDefinition ${quote(item.plainDefinition)}`,
    `  whyItMatters ${quote(item.whyItMatters)}`,
    `  inspectNearby ${canonicalJson(item.inspectNearby)}`,
  ];
}

function occurrenceLine(item: OccurrenceItem): string {
  return `${item.occurrenceId} | ${item.termId} | ${quote(item.matchedText)} | [${item.startOffset}, ${item.endOffset}) | ${item.category} | alias ${item.aliasId} | priority ${item.matchPriority}`;
}

export function renderOverview(overview: AnalysisOverview): string {
  const lines = [
    `Klaritee Focus analysis ${overview.analysisId}`,
    `Registry ${overview.registry.registryName} ${overview.registry.registryVersion}`,
    ...receiptLines(overview.receipts),
    `Occurrences ${overview.counts.occurrenceCount}. Unique terms ${overview.counts.uniqueTermCount}.`,
    "Categories (terms, occurrences):",
    ...overview.counts.categoryCounts.map(
      (count) =>
        `  ${count.category} ${count.termCount} term${count.termCount === 1 ? "" : "s"}, ${occurrenceCountLabel(count.occurrenceCount)}`,
    ),
    `Term index preview: ${overview.termIndexPreview.items.length} of ${overview.termIndexPreview.totalTerms} terms, in order of first appearance.`,
    "termId | canonicalTerm | category | occurrences | first offset",
    ...overview.termIndexPreview.items.map(termIndexLine),
    overview.termIndexPreview.hasMore
      ? "More terms exist beyond this preview."
      : "This preview lists every recognized term.",
    `Next: ${overview.nextStep.instructions}`,
    `Example: focus_query_analysis ${canonicalJson({ analysisId: overview.analysisId, view: "term_index" })}`,
  ];
  return lines.join("\n");
}

export function renderQueryPage(page: QueryPage): string {
  const { startIndex, itemCount, totalMatchingItems, hasMore, nextCursor, payloadBytes, pageHash } = page.page;
  const filters = canonicalJson(page.query.filters);
  const header = [
    `Klaritee Focus analysis ${page.analysisId}`,
    `View ${page.view}. Filters ${filters}.`,
    itemCount === 0
      ? `No items match. Total matching ${totalMatchingItems}.`
      : `Items ${startIndex + 1} to ${startIndex + itemCount} of ${totalMatchingItems}. Payload ${payloadBytes} bytes.`,
    `queryHash ${page.query.queryHash}`,
    `pageHash ${pageHash}`,
    `deterministicOutputHash ${page.receipts.deterministicOutputHash}`,
  ];

  let body: string[];
  if (page.view === "occurrences") {
    body = [
      "occurrenceId | termId | matchedText | [start, end) | category | alias | priority",
      ...(page.items as OccurrenceItem[]).map(occurrenceLine),
    ];
  } else if (page.view === "term_details") {
    body = (page.items as TermDetailItem[]).flatMap(termDetailLines);
  } else {
    body = [
      "termId | canonicalTerm | category | occurrences | first offset",
      ...(page.items as TermIndexItem[]).map(termIndexLine),
    ];
  }

  const nextArguments: Record<string, unknown> = { analysisId: page.analysisId, view: page.view, ...page.query.filters };
  const footer = hasMore && nextCursor !== undefined
    ? [
        "More items exist. Request the next page only if your task needs it:",
        `focus_query_analysis ${canonicalJson({ ...nextArguments, cursor: nextCursor })}`,
      ]
    : ["This is the last page of this query."];

  return [...header, ...body, ...footer].join("\n");
}

export function renderVerification(verification: ReceiptVerification): string {
  return [
    `Receipt verification: ${verification.verified ? "VERIFIED. All four hashes match." : "NOT VERIFIED. At least one hash does not match."}`,
    `Registry ${verification.registry.registryName} ${verification.registry.registryVersion}`,
    ...verification.checks.map(
      (check) => `${check.field} ${check.match ? "match" : "MISMATCH"} expected ${check.expected} recomputed ${check.actual}`,
    ),
  ].join("\n");
}

export function renderRelease(analysisId: string): string {
  return `Analysis ${analysisId} released. No state for this analysisId remains on this connection.`;
}

export function renderCapabilities(capabilities: FocusCapabilities): string {
  const { registry, input, pagination, analysisState } = capabilities;
  return [
    `${capabilities.server.name} ${capabilities.server.version}. ${capabilities.purpose}`,
    `Registry ${registry.registryName} ${registry.registryVersion}, registryHash ${registry.registryHash}, ${registry.enabledTermCount} enabled terms, ${registry.aliasCount} aliases, ${registry.categoryCount} categories.`,
    "Workflow:",
    ...capabilities.workflow.map((step) => `  ${step}`),
    "Query views:",
    ...capabilities.queryViews.map((view) => `  ${view.view}: ${view.returns} Filters: ${view.filters.join(", ")}.`),
    `Limits: text ${input.maxTextBytes} bytes, file ${input.maxFileBytes} bytes (${input.supportedFileFormats.join(", ")}), ${input.maxTermIdsPerQuery} termIds per query. File analysis roots: ${input.allowedRootsStatus}.`,
    `Pages: target ${pagination.pageTargetBytes} bytes, ceiling ${pagination.pageHardBytes} bytes, complete response ceiling ${pagination.responseHardBytes} bytes, ${pagination.defaultPageItems} items by default, ${pagination.maxPageItems} at most.`,
    `Analysis state: ${analysisState.scope} At most ${analysisState.maxAnalyses} analyses, released after ${analysisState.idleExpirySeconds} idle seconds.`,
    ...capabilities.contextUse,
    `Does not provide: ${capabilities.boundaries.doesNotProvide.join(", ")}.`,
  ].join("\n");
}
