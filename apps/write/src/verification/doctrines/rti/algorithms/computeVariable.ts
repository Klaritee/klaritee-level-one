/**
 * RTI per-variable compute assembly.
 * Each function computes score via the Phase 1 formula, then classifies
 * evidence state, resolves truth state, emits reason codes, and builds explanation.
 * Produces full RTIVariableOutput.
 */

import { RTIVariableOutput, ThresholdRow } from '../contracts/outputs';
import { EvidenceState } from '../contracts/evidenceContracts';
import { TruthState } from '../contracts/truthContracts';
import { RTIReasonCode, RTI_REASON_CODES } from '../core/reasonCodes';
import {
  classifyPositiveEvidence,
  classifyRiskEvidence,
  resolvePositiveTruth,
  resolveRiskTruth,
  buildThresholdReadout,
} from './shared';
import {
  computeRTI_VBA,
  computeRTI_RR,
  computeRTI_AP,
  computeRTI_LFM,
  computeRTI_AR,
  computeRTI_AD,
  computeRTI_EP,
  computeRTI_OF,
  computeRTI_PV,
} from '../../../../scoring/primitives/rti/computeRTIComponents';
import {
  VBAInputs, RRInputs, APInputs, LFMInputs, ARInputs,
  ADInputs, EPInputs, OFInputs, PVInputs,
} from '../contracts/inputs';

function explainVariable(id: string, label: string, score: number, evidenceState: EvidenceState, truthState: TruthState): string {
  return `${label} score=${score.toFixed(3)} evidence=${evidenceState} truth=${truthState}`;
}

function buildOutput(
  variableId: string,
  label: string,
  score: number,
  polarity: 'positive' | 'risk',
  reasons: RTIReasonCode[],
  subcomponentReadout: Record<string, number>,
  intermediates: Record<string, number>,
  batonContribution: string,
): RTIVariableOutput {
  const evidenceState = polarity === 'positive' ? classifyPositiveEvidence(score) : classifyRiskEvidence(score);
  const truthState = polarity === 'positive' ? resolvePositiveTruth(score) : resolveRiskTruth(score);
  const thresholdReadout = buildThresholdReadout(score, polarity);
  const legalClaim = truthState !== 'BLOCKED';
  const blockingReason = truthState === 'BLOCKED'
    ? `${variableId} is BLOCKED: score=${score.toFixed(3)} evidence=${evidenceState}`
    : null;

  return {
    variableId,
    label,
    score,
    evidenceState,
    truthState,
    reasons,
    explanation: explainVariable(variableId, label, score, evidenceState, truthState),
    subcomponentReadout,
    thresholdReadout,
    intermediates,
    witnessRefs: [],
    absenceRefs: evidenceState === 'ABSENT_EXPECTED' || evidenceState === 'INSUFFICIENT_SCOPE' ? [`rti.${variableId.toLowerCase()}`] : [],
    contradictionRefs: evidenceState === 'CONFLICTING' ? [`rti.${variableId.toLowerCase()}`] : [],
    batonContribution,
    legalClaim,
    blockingReason,
  };
}

export function computeVBA(i: VBAInputs): RTIVariableOutput {
  const score = computeRTI_VBA(i);
  const reasons: RTIReasonCode[] = [];
  if (score < 0.30) reasons.push(RTI_REASON_CODES.VALUE_BEFORE_ASK_DEFICIT);
  return buildOutput('VBA', 'Value Before Ask', score, 'positive', reasons, { ...i } as unknown as Record<string, number>, {}, 'exchangeLegitimacyState, askSupportState');
}

export function computeRR(i: RRInputs): RTIVariableOutput {
  const score = computeRTI_RR(i);
  const reasons: RTIReasonCode[] = [];
  if (score < 0.25) reasons.push(RTI_REASON_CODES.READER_RECOGNITION_ABSENT);
  return buildOutput('RR', 'Reader Recognition', score, 'positive', reasons, { ...i } as unknown as Record<string, number>, {}, 'exchangeSupport');
}

export function computeAP(i: APInputs): RTIVariableOutput {
  const score = computeRTI_AP(i);
  const reasons: RTIReasonCode[] = [];
  if (score < 0.25) reasons.push(RTI_REASON_CODES.AGENCY_VIOLATION);
  if (score < 0.15) reasons.push(RTI_REASON_CODES.COERCION_DETECTED);
  return buildOutput('AP', 'Agency Preservation', score, 'positive', reasons, { ...i } as unknown as Record<string, number>, {}, 'agencyIntegrityState, exchangeLegitimacyState');
}

export function computeLFM(i: LFMInputs): RTIVariableOutput {
  const score = computeRTI_LFM(i);
  const reasons: RTIReasonCode[] = [];
  if (score < 0.30) reasons.push(RTI_REASON_CODES.HIGH_FRICTION_PATH);
  return buildOutput('LFM', 'Low-Friction Movement', score, 'positive', reasons, { ...i } as unknown as Record<string, number>, {}, 'frictionProfile, askSupportState');
}

export function computeAR(i: ARInputs): RTIVariableOutput {
  const score = computeRTI_AR(i);
  const reasons: RTIReasonCode[] = [];
  if (score < 0.25) reasons.push(RTI_REASON_CODES.ASK_UNSUPPORTED);
  return buildOutput('AR', 'Ask Relevance', score, 'positive', reasons, { ...i } as unknown as Record<string, number>, {}, 'exchangeLegitimacyState, askSupportState');
}

export function computeAD(i: ADInputs): RTIVariableOutput {
  const score = computeRTI_AD(i);
  const reasons: RTIReasonCode[] = [];
  if (score >= 0.60) reasons.push(RTI_REASON_CODES.ASK_DENSITY_EXCESSIVE);
  return buildOutput('AD', 'Ask Density', score, 'risk', reasons, { ...i } as unknown as Record<string, number>, {}, 'frictionProfile');
}

export function computeEP(i: EPInputs): RTIVariableOutput {
  const score = computeRTI_EP(i);
  const reasons: RTIReasonCode[] = [];
  if (score >= 0.60) reasons.push(RTI_REASON_CODES.EXTRACTION_PRESSURE_ELEVATED);
  return buildOutput('EP', 'Extraction Pressure', score, 'risk', reasons, { ...i } as unknown as Record<string, number>, {}, 'reciprocityDebtState, agencyIntegrityState, frictionProfile');
}

export function computeOF(i: OFInputs): RTIVariableOutput {
  const score = computeRTI_OF(i);
  const reasons: RTIReasonCode[] = [];
  if (score < 0.30) reasons.push(RTI_REASON_CODES.OFFER_FRAMING_WEAK);
  return buildOutput('OF', 'Offer Framing', score, 'positive', reasons, { ...i } as unknown as Record<string, number>, {}, 'RTIFinal support modifier');
}

export function computePV(i: PVInputs): RTIVariableOutput {
  const score = computeRTI_PV(i);
  const reasons: RTIReasonCode[] = [];
  if (score < 0.25) reasons.push(RTI_REASON_CODES.PERCEIVED_VALUE_LOW);
  return buildOutput('PV', 'Perceived Value', score, 'positive', reasons, { ...i } as unknown as Record<string, number>, {}, 'RTIFinal support modifier, exchangeSupport');
}
