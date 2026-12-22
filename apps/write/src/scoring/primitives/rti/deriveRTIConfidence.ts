/**
 * RTI-2026 — Confidence / Reliability Formulas
 * RTCS, CCS, ECS, display score
 */

import { clamp01 } from './computeRTIComponents';

/**
 * RTCS — RTI Confidence Score
 */
export function computeRTI_RTCS(params: {
  exchangeSignalCoverage: number;
  orderingClarity: number;
  askClassificationConfidence: number;
}): number {
  return clamp01(
    (params.exchangeSignalCoverage + params.orderingClarity + params.askClassificationConfidence) / 3
  );
}

/**
 * CCS — Calibration Confidence Score
 */
export function computeRTI_CCS(params: {
  purposeConfidence: number;
  askBurdenConfidence: number;
  relationshipConfidence: number;
  draftClassConfidence: number;
}): number {
  return clamp01(
    (params.purposeConfidence +
      params.askBurdenConfidence +
      params.relationshipConfidence +
      params.draftClassConfidence) / 4
  );
}

/**
 * ECS — Edge Confidence Score
 */
export function computeRTI_ECS(params: {
  edgeSignalStrength: number;
  patternMatchConfidence: number;
  structuralFit: number;
}): number {
  return clamp01(
    (params.edgeSignalStrength + params.patternMatchConfidence + params.structuralFit) / 3
  );
}

/**
 * Confidence-weighted display score
 */
export function computeRTI_DisplayScore(params: {
  RTIFinal: number;
  RTCS: number;
}): number {
  return clamp01(params.RTIFinal * (0.70 + 0.30 * params.RTCS));
}
