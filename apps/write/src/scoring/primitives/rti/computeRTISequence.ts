/**
 * RTI-2026 — Second-Order / Progression Formulas
 * RTI2, positional weights, RFT, RCI, RRC, EDV, SRM, RE
 */

import { clamp01, safeDiv } from './computeRTIComponents';

function avg(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

/**
 * RTI² — Exchange Progression Model
 */
export function computeRTI2(sentenceRTI: number[], positionalWeights: number[]): number {
  const weighted = sentenceRTI.map((v, i) => v * (positionalWeights[i] ?? 1));
  return clamp01(avg(weighted));
}

/**
 * Positional weights
 */
export function computeRTI_PositionalWeight(positionRatio: number): number {
  if (positionRatio <= 0.20) return 1.4;
  if (positionRatio >= 0.80) return 1.2;
  return 1.0;
}

/**
 * RCI — Reciprocity Concentration Index
 */
export function computeRTI_RCI(sentenceRTI: number[]): number {
  const mean = avg(sentenceRTI);
  if (mean <= 0) return 0;
  return Math.max(...sentenceRTI) / mean;
}

/**
 * RRC — Reciprocity Recovery Coefficient
 */
export function computeRTI_RRC(params: {
  RTIEarly: number;
  RTILate: number;
}): number {
  return safeDiv(params.RTILate - params.RTIEarly, 1 - params.RTIEarly);
}

/**
 * EDV — Exchange Drift Vector
 */
export function computeRTI_EDV(params: {
  RTIStart: number;
  RTIEnd: number;
  unitCount: number;
}): number {
  return safeDiv(params.RTIEnd - params.RTIStart, Math.max(1, params.unitCount));
}

/**
 * SRM — Structural Reciprocity Mapping
 */
export function computeRTI_SRM(zoneScores: {
  opening: number;
  contextBridge: number;
  valueBlock: number;
  ask: number;
  close: number;
}) {
  return zoneScores;
}

/**
 * RE — Reciprocity Elasticity
 */
export function computeRTI_RE(params: {
  deltaRTI: number;
  deltaTextUnit: number;
}): number {
  return safeDiv(params.deltaRTI, Math.max(1, params.deltaTextUnit));
}

export { avg };
