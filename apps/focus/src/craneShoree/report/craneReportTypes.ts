import type { ContractTermCategory } from "../terms/categories";

/**
 * Normalized, presentation-ready model for Crane & Shoree contract-analysis
 * export artifacts. It is a faithful projection of the deterministic engine
 * result — it invents nothing. Crane & Shoree assigns no score and no severity
 * by design, so this model carries none: artifacts render only what the engine
 * actually produced (recognized terms, categories that activated, occurrences,
 * the explanatory fields present, and the integrity hashes).
 */

export type CraneReportOccurrence = {
  occurrenceId: string;
  matchedText: string;
  /** Short surrounding context pulled verbatim from the source text. */
  contextExcerpt: string;
  /** Human paragraph reference derived from the source text ("Paragraph 3"). */
  paragraphReference: string;
  characterStart: number;
  characterEnd: number;
  /** True when the offset slice matches the recorded matched text. */
  locationVerified: boolean;
};

export type CraneReportFinding = {
  /** Canonical recognized term ("indemnify"). */
  finding: string;
  /** Canonical identifier ("CS_TERM_INDEMNIFY"). */
  canonicalId: string;
  /** Exact language as it first appeared in the submitted text. */
  matchedLanguage: string;
  /** Human-readable category label. */
  category: string;
  categoryId: ContractTermCategory;
  /** The rule that recognized it — the term identity in this engine. */
  detectorId: string;
  occurrenceCount: number;
  // The explanatory fields the engine actually carries (registry-sourced).
  plainEnglishMeaning: string; // plainDefinition
  whatItMeansForYou: string; // whyItMatters
  technicalMeaning: string; // technicalDefinition
  inspectNearby: readonly string[];
  /** Count of the present explanatory fields (of the three the engine has). */
  explanatoryFieldsPresent: number;
  occurrences: CraneReportOccurrence[];
};

export type CraneReportCategory = {
  categoryId: ContractTermCategory;
  name: string;
  description: string;
  uniqueFindings: number;
  totalOccurrences: number;
  findings: CraneReportFinding[];
};

export type CraneReportData = {
  metadata: {
    documentName: string;
    analysisId: string;
    generatedAt: string;
    analysisMode: string;
    systemVersion: string;
    reportSchemaVersion: string;
    wordCount: number;
    characterCount: number;
  };
  summary: {
    uniqueFindings: number;
    totalOccurrences: number;
    /** Categories that produced at least one finding. */
    categoriesActivated: number;
    /** Total categories the registry can classify into. */
    categoriesEvaluated: number;
    mostFrequentFinding: string | null;
    mostFrequentCount: number;
    highestVolumeCategory: string | null;
    highestVolumeCategoryCount: number;
    sourceLocationsVerified: number;
    totalLocations: number;
  };
  verification: {
    inputHash: string;
    /** System/configuration fingerprint (the registry hash). */
    registryHash: string;
    /** Analysis/integrity fingerprint (the ordered occurrence ledger hash). */
    occurrencesHash: string;
    /** Result fingerprint (deterministic output hash). */
    resultHash: string;
    inputPresent: boolean;
    systemVersionPresent: boolean;
    resultPresent: boolean;
    allAnchored: boolean;
    overallStatus: "VERIFIED" | "PARTIALLY VERIFIED" | "UNVERIFIED";
  };
  /** Only categories that activated (have at least one finding), reading order. */
  categories: CraneReportCategory[];
  /** The complete engine result, pretty-printed, for the Raw Output section. */
  rawResultJson: string;
};
