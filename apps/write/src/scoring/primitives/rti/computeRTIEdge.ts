/**
 * RTI-2026 — Edge-Case Layer Formulas
 * Sparse draft, RRI, continuity adjusted, high context adjusted,
 * resource only threshold, signal ping, thread adjusted, deferred ask
 */

import { clamp01 } from './computeRTIComponents';

/**
 * EC-A Sparse Draft Adjustment
 */
export function computeRTI_SparseDraftAdjustment(params: {
  RTIFinal: number;
  reduceVBAWeightFactor: number;
  reduceRRWeightFactor: number;
  increaseLFMWeightFactor: number;
  increaseARWeightFactor: number;
}): number {
  return clamp01(
    params.RTIFinal *
      (1 - 0.10 * params.reduceVBAWeightFactor - 0.10 * params.reduceRRWeightFactor +
       0.10 * params.increaseLFMWeightFactor + 0.10 * params.increaseARWeightFactor)
  );
}

/**
 * EC-B Reciprocity Readiness Index
 */
export function computeRTI_RRI(params: {
  VBA: number;
  RR: number;
  PV: number;
}): number {
  return clamp01(
    0.50 * params.VBA +
    0.30 * params.RR +
    0.20 * params.PV
  );
}

/**
 * EC-C Continuity Compensation
 */
export function computeRTI_ContinuityAdjusted(params: {
  RTIBase: number;
  CTS: number;
}): number {
  return clamp01(params.RTIBase + 0.15 * params.CTS);
}

/**
 * EC-D High Context Adjustment
 */
export function computeRTI_HighContextAdjusted(params: {
  VBAWeight: number;
  COPenaltyEquivalent: number;
}) {
  return {
    adjustedVBAWeight: params.VBAWeight * 0.75,
    adjustedContextPenalty: params.COPenaltyEquivalent * 0.70,
  };
}

/**
 * EC-E Resource-Only threshold adjustment
 */
export function computeRTI_ResourceOnlyThreshold(requiredRTI: number): number {
  return clamp01(requiredRTI - 0.10);
}

/**
 * EC-F Signal Ping emphasis
 */
export function computeRTI_SignalPingScore(params: {
  LFM: number;
  AP: number;
  reducedVBAExpectation: number;
}): number {
  return clamp01(
    0.40 * params.LFM +
    0.40 * params.AP +
    0.20 * params.reducedVBAExpectation
  );
}

/**
 * EC-G Thread carryover adjusted RTI
 */
export function computeRTI_ThreadAdjusted(params: {
  currentRTI: number;
  historyRTI: number;
  carryoverFactor: number;
}): number {
  return clamp01(params.currentRTI + params.historyRTI * params.carryoverFactor);
}

/**
 * EC-H Deferred Ask Mode
 */
export function computeRTI_DeferredAsk(params: {
  VBA: number;
  RR: number;
  PV: number;
}): number {
  return clamp01(
    0.45 * params.VBA +
    0.30 * params.RR +
    0.25 * params.PV
  );
}
