// engine/utils/computeScores.ts
// Klaritee Verify — Score Computation
// Channel scores, composite, verdict determination.

import {
  SEVERITY,
  SEVERITY_MULTIPLIERS,
  CHANNEL,
  DETECTORS,
} from "@/engine/config/detectorRegistry";
import type { SeverityLevel, ChannelType } from "@/engine/config/detectorRegistry";
import type {
  ScoredFlag,
  FailGateEvaluation,
  Verdict,
  VerdictBand,
  ChannelScoreDetail,
} from "@/engine/config/types";

export const DEFAULT_WEIGHTS: Record<ChannelType, number> = {
  [CHANNEL.STRUCTURAL]: 0.40,
  [CHANNEL.EVIDENCE]: 0.40,
  [CHANNEL.EXPOSURE]: 0.20,
  [CHANNEL.EXTRACTABILITY]: 0, // Never scores
};

export const DEFAULT_VERDICT_BANDS: VerdictBand[] = [
  { min: 90, max: 100, label: "PASS", description: "Strong — Ready for Distribution" },
  { min: 75, max: 89, label: "PASS", description: "Solid — Minor Items Noted" },
  { min: 60, max: 74, label: "WARN", description: "Needs Work — Review Findings" },
  { min: 40, max: 59, label: "WARN", description: "Significant Concerns — Revise Before Distribution" },
  { min: 0, max: 39, label: "FAIL", description: "Major Issues — Substantial Revision Required" },
];

export function computeScores(
  flags: ScoredFlag[],
  failGateResult: FailGateEvaluation,
  options: {
    weights?: Record<string, number>;
    verdictBands?: VerdictBand[];
  } = {}
) {
  const weights = options.weights || DEFAULT_WEIGHTS;
  const bands = options.verdictBands || DEFAULT_VERDICT_BANDS;

  const activeFlags = flags.filter(
    (f) => !f.suppressed && f.severity !== SEVERITY.NONE
  );
  const extractabilityFlags = flags.filter(
    (f) =>
      !f.suppressed &&
      f.severity !== SEVERITY.NONE &&
      getDetectorChannel(f.detectorId) === CHANNEL.EXTRACTABILITY
  );

  const structural = computeChannelScore(activeFlags, CHANNEL.STRUCTURAL);
  const evidence = computeChannelScore(activeFlags, CHANNEL.EVIDENCE);
  const exposure = computeChannelScore(activeFlags, CHANNEL.EXPOSURE);

  const composite = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        structural.score * (weights[CHANNEL.STRUCTURAL] || 0.40) +
          evidence.score * (weights[CHANNEL.EVIDENCE] || 0.40) +
          exposure.score * (weights[CHANNEL.EXPOSURE] || 0.20)
      )
    )
  );

  let verdict = getVerdict(composite, bands);

  if (failGateResult.failed) {
    verdict = {
      ...verdict,
      label: "FAIL",
      overriddenByGate: true,
      gateReason: failGateResult.gatesTriggered.map((g) => g.name || g.gateId).join(", "),
    };
  }

  return {
    scores: {
      structural: structural.score,
      evidence: evidence.score,
      exposure: exposure.score,
      composite,
    },
    channelDetails: { structural, evidence, exposure },
    extractability: {
      flags: extractabilityFlags,
      count: extractabilityFlags.length,
      note: "Extractability is a separate non-scoring channel. These flags do not affect the composite score or verdict.",
    },
    verdict,
    failGates: failGateResult,
    flagSummary: countBySeverity(activeFlags),
    activeFlags: activeFlags.length,
    suppressedFlags: flags.filter((f) => f.suppressed).length,
    totalFlags: flags.length,
  };
}

function computeChannelScore(flags: ScoredFlag[], channel: ChannelType): ChannelScoreDetail {
  const channelFlags = flags.filter(
    (f) => getDetectorChannel(f.detectorId) === channel
  );

  let totalPenalty = 0;
  const penalties: ChannelScoreDetail["penalties"] = [];

  for (const flag of channelFlags) {
    if (flag.suppressed || flag.severity === SEVERITY.NONE) continue;

    const detector = DETECTORS[flag.detectorId];
    if (!detector) continue;

    const weight = detector.severityWeight || 1.0;
    const multiplier = SEVERITY_MULTIPLIERS[flag.severity] || 0;
    const bss = flag.bss || 0.5;
    const penalty = weight * multiplier * bss;
    totalPenalty += penalty;

    penalties.push({
      detectorId: flag.detectorId,
      severity: flag.severity,
      weight,
      multiplier,
      bss,
      penalty: Math.round(penalty * 100) / 100,
    });
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(100 - totalPenalty))),
    totalPenalty: Math.round(totalPenalty * 100) / 100,
    flagCount: channelFlags.filter((f) => !f.suppressed && f.severity !== SEVERITY.NONE).length,
    penalties,
  };
}

function getVerdict(score: number, bands: VerdictBand[]): Verdict {
  for (const band of bands) {
    if (score >= band.min && score <= band.max) {
      return {
        label: band.label,
        description: band.description,
        score,
        band: `${band.min}-${band.max}`,
        overriddenByGate: false,
      };
    }
  }
  return {
    label: "FAIL",
    description: "Score outside expected range",
    score,
    band: "unknown",
    overriddenByGate: false,
  };
}

function getDetectorChannel(detectorId: string): ChannelType {
  const detector = DETECTORS[detectorId];
  return detector ? detector.category : (CHANNEL.STRUCTURAL as ChannelType);
}

function countBySeverity(flags: ScoredFlag[]): Record<string, number> {
  const counts: Record<string, number> = {
    CRITICAL: 0, HIGH: 0, MED: 0, LOW: 0, INFO: 0,
  };
  for (const flag of flags) {
    if (!flag.suppressed && counts[flag.severity] !== undefined) {
      counts[flag.severity]++;
    }
  }
  return counts;
}