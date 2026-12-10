// engine/scoring/computeScores.calibrated.ts
// ============================================================
// KLARITEE VERIFY — CALIBRATED SCORE COMPUTATION
// Document-type-aware channel scores, composite, verdict.
// ============================================================

import type {
  CalibrationProcessedFlag,
  CalibrationFailGateResult,
  CalibrationScoringResult,
  HeadlineRiskResult,
  Verdict,
  VerdictBand,
  DocumentType,
} from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { COMPOSITE_WEIGHTS } from '../config/severityBands';
import { DETECTOR_REGISTRY, SEVERITY_MULTIPLIERS } from '../config/detectorRegistry';
import { getProfile } from '../tolerance';

// ─── VERDICT BANDS (canonical, engine-authoritative) ─────────────

export const CALIBRATED_VERDICT_BANDS: VerdictBand[] = [
  { min: 75, max: 100, label: "PASS", description: "Calibrated — Acceptable for Distribution" },
  { min: 50, max: 74,  label: "WARN", description: "Calibrated — Review Required" },
  { min: 0,  max: 49,  label: "FAIL", description: "Calibrated — Substantial Revision Required" },
];

/**
 * Compute channel scores, composite, verdict for calibrated pipeline.
 */
export function computeCalibratedScores(
  flags: CalibrationProcessedFlag[],
  documentType: DocumentType,
  sentences: string[],
  failGateResult: CalibrationFailGateResult | null
): CalibrationScoringResult {
  const profile = getProfile(documentType);

  // Populate penaltyContribution and scoringChannel on each flag before scoring
  for (const flag of flags) {
    const def = DETECTOR_REGISTRY[flag.code];
    flag.scoringChannel = def?.scoringChannel ?? undefined;
    flag.penaltyContribution = getPenalty(flag);
  }

  // Headline risk flags are reported separately but still contribute to exposure.
  const scoringFlags = flags;
  const headlineFlags = flags.filter(f => f.code === 'EXEC_EXTRACTABILITY_RISK');

  // Compute channel scores
  const structural = computeChannelScore(scoringFlags, 'structural');
  const evidence = computeChannelScore(scoringFlags, 'evidence');
  const exposure = computeChannelScore(scoringFlags, 'exposure');

  // Composite: Structural 40% + Evidence 40% + Exposure 20%
  const composite = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        structural * COMPOSITE_WEIGHTS.structural +
        evidence * COMPOSITE_WEIGHTS.evidence +
        exposure * COMPOSITE_WEIGHTS.exposure
      )
    )
  );

  // Derive engine-authoritative verdict
  const verdict = deriveVerdict(composite, failGateResult, CALIBRATED_VERDICT_BANDS);

  // Build headline risk result
  const headlineRisk: HeadlineRiskResult = {
    score: headlineFlags.length > 0
      ? Math.max(0, 100 - headlineFlags.reduce((sum, f) => sum + getPenalty(f), 0))
      : 100,
    flaggedSentences: headlineFlags.map(f => ({
      sentenceIndex: f.sentenceIndex,
      text: f.evidenceSpans[0] ?? '',
      severity: f.finalSeverity,
      explanation: `Extractability risk at ${f.finalSeverity} severity`,
    })),
  };

  return {
    structural,
    evidence,
    exposure,
    composite,
    verdict,
    headlineRisk,
    failGateTriggered: failGateResult,
    flags,
    metadata: {
      documentType,
      totalSentences: sentences.length,
      totalDetectorEvaluations: 34 * sentences.length,
      totalFlags: flags.length,
      totalSuppressed: flags.filter(f => f.finalSeverity === 'NONE').length,
      toleranceMismatches: flags.filter(f => !f.withinTolerance).length,
    },
  };
}

/**
 * Derive verdict from composite score and fail-gate result.
 * Fail-gate always overrides to FAIL regardless of score.
 */
function deriveVerdict(
  composite: number,
  failGateResult: CalibrationFailGateResult | null,
  bands: VerdictBand[]
): Verdict {
  if (failGateResult) {
    return {
      label: "FAIL",
      description: failGateResult.explanation,
      score: composite,
      band: "fail-gate",
      overriddenByGate: true,
      gateReason: `${failGateResult.gateId}: ${failGateResult.gateName}`,
    };
  }

  for (const band of bands) {
    if (composite >= band.min && composite <= band.max) {
      return {
        label: band.label,
        description: band.description,
        score: composite,
        band: `${band.min}-${band.max}`,
        overriddenByGate: false,
      };
    }
  }

  // Fallback — should never reach for valid 0-100 composite
  return {
    label: "FAIL",
    description: "Score out of range",
    score: composite,
    band: "unknown",
    overriddenByGate: false,
  };
}

/**
 * Compute a single channel score (0-100).
 * Score = 100 - sum(penalties)
 * Channel assignment is solely from DETECTOR_REGISTRY.scoringChannel.
 */
function computeChannelScore(
  flags: CalibrationProcessedFlag[],
  channel: 'structural' | 'evidence' | 'exposure'
): number {
  const channelFlags = flags.filter(f => {
    const def = DETECTOR_REGISTRY[f.code];
    return def && def.scoringChannel === channel;
  });

  let totalPenalty = 0;
  for (const flag of channelFlags) {
    if (flag.finalSeverity === 'NONE') continue;
    totalPenalty += getPenalty(flag);
  }

  return Math.max(0, Math.min(100, Math.round(100 - totalPenalty)));
}

/**
 * Calculate penalty for a single flag.
 * Formula: detectorWeight × severityMultiplier × baseSeverityScore
 * Severity multipliers sourced from canonical SEVERITY_MULTIPLIERS in detectorRegistry.
 * Falls back to detectorWeight 1.0 if detector not found in registry.
 */
function getPenalty(flag: CalibrationProcessedFlag): number {
  if (flag.finalSeverity === 'NONE' || flag.finalSeverity === 'INFO') return 0;
  const def = DETECTOR_REGISTRY[flag.code];
  const detectorWeight = def?.severityWeight ?? 1.0;
  const sevMult = SEVERITY_MULTIPLIERS[flag.finalSeverity] ?? 0;
  return detectorWeight * sevMult * flag.baseSeverityScore;
}
