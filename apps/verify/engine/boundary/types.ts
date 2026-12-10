// engine/boundary/types.ts
// ============================================================
// KLARITEE VERIFY — BOUNDARY TRUTH TYPES (Chunk 4)
// Single authoritative boundary contract for calibrated results.
// ============================================================

export type BoundaryOffsetMode = "char" | "sentence" | "mixed" | "unknown";

export type BoundaryEvidenceSpan = {
  text: string;
  start: number | null;
  end: number | null;
  sentenceIndex: number | null;
};

export type BoundaryAdjustment = {
  source: string;
  action: string;
  from: string | null;
  to: string | null;
  reason: string | null;
};

export type BoundaryOccurrence = {
  id: string;
  code: string;
  severity: string;
  rawSeverity: string | null;
  finalSeverity: string | null;
  suppressed: boolean;
  suppressionReason: string | null;
  scoringChannel: string | null;
  bucket: string | null;
  penaltyContribution: number | null;
  message: string | null;
  evidenceSpans: BoundaryEvidenceSpan[];
  adjustedBy: BoundaryAdjustment[];
  metadata: Record<string, unknown> | null;
};

export type BoundaryFailGateTrigger = {
  gateId: string;
  gateName: string;
  explanation: string;
  triggeringFlags: string[];
};

export type BoundaryFailGateResult = {
  triggered: boolean;
  gateId: string | null;
  gateName: string | null;
  explanation: string | null;
  triggeringFlags: string[];
};

export type BoundaryVerdict = {
  label: string;
  band: string | null;
  overriddenByGate: boolean;
};

export type BoundaryScores = {
  structural: number;
  evidence: number;
  exposure: number;
  composite: number;
};

export type CalibratedBoundaryResult = {
  runId: string;
  engineVersion: string;
  configVersion: string | null;
  inputHash: string | null;
  documentType: string | null;
  document: {
    sentenceCount: number;
    offsetMode: BoundaryOffsetMode;
  };
  occurrences: BoundaryOccurrence[];
  scores: BoundaryScores;
  verdict: BoundaryVerdict;
  failGates: BoundaryFailGateResult | null;
  metadata: {
    occurrenceCount: number;
    activeOccurrenceCount: number;
    detectorCount: number;
    generatedAt: string;
  };
};
