// engine/config/types.ts
// Klaritee Verify — Shared Pipeline Types
// All type definitions for flag objects, context, and results
// that flow between pipeline stages.

import type { SeverityLevel, DiscourseRoleType, ChannelType } from "@/engine/config/detectorRegistry";
export type { SeverityLevel, DiscourseRoleType, ChannelType };
import type { ChecklistItem } from "@/engine/utils/checklist-generator";

// ─── REPAIR SUGGESTION ──────────────────────────────────────────

/**
 * Immutable repair contract.
 * - occurrenceId MUST match the target Occurrence.id
 * - originalText MUST === Occurrence.text (enforced in dev)
 * - reasonCode MUST match the parent Reason.code
 * - Do not mutate after creation
 */
export interface RepairSuggestion {
  occurrenceId: string;   // must match occurrence.id exactly
  originalText: string;   // must equal occurrence.text exactly
  replacement: string;    // the suggested corrected text
  rationale: string;      // why this replacement addresses the issue
  reasonCode: string;     // must match parent reason.code
}

// ─── OCCURRENCE ─────────────────────────────────────────────────

export type Occurrence = {
  id: string;
  start: number;
  end: number;
  text: string;
  discourseRole?: string;
  repair?: RepairSuggestion;
};

// ─── EVIDENCE SPAN ──────────────────────────────────────────────

export type EvidenceSpan = {
  text: string;
  metadata?: {
    isInTable?: boolean;
    isTabular?: boolean;
    sectionType?: string;
    sectionId?: number;
    charRange?: [number, number];
  };
  /** Set by discourse role classifier */
  discourseRole?: DiscourseRoleType;
};

// ─── SCOPE SIGNATURE ────────────────────────────────────────────

export type ScopeSignature = {
  entities?: string[];
  metrics?: string[];
  timeframes?: string[];
  claimIds?: string[];
  matchConfidence?: number;
};

// ─── RAW FLAG (input to pipeline) ───────────────────────────────

export type RawFlag = {
  detectorId: string;
  spans: EvidenceSpan[];
  confidence: number; // 0–1 trigger strength
  baseSeverity?: SeverityLevel;
  triggersPresent: string[];
  scopeSignature?: ScopeSignature;
  // Detector-specific metadata
  triggerStrength?: number;
  scopeMatch?: number;
  proximitySupportAbsence?: number;
  actionPressure?: number;
  roleMismatchPenalty?: number;
  // Interlock metadata
  hasSubsetLogic?: boolean;
  hasReconciliation?: boolean;
  hasExplicitTriggerPhrasing?: boolean;
  hasSubstantiveEvidence?: boolean;
  hasMechanismDescription?: boolean;
  hasMethodologyExplanation?: boolean;
  isClarification?: boolean;
  isEstablishedMechanism?: boolean;
  isStandardReportingPeriod?: boolean;
  chainLength?: number;
  charRange?: [number, number];
  evidence?: string; // fallback text if no spans
  occurrences: Occurrence[];
};

// ─── PROCESSED FLAG (after interlocks) ──────────────────────────

export type ProcessedFlag = RawFlag & {
  discourseRole: DiscourseRoleType;
  suppressed: boolean;
  suppressionReason: string | null;
  severityOverride: SeverityLevel | null;
  interlockApplied: string[];
  selectedOccurrenceId?: string;
};

// ─── SCORED FLAG (after severity computation) ───────────────────

export type ScoredFlag = ProcessedFlag & {
  bss: number;
  severity: SeverityLevel;
  severityNumeric: number;
};

// ─── DOCUMENT CONTEXT ───────────────────────────────────────────

export type DocumentContext = {
  authorIsReportingOwnOrg?: boolean;
  hasCallToAction?: boolean;
  auditedTableRanges?: [number, number][];
  hasRiskDisclosureElsewhere?: boolean;
  documentMeta?: {
    title?: string;
    type?: string;
    author?: string;
    organization?: string;
  };
};

// ─── FAIL GATE RESULT ───────────────────────────────────────────

export type FailGateResult = {
  triggered: boolean;
  gateId: string;
  name?: string;
  reason?: string;
  triggeringFlags?: string[];
};

export type FailGateEvaluation = {
  failed: boolean;
  gatesTriggered: FailGateResult[];
  gatesEvaluated: Array<{
    gateId: string;
    triggered: boolean;
    name: string;
    reason: string | null;
  }>;
};

// ─── CHANNEL SCORE DETAIL ───────────────────────────────────────

export type ChannelScoreDetail = {
  score: number;
  totalPenalty: number;
  flagCount: number;
  penalties: Array<{
    detectorId: string;
    severity: SeverityLevel;
    weight: number;
    multiplier: number;
    bss: number;
    penalty: number;
  }>;
};

// ─── VERDICT ────────────────────────────────────────────────────

export type Verdict = {
  label: "PASS" | "WARN" | "FAIL";
  description: string;
  score: number;
  band: string;
  overriddenByGate: boolean;
  gateReason?: string;
};

// ─── VERDICT BAND ───────────────────────────────────────────────

export type VerdictBand = {
  min: number;
  max: number;
  label: "PASS" | "WARN" | "FAIL";
  description: string;
};

// ─── ENGINE RESULT ──────────────────────────────────────────────

export type EngineResult = {
  scores: {
    structural: number;
    evidence: number;
    exposure: number;
    composite: number;
  };
  channelDetails: {
    structural: ChannelScoreDetail;
    evidence: ChannelScoreDetail;
    exposure: ChannelScoreDetail;
  };
  extractability: {
    flags: ScoredFlag[];
    count: number;
    note: string;
  };
  verdict: Verdict;
  failGates: FailGateEvaluation;
  flagSummary: Record<string, number>;
  activeFlags: number;
  suppressedFlags: number;
  totalFlags: number;
  flags: Array<{
    detectorId: string;
    severity: SeverityLevel;
    bss: number;
    suppressed: boolean;
    suppressionReason: string | null;
    discourseRole: DiscourseRoleType;
    interlockApplied: string[];
    spans: Array<{ text: string; discourseRole?: DiscourseRoleType }>;
  }>;
  audit: {
    engineVersion: string;
    pipelineStages: string[];
    engineTimeMs: number;
    context: {
      authorIsReportingOwnOrg: boolean;
      hasCallToAction: boolean;
      hasRiskDisclosureElsewhere: boolean;
      documentType: string;
    };
  };
  /** Diligence checklist generated from HIGH/CRITICAL flags */
  checklist: ChecklistItem[];
};

// ─── PIPELINE OPTIONS ───────────────────────────────────────────

export type PipelineOptions = {
  weights?: Record<ChannelType, number>;
  enabledGates?: string[];
  gateOverrides?: Record<string, (flags: ScoredFlag[]) => FailGateResult>;
  verdictBands?: VerdictBand[];
};

// ─── CALIBRATION ENGINE TYPES (Phase 1) ─────────────────────────

/** Document types for tolerance calibration */
export type DocumentType =
  | 'regulatory_filing'
  | 'earnings_communication'
  | 'board_communication'
  | 'investor_update'
  | 'client_memo'
  | 'internal_policy'
  | 'legal_brief'
  | 'compliance'
  | 'press_release'
  | 'marketing_copy'
  | 'general_other';

/** Extended discourse roles for Phase 1 calibration */
export type CalibrationDiscourseRole =
  | 'FACT_CLAIM'
  | 'FORECAST'
  | 'OPINION'
  | 'ANECDOTE'
  | 'QUOTE'
  | 'LOGISTICS'
  | 'HUMOR_FIGURATIVE'
  | 'TABLE_DATA'
  | 'FINANCIAL_PERFORMANCE'
  | 'PRODUCT_CAPABILITY';

/** Detector categories for the calibration registry */
export type DetectorCategory =
  | 'STRUCTURAL_INTEGRITY'
  | 'EVIDENCE_INTEGRITY'
  | 'MANIPULATION_RHETORIC'
  | 'META_CALIBRATION';

/** Scoring channels for the calibration engine */
export type ScoringChannel =
  | 'structural'
  | 'evidence'
  | 'exposure'
  | 'headline_risk';

/** Union of all detector codes in the calibration registry */
export type DetectorCode =
  | 'EXEC_INTERNAL_CONTRADICTION'
  | 'EXEC_SCOPE_DRIFT'
  | 'EXEC_CAUSAL_ASSERTION_NO_EVIDENCE'
  | 'EXEC_FORECAST_SLOPE_ASSERTION'
  | 'EXEC_MOTTE_BAILEY'
  | 'EXEC_DEFINITIONAL_AMBIGUITY'
  | 'EXEC_LOGICAL_GAP'
  | 'EXEC_INFERENCE_OVERREACH'
  | 'EXEC_SCOPE_COMPRESSION'
  | 'EXEC_QUALIFIER_ABSENCE'
  | 'EXEC_FALSE_PRECISION'
  | 'EXEC_SUPERLATIVE_WITHOUT_EVIDENCE'
  | 'EXEC_ANECDOTAL_EVIDENCE_SUBSTITUTION'
  | 'EXEC_TESTIMONIAL_STACK'
  | 'EXEC_INSTITUTIONAL_PROXY'
  | 'EXEC_SCORING_WITHOUT_METHODOLOGY'
  | 'EXEC_HISTORICAL_SHOCK_PARALLEL'
  | 'EXEC_DATA_WINDOW_MANIPULATION'
  | 'EXEC_BASELINE_SHIFT'
  | 'EXEC_SOURCE_OPACITY'
  | 'EXEC_MANUFACTURED_URGENCY'
  | 'EXEC_SLIPPERY_SLOPE'
  | 'EXEC_CONSENSUS_MANUFACTURING'
  | 'EXEC_DISMISSIVE_LABELING'
  | 'EXEC_EMOTIONAL_INTENSIFIER_CLUSTER'
  | 'EXEC_CONFIDENCE_OVERLAY'
  | 'EXEC_REPUTATIONAL_SHIELDING'
  | 'EXEC_EXTRACTABILITY_RISK'
  | 'EXEC_NORMATIVE_IMPERATIVE'
  | 'EXEC_FEAR_OR_GREED_TRIGGER'
  | 'EXEC_METRIC_DENSITY_IMBALANCE'
  | 'EXEC_LANGUAGE_COMPLEXITY_SMOKESCREEN'
  | 'EXEC_ALIGNMENT_ASSERTION_NO_PROOF'
  | 'EXEC_TRANSPARENCY_GAP';

/** Calibration-aware detector definition */
export interface CalibrationDetectorDefinition {
  code: DetectorCode;
  userFacingName: string;
  category: DetectorCategory;
  scoringChannel: ScoringChannel;
  severityWeight: number;
  failEligible: boolean | 'clustered';
  criticalEligible: boolean;
  description: string;
  protectsAgainst: string;
}

/** Tolerance profile for document-type-aware calibration */
export interface ToleranceProfile {
  documentType: DocumentType;
  displayName: string;
  rigorTier: 1 | 2 | 3;
  expectedCompositeRange: [number, number];
  expectedStructuralRange: [number, number];
  expectedEvidenceRange: [number, number];
  expectedExposureRange: [number, number];
  description: string;
  suppressedDetectors: DetectorCode[];
  tolerances: Record<DetectorCode, SeverityLevel>;
}

/** Adjustment record for tolerance/interlock/bucket audit trail */
export interface AdjustmentRecord {
  source: 'interlock' | 'tolerance' | 'discourse' | 'bucket';
  action: 'suppress' | 'downgrade' | 'upgrade' | 'clamp' | 'assign-bucket';
  from: SeverityLevel;
  to: SeverityLevel;
  reason: string;
}

/** Headline risk result (separate non-scoring channel) */
export interface HeadlineRiskResult {
  score: number;
  flaggedSentences: {
    sentenceIndex: number;
    text: string;
    severity: SeverityLevel;
    explanation: string;
  }[];
}

/** Calibration document context (extended) */
export interface CalibrationDocumentContext {
  sentences: string[];
  fullText: string;
  documentType: DocumentType;
  discourseRoles: CalibrationDiscourseRole[];
  metadata?: Record<string, unknown>;
}

/** Detector function signature for modular detectors */
export type DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
) => CalibrationRawFlag[];

/** Raw flag from a calibration detector */
export interface CalibrationRawFlag {
  code: DetectorCode;
  sentenceIndex: number;
  evidenceSpans: string[];
  rawSeverity: SeverityLevel;
  baseSeverityScore: number;
  discourseRole: CalibrationDiscourseRole;
  triggerTokens?: string[];
  confidence: number;
}

/** Processed flag after interlocks + tolerance + scoring + bucket */
export interface CalibrationProcessedFlag extends CalibrationRawFlag {
  finalSeverity: SeverityLevel;
  adjustedBy: AdjustmentRecord[];
  withinTolerance: boolean;
  toleranceMax: SeverityLevel;
  penaltyContribution?: number;
  scoringChannel?: ScoringChannel;
  bucket?: string | null;
}

/** Fail gate ID */
export type FailGateId = 'FAIL_GATE_1' | 'FAIL_GATE_2' | 'FAIL_GATE_3' | 'FAIL_GATE_4' | 'FAIL_GATE_5' | 'FAIL_GATE_6' | 'FAIL_GATE_7' | 'FAIL_GATE_8' | 'FAIL_GATE_9' | 'FAIL_GATE_10';

/** Calibration fail gate result */
export interface CalibrationFailGateResult {
  gateId: FailGateId;
  gateName: string;
  triggeringFlags: CalibrationProcessedFlag[];
  explanation: string;
}

/** Calibration scoring result */
export interface CalibrationScoringResult {
  structural: number;
  evidence: number;
  exposure: number;
  composite: number;
  verdict: Verdict;
  headlineRisk: HeadlineRiskResult;
  failGateTriggered: CalibrationFailGateResult | null;
  flags: CalibrationProcessedFlag[];
  metadata: {
    documentType: DocumentType;
    totalSentences: number;
    totalDetectorEvaluations: number;
    totalFlags: number;
    totalSuppressed: number;
    toleranceMismatches: number;
  };
}

/** Calibrated pipeline result — boundary-ready wrapper (Chunk 4) */
export interface CalibratedPipelineResult {
  runId: string;
  engineVersion: string;
  configVersion: string | null;
  inputHash: string | null;
  documentType: DocumentType;
  sentences: string[];
  scoring: CalibrationScoringResult;
}