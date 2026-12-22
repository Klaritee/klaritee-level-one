import { runRPIAlgorithm } from './runRPIAlgorithm';
import { buildVariablePacket } from '../packets/buildVariablePacket';
import { buildDoctrinePacket } from '../packets/buildDoctrinePacket';
import { buildAuditPacket } from '../packets/buildAuditPacket';
import { variableExplanation } from '../explain/variableExplanation';
import { improvementGuidance } from '../explain/improvementGuidance';
import { positioningShiftSummary } from '../explain/positioningShiftSummary';
import { classifyRAEvidence } from '../algorithms/ra/classifyRAEvidence';
import { resolveRATruth } from '../algorithms/ra/resolveRATruth';
import { classifyCAEvidence } from '../algorithms/ca/classifyCAEvidence';
import { resolveCATruth } from '../algorithms/ca/resolveCATruth';
import { classifyPREvidence } from '../algorithms/pr/classifyPREvidence';
import { resolvePRTruth } from '../algorithms/pr/resolvePRTruth';
import { classifyNPEvidence } from '../algorithms/np/classifyNPEvidence';
import { resolveNPTruth } from '../algorithms/np/resolveNPTruth';
import { classifyTSEvidence } from '../algorithms/ts/classifyTSEvidence';
import { resolveTSTruth } from '../algorithms/ts/resolveTSTruth';
import { classifySFEvidence } from '../algorithms/sf/classifySFEvidence';
import { resolveSFTruth } from '../algorithms/sf/resolveSFTruth';
import { classifyFLEvidence } from '../algorithms/fl/classifyFLEvidence';
import { resolveFLTruth } from '../algorithms/fl/resolveFLTruth';
import { classifyMIEvidence } from '../algorithms/mi/classifyMIEvidence';
import { resolveMITruth } from '../algorithms/mi/resolveMITruth';
import type { RpiAlgorithmInputs } from '../contracts/inputs';

export function runRPIKernel(inputs: RpiAlgorithmInputs) {
  const scores = runRPIAlgorithm(inputs);

  const variables = {
    RA: buildVariablePacket({ variableId: 'RA', score: scores.RA, evidenceState: classifyRAEvidence(scores.RA), truthState: resolveRATruth(classifyRAEvidence(scores.RA), scores.RA), reasonCodes: scores.RA >= 0.65 ? ['RPI_ROLE_ALIGNED'] : scores.RA <= 0.40 ? ['RPI_ROLE_MISIDENTIFIED'] : [], explanation: variableExplanation('RA', scores.RA), batonContribution: { roleAccuracyState: scores.RA } }),
    CA: buildVariablePacket({ variableId: 'CA', score: scores.CA, evidenceState: classifyCAEvidence(scores.CA), truthState: resolveCATruth(classifyCAEvidence(scores.CA), scores.CA), reasonCodes: scores.CA >= 0.60 ? ['RPI_CONTEXT_ALIGNED'] : scores.CA <= 0.40 ? ['RPI_CONTEXT_FLATTENED'] : [], explanation: variableExplanation('CA', scores.CA), batonContribution: { contextAlignmentState: scores.CA } }),
    PR: buildVariablePacket({ variableId: 'PR', score: scores.PR, evidenceState: classifyPREvidence(scores.PR), truthState: resolvePRTruth(classifyPREvidence(scores.PR), scores.PR), reasonCodes: scores.PR <= 0.40 ? ['RPI_OVEREXPLAINING'] : [], explanation: variableExplanation('PR', scores.PR), batonContribution: { powerRespectState: scores.PR } }),
    NP: buildVariablePacket({ variableId: 'NP', score: scores.NP, evidenceState: classifyNPEvidence(scores.NP), truthState: resolveNPTruth(classifyNPEvidence(scores.NP), scores.NP), reasonCodes: scores.NP <= 0.40 ? ['RPI_CONDESCENSION_DETECTED'] : [], explanation: variableExplanation('NP', scores.NP), batonContribution: { nonPatronizingState: scores.NP } }),
    TS: buildVariablePacket({ variableId: 'TS', score: scores.TS, evidenceState: classifyTSEvidence(scores.TS), truthState: resolveTSTruth(classifyTSEvidence(scores.TS), scores.TS), reasonCodes: scores.TS <= 0.40 ? ['RPI_TARGET_LANGUAGE_PRESENT'] : [], explanation: variableExplanation('TS', scores.TS), batonContribution: { targetSuppressionState: scores.TS } }),
    SF: buildVariablePacket({ variableId: 'SF', score: scores.SF, evidenceState: classifySFEvidence(scores.SF), truthState: resolveSFTruth(classifySFEvidence(scores.SF), scores.SF), reasonCodes: scores.SF >= 0.45 ? ['RPI_SELF_FOCUS_DOMINANT'] : [], explanation: variableExplanation('SF', scores.SF), batonContribution: { selfFramingBiasState: scores.SF } }),
    FL: buildVariablePacket({ variableId: 'FL', score: scores.FL, evidenceState: classifyFLEvidence(scores.FL), truthState: resolveFLTruth(classifyFLEvidence(scores.FL), scores.FL), reasonCodes: scores.FL >= 0.45 ? ['RPI_CONTEXT_FLATTENED'] : [], explanation: variableExplanation('FL', scores.FL), batonContribution: { flatteningLevelState: scores.FL } }),
    MI: buildVariablePacket({ variableId: 'MI', score: scores.MI, evidenceState: classifyMIEvidence(scores.MI), truthState: resolveMITruth(classifyMIEvidence(scores.MI), scores.MI), reasonCodes: scores.MI >= 0.40 ? ['RPI_ROLE_MISIDENTIFIED'] : [], explanation: variableExplanation('MI', scores.MI), batonContribution: { misidentificationState: scores.MI } }),
    RPT: buildVariablePacket({ variableId: 'RPT', score: (scores.RPT.role + scores.RPT.context + scores.RPT.authority + scores.RPT.tone + scores.RPT.suppression) / 5, evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: variableExplanation('RPT', (scores.RPT.role + scores.RPT.context + scores.RPT.authority + scores.RPT.tone + scores.RPT.suppression) / 5), batonContribution: { readerPositioningTensor: scores.RPT } }),
    DPD: buildVariablePacket({ variableId: 'DPD', score: 1 - (scores.RPT[scores.DPD] ?? 0), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: `Dominant positioning deficit axis: ${scores.DPD}.`, batonContribution: { dominantPositioningDeficit: scores.DPD } }),
    PCP: buildVariablePacket({ variableId: 'PCP', score: scores.PCP, evidenceState: scores.PCP >= 0.55 ? 'PRESENT' : 'ABSENT_ACCEPTABLE', truthState: scores.PCP >= 0.55 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('PCP', scores.PCP), batonContribution: { positionCascadeRisk: scores.PCP } }),
    PRC: buildVariablePacket({ variableId: 'PRC', score: scores.PRC, evidenceState: 'PRESENT', truthState: scores.PRC >= 0.50 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('PRC', scores.PRC), batonContribution: { positioningRecoveryState: scores.PRC } }),
    PH: buildVariablePacket({ variableId: 'PH', score: scores.PH, evidenceState: 'PRESENT', truthState: scores.PH <= 0.30 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('PH', scores.PH), batonContribution: { positioningHysteresisState: scores.PH } }),
    PDV: buildVariablePacket({ variableId: 'PDV', score: Math.abs(scores.PDV), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: variableExplanation('PDV', scores.PDV), batonContribution: { positioningDriftVelocity: scores.PDV } }),
    DELTA: buildVariablePacket({ variableId: 'DELTA', score: Math.abs(scores.DELTA), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: `RPI delta is ${scores.DELTA.toFixed(2)} with movement type ${scores.MOVEMENT}.`, batonContribution: { rpiDelta: scores.DELTA, movementType: scores.MOVEMENT } }),
    TRADEOFF: buildVariablePacket({ variableId: 'TRADEOFF', score: scores.TRADEOFF, evidenceState: 'PRESENT', truthState: scores.TRADEOFF <= 0.35 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('TRADEOFF', scores.TRADEOFF), batonContribution: { positioningTradeoffState: scores.TRADEOFF } }),
  };

  const packet = buildDoctrinePacket({ rpiBase: scores.rpiBase, rpiFinal: scores.rpiFinal, variables });

  const audit = buildAuditPacket({ score: packet.rpiFinal, tensor: scores.RPT, dominantDeficit: scores.DPD });
  const guidance = improvementGuidance(packet);
  const shift = positioningShiftSummary({ previous: scores.rpiBase, current: scores.rpiFinal, movementType: scores.MOVEMENT });

  packet.audit = { ...audit, improvement_guidance: guidance, shift_summary: shift };

  return packet;
}
