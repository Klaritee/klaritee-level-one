// app/lib/consumer/executiveViewModel.ts
// ============================================================
// KLARITEE VERIFY — EXECUTIVE LENS CONSUMER VIEW-MODEL (Chunk 5)
//
// Single centralized layer that converts CalibratedBoundaryResult
// into consumer-safe UI/export data structures.
//
// This file MAY: group, sort, filter, derive presentational labels,
//   create display sections, derive navigation order, derive badge text.
// This file MAY NOT: derive verdict logic, derive bucket logic,
//   derive score math, invent evidence rows, invent offsets,
//   collapse multiple occurrences into one authoritative occurrence.
// ============================================================

import type {
  CalibratedBoundaryResult,
  BoundaryOccurrence,
  BoundaryEvidenceSpan,
  BoundaryOffsetMode,
} from "@/engine/boundary/types";

// ── Plain-English detector label dictionary ──────────────────
// Deterministic code → human title mapping (presentation only).
// If a code is not listed here, the view-model falls back to
// formatting the code string itself.
const DETECTOR_TITLES: Record<string, string> = {
  EXEC_UNSUBSTANTIATED_CLAIM: "Unsubstantiated Claim",
  EXEC_VAGUE_ATTRIBUTION: "Vague Attribution",
  EXEC_SUPERLATIVE_ABUSE: "Superlative Abuse",
  EXEC_INTERNAL_CONTRADICTION: "Internal Contradiction",
  EXEC_MISSING_METHODOLOGY: "Missing Methodology",
  EXEC_EMOTIONAL_LANGUAGE: "Emotional Language",
  EXEC_URGENCY_PRESSURE: "Urgency / Pressure Language",
  EXEC_CIRCULAR_REASONING: "Circular Reasoning",
  EXEC_APPEAL_TO_AUTHORITY: "Appeal to Authority",
  EXEC_FALSE_PRECISION: "False Precision",
  EXEC_CHERRY_PICKING: "Cherry-Picking",
  EXEC_ANCHORING_BIAS: "Anchoring Bias",
  EXEC_SURVIVORSHIP_BIAS: "Survivorship Bias",
  EXEC_HEDGE_STACKING: "Hedge Stacking",
  EXEC_WEASEL_WORDS: "Weasel Words",
  EXEC_UNSUPPORTED_PROJECTION: "Unsupported Projection",
  EXEC_COMPARATIVE_WITHOUT_BASIS: "Comparative Without Basis",
  EXEC_UNDEFINED_METRIC: "Undefined Metric",
  EXEC_TEMPORAL_MISMATCH: "Temporal Mismatch",
  EXEC_SCOPE_CREEP: "Scope Creep",
};

function formatCodeAsTitle(code: string): string {
  const known = DETECTOR_TITLES[code];
  if (known) return known;
  return code
    .replace(/^EXEC_/, "")
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
}

// ── Bucket display labels (presentation only, not assignment) ──
export const BUCKET_DISPLAY: Record<string, string> = {
  "critical-risk": "Critical Risk",
  "high-risk": "High Risk",
  "moderate-risk": "Moderate Risk",
  "low-risk": "Low Risk",
  fix_before_filing: "Fix Before Filing",
  review_and_decide: "Review & Decide",
  noted: "Noted",
};

// ── Exported view-model types ────────────────────────────────

export type ExecutiveOccurrenceView = {
  id: string;
  code: string;
  title: string;
  severity: string;
  bucket: string | null;
  scoringChannel: string | null;
  suppressed: boolean;
  suppressionReason: string | null;
  penaltyContribution: number | null;
  message: string | null;
  evidenceSpans: Array<{
    text: string;
    start: number | null;
    end: number | null;
    sentenceIndex: number | null;
  }>;
  adjustedBy: Array<{
    source: string;
    action: string;
    from: string | null;
    to: string | null;
    reason: string | null;
  }>;
};

export type ExecutiveSummaryView = {
  structural: number;
  evidence: number;
  exposure: number;
  composite: number;
  verdictLabel: string;
  verdictBand: string | null;
  overriddenByGate: boolean;
  occurrenceCount: number;
  activeOccurrenceCount: number;
  detectorCount: number;
};

export type ExecutiveBucketGroupView = {
  bucket: string;
  count: number;
  rows: ExecutiveOccurrenceView[];
};

export type ExecutiveFindingsView = {
  all: ExecutiveOccurrenceView[];
  active: ExecutiveOccurrenceView[];
  suppressed: ExecutiveOccurrenceView[];
  byBucket: ExecutiveBucketGroupView[];
  bySeverity: Record<string, ExecutiveOccurrenceView[]>;
  byChannel: Record<string, ExecutiveOccurrenceView[]>;
};

export type ExecutiveDocumentView = {
  offsetMode: "char" | "sentence" | "mixed" | "unknown";
  sentenceCount: number;
};

export type ExecutiveConsumerViewModel = {
  summary: ExecutiveSummaryView;
  findings: ExecutiveFindingsView;
  document: ExecutiveDocumentView;
  raw: CalibratedBoundaryResult;
};

// ── Highlight anchor helper ──────────────────────────────────

export type HighlightAnchor =
  | { mode: "sentence"; sentenceIndex: number }
  | { mode: "char"; start: number; end: number }
  | { mode: "none" };

export function getHighlightAnchor(span: {
  start: number | null;
  end: number | null;
  sentenceIndex: number | null;
}): HighlightAnchor {
  if (span.start != null && span.end != null && span.start >= 0 && span.end > span.start) {
    return { mode: "char", start: span.start, end: span.end };
  }
  if (span.sentenceIndex != null && span.sentenceIndex >= 0) {
    return { mode: "sentence", sentenceIndex: span.sentenceIndex };
  }
  return { mode: "none" };
}

// ── Report model types ───────────────────────────────────────

export type ExecutiveReportFindingView = {
  id: string;
  code: string;
  title: string;
  severity: string;
  bucket: string | null;
  scoringChannel: string | null;
  suppressed: boolean;
  message: string | null;
  evidenceSpans: Array<{
    text: string;
    start: number | null;
    end: number | null;
    sentenceIndex: number | null;
  }>;
  adjustedBy: Array<{
    source: string;
    action: string;
    from: string | null;
    to: string | null;
    reason: string | null;
  }>;
};

export type ExecutiveReportModel = {
  summary: ExecutiveSummaryView;
  findings: ExecutiveReportFindingView[];
  activeFindings: ExecutiveReportFindingView[];
  suppressedFindings: ExecutiveReportFindingView[];
  buckets: ExecutiveBucketGroupView[];
  document: ExecutiveDocumentView;
};

export type ExecutiveCertificateModel = {
  composite: number;
  structural: number;
  evidence: number;
  exposure: number;
  verdictLabel: string;
  verdictBand: string | null;
  overriddenByGate: boolean;
  occurrenceCount: number;
  activeOccurrenceCount: number;
  detectorCount: number;
  severityCounts: Record<string, number>;
  bucketCounts: Record<string, number>;
};

// ── Core functions ───────────────────────────────────────────

/**
 * Safely extract CalibratedBoundaryResult from an unknown API response.
 * Returns null if the calibrated object is absent or invalid.
 * Never throws.
 */
export function safeGetCalibratedResult(
  response: unknown
): CalibratedBoundaryResult | null {
  try {
    if (response == null || typeof response !== "object") return null;
    const obj = response as Record<string, unknown>;

    // The route returns `calibrated` at top level of the JSON response
    const calibrated = obj.calibrated;
    if (calibrated == null || typeof calibrated !== "object") return null;

    const cal = calibrated as Record<string, unknown>;

    // Minimal structural validation: must have occurrences, scores, verdict
    if (!Array.isArray(cal.occurrences)) return null;
    if (cal.scores == null || typeof cal.scores !== "object") return null;
    if (cal.verdict == null || typeof cal.verdict !== "object") return null;

    return calibrated as CalibratedBoundaryResult;
  } catch {
    return null;
  }
}

/**
 * Map a single BoundaryOccurrence to the consumer-safe view type.
 * Preserves row identity, severity, bucket, scoringChannel, evidence spans,
 * and adjustedBy exactly. Does not invent fields.
 */
export function mapBoundaryOccurrenceToView(
  row: BoundaryOccurrence
): ExecutiveOccurrenceView {
  return {
    id: row.id,
    code: row.code,
    title: formatCodeAsTitle(row.code),
    severity: row.finalSeverity ?? row.severity,
    bucket: row.bucket,
    scoringChannel: row.scoringChannel,
    suppressed: row.suppressed,
    suppressionReason: row.suppressionReason,
    penaltyContribution: row.penaltyContribution,
    message: row.message,
    evidenceSpans: (row.evidenceSpans ?? []).map((s) => ({
      text: s.text,
      start: s.start,
      end: s.end,
      sentenceIndex: s.sentenceIndex,
    })),
    adjustedBy: (row.adjustedBy ?? []).map((a) => ({
      source: a.source,
      action: a.action,
      from: a.from,
      to: a.to,
      reason: a.reason,
    })),
  };
}

/**
 * Group occurrence views by their existing row.bucket.
 * Does not compute buckets — uses engine-provided bucket only.
 * Null buckets are grouped under "unbucketed" (display-only label,
 * not engine bucket truth).
 */
export function groupOccurrencesByBucket(
  rows: ExecutiveOccurrenceView[]
): ExecutiveBucketGroupView[] {
  const bucketMap = new Map<string, ExecutiveOccurrenceView[]>();

  for (const row of rows) {
    const key = row.bucket ?? "unbucketed";
    const existing = bucketMap.get(key);
    if (existing) {
      existing.push(row);
    } else {
      bucketMap.set(key, [row]);
    }
  }

  const groups: ExecutiveBucketGroupView[] = [];
  for (const [bucket, bucketRows] of bucketMap) {
    groups.push({ bucket, count: bucketRows.length, rows: bucketRows });
  }
  return groups;
}

/**
 * Build the complete consumer view-model from a CalibratedBoundaryResult.
 * This is the single entry point for all Executive Lens consumers.
 */
export function buildExecutiveConsumerViewModel(
  calibrated: CalibratedBoundaryResult
): ExecutiveConsumerViewModel {
  // Map all occurrences to view rows
  const all = (calibrated.occurrences ?? []).map(mapBoundaryOccurrenceToView);
  const active = all.filter((r) => !r.suppressed);
  const suppressed = all.filter((r) => r.suppressed);

  // Derive unique detector count
  const detectorCount = new Set(all.map((r) => r.code)).size;

  // Group by bucket (active rows only for bucket groups)
  const byBucket = groupOccurrencesByBucket(active);

  // Group by severity
  const bySeverity: Record<string, ExecutiveOccurrenceView[]> = {};
  for (const row of all) {
    const key = row.severity;
    if (!bySeverity[key]) bySeverity[key] = [];
    bySeverity[key].push(row);
  }

  // Group by channel
  const byChannel: Record<string, ExecutiveOccurrenceView[]> = {};
  for (const row of all) {
    const key = row.scoringChannel ?? "unassigned";
    if (!byChannel[key]) byChannel[key] = [];
    byChannel[key].push(row);
  }

  const summary: ExecutiveSummaryView = {
    structural: calibrated.scores.structural,
    evidence: calibrated.scores.evidence,
    exposure: calibrated.scores.exposure,
    composite: calibrated.scores.composite,
    verdictLabel: calibrated.verdict.label,
    verdictBand: calibrated.verdict.band,
    overriddenByGate: calibrated.verdict.overriddenByGate,
    occurrenceCount: calibrated.metadata.occurrenceCount,
    activeOccurrenceCount: calibrated.metadata.activeOccurrenceCount,
    detectorCount,
  };

  const findings: ExecutiveFindingsView = {
    all,
    active,
    suppressed,
    byBucket,
    bySeverity,
    byChannel,
  };

  const document: ExecutiveDocumentView = {
    offsetMode: calibrated.document?.offsetMode ?? "unknown",
    sentenceCount: calibrated.document?.sentenceCount ?? 0,
  };

  return {
    summary,
    findings,
    document,
    raw: calibrated,
  };
}

/**
 * Convert an ExecutiveOccurrenceView to the report-specific finding type.
 * (Currently 1:1 minus suppressionReason/penaltyContribution, but
 * the dedicated type exists so reports have a stable contract.)
 */
function toReportFinding(row: ExecutiveOccurrenceView): ExecutiveReportFindingView {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    severity: row.severity,
    bucket: row.bucket,
    scoringChannel: row.scoringChannel,
    suppressed: row.suppressed,
    message: row.message,
    evidenceSpans: row.evidenceSpans,
    adjustedBy: row.adjustedBy,
  };
}

/**
 * Build report-specific model from calibrated boundary truth.
 * Reports consume this instead of constructing their own truth path.
 *
 * All findings derive from calibrated.occurrences — no dependency on
 * result.reasons or legacyProjection.
 */
export function buildExecutiveReportModel(
  calibrated: CalibratedBoundaryResult
): ExecutiveReportModel {
  const vm = buildExecutiveConsumerViewModel(calibrated);
  const findings = vm.findings.all.map(toReportFinding);
  const activeFindings = vm.findings.active.map(toReportFinding);
  const suppressedFindings = vm.findings.suppressed.map(toReportFinding);
  return {
    summary: vm.summary,
    findings,
    activeFindings,
    suppressedFindings,
    buckets: vm.findings.byBucket,
    document: vm.document,
  };
}

/**
 * Build certificate-specific model from calibrated boundary truth.
 * Certificates consume this instead of reading result.reasons or
 * legacy top-level fields.
 */
export function buildExecutiveCertificateModel(
  calibrated: CalibratedBoundaryResult
): ExecutiveCertificateModel {
  const vm = buildExecutiveConsumerViewModel(calibrated);

  // Derive severity counts from calibrated occurrences
  const severityCounts: Record<string, number> = {};
  for (const row of vm.findings.all) {
    severityCounts[row.severity] = (severityCounts[row.severity] || 0) + 1;
  }

  // Derive bucket counts from engine-provided row.bucket
  const bucketCounts: Record<string, number> = {};
  for (const row of vm.findings.active) {
    const key = row.bucket ?? "unbucketed";
    bucketCounts[key] = (bucketCounts[key] || 0) + 1;
  }

  return {
    composite: vm.summary.composite,
    structural: vm.summary.structural,
    evidence: vm.summary.evidence,
    exposure: vm.summary.exposure,
    verdictLabel: vm.summary.verdictLabel,
    verdictBand: vm.summary.verdictBand,
    overriddenByGate: vm.summary.overriddenByGate,
    occurrenceCount: vm.summary.occurrenceCount,
    activeOccurrenceCount: vm.summary.activeOccurrenceCount,
    detectorCount: vm.summary.detectorCount,
    severityCounts,
    bucketCounts,
  };
}

/**
 * Require an ExecutiveConsumerViewModel in the active calibrated path.
 *
 * If executiveView is already available, returns it.
 * If calibrated is available but executiveView is null, builds it.
 * If neither is available, returns null (compatibility-only fallback).
 *
 * In the active Executive calibrated path, calibrated-present must imply
 * executiveView-present. This function enforces that invariant.
 */
export function requireExecutiveView(
  calibrated: CalibratedBoundaryResult | null,
  executiveView: ExecutiveConsumerViewModel | null
): ExecutiveConsumerViewModel | null {
  if (executiveView) return executiveView;
  if (calibrated) return buildExecutiveConsumerViewModel(calibrated);
  return null;
}
