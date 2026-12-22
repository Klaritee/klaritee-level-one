/**
 * RTI-2026 — Reciprocity Tension Index
 * Derived variables, base/final scalar, and master formula bundle
 */

import { clamp01 } from './computeRTIComponents';

/**
 * RMI — Reciprocity Misfit Index (risk-facing)
 */
export function computeRTI_RMI(params: {
  askWeight: number;
  reciprocityCapacity: number;
}): number {
  return clamp01(params.askWeight - params.reciprocityCapacity);
}

/**
 * RD — Reciprocity Debt (risk-facing)
 */
export function computeRTI_RD(params: {
  askWeight: number;
  exchangeSupport: number;
}): number {
  return clamp01(params.askWeight - params.exchangeSupport);
}

/**
 * Reciprocity Capacity
 */
export function computeRTI_ReciprocityCapacity(params: {
  VBA: number;
  RR: number;
  AP: number;
  LFM: number;
  AR: number;
  PV: number;
  OF: number;
}): number {
  return clamp01(
    0.25 * params.VBA +
    0.15 * params.RR +
    0.15 * params.AP +
    0.15 * params.LFM +
    0.15 * params.AR +
    0.10 * params.PV +
    0.05 * params.OF
  );
}

/**
 * Ask Weight
 */
export function computeRTI_AskWeight(params: {
  askBurdenScore: number;
  requestCount: number;
  branchingComplexity: number;
  pathComplexity: number;
}): number {
  const multiAskPenalty = clamp01(params.requestCount / 3);
  return clamp01(
    0.45 * params.askBurdenScore +
    0.20 * multiAskPenalty +
    0.20 * params.branchingComplexity +
    0.15 * params.pathComplexity
  );
}

/**
 * Exchange Support
 */
export function computeRTI_ExchangeSupport(params: {
  VBA: number;
  RR: number;
  AR: number;
  PV: number;
  continuityCompensation: number;
}): number {
  return clamp01(
    0.35 * params.VBA +
    0.20 * params.RR +
    0.20 * params.AR +
    0.15 * params.PV +
    0.10 * params.continuityCompensation
  );
}

/**
 * RTI base scalar
 */
export function computeRTI_Base(params: {
  VBA: number;
  RR: number;
  AP: number;
  LFM: number;
  AR: number;
}): number {
  return clamp01(
    0.30 * params.VBA +
    0.20 * params.RR +
    0.20 * params.AP +
    0.15 * params.LFM +
    0.15 * params.AR
  );
}

/**
 * RTI final scalar
 */
export function computeRTI_Final(params: {
  RTIBase: number;
  AD: number;
  EP: number;
  OF: number;
  PV: number;
}): number {
  return clamp01(
    params.RTIBase *
      (1 - 0.20 * params.AD - 0.20 * params.EP + 0.10 * params.OF + 0.10 * params.PV)
  );
}

/**
 * RFT — Reciprocity Failure Threshold
 */
export function computeRTI_RFT(RTIFinal: number): number {
  return clamp01(1 - RTIFinal);
}

/* ============================================================
   BANDS / CLASSIFICATIONS
============================================================ */

export function classifyRTIBand(score: number):
  | 'extractive'
  | 'imbalanced'
  | 'neutral_exchange'
  | 'reciprocal'
  | 'high_reciprocity_tension' {
  if (score <= 0.20) return 'extractive';
  if (score <= 0.40) return 'imbalanced';
  if (score <= 0.60) return 'neutral_exchange';
  if (score <= 0.80) return 'reciprocal';
  return 'high_reciprocity_tension';
}

export function classifyRTI_RFT_Band(score: number):
  | 'low_imbalance_risk'
  | 'manageable_imbalance'
  | 'active_extractive_feel'
  | 'reciprocity_failure' {
  if (score < 0.20) return 'low_imbalance_risk';
  if (score <= 0.40) return 'manageable_imbalance';
  if (score <= 0.60) return 'active_extractive_feel';
  return 'reciprocity_failure';
}

export function classifyRTI_RCI_Band(score: number):
  | 'balanced_reciprocity_field'
  | 'localized_reciprocity'
  | 'narrow_value_spike'
  | 'token_value_behavior' {
  if (score <= 1.2) return 'balanced_reciprocity_field';
  if (score <= 1.8) return 'localized_reciprocity';
  if (score <= 2.5) return 'narrow_value_spike';
  return 'token_value_behavior';
}

export function classifyRTI_RRC_Band(score: number):
  | 'strong_recovery'
  | 'partial_recovery'
  | 'weak_recovery'
  | 'reciprocity_degradation' {
  if (score > 0.30) return 'strong_recovery';
  if (score > 0.10) return 'partial_recovery';
  if (score >= 0.00) return 'weak_recovery';
  return 'reciprocity_degradation';
}

export function classifyRTI_RPD_Band(score: number):
  | 'quickly_corrected'
  | 'acceptable'
  | 'prolonged_imbalance'
  | 'chronic_extractive_posture' {
  if (score < 0.20) return 'quickly_corrected';
  if (score <= 0.45) return 'acceptable';
  if (score <= 0.70) return 'prolonged_imbalance';
  return 'chronic_extractive_posture';
}

export function classifyRTI_RRO_Band(score: number):
  | 'strong_reciprocal_sequence'
  | 'acceptable'
  | 'disordered'
  | 'extractive_sequence_failure' {
  if (score >= 0.90) return 'strong_reciprocal_sequence';
  if (score >= 0.70) return 'acceptable';
  if (score >= 0.50) return 'disordered';
  return 'extractive_sequence_failure';
}

export function classifyRTI_RMI_Band(score: number):
  | 'ask_supported'
  | 'mild_mismatch'
  | 'serious_mismatch'
  | 'unsupported_ask_structure' {
  if (score <= 0.00) return 'ask_supported';
  if (score <= 0.20) return 'mild_mismatch';
  if (score <= 0.40) return 'serious_mismatch';
  return 'unsupported_ask_structure';
}

export function classifyRTI_RD_Band(score: number):
  | 'exchange_supported'
  | 'mild_debt'
  | 'moderate_debt'
  | 'severe_reciprocity_debt' {
  if (score <= 0.00) return 'exchange_supported';
  if (score <= 0.20) return 'mild_debt';
  if (score <= 0.45) return 'moderate_debt';
  return 'severe_reciprocity_debt';
}

export function classifyRTI_PNRC_Band(score: number):
  | 'low'
  | 'moderate'
  | 'high'
  | 'severe' {
  if (score < 0.20) return 'low';
  if (score <= 0.45) return 'moderate';
  if (score <= 0.70) return 'high';
  return 'severe';
}

/* ============================================================
   PREDICTIVE / COUPLING FORMULAS
============================================================ */

/**
 * PNRC — Reciprocity-driven non-response risk
 */
export function computeRTI_PNRC(params: {
  RTI: number;
  EP: number;
  AD: number;
  RMI: number;
  alpha: number;
  beta: number;
  gamma: number;
  delta: number;
}): number {
  return clamp01(
    params.alpha * (1 - params.RTI) +
    params.beta * params.EP +
    params.gamma * params.AD +
    params.delta * params.RMI
  );
}

/**
 * Reciprocity debt amplification
 */
export function computeRTI_DebtAmplified(params: {
  RD: number;
  relationshipLeverage: number;
  warmthMaskingPressure: number;
}): number {
  return clamp01(
    0.60 * params.RD +
    0.20 * params.relationshipLeverage +
    0.20 * params.warmthMaskingPressure
  );
}

/**
 * RTI contribution to baton resolution class
 */
export function computeRTI_ResolutionClass(params: {
  RTIFinal: number;
  RFT: number;
  EP: number;
  RMI: number;
}): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
  const severity =
    0.40 * (1 - params.RTIFinal) +
    0.20 * params.RFT +
    0.20 * params.EP +
    0.20 * params.RMI;

  if (severity >= 0.80) return 'CRITICAL';
  if (severity >= 0.60) return 'HIGH';
  if (severity >= 0.35) return 'MEDIUM';
  return 'LOW';
}

/* ============================================================
   MASTER RTI FORMULA BUNDLE
============================================================ */

export type RTIFormulaInputs = {
  VBA: number;
  RR: number;
  AP: number;
  LFM: number;
  AR: number;
  AD: number;
  EP: number;
  OF: number;
  PV: number;
};

export type RTIFormulaOutputs = {
  RTIBase: number;
  RTIFinal: number;
  RFT: number;
  RMI: number;
  RD: number;
  band: string;
};

export function computeRTIFormulaBundle(inputs: RTIFormulaInputs): RTIFormulaOutputs {
  const RTIBase = computeRTI_Base(inputs);
  const RTIFinal = computeRTI_Final({
    RTIBase,
    AD: inputs.AD,
    EP: inputs.EP,
    OF: inputs.OF,
    PV: inputs.PV,
  });

  const reciprocityCapacity = computeRTI_ReciprocityCapacity({
    VBA: inputs.VBA,
    RR: inputs.RR,
    AP: inputs.AP,
    LFM: inputs.LFM,
    AR: inputs.AR,
    PV: inputs.PV,
    OF: inputs.OF,
  });

  const askWeight = computeRTI_AskWeight({
    askBurdenScore: inputs.EP,
    requestCount: inputs.AD * 3,
    branchingComplexity: 1 - inputs.LFM,
    pathComplexity: 1 - inputs.LFM,
  });

  const exchangeSupport = computeRTI_ExchangeSupport({
    VBA: inputs.VBA,
    RR: inputs.RR,
    AR: inputs.AR,
    PV: inputs.PV,
    continuityCompensation: 0,
  });

  const RMI = computeRTI_RMI({
    askWeight,
    reciprocityCapacity,
  });

  const RD = computeRTI_RD({
    askWeight,
    exchangeSupport,
  });

  const RFT = computeRTI_RFT(RTIFinal);

  return {
    RTIBase,
    RTIFinal,
    RFT,
    RMI,
    RD,
    band: classifyRTIBand(RTIFinal),
  };
}
