import { runNTIAlgorithm } from './runNTIAlgorithm';
import { buildVariablePacket } from '../packets/buildVariablePacket';
import { buildDoctrinePacket } from '../packets/buildDoctrinePacket';
import { buildAuditPacket } from '../packets/buildAuditPacket';
import { variableExplanation } from '../explain/variableExplanation';
import { improvementGuidance } from '../explain/improvementGuidance';
import { tensionShiftSummary } from '../explain/tensionShiftSummary';
import { classifyTPEvidence } from '../algorithms/tp/classifyTPEvidence';
import { resolveTPTruth } from '../algorithms/tp/resolveTPTruth';
import { classifyTREvidence } from '../algorithms/tr/classifyTREvidence';
import { resolveTRTruth } from '../algorithms/tr/resolveTRTruth';
import { classifyTMEvidence } from '../algorithms/tm/classifyTMEvidence';
import { resolveTMTruth } from '../algorithms/tm/resolveTMTruth';
import { classifyTDEvidence } from '../algorithms/td/classifyTDEvidence';
import { resolveTDTruth } from '../algorithms/td/resolveTDTruth';
import { classifyRSEvidence } from '../algorithms/rs/classifyRSEvidence';
import { resolveRSTruth } from '../algorithms/rs/resolveRSTruth';
import { classifyFTEvidence } from '../algorithms/ft/classifyFTEvidence';
import { resolveFTTruth } from '../algorithms/ft/resolveFTTruth';
import { classifyTFEvidence } from '../algorithms/tf/classifyTFEvidence';
import { resolveTFTruth } from '../algorithms/tf/resolveTFTruth';
import { classifyTSEvidence } from '../algorithms/ts/classifyTSEvidence';
import { resolveTSTruth } from '../algorithms/ts/resolveTSTruth';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import type { NtiAlgorithmInputs } from '../contracts/inputs';

export function runNTIKernel(inputs: NtiAlgorithmInputs) {
  const scores = runNTIAlgorithm(inputs);

  const variables = {
    TP: buildVariablePacket({ variableId: 'TP', score: scores.TP, evidenceState: classifyTPEvidence(scores.TP), truthState: resolveTPTruth(classifyTPEvidence(scores.TP), scores.TP), reasonCodes: scores.TP <= 0.20 ? ['NTI_NO_TENSION'] : scores.TP >= 0.60 ? ['NTI_TENSION_PRESENT'] : [], explanation: variableExplanation('TP', scores.TP), batonContribution: { tensionPresenceState: scores.TP } }),
    TR: buildVariablePacket({ variableId: 'TR', score: scores.TR, evidenceState: classifyTREvidence(scores.TR), truthState: resolveTRTruth(classifyTREvidence(scores.TR), scores.TR), reasonCodes: scores.TR >= 0.60 ? ['NTI_TENSION_RELEVANT'] : [], explanation: variableExplanation('TR', scores.TR), batonContribution: { tensionRelevanceState: scores.TR } }),
    TM: buildVariablePacket({ variableId: 'TM', score: scores.TM, evidenceState: classifyTMEvidence(scores.TM), truthState: resolveTMTruth(classifyTMEvidence(scores.TM), scores.TM), reasonCodes: scores.TM <= 0.40 ? ['NTI_TENSION_FRAGMENTED'] : [], explanation: variableExplanation('TM', scores.TM), batonContribution: { tensionMomentumState: scores.TM } }),
    TD: buildVariablePacket({ variableId: 'TD', score: scores.TD, evidenceState: classifyTDEvidence(scores.TD), truthState: resolveTDTruth(classifyTDEvidence(scores.TD), scores.TD), reasonCodes: scores.TD <= 0.40 ? ['NTI_DIRECTION_WEAK'] : [], explanation: variableExplanation('TD', scores.TD), batonContribution: { tensionDirectionState: scores.TD } }),
    RS: buildVariablePacket({ variableId: 'RS', score: scores.RS, evidenceState: classifyRSEvidence(scores.RS), truthState: resolveRSTruth(classifyRSEvidence(scores.RS), scores.RS), reasonCodes: scores.RS >= 0.50 ? ['NTI_RESOLUTION_PRESENT'] : scores.RS <= 0.40 ? ['NTI_TENSION_UNRESOLVED'] : [], explanation: variableExplanation('RS', scores.RS), batonContribution: { resolutionStructureState: scores.RS } }),
    FT: buildVariablePacket({ variableId: 'FT', score: scores.FT, evidenceState: classifyFTEvidence(scores.FT), truthState: resolveFTTruth(classifyFTEvidence(scores.FT), scores.FT), reasonCodes: scores.FT >= 0.45 ? ['NTI_FALSE_URGENCY'] : [], explanation: variableExplanation('FT', scores.FT), batonContribution: { falseTensionState: scores.FT } }),
    TF: buildVariablePacket({ variableId: 'TF', score: scores.TF, evidenceState: classifyTFEvidence(scores.TF), truthState: resolveTFTruth(classifyTFEvidence(scores.TF), scores.TF), reasonCodes: scores.TF >= 0.45 ? ['NTI_TENSION_FRAGMENTED'] : [], explanation: variableExplanation('TF', scores.TF), batonContribution: { fragmentationState: scores.TF } }),
    TS: buildVariablePacket({ variableId: 'TS', score: scores.TS, evidenceState: classifyTSEvidence(scores.TS), truthState: resolveTSTruth(classifyTSEvidence(scores.TS), scores.TS), reasonCodes: scores.TS >= 0.45 ? ['NTI_NO_TENSION'] : [], explanation: variableExplanation('TS', scores.TS), batonContribution: { suppressionState: scores.TS } }),
    NTT: buildVariablePacket({ variableId: 'NTT', score: (scores.NTT.presence + scores.NTT.relevance + scores.NTT.momentum + scores.NTT.direction + scores.NTT.structure) / 5, evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: variableExplanation('NTT', (scores.NTT.presence + scores.NTT.relevance + scores.NTT.momentum + scores.NTT.direction + scores.NTT.structure) / 5), batonContribution: { narrativeTensionTensor: scores.NTT } }),
    DTD: buildVariablePacket({ variableId: 'DTD', score: 1 - (scores.NTT[scores.DTD] ?? 0), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: `Dominant tension deficit axis: ${scores.DTD}.`, batonContribution: { dominantTensionDeficit: scores.DTD } }),
    TCP: buildVariablePacket({ variableId: 'TCP', score: scores.TCP, evidenceState: scores.TCP >= 0.55 ? 'PRESENT' : 'ABSENT_ACCEPTABLE', truthState: scores.TCP >= 0.55 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('TCP', scores.TCP), batonContribution: { tensionCascadeRisk: scores.TCP } }),
    TRC: buildVariablePacket({ variableId: 'TRC', score: scores.TRC, evidenceState: 'PRESENT', truthState: scores.TRC >= 0.50 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('TRC', scores.TRC), batonContribution: { tensionRecoveryState: scores.TRC } }),
    TH: buildVariablePacket({ variableId: 'TH', score: scores.TH, evidenceState: 'PRESENT', truthState: scores.TH <= 0.30 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('TH', scores.TH), batonContribution: { tensionHysteresisState: scores.TH } }),
    TC: buildVariablePacket({ variableId: 'TC', score: Math.abs(scores.TC), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: variableExplanation('TC', scores.TC), batonContribution: { tensionCurveState: scores.TC } }),
    DELTA: buildVariablePacket({ variableId: 'DELTA', score: Math.abs(scores.DELTA), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: `NTI delta is ${scores.DELTA.toFixed(2)} with movement type ${scores.MOVEMENT}.`, batonContribution: { ntiDelta: scores.DELTA, movementType: scores.MOVEMENT } }),
    TRADEOFF: buildVariablePacket({ variableId: 'TRADEOFF', score: scores.TRADEOFF, evidenceState: 'PRESENT', truthState: scores.TRADEOFF <= 0.35 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('TRADEOFF', scores.TRADEOFF), batonContribution: { tensionTradeoffState: scores.TRADEOFF } }),
  };

  const packet = buildDoctrinePacket({ ntiBase: scores.ntiBase, ntiFinal: scores.ntiFinal, variables });
  packet.doctrineReasonCodes = buildDoctrineReasonCodes(packet.variables);

  const audit = buildAuditPacket({ score: packet.ntiFinal, tensor: scores.NTT, dominantDeficit: scores.DTD });
  const guidance = improvementGuidance(packet);
  const shift = tensionShiftSummary({ previous: scores.ntiBase, current: scores.ntiFinal, movementType: scores.MOVEMENT });

  packet.audit = { ...audit, improvement_guidance: guidance, shift_summary: shift };

  return packet;
}
