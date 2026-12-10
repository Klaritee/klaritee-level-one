// app/lib/verify/lenses/contract/types.ts
// Contract Lens — Model Types
// Every extracted element is evidence-anchored via sourceSpan.

// ─── SOURCE SPAN ───────────────────────────────────────────────
// Shared anchor that links every extracted element back to the document.

export type SourceSpan = {
  id?: string;
  start: number;
  end: number;
  text: string;
};

// ─── CONTRACT MODEL ────────────────────────────────────────────

export type Party = {
  name: string;
  role: "party_a" | "party_b" | "third_party" | "guarantor" | "beneficiary";
  aliases: string[];
  sourceSpan: SourceSpan;
};

export type Section = {
  id: string;
  number: string;
  title: string;
  level: number;
  parentId: string | null;
  bodyText: string;
  sourceSpan: SourceSpan;
};

export type Definition = {
  term: string;
  meaning: string;
  sectionRef: string | null;
  sourceSpan: SourceSpan;
};

export type Obligation = {
  id: string;
  obligor: string;
  obligee: string;
  action: string;
  object: string;
  description: string;
  conditionPrecedent?: string | null;
  performanceStandard?: string | null;
  trigger: string | null;
  deadline: string | null;
  sourceSpan: SourceSpan;
};

export type Right = {
  id: string;
  holder: string;
  description: string;
  conditionPrecedent?: string | null;
  sourceSpan: SourceSpan;
};

export type Remedy = {
  id: string;
  type: "damages" | "termination" | "specific_performance" | "indemnification" | "liquidated_damages" | "other";
  trigger: string;
  beneficiary: string;
  cap: string | null;
  sourceSpan: SourceSpan;
};

export type EconomicTerm = {
  id: string;
  type: "payment" | "fee" | "penalty" | "deposit" | "escrow" | "royalty" | "cap" | "escalation" | "credit" | "other";
  amount: string | null;
  currency: string | null;
  schedule: string | null;
  escalation: string | null;
  trigger: string | null;
  beneficiary: string | null;
  sourceSpan: SourceSpan;
};

export type TimelineEvent = {
  id: string;
  type: "effective_date" | "expiration" | "renewal" | "notice_deadline" | "milestone" | "termination_window" | "other";
  label: string;
  date: string | null;
  timeReference: string;
  isRelative: boolean;
  description: string;
  dependsOn: string | null;
  relativeToEvent: string | null;
  sourceSpan: SourceSpan;
};

export type CrossReference = {
  fromSectionId: string;
  toSectionId: string;
  toTarget: string;
  referenceText: string;
  isValid: boolean | null;
  isResolved: boolean;
  sourceSpan: SourceSpan;
};

export type ContractModel = {
  parties: Party[];
  sections: Section[];
  definitions: Definition[];
  obligations: Obligation[];
  rights: Right[];
  remedies: Remedy[];
  economics: EconomicTerm[];
  timelineEvents: TimelineEvent[];
  crossReferences: CrossReference[];
};

// ─── CONTRACT FINDING ──────────────────────────────────────────
// Extends the existing VerifyFinding shape (ExecEvaluation.reasons[n])
// so Contract findings flow through the shared rendering pipeline.

export type ContractType =
  | "general"
  | "msa"
  | "nda"
  | "saas_license"
  | "employment"
  | "non_compete"
  | "licensing"
  | "partnership_jv"
  | "vendor_procurement";

export type ContractCategory =
  | "structural"
  | "obligation"
  | "liability"
  | "economic"
  | "temporal"
  | "super";

export type ContractFinding = {
  reasonCode?: string;
  rawSeverity?: "LOW" | "MED" | "HIGH" | "CRITICAL";
  adjustedSeverity?: "LOW" | "MED" | "HIGH" | "CRITICAL";
  toleranceMax?: "suppress" | "low" | "med" | "high" | "critical" | null;
  withinTolerance?: boolean;
  exceedsTolerance?: boolean;
  clamped?: boolean;
  /** Reason code, e.g. CONTRACT_INDEMNITY_ASYMMETRY */
  code: string;
  severity: "LOW" | "MED" | "HIGH" | "CRITICAL";
  severity_raw: number;
  why: string;
  evidence: string[];
  tags: string[];
  occurrences: Array<{
    id: string;
    start: number;
    end: number;
    text: string;
    repair?: {
      occurrenceId: string;
      originalText: string;
      replacement: string;
      rationale: string;
      reasonCode: string;
    };
  }>;
  /** Contract-specific category for grouping and filtering */
  contractCategory: ContractCategory;
};

// ─── LLM ENRICHMENT TYPES ────────────────────────────────────
// These types carry LLM-generated content. They extend ContractFinding
// without modifying it — the base type is never changed.

export type FindingExplanation = {
  plainEnglish: string;
  whyItMatters: string;
  historicalContext?: string;
};

export type RedlineSuggestion = {
  originalClause: string;
  suggestedClause: string;
  changesSummary: string;
  confidence: "high" | "med" | "low";
  confidenceReason: string;
};

export type ContractFindingLLMExtras = {
  explanation?: FindingExplanation;
  redline?: RedlineSuggestion;
};

export type EnrichedContractFinding = ContractFinding & ContractFindingLLMExtras;

// ─── INTENT MATCHING ─────────────────────────────────────────

export type IntentStatement = {
  id?: string;
  text: string;
  category?: "outcome" | "prohibition" | "priority";
  direction?: "require" | "avoid";
};

export type IntentModel = {
  statements: IntentStatement[];
};

export type IntentMatchResult = {
  statement: IntentStatement;
  status: "match" | "conflict" | "missing";
  evidence: string;
  sourceSpan: SourceSpan | null;
  explanation: string;
};
