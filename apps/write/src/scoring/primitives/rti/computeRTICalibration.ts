/**
 * RTI-2026 — Calibration Layer Formulas
 * Draft class multiplier, purpose threshold, ask burden threshold,
 * relationship adjustment, temperature adjustment, ask burden adjustment,
 * required composite, RTI fit, weight redistribution by purpose, calibrated base
 */

import { clamp01 } from './computeRTIComponents';

/**
 * Draft class multiplier
 */
export function computeRTI_DraftClassMultiplier(draftClass: 'micro' | 'short' | 'standard' | 'extended'): number {
  switch (draftClass) {
    case 'micro': return 0.85;
    case 'short': return 1.00;
    case 'standard': return 1.10;
    case 'extended': return 1.20;
  }
}

/**
 * Purpose threshold
 */
export function computeRTI_BasePurposeThreshold(
  purposeClass:
    | 'intro'
    | 'follow_up'
    | 'nudge'
    | 'post_meeting'
    | 'proposal'
    | 'pricing'
    | 'resource_share'
    | 'reconnect'
): number {
  switch (purposeClass) {
    case 'nudge': return 0.55;
    case 'follow_up': return 0.58;
    case 'intro': return 0.52;
    case 'post_meeting': return 0.50;
    case 'proposal': return 0.60;
    case 'pricing': return 0.68;
    case 'resource_share': return 0.40;
    case 'reconnect': return 0.57;
  }
}

/**
 * Ask burden minimum required RTI
 */
export function computeRTI_AskBurdenThreshold(askBurden: 'AB1' | 'AB2' | 'AB3' | 'AB4' | 'AB5'): number {
  switch (askBurden) {
    case 'AB1': return 0.30;
    case 'AB2': return 0.45;
    case 'AB3': return 0.55;
    case 'AB4': return 0.65;
    case 'AB5': return 0.72;
  }
}

/**
 * Relationship state adjustment
 */
export function computeRTI_RelationshipStateAdjustment(
  relationshipState: 'cold' | 'warm' | 'active' | 'established'
): number {
  switch (relationshipState) {
    case 'cold': return 0.10;
    case 'warm': return 0.05;
    case 'active': return 0.00;
    case 'established': return -0.05;
  }
}

/**
 * Message temperature adjustment
 */
export function computeRTI_MessageTemperatureAdjustment(
  messageTemperature: 'cool' | 'warm' | 'hot'
): number {
  switch (messageTemperature) {
    case 'cool': return 0.00;
    case 'warm': return 0.03;
    case 'hot': return 0.08;
  }
}

/**
 * Ask burden adjustment beyond base purpose
 */
export function computeRTI_AskBurdenAdjustment(params: {
  basePurposeThreshold: number;
  askBurdenThreshold: number;
}): number {
  return Math.max(0, params.askBurdenThreshold - params.basePurposeThreshold);
}

/**
 * Composite required RTI
 */
export function computeRTI_RequiredComposite(params: {
  basePurposeThreshold: number;
  relationshipAdjustment: number;
  messageTemperatureAdjustment: number;
  askBurdenAdjustment: number;
}): number {
  return clamp01(
    params.basePurposeThreshold +
    params.relationshipAdjustment +
    params.messageTemperatureAdjustment +
    params.askBurdenAdjustment
  );
}

/**
 * RTI fit
 */
export function computeRTI_Fit(params: {
  RTIFinal: number;
  requiredComposite: number;
}): number {
  return params.RTIFinal - params.requiredComposite;
}

/**
 * Context-specific weight redistribution
 */
export function computeRTI_WeightsByPurpose(
  purposeClass:
    | 'intro'
    | 'follow_up'
    | 'nudge'
    | 'post_meeting'
    | 'proposal'
    | 'pricing'
    | 'resource_share'
    | 'reconnect'
) {
  switch (purposeClass) {
    case 'pricing':
      return { VBA: 0.20, RR: 0.20, AP: 0.20, LFM: 0.10, AR: 0.30 };
    case 'nudge':
      return { VBA: 0.20, RR: 0.15, AP: 0.20, LFM: 0.25, AR: 0.20 };
    case 'proposal':
      return { VBA: 0.30, RR: 0.15, AP: 0.15, LFM: 0.10, AR: 0.30 };
    default:
      return { VBA: 0.30, RR: 0.20, AP: 0.20, LFM: 0.15, AR: 0.15 };
  }
}

/**
 * RTI with redistributed weights
 */
export function computeRTI_BaseCalibrated(params: {
  VBA: number;
  RR: number;
  AP: number;
  LFM: number;
  AR: number;
  weights: { VBA: number; RR: number; AP: number; LFM: number; AR: number };
}): number {
  return clamp01(
    params.weights.VBA * params.VBA +
    params.weights.RR * params.RR +
    params.weights.AP * params.AP +
    params.weights.LFM * params.LFM +
    params.weights.AR * params.AR
  );
}
