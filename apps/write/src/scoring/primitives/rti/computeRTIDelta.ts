/**
 * RTI-2026 — Delta / Revision Layer Formulas
 * Delta structured, delta order, RPS, RTD, RGE, ELRS, hypothetical projected RTI
 */

import { clamp01, safeDiv } from './computeRTIComponents';

/**
 * Delta variables
 */
export function computeDelta(current: number, prior: number): number {
  return current - prior;
}

/**
 * RTI-Delta Structured
 */
export function computeRTI_DeltaStructured(params: {
  deltaVBA: number;
  deltaRR: number;
  deltaAP: number;
  deltaLFM: number;
  deltaAR: number;
  deltaPV: number;
  beneficialDeltaAD: number;
  beneficialDeltaEP: number;
}): number {
  return (
    0.25 * params.deltaVBA +
    0.20 * params.deltaRR +
    0.15 * params.deltaAP +
    0.15 * params.deltaLFM +
    0.15 * params.deltaAR +
    0.10 * params.deltaPV -
    0.10 * params.beneficialDeltaAD -
    0.10 * params.beneficialDeltaEP
  );
}

/**
 * RTI reordering delta
 */
export function computeRTI_DeltaOrder(params: {
  valueEarlier: number;
  askLater: number;
  recognitionEarlier: number;
  frictionReductionEarlier: number;
}): number {
  return (
    0.35 * params.valueEarlier +
    0.25 * params.askLater +
    0.20 * params.recognitionEarlier +
    0.20 * params.frictionReductionEarlier
  );
}

/**
 * RPS — Reciprocity Preservation Score
 */
export function computeRTI_RPS(params: {
  retainedPositiveSignals: number;
  originalPositiveSignals: number;
}): number {
  return safeDiv(params.retainedPositiveSignals, Math.max(1, params.originalPositiveSignals));
}

/**
 * RTD — Reciprocity Tradeoff Detector
 */
export function computeRTI_RTD(pairs: Array<{ positiveDelta: number; negativeDelta: number }>): number {
  const raw = pairs.reduce((acc, pair) => acc + Math.abs(pair.positiveDelta * pair.negativeDelta), 0);
  return clamp01(raw);
}

/**
 * RGE — Reciprocity Gain Efficiency
 */
export function computeRTI_RGE(params: {
  deltaRTI: number;
  editVolume: number;
}): number {
  return safeDiv(params.deltaRTI, Math.max(1, params.editVolume));
}

/**
 * ELRS — Exchange Legitimacy Recovery Score
 */
export function computeRTI_ELRS(params: {
  RTID1: number;
  RTID2: number;
}): number {
  return safeDiv(params.RTID2 - params.RTID1, 1 - params.RTID1);
}

/**
 * Hypothetical projected RTI
 */
export function computeRTI_Hypothetical(params: {
  currentRTI: number;
  expectedEditGains: number[];
}): number {
  return clamp01(params.currentRTI + params.expectedEditGains.reduce((a, b) => a + b, 0));
}
