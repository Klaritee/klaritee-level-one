// Crane & Shoree — Proof View presentation adapter.
//
// Presentation-only transforms of existing analysis output. No React, no browser
// APIs, no hash computation, no legal conclusions.

import {
  CONTRACT_TERM_CATEGORY_METADATA,
  type ContractTermCategory,
} from "../terms/categories";
import { CRANE_SHOREE_TERM_REGISTRY, CRANE_SHOREE_REGISTRY_ID, CRANE_SHOREE_REGISTRY_VERSION } from "../terms/registry";
import type {
  ContractTermAlias,
  ContractTermEntry,
  ContractTermMatchMode,
  ContractTermOccurrence,
  CraneShoreeTermAnalysisResult,
} from "../terms/types";

export type CraneShoreeResultsView = "basic" | "pretentious";

export const MISSING_FIELD_DISPLAY = "—";

export type CraneShoreeOverviewMetric = {
  id: string;
  label: string;
  value: string;
  rawValue?: number;
  description?: string;
};

export type CraneShoreeIdentityRow = {
  id: string;
  label: string;
  value: string;
};

export type CraneShoreeHashRow = {
  id: string;
  label: string;
  value: string;
};

export type CraneShoreeContractOverviewModel = {
  metrics: readonly CraneShoreeOverviewMetric[];
  registryIdentity: readonly CraneShoreeIdentityRow[];
  analysisIdentity: readonly CraneShoreeIdentityRow[];
  hashes: readonly CraneShoreeHashRow[];
};

function displayCount(value: number): string {
  return Number.isFinite(value) ? String(value) : MISSING_FIELD_DISPLAY;
}

function displayString(value: string | null | undefined): string {
  if (value === null || value === undefined || value === "") return MISSING_FIELD_DISPLAY;
  return value;
}

export function formatCopyAllHashes(rows: readonly CraneShoreeHashRow[]): string {
  return rows.map((row) => `${row.label}: ${row.value}`).join("\n");
}

export function buildCraneShoreeContractOverview(
  result: CraneShoreeTermAnalysisResult,
): CraneShoreeContractOverviewModel {
  const occurrenceCount =
    Number.isFinite(result.occurrenceCount) ? result.occurrenceCount : result.occurrences.length;
  const uniqueTermCount = Number.isFinite(result.uniqueTermCount)
    ? result.uniqueTermCount
    : new Set(result.occurrences.map((occurrence) => occurrence.termId)).size;
  const characterCount = result.sourceText.length;

  const metrics: CraneShoreeOverviewMetric[] = [
    {
      id: "occurrenceCount",
      label: "Detected occurrences",
      value: displayCount(occurrenceCount),
      rawValue: occurrenceCount,
      description: "Total recognized legal-term occurrences in reading order.",
    },
    {
      id: "uniqueTermCount",
      label: "Unique terms",
      value: displayCount(uniqueTermCount),
      rawValue: uniqueTermCount,
      description: "Distinct registry terms with at least one occurrence.",
    },
    {
      id: "characterCount",
      label: "Character count",
      value: displayCount(characterCount),
      rawValue: characterCount,
      description: "UTF-16 code units in the submitted source text (presentation metadata).",
    },
    {
      id: "registryVersion",
      label: "Registry version",
      value: CRANE_SHOREE_REGISTRY_VERSION,
      description: "Static legal-term registry version bound to this product.",
    },
  ];

  const registryIdentity: CraneShoreeIdentityRow[] = [
    { id: "registryId", label: "Registry ID", value: CRANE_SHOREE_REGISTRY_ID },
    { id: "registryVersion", label: "Registry version", value: CRANE_SHOREE_REGISTRY_VERSION },
  ];

  const analysisIdentity: CraneShoreeIdentityRow[] = [
    {
      id: "analysisType",
      label: "Analysis type",
      value: "Deterministic contract-term analysis",
    },
    {
      id: "matchOrdering",
      label: "Match ordering",
      value: "Reading order",
    },
    {
      id: "sourceOffsets",
      label: "Source offsets",
      value: "UTF-16, end-exclusive",
    },
    {
      id: "resultOccurrences",
      label: "Result occurrences",
      value: displayCount(occurrenceCount),
    },
    {
      id: "uniqueTerms",
      label: "Unique terms",
      value: displayCount(uniqueTermCount),
    },
  ];

  const hashSpecs = [
    { id: "inputHash", label: "Input hash", value: result.inputHash },
    { id: "registryHash", label: "Registry hash", value: result.registryHash },
    { id: "occurrencesHash", label: "Occurrences hash", value: result.occurrencesHash },
    {
      id: "deterministicOutputHash",
      label: "Deterministic output hash",
      value: result.deterministicOutputHash,
    },
  ] as const;

  const hashes: CraneShoreeHashRow[] = hashSpecs.flatMap((spec) => {
    if (typeof spec.value !== "string" || spec.value.length === 0) return [];
    return [{ id: spec.id, label: spec.label, value: spec.value }];
  });

  return {
    metrics,
    registryIdentity,
    analysisIdentity,
    hashes,
  };
}

export type CraneShoreeMatchedAliasSummary = {
  aliasId: string;
  text: string;
  matchMode: ContractTermMatchMode | null;
  caseSensitive: boolean | null;
  occurrenceCount: number;
  registryMetadataUnavailable: boolean;
};

export type CraneShoreeCategoryTermSummary = {
  termId: string;
  canonicalTerm: string;
  category: ContractTermCategory;
  occurrenceCount: number;
  firstStartOffset: number | null;
  firstEndOffset: number | null;
  firstMatchedText: string | null;
  matchPriority: number | null;
  version: string | null;
  enabled: boolean | null;
  technicalDefinition: string | null;
  plainDefinition: string | null;
  whyItMatters: string | null;
  inspectNearby: readonly string[];
  matchedAliases: readonly CraneShoreeMatchedAliasSummary[];
  matchModeSummary: string;
  registryMetadataUnavailable: boolean;
};

export type CraneShoreeCategorySummaryRow = {
  category: ContractTermCategory;
  label: string;
  description: string;
  occurrenceCount: number;
  uniqueTermCount: number;
  shareBps: number;
  shareLabel: string;
  highestFrequencyTerm: string | null;
  highestFrequencyTermCount: number;
  terms: readonly CraneShoreeCategoryTermSummary[];
};

export type CraneShoreeCategorySummaryModel = {
  totalConfiguredCategories: number;
  representedCategoryCount: number;
  zeroOccurrenceCategoryCount: number;
  totalOccurrences: number;
  categories: readonly CraneShoreeCategorySummaryRow[];
};

type TermAccumulator = {
  termId: string;
  canonicalTerm: string;
  category: ContractTermCategory;
  occurrences: ContractTermOccurrence[];
  aliasCounts: Map<string, number>;
};

function calculateShareBps(categoryOccurrenceCount: number, totalOccurrences: number): number {
  if (totalOccurrences === 0) return 0;
  return Math.round((categoryOccurrenceCount * 10_000) / totalOccurrences);
}

function formatShareBps(shareBps: number): string {
  return `${(shareBps / 100).toFixed(2)}%`;
}

function buildRegistryEntryByTermId(
  entries: readonly ContractTermEntry[] = CRANE_SHOREE_TERM_REGISTRY,
): ReadonlyMap<string, ContractTermEntry> {
  return new Map(entries.map((entry) => [entry.termId, entry]));
}

function buildAliasById(
  entries: readonly ContractTermEntry[] = CRANE_SHOREE_TERM_REGISTRY,
): ReadonlyMap<string, { alias: ContractTermAlias; entry: ContractTermEntry }> {
  const map = new Map<string, { alias: ContractTermAlias; entry: ContractTermEntry }>();
  for (const entry of entries) {
    for (const alias of entry.aliases) {
      map.set(alias.aliasId, { alias, entry });
    }
  }
  return map;
}

function compareTermSummaries(a: CraneShoreeCategoryTermSummary, b: CraneShoreeCategoryTermSummary): number {
  const aStart = a.firstStartOffset ?? Number.MAX_SAFE_INTEGER;
  const bStart = b.firstStartOffset ?? Number.MAX_SAFE_INTEGER;
  return (
    aStart - bStart ||
    (b.firstEndOffset ?? 0) - (a.firstEndOffset ?? 0) ||
    a.canonicalTerm.localeCompare(b.canonicalTerm) ||
    a.termId.localeCompare(b.termId)
  );
}

function selectHighestFrequencyTerm(
  terms: readonly CraneShoreeCategoryTermSummary[],
): { term: string | null; count: number } {
  if (terms.length === 0) return { term: null, count: 0 };
  const ordered = [...terms].sort((left, right) => {
    return (
      right.occurrenceCount - left.occurrenceCount ||
      (left.firstStartOffset ?? Number.MAX_SAFE_INTEGER) -
        (right.firstStartOffset ?? Number.MAX_SAFE_INTEGER) ||
      left.canonicalTerm.localeCompare(right.canonicalTerm) ||
      left.termId.localeCompare(right.termId)
    );
  });
  const top = ordered[0];
  return { term: top.canonicalTerm, count: top.occurrenceCount };
}

function buildMatchModeSummary(matchedAliases: readonly CraneShoreeMatchedAliasSummary[]): string {
  const modes = new Set(
    matchedAliases
      .map((alias) => alias.matchMode)
      .filter((mode): mode is ContractTermMatchMode => mode !== null),
  );
  if (modes.size === 0) return MISSING_FIELD_DISPLAY;
  if (modes.size === 1) return [...modes][0];
  return "Multiple matched aliases";
}

function buildMatchedAliasSummaries(
  aliasCounts: Map<string, number>,
  aliasById: ReadonlyMap<string, { alias: ContractTermAlias; entry: ContractTermEntry }>,
): CraneShoreeMatchedAliasSummary[] {
  return [...aliasCounts.entries()]
    .sort((left, right) => left[0].localeCompare(right[0]))
    .map(([aliasId, occurrenceCount]) => {
      const joined = aliasById.get(aliasId);
      if (!joined) {
        return {
          aliasId,
          text: MISSING_FIELD_DISPLAY,
          matchMode: null,
          caseSensitive: null,
          occurrenceCount,
          registryMetadataUnavailable: true,
        };
      }
      return {
        aliasId,
        text: joined.alias.text,
        matchMode: joined.alias.matchMode,
        caseSensitive: joined.alias.caseSensitive ?? false,
        occurrenceCount,
        registryMetadataUnavailable: false,
      };
    });
}

function buildTermSummary(
  bucket: TermAccumulator,
  registryByTermId: ReadonlyMap<string, ContractTermEntry>,
  aliasById: ReadonlyMap<string, { alias: ContractTermAlias; entry: ContractTermEntry }>,
): CraneShoreeCategoryTermSummary {
  const first = bucket.occurrences[0] ?? null;
  const entry = registryByTermId.get(bucket.termId) ?? null;
  const matchedAliases = buildMatchedAliasSummaries(bucket.aliasCounts, aliasById);

  return {
    termId: bucket.termId,
    canonicalTerm: bucket.canonicalTerm,
    category: bucket.category,
    occurrenceCount: bucket.occurrences.length,
    firstStartOffset: first?.startOffset ?? null,
    firstEndOffset: first?.endOffset ?? null,
    firstMatchedText: first?.matchedText ?? null,
    matchPriority: entry?.matchPriority ?? first?.matchPriority ?? null,
    version: entry?.version ?? null,
    enabled: entry?.enabled ?? null,
    technicalDefinition: entry?.technicalDefinition ?? null,
    plainDefinition: entry?.plainDefinition ?? null,
    whyItMatters: entry?.whyItMatters ?? null,
    inspectNearby: entry?.inspectNearby ?? [],
    matchedAliases,
    matchModeSummary: buildMatchModeSummary(matchedAliases),
    registryMetadataUnavailable: entry === null,
  };
}

export function formatCopyCategorySummary(model: CraneShoreeCategorySummaryModel): string {
  const header = [
    `Configured categories: ${model.totalConfiguredCategories}`,
    `Represented categories: ${model.representedCategoryCount}`,
    `Zero-occurrence categories: ${model.zeroOccurrenceCategoryCount}`,
    `Returned occurrences: ${model.totalOccurrences}`,
    "",
  ].join("\n");

  const body = model.categories
    .map((category) => {
      const topTerm =
        category.highestFrequencyTerm === null
          ? "No returned terms"
          : `${category.highestFrequencyTerm} · ${category.highestFrequencyTermCount}`;
      const termLines =
        category.terms.length === 0
          ? ["  Matched terms: none"]
          : category.terms.map(
              (term) =>
                `  ${term.canonicalTerm} (${term.termId}) · ${term.occurrenceCount} occurrence${term.occurrenceCount === 1 ? "" : "s"}`,
            );
      return [
        category.label,
        category.category,
        `Occurrences: ${category.occurrenceCount}`,
        `Unique terms: ${category.uniqueTermCount}`,
        `Share of returned occurrences: ${category.shareLabel}`,
        `Highest-frequency term: ${topTerm}`,
        ...termLines,
      ].join("\n");
    })
    .join("\n\n");

  return `${header}${body}`;
}

export function buildCraneShoreeCategorySummary(
  result: CraneShoreeTermAnalysisResult,
  registryEntries: readonly ContractTermEntry[] = CRANE_SHOREE_TERM_REGISTRY,
): CraneShoreeCategorySummaryModel {
  const totalOccurrences = Number.isFinite(result.occurrenceCount)
    ? result.occurrenceCount
    : result.occurrences.length;

  const registryByTermId = buildRegistryEntryByTermId(registryEntries);
  const aliasById = buildAliasById(registryEntries);

  const bucketsByCategory = new Map<ContractTermCategory, Map<string, TermAccumulator>>();

  for (const occurrence of result.occurrences) {
    let categoryBuckets = bucketsByCategory.get(occurrence.category);
    if (!categoryBuckets) {
      categoryBuckets = new Map();
      bucketsByCategory.set(occurrence.category, categoryBuckets);
    }

    let termBucket = categoryBuckets.get(occurrence.termId);
    if (!termBucket) {
      termBucket = {
        termId: occurrence.termId,
        canonicalTerm: occurrence.canonicalTerm,
        category: occurrence.category,
        occurrences: [],
        aliasCounts: new Map(),
      };
      categoryBuckets.set(occurrence.termId, termBucket);
    }

    termBucket.occurrences.push(occurrence);
    termBucket.aliasCounts.set(
      occurrence.aliasId,
      (termBucket.aliasCounts.get(occurrence.aliasId) ?? 0) + 1,
    );
  }

  const categories: CraneShoreeCategorySummaryRow[] = CONTRACT_TERM_CATEGORY_METADATA.map((metadata) => {
    const categoryBuckets = bucketsByCategory.get(metadata.id);
    const termBuckets = categoryBuckets ? [...categoryBuckets.values()] : [];
    const terms = termBuckets
      .map((bucket) => buildTermSummary(bucket, registryByTermId, aliasById))
      .sort(compareTermSummaries);

    const occurrenceCount = terms.reduce((sum, term) => sum + term.occurrenceCount, 0);
    const shareBps = calculateShareBps(occurrenceCount, totalOccurrences);
    const highest = selectHighestFrequencyTerm(terms);

    return {
      category: metadata.id,
      label: metadata.label,
      description: metadata.description,
      occurrenceCount,
      uniqueTermCount: terms.length,
      shareBps,
      shareLabel: formatShareBps(shareBps),
      highestFrequencyTerm: highest.term,
      highestFrequencyTermCount: highest.count,
      terms,
    };
  });

  const representedCategoryCount = categories.filter((category) => category.occurrenceCount > 0).length;

  return {
    totalConfiguredCategories: CONTRACT_TERM_CATEGORY_METADATA.length,
    representedCategoryCount,
    zeroOccurrenceCategoryCount: categories.length - representedCategoryCount,
    totalOccurrences,
    categories,
  };
}

export const CRANE_SHOREE_OFFSET_UNIT = "UTF-16 code units";
export const CRANE_SHOREE_END_OFFSET_CONVENTION = "End-exclusive";
export const CRANE_SHOREE_EVIDENCE_CONTEXT_RADIUS = 120;

export type CraneShoreeEvidenceExcerpt = {
  text: string;
  sourceStartOffset: number;
  sourceEndOffset: number;
  matchStartInExcerpt: number;
  matchEndInExcerpt: number;
  prefixTruncated: boolean;
  suffixTruncated: boolean;
};

export type CraneShoreeLedgerRegistryMetadata = {
  available: boolean;
  registryCanonicalTerm: string | null;
  version: string | null;
  enabled: boolean | null;
  matchPriority: number | null;
  inspectNearby: readonly string[];
  technicalDefinition: string | null;
  plainDefinition: string | null;
  whyItMatters: string | null;
};

export type CraneShoreeLedgerAliasMetadata = {
  available: boolean;
  aliasId: string;
  text: string | null;
  matchMode: ContractTermMatchMode | null;
  caseSensitive: boolean | null;
  normalizedText: string | null;
};

export type CraneShoreeTermsLedgerRow = {
  sequence: number;
  occurrenceId: string;
  termId: string;
  canonicalTerm: string;
  matchedText: string;
  category: ContractTermCategory;
  categoryLabel: string;
  startOffset: number;
  endOffset: number;
  spanLength: number;
  matchPriority: number;
  offsetsInBounds: boolean;
  exactSliceMatches: boolean;
  sourceSlice: string;
  canonicalTermsAgree: boolean | null;
  evidence: CraneShoreeEvidenceExcerpt;
  registry: CraneShoreeLedgerRegistryMetadata;
  alias: CraneShoreeLedgerAliasMetadata;
};

export type CraneShoreeTermsLedgerModel = {
  totalOccurrences: number;
  uniqueTermCount: number;
  exactSliceMatchCount: number;
  exactSliceMismatchCount: number;
  registryMetadataUnavailableCount: number;
  aliasMetadataUnavailableCount: number;
  sourceTextLength: number;
  rows: readonly CraneShoreeTermsLedgerRow[];
};

function buildCategoryLabelById(): ReadonlyMap<ContractTermCategory, string> {
  return new Map(CONTRACT_TERM_CATEGORY_METADATA.map((entry) => [entry.id, entry.label]));
}

function isOccurrenceOffsetRangeInBounds(
  sourceText: string,
  startOffset: number,
  endOffset: number,
): boolean {
  return (
    Number.isInteger(startOffset) &&
    Number.isInteger(endOffset) &&
    startOffset >= 0 &&
    endOffset >= startOffset &&
    endOffset <= sourceText.length
  );
}

function buildEvidenceExcerpt(
  sourceText: string,
  startOffset: number,
  endOffset: number,
): CraneShoreeEvidenceExcerpt {
  const excerptStart = Math.max(0, startOffset - CRANE_SHOREE_EVIDENCE_CONTEXT_RADIUS);
  const excerptEnd = Math.min(sourceText.length, endOffset + CRANE_SHOREE_EVIDENCE_CONTEXT_RADIUS);

  return {
    text: sourceText.slice(excerptStart, excerptEnd),
    sourceStartOffset: excerptStart,
    sourceEndOffset: excerptEnd,
    matchStartInExcerpt: startOffset - excerptStart,
    matchEndInExcerpt: endOffset - excerptStart,
    prefixTruncated: excerptStart > 0,
    suffixTruncated: excerptEnd < sourceText.length,
  };
}

function buildLedgerRegistryMetadata(entry: ContractTermEntry | null): CraneShoreeLedgerRegistryMetadata {
  if (entry === null) {
    return {
      available: false,
      registryCanonicalTerm: null,
      version: null,
      enabled: null,
      matchPriority: null,
      inspectNearby: [],
      technicalDefinition: null,
      plainDefinition: null,
      whyItMatters: null,
    };
  }

  return {
    available: true,
    registryCanonicalTerm: entry.canonicalTerm,
    version: entry.version,
    enabled: entry.enabled,
    matchPriority: entry.matchPriority,
    inspectNearby: entry.inspectNearby,
    technicalDefinition: entry.technicalDefinition,
    plainDefinition: entry.plainDefinition,
    whyItMatters: entry.whyItMatters,
  };
}

function buildLedgerAliasMetadata(
  occurrence: ContractTermOccurrence,
  entry: ContractTermEntry | null,
): CraneShoreeLedgerAliasMetadata {
  if (entry === null) {
    return {
      available: false,
      aliasId: occurrence.aliasId,
      text: null,
      matchMode: null,
      caseSensitive: null,
      normalizedText: null,
    };
  }

  const alias = entry.aliases.find((candidate) => candidate.aliasId === occurrence.aliasId) ?? null;
  if (alias === null) {
    return {
      available: false,
      aliasId: occurrence.aliasId,
      text: null,
      matchMode: null,
      caseSensitive: null,
      normalizedText: null,
    };
  }

  return {
    available: true,
    aliasId: alias.aliasId,
    text: alias.text,
    matchMode: alias.matchMode,
    caseSensitive: alias.caseSensitive ?? false,
    normalizedText: alias.normalizedText ?? null,
  };
}

function formatIntegrityYesNo(value: boolean): string {
  return value ? "Yes" : "No";
}

function formatCopyOptionalField(label: string, value: string | null | undefined): string {
  return `${label}: ${displayString(value)}`;
}

function buildLedgerRow(
  occurrence: ContractTermOccurrence,
  index: number,
  sourceText: string,
  registryByTermId: ReadonlyMap<string, ContractTermEntry>,
  categoryLabelById: ReadonlyMap<ContractTermCategory, string>,
): CraneShoreeTermsLedgerRow {
  const categoryLabel = categoryLabelById.get(occurrence.category) ?? occurrence.category;
  const offsetsInBounds = isOccurrenceOffsetRangeInBounds(
    sourceText,
    occurrence.startOffset,
    occurrence.endOffset,
  );
  const sourceSlice = offsetsInBounds
    ? sourceText.slice(occurrence.startOffset, occurrence.endOffset)
    : "";
  const exactSliceMatches = offsetsInBounds && sourceSlice === occurrence.matchedText;
  const entry = registryByTermId.get(occurrence.termId) ?? null;
  const registry = buildLedgerRegistryMetadata(entry);
  const alias = buildLedgerAliasMetadata(occurrence, entry);
  const canonicalTermsAgree =
    entry === null ? null : entry.canonicalTerm === occurrence.canonicalTerm;

  return {
    sequence: index + 1,
    occurrenceId: occurrence.occurrenceId,
    termId: occurrence.termId,
    canonicalTerm: occurrence.canonicalTerm,
    matchedText: occurrence.matchedText,
    category: occurrence.category,
    categoryLabel,
    startOffset: occurrence.startOffset,
    endOffset: occurrence.endOffset,
    spanLength: occurrence.endOffset - occurrence.startOffset,
    matchPriority: occurrence.matchPriority,
    offsetsInBounds,
    exactSliceMatches,
    sourceSlice,
    canonicalTermsAgree,
    evidence: buildEvidenceExcerpt(sourceText, occurrence.startOffset, occurrence.endOffset),
    registry,
    alias,
  };
}

export function formatCopyTermsLedgerRow(row: CraneShoreeTermsLedgerRow): string {
  const lines = [
    `Sequence: ${row.sequence}`,
    `Occurrence ID: ${row.occurrenceId}`,
    `Term ID: ${row.termId}`,
    `Engine canonical term: ${row.canonicalTerm}`,
    formatCopyOptionalField("Registry canonical term", row.registry.registryCanonicalTerm),
    `Matched text: ${row.matchedText}`,
    `Category: ${row.categoryLabel}`,
    `Category ID: ${row.category}`,
    `Start offset: ${row.startOffset}`,
    `End offset: ${row.endOffset}`,
    `Span length: ${row.spanLength}`,
    `Offset unit: ${CRANE_SHOREE_OFFSET_UNIT}`,
    `End convention: ${CRANE_SHOREE_END_OFFSET_CONVENTION}`,
    `Match priority: ${row.matchPriority}`,
    `Alias ID: ${row.alias.aliasId}`,
    formatCopyOptionalField("Alias text", row.alias.text),
    formatCopyOptionalField("Match mode", row.alias.matchMode),
    `Case sensitive: ${row.alias.caseSensitive === null ? MISSING_FIELD_DISPLAY : formatIntegrityYesNo(row.alias.caseSensitive)}`,
    formatCopyOptionalField("Normalized alias text", row.alias.normalizedText),
    formatCopyOptionalField("Registry version", row.registry.version),
    `Registry enabled: ${row.registry.enabled === null ? MISSING_FIELD_DISPLAY : formatIntegrityYesNo(row.registry.enabled)}`,
    `Registry metadata available: ${formatIntegrityYesNo(row.registry.available)}`,
    `Alias metadata available: ${formatIntegrityYesNo(row.alias.available)}`,
    `Source offsets in bounds: ${formatIntegrityYesNo(row.offsetsInBounds)}`,
    `Exact source slice: ${formatIntegrityYesNo(row.exactSliceMatches)}`,
    `Canonical terms agree: ${row.canonicalTermsAgree === null ? MISSING_FIELD_DISPLAY : formatIntegrityYesNo(row.canonicalTermsAgree)}`,
    `Evidence excerpt start: ${row.evidence.sourceStartOffset}`,
    `Evidence excerpt end: ${row.evidence.sourceEndOffset}`,
    `Evidence excerpt: ${row.evidence.text}`,
    formatCopyOptionalField("Technical definition", row.registry.technicalDefinition),
    formatCopyOptionalField("Plain definition", row.registry.plainDefinition),
    formatCopyOptionalField("Why it matters", row.registry.whyItMatters),
  ];

  return lines.join("\n");
}

export function formatCopyTermsLedger(model: CraneShoreeTermsLedgerModel): string {
  const header = [
    `Returned occurrences: ${model.totalOccurrences}`,
    `Unique terms: ${model.uniqueTermCount}`,
    `Exact source-slice matches: ${model.exactSliceMatchCount}`,
    `Exact source-slice mismatches: ${model.exactSliceMismatchCount}`,
    `Registry metadata unavailable: ${model.registryMetadataUnavailableCount}`,
    `Alias metadata unavailable: ${model.aliasMetadataUnavailableCount}`,
    "",
  ].join("\n");

  const body = model.rows.map((row) => formatCopyTermsLedgerRow(row)).join("\n\n---\n\n");
  return body.length > 0 ? `${header}${body}` : `${header}No ledger rows.`;
}

export function buildCraneShoreeTermsLedger(
  result: CraneShoreeTermAnalysisResult,
  registryEntries: readonly ContractTermEntry[] = CRANE_SHOREE_TERM_REGISTRY,
): CraneShoreeTermsLedgerModel {
  const registryByTermId = buildRegistryEntryByTermId(registryEntries);
  const categoryLabelById = buildCategoryLabelById();
  const sourceText = result.sourceText;

  const rows = result.occurrences.map((occurrence, index) =>
    buildLedgerRow(occurrence, index, sourceText, registryByTermId, categoryLabelById),
  );

  const uniqueTermCount = Number.isFinite(result.uniqueTermCount)
    ? result.uniqueTermCount
    : new Set(result.occurrences.map((occurrence) => occurrence.termId)).size;

  let exactSliceMatchCount = 0;
  let exactSliceMismatchCount = 0;
  let registryMetadataUnavailableCount = 0;
  let aliasMetadataUnavailableCount = 0;

  for (const row of rows) {
    if (row.exactSliceMatches) exactSliceMatchCount += 1;
    else exactSliceMismatchCount += 1;
    if (!row.registry.available) registryMetadataUnavailableCount += 1;
    if (!row.alias.available) aliasMetadataUnavailableCount += 1;
  }

  return {
    totalOccurrences: rows.length,
    uniqueTermCount,
    exactSliceMatchCount,
    exactSliceMismatchCount,
    registryMetadataUnavailableCount,
    aliasMetadataUnavailableCount,
    sourceTextLength: sourceText.length,
    rows,
  };
}

export type CraneShoreeIntegrityStatus =
  | "agree"
  | "disagree"
  | "available"
  | "unavailable"
  | "informational";

export type CraneShoreeEngineProofFieldId =
  | "inputHash"
  | "registryHash"
  | "occurrencesHash"
  | "deterministicOutputHash";

export type CraneShoreeEngineProofField = {
  id: CraneShoreeEngineProofFieldId;
  label: string;
  canonicalFieldName: string;
  value: string;
  available: boolean;
  authority: string;
  description: string;
};

export type CraneShoreeProofMetadataRow = {
  id: string;
  label: string;
  value: string;
  description?: string;
};

export type CraneShoreeIntegrityCheckGroupId =
  | "counts"
  | "ordering"
  | "sourceCustody"
  | "registryCustody"
  | "categoryCustody";

export type CraneShoreeIntegrityCheck = {
  id: string;
  group: CraneShoreeIntegrityCheckGroupId;
  label: string;
  status: CraneShoreeIntegrityStatus;
  actualValue: string;
  expectedValue?: string;
  description: string;
};

export type CraneShoreeIntegrityGroup = {
  id: CraneShoreeIntegrityCheckGroupId;
  label: string;
  description: string;
  checks: readonly CraneShoreeIntegrityCheck[];
  agreementCount: number;
  disagreementCount: number;
  unavailableCount: number;
  informationalCount: number;
};

export type CraneShoreeProofAndIntegrityModel = {
  proofFields: readonly CraneShoreeEngineProofField[];
  proofMetadata: readonly CraneShoreeProofMetadataRow[];
  integrityGroups: readonly CraneShoreeIntegrityGroup[];
  availableProofFieldCount: number;
  totalProofFieldCount: number;
  totalComparisonCount: number;
  agreementCount: number;
  disagreementCount: number;
  unavailableCount: number;
  informationalCount: number;
};

function countIntegrityStatuses(checks: readonly CraneShoreeIntegrityCheck[]): {
  agreementCount: number;
  disagreementCount: number;
  unavailableCount: number;
  informationalCount: number;
} {
  let agreementCount = 0;
  let disagreementCount = 0;
  let unavailableCount = 0;
  let informationalCount = 0;
  for (const check of checks) {
    if (check.status === "agree") agreementCount += 1;
    else if (check.status === "disagree") disagreementCount += 1;
    else if (check.status === "unavailable") unavailableCount += 1;
    else if (check.status === "informational") informationalCount += 1;
  }
  return { agreementCount, disagreementCount, unavailableCount, informationalCount };
}

function buildIntegrityGroup(
  id: CraneShoreeIntegrityCheckGroupId,
  label: string,
  description: string,
  checks: readonly CraneShoreeIntegrityCheck[],
): CraneShoreeIntegrityGroup {
  const counts = countIntegrityStatuses(checks);
  return { id, label, description, checks, ...counts };
}

function buildCountAgreementCheck(
  id: string,
  group: CraneShoreeIntegrityCheckGroupId,
  label: string,
  actual: number,
  expected: number,
  description: string,
): CraneShoreeIntegrityCheck {
  return {
    id,
    group,
    label,
    status: actual === expected ? "agree" : "disagree",
    actualValue: String(actual),
    expectedValue: String(expected),
    description,
  };
}

function buildEngineProofFields(result: CraneShoreeTermAnalysisResult): CraneShoreeEngineProofField[] {
  const specs: Array<Omit<CraneShoreeEngineProofField, "value" | "available">> = [
    {
      id: "inputHash",
      label: "Input hash",
      canonicalFieldName: "inputHash",
      authority: "buildTermProof → sha256Hex(sourceText)",
      description:
        "SHA-256 digest of the submitted source text string passed to the term proof builder.",
    },
    {
      id: "registryHash",
      label: "Registry hash",
      canonicalFieldName: "registryHash",
      authority: "buildTermProof → hashTermRegistry → hashCanonical(matchingSurface(enabled))",
      description:
        "Canonical hash of the enabled registry matching surface (term IDs, aliases, categories, match priority, enabled state, and version). Definitions are excluded.",
    },
    {
      id: "occurrencesHash",
      label: "Occurrences hash",
      canonicalFieldName: "occurrencesHash",
      authority: "buildTermProof → hashCanonical(occurrences)",
      description:
        "Canonical hash of the ordered returned occurrence ledger array in engine reading order.",
    },
    {
      id: "deterministicOutputHash",
      label: "Deterministic output hash",
      canonicalFieldName: "deterministicOutputHash",
      authority:
        "buildTermProof → hashCanonical({ inputHash, registryHash, occurrencesHash, occurrenceCount, uniqueTermCount })",
      description:
        "Canonical hash of the deterministic proof envelope containing the three proof digests and the occurrence and unique-term counts.",
    },
  ];

  return specs.map((spec) => {
    const raw = result[spec.id];
    const available = typeof raw === "string" && raw.length > 0;
    return {
      ...spec,
      value: available ? raw : MISSING_FIELD_DISPLAY,
      available,
    };
  });
}

function buildProofMetadata(): CraneShoreeProofMetadataRow[] {
  return [
    {
      id: "hashAlgorithm",
      label: "Hash algorithm",
      value: "SHA-256",
      description: "All Crane & Shoree term proof digests use SHA-256.",
    },
    {
      id: "digestEncoding",
      label: "Digest encoding",
      value: "Lowercase hexadecimal",
    },
    {
      id: "canonicalSerialization",
      label: "Canonical serialization",
      value: "Sorted object keys at every level; arrays preserve order",
      description:
        "canonicalJson serializes objects with sorted keys and preserves array order. Undefined values are rejected.",
    },
    {
      id: "occurrenceOrdering",
      label: "Occurrence ordering",
      value: "Engine reading order",
      description: "The occurrences hash reflects the ordered occurrence array returned by matching.",
    },
    {
      id: "registryId",
      label: "Registry ID",
      value: CRANE_SHOREE_REGISTRY_ID,
    },
    {
      id: "registryVersion",
      label: "Registry version",
      value: CRANE_SHOREE_REGISTRY_VERSION,
    },
    {
      id: "sourceOffsetUnit",
      label: "Source offset unit",
      value: CRANE_SHOREE_OFFSET_UNIT,
    },
    {
      id: "endOffsetConvention",
      label: "End-offset convention",
      value: CRANE_SHOREE_END_OFFSET_CONVENTION,
    },
  ];
}

function buildCountIntegrityChecks(
  result: CraneShoreeTermAnalysisResult,
  categorySummary: CraneShoreeCategorySummaryModel,
  termsLedger: CraneShoreeTermsLedgerModel,
): CraneShoreeIntegrityCheck[] {
  const distinctTermCount = new Set(result.occurrences.map((occurrence) => occurrence.termId)).size;
  const categoryOccurrenceTotal = categorySummary.categories.reduce(
    (sum, row) => sum + row.occurrenceCount,
    0,
  );

  return [
    buildCountAgreementCheck(
      "occurrence-count-agreement",
      "counts",
      "Declared occurrence count agrees with returned occurrence-array length",
      result.occurrenceCount,
      result.occurrences.length,
      "The engine result’s declared occurrence count is compared with the number of returned occurrence records.",
    ),
    buildCountAgreementCheck(
      "unique-term-count-agreement",
      "counts",
      "Declared unique-term count agrees with distinct returned term IDs",
      result.uniqueTermCount,
      distinctTermCount,
      "The engine result’s declared unique-term count is compared with the number of distinct termId values in returned occurrences.",
    ),
    buildCountAgreementCheck(
      "category-occurrence-total-agreement",
      "counts",
      "Category Summary occurrence total agrees with returned occurrence count",
      categoryOccurrenceTotal,
      result.occurrenceCount,
      "The sum of Category Summary per-category occurrence counts is compared with the declared occurrence count.",
    ),
    buildCountAgreementCheck(
      "ledger-row-count-agreement",
      "counts",
      "Terms Ledger row count agrees with returned occurrence count",
      termsLedger.rows.length,
      result.occurrenceCount,
      "The number of Terms Ledger rows is compared with the declared occurrence count.",
    ),
  ];
}

function buildOrderingIntegrityChecks(
  result: CraneShoreeTermAnalysisResult,
  termsLedger: CraneShoreeTermsLedgerModel,
): CraneShoreeIntegrityCheck[] {
  const rowCount = termsLedger.rows.length;
  let sequenceContinuous = rowCount === 0;
  if (rowCount > 0) {
    sequenceContinuous =
      termsLedger.rows[0]!.sequence === 1 &&
      termsLedger.rows.every((row, index) => row.sequence === index + 1) &&
      termsLedger.rows[rowCount - 1]!.sequence === rowCount;
  }

  let orderMatches = rowCount === result.occurrences.length;
  if (orderMatches) {
    for (let index = 0; index < rowCount; index += 1) {
      if (termsLedger.rows[index]!.occurrenceId !== result.occurrences[index]!.occurrenceId) {
        orderMatches = false;
        break;
      }
    }
  }

  const occurrenceIdsPresent = termsLedger.rows.filter((row) => row.occurrenceId.length > 0).length;
  const termIdsPresent = termsLedger.rows.filter((row) => row.termId.length > 0).length;
  const aliasIdsPresent = termsLedger.rows.filter((row) => row.alias.aliasId.length > 0).length;

  return [
    {
      id: "ledger-sequence-continuity",
      group: "ordering",
      label: "Terms Ledger sequence is continuous from 1 through row count",
      status: sequenceContinuous ? "agree" : "disagree",
      actualValue: rowCount === 0 ? "0 rows" : `${termsLedger.rows[0]!.sequence}–${termsLedger.rows[rowCount - 1]!.sequence}`,
      expectedValue: rowCount === 0 ? "0 rows" : `1–${rowCount}`,
      description:
        "Each Terms Ledger row sequence equals its index plus one, starting at 1 when rows exist.",
    },
    {
      id: "ledger-occurrence-order",
      group: "ordering",
      label: "Terms Ledger occurrence order agrees with returned occurrence array",
      status: orderMatches ? "agree" : "disagree",
      actualValue: String(rowCount),
      expectedValue: String(result.occurrences.length),
      description:
        "Each Terms Ledger row occurrenceId matches the occurrenceId at the same index in the returned occurrence array.",
    },
    {
      id: "occurrence-ids-present",
      group: "ordering",
      label: "Occurrence IDs are present on every ledger row",
      status: occurrenceIdsPresent === rowCount ? "agree" : "disagree",
      actualValue: String(occurrenceIdsPresent),
      expectedValue: String(rowCount),
      description: "Every Terms Ledger row contains a non-empty occurrence ID.",
    },
    {
      id: "term-ids-present",
      group: "ordering",
      label: "Term IDs are present on every ledger row",
      status: termIdsPresent === rowCount ? "agree" : "disagree",
      actualValue: String(termIdsPresent),
      expectedValue: String(rowCount),
      description: "Every Terms Ledger row contains a non-empty term ID.",
    },
    {
      id: "alias-ids-present",
      group: "ordering",
      label: "Alias IDs are present on every ledger row",
      status: aliasIdsPresent === rowCount ? "agree" : "disagree",
      actualValue: String(aliasIdsPresent),
      expectedValue: String(rowCount),
      description: "Every Terms Ledger row contains a non-empty alias ID.",
    },
  ];
}

function buildSourceCustodyChecks(
  result: CraneShoreeTermAnalysisResult,
  termsLedger: CraneShoreeTermsLedgerModel,
): CraneShoreeIntegrityCheck[] {
  const rowCount = termsLedger.rows.length;
  const offsetsInBoundsCount = termsLedger.rows.filter((row) => row.offsetsInBounds).length;
  const spanLengthAgreeCount = termsLedger.rows.filter(
    (row) => row.spanLength === row.endOffset - row.startOffset,
  ).length;
  let evidenceBoundsAgreeCount = 0;
  for (const row of termsLedger.rows) {
    const { evidence } = row;
    if (
      evidence.matchStartInExcerpt >= 0 &&
      evidence.matchEndInExcerpt >= evidence.matchStartInExcerpt &&
      evidence.matchEndInExcerpt <= evidence.text.length
    ) {
      evidenceBoundsAgreeCount += 1;
    }
  }

  return [
    {
      id: "offsets-in-bounds",
      group: "sourceCustody",
      label: "Returned occurrences have in-bounds source offsets",
      status: offsetsInBoundsCount === rowCount ? "agree" : "disagree",
      actualValue: String(offsetsInBoundsCount),
      expectedValue: String(rowCount),
      description:
        "The number of Terms Ledger rows with in-bounds UTF-16 offsets is compared with the total row count.",
    },
    {
      id: "exact-source-slice-matches",
      group: "sourceCustody",
      label: "Exact source-slice matches reported by Terms Ledger",
      status: "informational",
      actualValue: String(termsLedger.exactSliceMatchCount),
      expectedValue: String(rowCount),
      description:
        "Count of Terms Ledger rows where sourceText.slice(startOffset, endOffset) equals matchedText.",
    },
    {
      id: "exact-source-slice-mismatches",
      group: "sourceCustody",
      label: "Exact source-slice mismatches reported by Terms Ledger",
      status: termsLedger.exactSliceMismatchCount === 0 ? "agree" : "disagree",
      actualValue: String(termsLedger.exactSliceMismatchCount),
      expectedValue: "0",
      description:
        "Count of Terms Ledger rows where the source slice does not equal the returned matched text.",
    },
    {
      id: "span-length-agreement",
      group: "sourceCustody",
      label: "Span length agrees with endOffset minus startOffset on every row",
      status: spanLengthAgreeCount === rowCount ? "agree" : "disagree",
      actualValue: String(spanLengthAgreeCount),
      expectedValue: String(rowCount),
      description: "Each Terms Ledger row spanLength equals endOffset - startOffset.",
    },
    {
      id: "evidence-highlight-bounds",
      group: "sourceCustody",
      label: "Evidence excerpt highlight offsets stay within excerpt text",
      status: evidenceBoundsAgreeCount === rowCount ? "agree" : "disagree",
      actualValue: String(evidenceBoundsAgreeCount),
      expectedValue: String(rowCount),
      description:
        "Each Terms Ledger evidence excerpt has match-relative offsets within the excerpt text length.",
    },
    {
      id: "source-text-length",
      group: "sourceCustody",
      label: "Submitted source-text length",
      status: "informational",
      actualValue: String(result.sourceText.length),
      description: "UTF-16 code unit count of the submitted source text (presentation metadata).",
    },
  ];
}

function buildRegistryCustodyChecks(
  termsLedger: CraneShoreeTermsLedgerModel,
): CraneShoreeIntegrityCheck[] {
  const rowCount = termsLedger.rows.length;
  const registryResolved = rowCount - termsLedger.registryMetadataUnavailableCount;
  const aliasResolved = rowCount - termsLedger.aliasMetadataUnavailableCount;
  const canonicalAgreeCount = termsLedger.rows.filter((row) => row.canonicalTermsAgree === true).length;
  const canonicalDisagreeCount = termsLedger.rows.filter((row) => row.canonicalTermsAgree === false).length;
  const canonicalComparableCount = termsLedger.rows.filter((row) => row.canonicalTermsAgree !== null).length;
  const categoryRecognizedCount = termsLedger.rows.filter((row) =>
    CONTRACT_TERM_CATEGORY_METADATA.some((entry) => entry.id === row.category),
  ).length;

  return [
    {
      id: "registry-metadata-resolved",
      group: "registryCustody",
      label: "Registry metadata resolved for returned occurrences",
      status: termsLedger.registryMetadataUnavailableCount === 0 ? "agree" : "disagree",
      actualValue: String(registryResolved),
      expectedValue: String(rowCount),
      description:
        "Count of Terms Ledger rows with registry metadata joined by termId compared with total rows.",
    },
    {
      id: "alias-metadata-resolved",
      group: "registryCustody",
      label: "Alias metadata resolved for returned occurrences",
      status: termsLedger.aliasMetadataUnavailableCount === 0 ? "agree" : "disagree",
      actualValue: String(aliasResolved),
      expectedValue: String(rowCount),
      description:
        "Count of Terms Ledger rows with alias metadata joined by aliasId compared with total rows.",
    },
    {
      id: "canonical-term-agreement",
      group: "registryCustody",
      label: "Engine and registry canonical terms agree",
      status: canonicalDisagreeCount === 0 && canonicalAgreeCount === canonicalComparableCount ? "agree" : "disagree",
      actualValue: String(canonicalAgreeCount),
      expectedValue: String(canonicalComparableCount),
      description:
        "Count of Terms Ledger rows where occurrence.canonicalTerm equals the joined registry canonical term.",
    },
    {
      id: "occurrence-category-recognized",
      group: "registryCustody",
      label: "Every occurrence category exists in category metadata",
      status: categoryRecognizedCount === rowCount ? "agree" : "disagree",
      actualValue: String(categoryRecognizedCount),
      expectedValue: String(rowCount),
      description:
        "Each returned occurrence category matches an entry in CONTRACT_TERM_CATEGORY_METADATA.",
    },
  ];
}

function buildCategoryCustodyChecks(
  categorySummary: CraneShoreeCategorySummaryModel,
): CraneShoreeIntegrityCheck[] {
  const categoryIds = categorySummary.categories.map((row) => row.category);
  const uniqueCategoryIds = new Set(categoryIds);
  const representedPlusZero =
    categorySummary.representedCategoryCount + categorySummary.zeroOccurrenceCategoryCount;

  return [
    buildCountAgreementCheck(
      "complete-category-catalog",
      "categoryCustody",
      "Proof View category catalog is complete",
      categorySummary.categories.length,
      CONTRACT_TERM_CATEGORY_METADATA.length,
      "The Category Summary row count is compared with the authoritative configured category catalog.",
    ),
    buildCountAgreementCheck(
      "represented-plus-zero-categories",
      "categoryCustody",
      "Represented plus zero-occurrence categories equals configured category rows",
      representedPlusZero,
      categorySummary.categories.length,
      "Represented and zero-occurrence category counts sum to the number of Category Summary rows.",
    ),
    {
      id: "category-ids-unique",
      group: "categoryCustody",
      label: "Category Summary category IDs are unique",
      status: uniqueCategoryIds.size === categoryIds.length ? "agree" : "disagree",
      actualValue: String(uniqueCategoryIds.size),
      expectedValue: String(categoryIds.length),
      description: "Each Category Summary row has a distinct category ID.",
    },
  ];
}

export function formatCopyEngineProofFields(model: CraneShoreeProofAndIntegrityModel): string {
  return model.proofFields
    .map((field) =>
      [
        field.label,
        `Field: ${field.canonicalFieldName}`,
        `Value: ${field.available ? field.value : "Unavailable"}`,
        `Authority: ${field.authority}`,
        `Description: ${field.description}`,
      ].join("\n"),
    )
    .join("\n\n");
}

export function formatCopyProofAndIntegrity(model: CraneShoreeProofAndIntegrityModel): string {
  const header = [
    "Crane & Shoree — Proof and Integrity",
    "",
    "ENGINE PROOF",
    "",
    formatCopyEngineProofFields(model),
    "",
    "PROOF CONSTRUCTION",
    "",
    ...model.proofMetadata.map((row) =>
      row.description ? `${row.label}: ${row.value}\n${row.description}` : `${row.label}: ${row.value}`,
    ),
    "",
    "PRESENTATION CONSISTENCY",
    "",
  ].join("\n");

  const body = model.integrityGroups
    .map((group) => {
      const groupHeader = [group.label, group.description, ""].join("\n");
      const checks = group.checks
        .map((check) => {
          const lines = [
            check.label,
            `Status: ${check.status}`,
            `Actual: ${check.actualValue}`,
          ];
          if (check.expectedValue !== undefined) lines.push(`Expected: ${check.expectedValue}`);
          lines.push(`Description: ${check.description}`);
          return lines.join("\n");
        })
        .join("\n\n");
      return `${groupHeader}${checks}`;
    })
    .join("\n\n---\n\n");

  return `${header}${body}`;
}

export function buildCraneShoreeProofAndIntegrity(
  result: CraneShoreeTermAnalysisResult,
  categorySummary: CraneShoreeCategorySummaryModel,
  termsLedger: CraneShoreeTermsLedgerModel,
): CraneShoreeProofAndIntegrityModel {
  const proofFields = buildEngineProofFields(result);
  const proofMetadata = buildProofMetadata();

  const integrityGroups: CraneShoreeIntegrityGroup[] = [
    buildIntegrityGroup(
      "counts",
      "Counts and completeness",
      "Comparisons between declared counts and returned presentation totals.",
      buildCountIntegrityChecks(result, categorySummary, termsLedger),
    ),
    buildIntegrityGroup(
      "ordering",
      "Ordering and identity",
      "Sequence continuity and occurrence identity across the Terms Ledger.",
      buildOrderingIntegrityChecks(result, termsLedger),
    ),
    buildIntegrityGroup(
      "sourceCustody",
      "Source custody",
      "Source-offset bounds and source-slice consistency summarized from the Terms Ledger.",
      buildSourceCustodyChecks(result, termsLedger),
    ),
    buildIntegrityGroup(
      "registryCustody",
      "Registry and alias custody",
      "Registry and alias metadata resolution summarized from the Terms Ledger.",
      buildRegistryCustodyChecks(termsLedger),
    ),
    buildIntegrityGroup(
      "categoryCustody",
      "Category custody",
      "Category Summary completeness relative to authoritative category metadata.",
      buildCategoryCustodyChecks(categorySummary),
    ),
  ];

  const allChecks = integrityGroups.flatMap((group) => group.checks);
  const comparisonCounts = countIntegrityStatuses(
    allChecks.filter((check) => check.status !== "informational"),
  );
  const informationalCount = allChecks.filter((check) => check.status === "informational").length;

  return {
    proofFields,
    proofMetadata,
    integrityGroups,
    availableProofFieldCount: proofFields.filter((field) => field.available).length,
    totalProofFieldCount: proofFields.length,
    totalComparisonCount: allChecks.filter((check) => check.status !== "informational").length,
    agreementCount: comparisonCounts.agreementCount,
    disagreementCount: comparisonCounts.disagreementCount,
    unavailableCount: comparisonCounts.unavailableCount,
    informationalCount,
  };
}

export type CraneShoreeRawReportBlockId =
  | "completeReport"
  | "analysisResult"
  | "engineProof"
  | "categorySummary"
  | "termsLedger"
  | "proofAndIntegrity";

export type CraneShoreeRawReportBlock = {
  id: CraneShoreeRawReportBlockId;
  label: string;
  fileName: string;
  authority: string;
  description: string;
  json: string;
  characterCount: number;
  utf8ByteCount: number;
  available: boolean;
  serializationError: string | null;
};

export type CraneShoreeRawReportModel = {
  blocks: readonly CraneShoreeRawReportBlock[];
  totalBlockCount: number;
  availableBlockCount: number;
  completeEnvelopeCharacterCount: number;
  completeEnvelopeUtf8ByteCount: number;
};

const RAW_REPORT_SERIALIZATION_ERROR = "This report block could not be serialized.";

function stringifyReportJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

function calculateUtf8ByteCount(value: string): number {
  return new TextEncoder().encode(value).length;
}

function buildEngineProofObject(result: CraneShoreeTermAnalysisResult): {
  inputHash: string;
  registryHash: string;
  occurrencesHash: string;
  deterministicOutputHash: string;
} {
  return {
    inputHash: result.inputHash,
    registryHash: result.registryHash,
    occurrencesHash: result.occurrencesHash,
    deterministicOutputHash: result.deterministicOutputHash,
  };
}

function buildCompleteReportEnvelope(
  result: CraneShoreeTermAnalysisResult,
  contractOverview: CraneShoreeContractOverviewModel,
  categorySummary: CraneShoreeCategorySummaryModel,
  termsLedger: CraneShoreeTermsLedgerModel,
  proofAndIntegrity: CraneShoreeProofAndIntegrityModel,
): {
  reportType: "CRANE_SHOREE_PROOF_VIEW_RAW_REPORT";
  analysisResult: CraneShoreeTermAnalysisResult;
  presentationModels: {
    contractOverview: CraneShoreeContractOverviewModel;
    categorySummary: CraneShoreeCategorySummaryModel;
    termsLedger: CraneShoreeTermsLedgerModel;
    proofAndIntegrity: CraneShoreeProofAndIntegrityModel;
  };
} {
  return {
    reportType: "CRANE_SHOREE_PROOF_VIEW_RAW_REPORT",
    analysisResult: result,
    presentationModels: {
      contractOverview,
      categorySummary,
      termsLedger,
      proofAndIntegrity,
    },
  };
}

type RawReportBlockSpec = {
  id: CraneShoreeRawReportBlockId;
  label: string;
  fileName: string;
  authority: string;
  description: string;
  value: unknown;
};

function buildRawReportBlock(spec: RawReportBlockSpec): CraneShoreeRawReportBlock {
  try {
    const json = stringifyReportJson(spec.value);
    return {
      id: spec.id,
      label: spec.label,
      fileName: spec.fileName,
      authority: spec.authority,
      description: spec.description,
      json,
      characterCount: json.length,
      utf8ByteCount: calculateUtf8ByteCount(json),
      available: true,
      serializationError: null,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      id: spec.id,
      label: spec.label,
      fileName: spec.fileName,
      authority: spec.authority,
      description: spec.description,
      json: "",
      characterCount: 0,
      utf8ByteCount: 0,
      available: false,
      serializationError: `${RAW_REPORT_SERIALIZATION_ERROR} ${message}`,
    };
  }
}

export function buildCraneShoreeRawReport(
  result: CraneShoreeTermAnalysisResult,
  contractOverview: CraneShoreeContractOverviewModel,
  categorySummary: CraneShoreeCategorySummaryModel,
  termsLedger: CraneShoreeTermsLedgerModel,
  proofAndIntegrity: CraneShoreeProofAndIntegrityModel,
): CraneShoreeRawReportModel {
  const completeEnvelope = buildCompleteReportEnvelope(
    result,
    contractOverview,
    categorySummary,
    termsLedger,
    proofAndIntegrity,
  );

  const blockSpecs: RawReportBlockSpec[] = [
    {
      id: "completeReport",
      label: "Complete Report Envelope",
      fileName: "crane-shoree-proof-view-report.json",
      authority: "Proof View Raw Report (presentation-generated)",
      description:
        "The current analysis result and all completed Proof View presentation models in one combined JSON object.",
      value: completeEnvelope,
    },
    {
      id: "analysisResult",
      label: "Complete Analysis Result",
      fileName: "crane-shoree-analysis-result.json",
      authority: "Server-action result consumed by the Proof View",
      description:
        "The result object returned to the Crane & Shoree workspace by the existing server action.",
      value: result,
    },
    {
      id: "engineProof",
      label: "Engine Proof Fields",
      fileName: "crane-shoree-engine-proof.json",
      authority: "Existing proof fields returned by the deterministic analysis",
      description: "The four existing deterministic proof fields included in the analysis result.",
      value: buildEngineProofObject(result),
    },
    {
      id: "categorySummary",
      label: "Category Summary Model",
      fileName: "crane-shoree-category-summary.json",
      authority: "Category Summary presentation model",
      description:
        "The complete category presentation model, including all configured categories and all matched-term summaries.",
      value: categorySummary,
    },
    {
      id: "termsLedger",
      label: "Terms Ledger Model",
      fileName: "crane-shoree-terms-ledger.json",
      authority: "Terms Ledger presentation model",
      description:
        "The complete reading-order occurrence ledger model, including every returned occurrence and its evidence metadata.",
      value: termsLedger,
    },
    {
      id: "proofAndIntegrity",
      label: "Proof and Integrity Model",
      fileName: "crane-shoree-proof-integrity.json",
      authority: "Proof and Integrity presentation model",
      description:
        "The engine-proof presentation and adapter-calculated consistency observations shown in the Proof and Integrity section.",
      value: proofAndIntegrity,
    },
  ];

  const blocks = blockSpecs.map((spec) => buildRawReportBlock(spec));
  const completeReportBlock = blocks.find((block) => block.id === "completeReport");

  return {
    blocks,
    totalBlockCount: blocks.length,
    availableBlockCount: blocks.filter((block) => block.available).length,
    completeEnvelopeCharacterCount: completeReportBlock?.characterCount ?? 0,
    completeEnvelopeUtf8ByteCount: completeReportBlock?.utf8ByteCount ?? 0,
  };
}
