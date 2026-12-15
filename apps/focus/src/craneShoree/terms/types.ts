// Crane & Shoree — neutral legal-term data model.
//
// This model is intentionally free of substantive-analysis fields. A recognized
// term only asserts that the language APPEARS in the document. It never carries
// severity, risk, confidence, harm, remediation, a legal conclusion, a contract
// type, or a substantive detector reason code. Those belong to the separate
// deeper Contracts engine (src/contracts/engine/**), which this product does
// not use.

import type { ContractTermCategory } from "./categories";

export type ContractTermMatchMode = "BOUNDARY_TERM" | "EXACT_PHRASE";

// An alias is a concrete surface form the registry recognizes for a term.
// Morphological variants (plurals, possessives, hyphenations) are explicit
// aliases — never inferred by stemming or fuzzy matching.
export type ContractTermAlias = {
  aliasId: string;
  text: string;
  normalizedText?: string;
  matchMode: ContractTermMatchMode;
  caseSensitive?: boolean;
};

// A registry entry is neutral vocabulary data. Adding a term is normally just a
// data entry; no per-term code is written.
export type ContractTermEntry = {
  termId: string;
  canonicalTerm: string;
  aliases: readonly ContractTermAlias[];
  category: ContractTermCategory;

  technicalDefinition: string;
  plainDefinition: string;
  whyItMatters: string;
  inspectNearby: readonly string[];

  matchPriority: number;
  enabled: boolean;
  version: string;
};

// One recognized occurrence of a term in the source text. Offsets are
// exclusive-end UTF-16 offsets into the ORIGINAL source text. The invariant
// sourceText.slice(startOffset, endOffset) === matchedText must always hold.
export type ContractTermOccurrence = {
  occurrenceId: string;
  termId: string;
  canonicalTerm: string;
  matchedText: string;
  category: ContractTermCategory;

  startOffset: number;
  endOffset: number;

  aliasId: string;
  matchPriority: number;
};

// Deterministic analysis result. Contains only deterministic values — no
// timestamp, no random run id, no environment-dependent metadata.
export type CraneShoreeTermAnalysisResult = {
  sourceText: string;
  inputHash: string;
  registryHash: string;
  occurrencesHash: string;
  deterministicOutputHash: string;

  occurrenceCount: number;
  uniqueTermCount: number;

  occurrences: readonly ContractTermOccurrence[];
};
