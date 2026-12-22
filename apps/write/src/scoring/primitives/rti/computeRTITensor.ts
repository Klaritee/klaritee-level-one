/**
 * RTI-2026 — Tensor / Axis Formulas
 * RTT, DRD, RCP, RRV, RPD, RRO, RH
 */

import { clamp01, safeDiv } from './computeRTIComponents';

function maxAxis<T extends Record<string, number>>(tensor: T): keyof T {
  return Object.entries(tensor).sort((a, b) => b[1] - a[1])[0][0] as keyof T;
}

function minAxis<T extends Record<string, number>>(tensor: T): keyof T {
  return Object.entries(tensor).sort((a, b) => a[1] - b[1])[0][0] as keyof T;
}

/**
 * RTT — Reciprocity Tension Tensor
 */
export function computeRTI_RTT(params: {
  E_v: number;
  E_r: number;
  E_a: number;
  E_f: number;
  E_j: number;
}) {
  return {
    value: clamp01(params.E_v),
    recognition: clamp01(params.E_r),
    agency: clamp01(params.E_a),
    friction: clamp01(params.E_f),
    justification: clamp01(params.E_j),
  };
}

/**
 * DRD — Dominant Reciprocity Deficit
 */
export function computeRTI_DRD(tensor: {
  value: number;
  recognition: number;
  agency: number;
  friction: number;
  justification: number;
}) {
  return minAxis(tensor);
}

/**
 * RCP — Reciprocity Cascade Probability
 */
export function computeRTI_RCP(params: {
  valueDeficit: number;
  recognitionDeficit: number;
  agencyDeficit: number;
  frictionDeficit: number;
  justificationDeficit: number;
  w_vr: number;
  w_va: number;
  w_vf: number;
  w_vj: number;
  w_ra: number;
  w_rf: number;
  w_rj: number;
  w_af: number;
  w_aj: number;
  w_fj: number;
}): number {
  const d = {
    v: clamp01(params.valueDeficit),
    r: clamp01(params.recognitionDeficit),
    a: clamp01(params.agencyDeficit),
    f: clamp01(params.frictionDeficit),
    j: clamp01(params.justificationDeficit),
  };

  const raw =
    params.w_vr * d.v * d.r +
    params.w_va * d.v * d.a +
    params.w_vf * d.v * d.f +
    params.w_vj * d.v * d.j +
    params.w_ra * d.r * d.a +
    params.w_rf * d.r * d.f +
    params.w_rj * d.r * d.j +
    params.w_af * d.a * d.f +
    params.w_aj * d.a * d.j +
    params.w_fj * d.f * d.j;

  return clamp01(raw);
}

/**
 * RRV — Reciprocity Resolution Velocity
 */
export function computeRTI_RRV(params: {
  RTIStart: number;
  RTIEnd: number;
  sentenceCount: number;
}): number {
  return safeDiv(params.RTIEnd - params.RTIStart, Math.max(1, params.sentenceCount));
}

/**
 * RPD — Reciprocity Persistence Deficit
 */
export function computeRTI_RPD(params: {
  imbalanceDurations: number[];
  totalMessageLengthUnits: number;
}): number {
  return safeDiv(
    params.imbalanceDurations.reduce((a, b) => a + b, 0),
    Math.max(1, params.totalMessageLengthUnits)
  );
}

/**
 * RRO — Reciprocity Resolution Order
 */
export function computeRTI_RRO(params: {
  correctExchangeTransitions: number;
  totalTransitions: number;
}): number {
  return safeDiv(params.correctExchangeTransitions, Math.max(1, params.totalTransitions));
}

/**
 * RH — Reciprocity Hysteresis
 */
export function computeRTI_RH(params: {
  earlyExtractiveSignal: number;
  memoryCarryFactor: number;
}): number {
  return clamp01(params.earlyExtractiveSignal * params.memoryCarryFactor);
}

export { maxAxis, minAxis };
