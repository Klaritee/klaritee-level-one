// engine/boundary/projectCalibratedResult.ts
// ============================================================
// KLARITEE VERIFY — BOUNDARY PROJECTOR (Chunk 4)
// Single lossless engine→boundary projection path.
// No truth invention. No placeholder offsets.
// ============================================================

import type {
  CalibratedBoundaryResult,
  BoundaryOccurrence,
  BoundaryEvidenceSpan,
  BoundaryAdjustment,
  BoundaryOffsetMode,
  BoundaryFailGateResult,
} from "./types";
import type {
  CalibrationScoringResult,
  CalibrationProcessedFlag,
  CalibrationFailGateResult as EngineFailGateResult,
} from "../config/types";

/**
 * Project a single engine flag row into a BoundaryOccurrence.
 *
 * Rules:
 * - id = deterministic from runId + code + index
 * - severity = finalSeverity ?? rawSeverity ?? "NONE"
 * - suppressed = severity === "NONE"
 * - evidence spans preserve text; start/end are null (no char offsets in engine);
 *   sentenceIndex preserved from flag
 * - adjustedBy preserved as exact structured array
 * - no placeholder offsets, no invented fields
 */
export function projectBoundaryOccurrence(
  flag: CalibrationProcessedFlag,
  index: number,
  context: {
    runId: string;
  }
): BoundaryOccurrence {
  const severity = flag.finalSeverity ?? flag.rawSeverity ?? "NONE";
  const suppressed = severity === "NONE";

  // Find first suppress action reason from adjustedBy
  const suppressionReason = suppressed
    ? (flag.adjustedBy.find(a => a.action === "suppress")?.reason ?? null)
    : null;

  // Map evidence spans: text from engine, no char offsets available,
  // sentenceIndex from the flag row
  const evidenceSpans: BoundaryEvidenceSpan[] = flag.evidenceSpans.map(
    (spanText) => ({
      text: spanText,
      start: null,       // No char offsets in engine — honest null
      end: null,         // No char offsets in engine — honest null
      sentenceIndex: flag.sentenceIndex ?? null,
    })
  );

  // Map adjustedBy to boundary shape
  const adjustedBy: BoundaryAdjustment[] = flag.adjustedBy.map((adj) => ({
    source: adj.source,
    action: adj.action,
    from: adj.from ?? null,
    to: adj.to ?? null,
    reason: adj.reason ?? null,
  }));

  return {
    id: `${context.runId}-${flag.code}-${index}`,
    code: flag.code,
    severity,
    rawSeverity: flag.rawSeverity ?? null,
    finalSeverity: flag.finalSeverity ?? null,
    suppressed,
    suppressionReason,
    scoringChannel: flag.scoringChannel ?? null,
    bucket: flag.bucket ?? null,
    penaltyContribution: flag.penaltyContribution ?? null,
    message: null, // Engine does not produce message field — honest absence
    evidenceSpans,
    adjustedBy,
    metadata: null, // Engine does not produce per-flag metadata — honest absence
  };
}

/**
 * Determine the offset mode for the document based on evidence spans.
 */
function determineOffsetMode(
  occurrences: BoundaryOccurrence[]
): BoundaryOffsetMode {
  let hasCharOffsets = false;
  let hasSentenceOnly = false;
  let hasAny = false;

  for (const occ of occurrences) {
    for (const span of occ.evidenceSpans) {
      if (span.start !== null && span.end !== null) {
        hasCharOffsets = true;
        hasAny = true;
      } else if (span.sentenceIndex !== null) {
        hasSentenceOnly = true;
        hasAny = true;
      }
    }
  }

  if (!hasAny) return "unknown";
  if (hasCharOffsets && hasSentenceOnly) return "mixed";
  if (hasCharOffsets) return "char";
  if (hasSentenceOnly) return "sentence";
  return "unknown";
}

/**
 * Project an engine fail gate result to boundary shape.
 */
function projectFailGate(
  engineGate: EngineFailGateResult | null
): BoundaryFailGateResult | null {
  if (!engineGate) return null;

  return {
    triggered: true,
    gateId: engineGate.gateId,
    gateName: engineGate.gateName,
    explanation: engineGate.explanation,
    triggeringFlags: engineGate.triggeringFlags.map(
      (f) => `${f.code}-${f.sentenceIndex}`
    ),
  };
}

/**
 * Project a full calibrated pipeline result into a CalibratedBoundaryResult.
 *
 * This is the ONLY lossless engine→boundary projection path.
 * - No truth invention
 * - No verdict re-derivation
 * - No bucket re-derivation
 * - No placeholder offsets
 * - No empty occurrences when rows exist
 */
export function projectCalibratedResult(result: {
  runId: string;
  engineVersion: string;
  configVersion?: string | null;
  inputHash?: string | null;
  documentType: string | null;
  sentences: string[];
  scoring: CalibrationScoringResult;
}): CalibratedBoundaryResult {
  const { runId, engineVersion, scoring } = result;

  // Project every flag row — no rows lost, no rows fused
  const occurrences: BoundaryOccurrence[] = scoring.flags.map((flag, index) =>
    projectBoundaryOccurrence(flag, index, { runId })
  );

  const offsetMode = determineOffsetMode(occurrences);

  const activeOccurrenceCount = occurrences.filter(
    (o) => !o.suppressed
  ).length;

  const detectorCodes = new Set(occurrences.map((o) => o.code));

  return {
    runId,
    engineVersion,
    configVersion: result.configVersion ?? null,
    inputHash: result.inputHash ?? null,
    documentType: result.documentType ?? null,
    document: {
      sentenceCount: result.sentences.length,
      offsetMode,
    },
    occurrences,
    scores: {
      structural: scoring.structural,
      evidence: scoring.evidence,
      exposure: scoring.exposure,
      composite: scoring.composite,
    },
    verdict: {
      label: scoring.verdict.label,
      band: scoring.verdict.band ?? null,
      overriddenByGate: scoring.verdict.overriddenByGate,
    },
    failGates: projectFailGate(scoring.failGateTriggered),
    metadata: {
      occurrenceCount: occurrences.length,
      activeOccurrenceCount,
      detectorCount: detectorCodes.size,
      generatedAt: "1970-01-01T00:00:00.000Z",
    },
  };
}
