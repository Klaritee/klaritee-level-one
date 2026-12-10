// engine/detectors/index.ts
// ============================================================
// KLARITEE VERIFY — DETECTOR BARREL EXPORT + RUNNER
// Imports all 34 calibration detectors and provides runAllDetectors.
// ============================================================

import type { DetectorCode, DetectorFunction, CalibrationDocumentContext, CalibrationRawFlag } from '../config/types';

// Import all 34 detector modules
import { detectConflictingClaims } from './conflictingClaims';
import { detectHeadlineRisk } from './headlineRisk';
import { detectScopeDrift } from './scopeDrift';
import { detectUnsupportedCauseEffect } from './unsupportedCauseEffect';
import { detectUnsupportedProjection } from './unsupportedProjection';
import { detectClaimRetreat } from './claimRetreat';
import { detectUndefinedKeyTerm } from './undefinedKeyTerm';
import { detectLogicalGap } from './logicalGap';
import { detectOvergeneralization } from './overgeneralization';
import { detectOversimplification } from './oversimplification';
import { detectMissingQualifiers } from './missingQualifiers';
import { detectFalsePrecision } from './falsePrecision';
import { detectUnsubstantiatedSuperlative } from './unsubstantiatedSuperlative';
import { detectStoryReplacingData } from './storyReplacingData';
import { detectSocialProofSubstitution } from './socialProofSubstitution';
import { detectBorrowedAuthority } from './borrowedAuthority';
import { detectUnsubstantiatedRanking } from './unsubstantiatedRanking';
import { detectCrisisAnalogy } from './crisisAnalogy';
import { detectCherryPickedTimeframe } from './cherryPickedTimeframe';
import { detectShiftingBaseline } from './shiftingBaseline';
import { detectMissingSource } from './missingSource';
import { detectManufacturedUrgency } from './manufacturedUrgency';
import { detectSlipperySlope } from './slipperySlope';
import { detectManufacturedAgreement } from './manufacturedAgreement';
import { detectDismissiveLabeling } from './dismissiveLabeling';
import { detectEmotionalLoading } from './emotionalLoading';
import { detectOverconfidentTone } from './overconfidentTone';
import { detectLegacyShield } from './legacyShield';
import { detectHiddenDirective } from './hiddenDirective';
import { detectFearScarcityLever } from './fearScarcityLever';
import { detectDataOverload } from './dataOverload';
import { detectJargonShield } from './jargonShield';
import { detectUnprovenAlignmentClaim } from './unprovenAlignmentClaim';
import { detectTransparencyGap } from './transparencyGap';

// ─── DETECTOR EMISSION MODE ──────────────────────────────────────

export type DetectorEmissionMode =
  | "occurrence-native"
  | "compatibility-wrapped"
  | "pending-conversion";

export const DETECTOR_EMISSION_MODES: Record<string, DetectorEmissionMode> = {
  EXEC_SOURCE_OPACITY: "occurrence-native",
  EXEC_INSTITUTIONAL_PROXY: "occurrence-native",
  EXEC_QUALIFIER_ABSENCE: "occurrence-native",
  EXEC_CONFIDENCE_OVERLAY: "occurrence-native",
  EXEC_REPUTATIONAL_SHIELDING: "occurrence-native",
  EXEC_SUPERLATIVE_WITHOUT_EVIDENCE: "occurrence-native",
  EXEC_FORECAST_SLOPE_ASSERTION: "occurrence-native",
  EXEC_TRANSPARENCY_GAP: "occurrence-native",
  EXEC_FEAR_OR_GREED_TRIGGER: "occurrence-native",
  EXEC_MANUFACTURED_URGENCY: "occurrence-native",
  EXEC_EXTRACTABILITY_RISK: "occurrence-native",
};

function assertOccurrenceNativeFlags(detectorKey: string, flags: CalibrationRawFlag[]) {
  const mode = DETECTOR_EMISSION_MODES[detectorKey];
  if (mode === "occurrence-native") {
    for (const flag of flags) {
      if (!flag.evidenceSpans || flag.evidenceSpans.length !== 1) {
        throw new Error(
          `Occurrence-native detector ${detectorKey} emitted ${flag.evidenceSpans?.length ?? 0} evidence spans; expected exactly 1.`
        );
      }
    }
  }
}

export const DETECTOR_FUNCTIONS: Record<DetectorCode, DetectorFunction> = {
  EXEC_INTERNAL_CONTRADICTION: detectConflictingClaims,
  EXEC_SCOPE_DRIFT: detectScopeDrift,
  EXEC_CAUSAL_ASSERTION_NO_EVIDENCE: detectUnsupportedCauseEffect,
  EXEC_FORECAST_SLOPE_ASSERTION: detectUnsupportedProjection,
  EXEC_MOTTE_BAILEY: detectClaimRetreat,
  EXEC_DEFINITIONAL_AMBIGUITY: detectUndefinedKeyTerm,
  EXEC_LOGICAL_GAP: detectLogicalGap,
  EXEC_INFERENCE_OVERREACH: detectOvergeneralization,
  EXEC_SCOPE_COMPRESSION: detectOversimplification,
  EXEC_QUALIFIER_ABSENCE: detectMissingQualifiers,
  EXEC_FALSE_PRECISION: detectFalsePrecision,
  EXEC_SUPERLATIVE_WITHOUT_EVIDENCE: detectUnsubstantiatedSuperlative,
  EXEC_ANECDOTAL_EVIDENCE_SUBSTITUTION: detectStoryReplacingData,
  EXEC_TESTIMONIAL_STACK: detectSocialProofSubstitution,
  EXEC_INSTITUTIONAL_PROXY: detectBorrowedAuthority,
  EXEC_SCORING_WITHOUT_METHODOLOGY: detectUnsubstantiatedRanking,
  EXEC_HISTORICAL_SHOCK_PARALLEL: detectCrisisAnalogy,
  EXEC_DATA_WINDOW_MANIPULATION: detectCherryPickedTimeframe,
  EXEC_BASELINE_SHIFT: detectShiftingBaseline,
  EXEC_SOURCE_OPACITY: detectMissingSource,
  EXEC_MANUFACTURED_URGENCY: detectManufacturedUrgency,
  EXEC_SLIPPERY_SLOPE: detectSlipperySlope,
  EXEC_CONSENSUS_MANUFACTURING: detectManufacturedAgreement,
  EXEC_DISMISSIVE_LABELING: detectDismissiveLabeling,
  EXEC_EMOTIONAL_INTENSIFIER_CLUSTER: detectEmotionalLoading,
  EXEC_CONFIDENCE_OVERLAY: detectOverconfidentTone,
  EXEC_REPUTATIONAL_SHIELDING: detectLegacyShield,
  EXEC_EXTRACTABILITY_RISK: detectHeadlineRisk,
  EXEC_NORMATIVE_IMPERATIVE: detectHiddenDirective,
  EXEC_FEAR_OR_GREED_TRIGGER: detectFearScarcityLever,
  EXEC_METRIC_DENSITY_IMBALANCE: detectDataOverload,
  EXEC_LANGUAGE_COMPLEXITY_SMOKESCREEN: detectJargonShield,
  EXEC_ALIGNMENT_ASSERTION_NO_PROOF: detectUnprovenAlignmentClaim,
  EXEC_TRANSPARENCY_GAP: detectTransparencyGap,
};

/**
 * Run all 34 detectors against a document.
 * Returns flat array of CalibrationRawFlags (before interlocks/tolerance).
 */
export function runAllDetectors(context: CalibrationDocumentContext): CalibrationRawFlag[] {
  const allFlags: CalibrationRawFlag[] = [];

  for (const [code, fn] of Object.entries(DETECTOR_FUNCTIONS)) {
    try {
      const flags = fn(context.sentences, context);
      assertOccurrenceNativeFlags(code, flags);
      allFlags.push(...flags);
    } catch (err) {
      console.error(`Detector ${code} failed:`, err);
    }
  }

  return allFlags;
}

// Re-export individual detectors for direct use
export {
  detectConflictingClaims,
  detectHeadlineRisk,
  detectScopeDrift,
  detectUnsupportedCauseEffect,
  detectUnsupportedProjection,
  detectClaimRetreat,
  detectUndefinedKeyTerm,
  detectLogicalGap,
  detectOvergeneralization,
  detectOversimplification,
  detectMissingQualifiers,
  detectFalsePrecision,
  detectUnsubstantiatedSuperlative,
  detectStoryReplacingData,
  detectSocialProofSubstitution,
  detectBorrowedAuthority,
  detectUnsubstantiatedRanking,
  detectCrisisAnalogy,
  detectCherryPickedTimeframe,
  detectShiftingBaseline,
  detectMissingSource,
  detectManufacturedUrgency,
  detectSlipperySlope,
  detectManufacturedAgreement,
  detectDismissiveLabeling,
  detectEmotionalLoading,
  detectOverconfidentTone,
  detectLegacyShield,
  detectHiddenDirective,
  detectFearScarcityLever,
  detectDataOverload,
  detectJargonShield,
  detectUnprovenAlignmentClaim,
  detectTransparencyGap,
};
