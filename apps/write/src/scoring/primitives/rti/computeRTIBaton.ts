/**
 * RTI-2026 — Baton-Aligned Output Derivations
 * exchangeLegitimacyState, askSupportState, agencyIntegrityState,
 * frictionProfile, reciprocityDebtState, ILS bridge input, CTS bridge output,
 * full baton packet builder, witness/reasoning digest contributions
 */

import { clamp01 } from './computeRTIComponents';
import { RTIReasonCode } from './deriveRTIReasonCodes';
import { computeRTI_ResolutionClass } from './computeRTI';

/**
 * Baton state — exchangeLegitimacyState
 */
export function computeRTI_ExchangeLegitimacyState(params: {
  RTIFinal: number;
  AR: number;
  AP: number;
  EP: number;
  RD: number;
}): number {
  return clamp01(
    0.35 * params.RTIFinal +
    0.20 * params.AR +
    0.20 * params.AP -
    0.15 * params.EP -
    0.10 * params.RD
  );
}

/**
 * Baton state — askSupportState
 */
export function computeRTI_AskSupportState(params: {
  VBA: number;
  AR: number;
  LFM: number;
  RMI: number;
}): number {
  return clamp01(
    0.35 * params.VBA +
    0.35 * params.AR +
    0.20 * params.LFM -
    0.10 * params.RMI
  );
}

/**
 * Baton state — agencyIntegrityState
 */
export function computeRTI_AgencyIntegrityState(params: {
  AP: number;
  EP: number;
  pressureMaskingPenalty: number;
}): number {
  return clamp01(
    0.70 * params.AP -
    0.20 * params.EP -
    0.10 * params.pressureMaskingPenalty
  );
}

/**
 * Baton state — frictionProfile
 */
export function computeRTI_FrictionProfile(params: {
  LFM: number;
  EP: number;
  AD: number;
  askWeight: number;
}): number {
  return clamp01(
    0.40 * (1 - params.LFM) +
    0.25 * params.EP +
    0.15 * params.AD +
    0.20 * params.askWeight
  );
}

/**
 * Baton state — reciprocityDebtState
 */
export function computeRTI_ReciprocityDebtState(params: {
  RD: number;
  RMI: number;
  EP: number;
}): number {
  return clamp01(
    0.45 * params.RD +
    0.30 * params.RMI +
    0.25 * params.EP
  );
}

/**
 * Baton handoff from ILS -> RTI adjustment bridge
 */
export function computeRTI_FromILS_Bridge(params: {
  ILS_readerContextAnchorState: number;
  ILS_timingObscurityState: number;
  ILS_carryoverExpectationState: number;
  ILS_resolutionClassWeight: number;
}): number {
  return clamp01(
    0.40 * params.ILS_readerContextAnchorState -
    0.25 * params.ILS_timingObscurityState +
    0.20 * params.ILS_carryoverExpectationState +
    0.15 * params.ILS_resolutionClassWeight
  );
}

/**
 * Baton handoff from RTI -> CTS
 */
export function computeRTI_ToCTS_Bridge(params: {
  exchangeLegitimacyState: number;
  askSupportState: number;
  agencyIntegrityState: number;
  reciprocityDebtState: number;
}): number {
  return clamp01(
    0.35 * params.exchangeLegitimacyState +
    0.25 * params.askSupportState +
    0.20 * params.agencyIntegrityState -
    0.20 * params.reciprocityDebtState
  );
}

/**
 * Witness digest score contribution
 */
export function computeRTI_WitnessDigestContribution(params: {
  valueWitnessCoverage: number;
  recognitionWitnessCoverage: number;
  askWitnessCoverage: number;
  sequenceWitnessCoverage: number;
  contradictionCoverage: number;
  absenceCoverage: number;
}): number {
  return clamp01(
    0.20 * params.valueWitnessCoverage +
    0.15 * params.recognitionWitnessCoverage +
    0.20 * params.askWitnessCoverage +
    0.20 * params.sequenceWitnessCoverage +
    0.15 * params.contradictionCoverage +
    0.10 * params.absenceCoverage
  );
}

/**
 * Reasoning chain digest contribution
 */
export function computeRTI_ReasoningDigestContribution(params: {
  expectationCoverage: number;
  witnessOwnershipCoverage: number;
  evidenceStateCoverage: number;
  truthStateCoverage: number;
  batonCoverage: number;
}): number {
  return clamp01(
    0.20 * params.expectationCoverage +
    0.20 * params.witnessOwnershipCoverage +
    0.20 * params.evidenceStateCoverage +
    0.20 * params.truthStateCoverage +
    0.20 * params.batonCoverage
  );
}

/**
 * Full RTI baton packet
 */
export interface RTIBatonPacket {
  doctrineId: 'RTI';
  doctrineVersion: string;
  exchangeLegitimacyState: number;
  askSupportState: number;
  agencyIntegrityState: number;
  frictionProfile: number;
  reciprocityDebtState: number;
  ilsBridgeInput: number;
  ctsBridgeOutput: number;
  resolutionClass: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  reasonCodeRefs: RTIReasonCode[];
  witnessDigest: null;
  reasoningDigest: null;
  receiptDigestRefs: [];
}

export function buildRTIBatonPacket(params: {
  doctrineVersion: string;
  VBA: number;
  RR: number;
  AP: number;
  LFM: number;
  AR: number;
  AD: number;
  EP: number;
  OF: number;
  PV: number;
  RTIFinal: number;
  RFT: number;
  RMI: number;
  RD: number;
  askWeight: number;
  pressureMaskingPenalty: number;
  ILS_readerContextAnchorState: number;
  ILS_timingObscurityState: number;
  ILS_carryoverExpectationState: number;
  ILS_resolutionClassWeight: number;
  reasonCodes: RTIReasonCode[];
}): RTIBatonPacket {
  const exchangeLegitimacyState = computeRTI_ExchangeLegitimacyState({
    RTIFinal: params.RTIFinal,
    AR: params.AR,
    AP: params.AP,
    EP: params.EP,
    RD: params.RD,
  });

  const askSupportState = computeRTI_AskSupportState({
    VBA: params.VBA,
    AR: params.AR,
    LFM: params.LFM,
    RMI: params.RMI,
  });

  const agencyIntegrityState = computeRTI_AgencyIntegrityState({
    AP: params.AP,
    EP: params.EP,
    pressureMaskingPenalty: params.pressureMaskingPenalty,
  });

  const frictionProfile = computeRTI_FrictionProfile({
    LFM: params.LFM,
    EP: params.EP,
    AD: params.AD,
    askWeight: params.askWeight,
  });

  const reciprocityDebtState = computeRTI_ReciprocityDebtState({
    RD: params.RD,
    RMI: params.RMI,
    EP: params.EP,
  });

  const ilsBridgeInput = computeRTI_FromILS_Bridge({
    ILS_readerContextAnchorState: params.ILS_readerContextAnchorState,
    ILS_timingObscurityState: params.ILS_timingObscurityState,
    ILS_carryoverExpectationState: params.ILS_carryoverExpectationState,
    ILS_resolutionClassWeight: params.ILS_resolutionClassWeight,
  });

  const ctsBridgeOutput = computeRTI_ToCTS_Bridge({
    exchangeLegitimacyState,
    askSupportState,
    agencyIntegrityState,
    reciprocityDebtState,
  });

  const resolutionClass = computeRTI_ResolutionClass({
    RTIFinal: params.RTIFinal,
    RFT: params.RFT,
    EP: params.EP,
    RMI: params.RMI,
  });

  return {
    doctrineId: 'RTI',
    doctrineVersion: params.doctrineVersion,
    exchangeLegitimacyState,
    askSupportState,
    agencyIntegrityState,
    frictionProfile,
    reciprocityDebtState,
    ilsBridgeInput,
    ctsBridgeOutput,
    resolutionClass,
    reasonCodeRefs: params.reasonCodes,
    witnessDigest: null,
    reasoningDigest: null,
    receiptDigestRefs: [],
  };
}
