import type {
  NamedClaim,
  DecisionPoint,
  InternalEvidenceClaim,
  MethodologyGap,
  DecisionSupportLink,
} from "../extraction/types";

export type { Occurrence, RepairSuggestion } from "@/engine/config/types";

export type DocumentMapParagraph = {
  paragraph_index: number;
  text: string;
  normalized_text: string;
};

export type DocumentMapSentence = {
  paragraph_index: number;
  sentence_index: number;
  text: string;
  normalized_text: string;
  char_start: number;
  char_end: number;
};

export type DocumentMap = {
  paragraphs: DocumentMapParagraph[];
  sentences: DocumentMapSentence[];
};

export type ExecEvaluation = {
  lens: "EXEC" | "COMPLIANCE" | "CONTRACT";
  verdict: "PASS" | "WARN" | "FAIL";
  reasons: Array<{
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
      repair?: import("@/engine/config/types").RepairSuggestion;
    }>;
    /** User-facing detector name (from calibrated pipeline) */
    userLabel?: string;
    /** Sentence index in segmented document */
    sentenceIndex?: number;
    /** Discourse role classification of the flagged sentence */
    discourseRole?: string;
    /** Trigger tokens that activated the detector */
    triggerTokens?: string[];
    /** Detection confidence score (0-1) */
    confidence?: number;
    /** Whether flag is within tolerance for the document type */
    withinTolerance?: boolean;
    /** Maximum tolerance level for this detector + document type */
    toleranceMax?: string;
    /** Adjustment records from interlocks/tolerance */
    adjustedBy?: Array<{ source: string; action: string; from: string; to: string; reason: string }>;
    /** Computed penalty contribution to channel score */
    penaltyContribution?: number;
  }>;
  scores: {
    structural_integrity: number;
    evidence_support: number;
    exposure_risk: number;
  };
  thresholds_triggered: string[];
  receipt: {
    run_id: string;
    engine_version: string;
    timestamp_utc: string;
    input_hash: string;
  };
  extractions?: {
    namedClaims?: NamedClaim[];
    decisionPoints?: DecisionPoint[];
    internalEvidence?: InternalEvidenceClaim[];
    methodologyGaps?: MethodologyGap[];
    extractability?: {
      sentences: Array<{
        text: string;
        score: number;
        reason: string;
        factors: {
          certainty: number;
          superlative: number;
          specificity: number;
          brevity: number;
          hedge: number;
          conditional: number;
          contextDependency: number;
          attribution: number;
        };
      }>;
      stats: {
        totalSentences: number;
        highRiskCount: number;
        medRiskCount: number;
        avgScore: number;
      };
    };
  };
  checklist?: Array<any>;
  links?: {
    decisionSupportMap?: DecisionSupportLink[];
  };
  document_map?: DocumentMap;
  /** Calibrated pipeline results (progressive adoption) */
  calibrated?: {
    composite: number;
    structural: number;
    evidence: number;
    exposure: number;
    headlineRisk: {
      score: number;
      flaggedSentences: Array<{
        sentenceIndex: number;
        text: string;
        severity: string;
        explanation: string;
      }>;
    };
    failGate: {
      gateId: string;
      gateName: string;
      triggeringFlags: any[];
      explanation: string;
    } | null;
    documentType: string;
    metadata: {
      documentType: string;
      totalSentences: number;
      totalDetectorEvaluations: number;
      totalFlags: number;
      totalSuppressed: number;
      toleranceMismatches: number;
    };
  };
};
