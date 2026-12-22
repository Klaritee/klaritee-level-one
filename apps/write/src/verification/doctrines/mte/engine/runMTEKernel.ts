import { runMTEAlgorithm } from './runMTEAlgorithm';
import { buildVariablePacket } from '../packets/buildVariablePacket';
import { buildDoctrinePacket } from '../packets/buildDoctrinePacket';
import { buildAuditPacket } from '../packets/buildAuditPacket';
import { variableExplanation } from '../explain/variableExplanation';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { improvementGuidance } from '../explain/improvementGuidance';
import { transferShiftSummary } from '../explain/transferShiftSummary';
import type { MteAlgorithmInputs } from '../contracts/inputs';
import type { MteEvidenceState, MteTruthState } from '../contracts/outputs';

function classify(score: number): MteEvidenceState { if (score <= 0.20) return 'ABSENT_EXPECTED'; if (score <= 0.40) return 'MISALIGNED'; if (score <= 0.60) return 'FRAGMENTED'; return 'PRESENT'; }
function resolve(evidenceState: MteEvidenceState, score: number): MteTruthState { if (evidenceState === 'CONFLICTING' || evidenceState === 'BLOCKED') return 'BLOCKED'; if (score >= 0.60 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }

export function runMTEKernel(inputs: MteAlgorithmInputs) {
  const scores = runMTEAlgorithm(inputs);

  const variables = {
    CLARITY: buildVariablePacket({ variableId: 'CLARITY', score: scores.clarity, evidenceState: classify(scores.clarity), truthState: resolve(classify(scores.clarity), scores.clarity), reasonCodes: [], explanation: variableExplanation('CLARITY', scores.clarity), batonContribution: { clarityState: scores.clarity } }),
    RECIPROCITY: buildVariablePacket({ variableId: 'RECIPROCITY', score: scores.reciprocity, evidenceState: classify(scores.reciprocity), truthState: resolve(classify(scores.reciprocity), scores.reciprocity), reasonCodes: [], explanation: variableExplanation('RECIPROCITY', scores.reciprocity), batonContribution: { reciprocityState: scores.reciprocity } }),
    CONTINUITY: buildVariablePacket({ variableId: 'CONTINUITY', score: scores.continuity, evidenceState: classify(scores.continuity), truthState: resolve(classify(scores.continuity), scores.continuity), reasonCodes: [], explanation: variableExplanation('CONTINUITY', scores.continuity), batonContribution: { continuityState: scores.continuity } }),
    EMOTION: buildVariablePacket({ variableId: 'EMOTION', score: scores.emotion, evidenceState: classify(scores.emotion), truthState: resolve(classify(scores.emotion), scores.emotion), reasonCodes: [], explanation: variableExplanation('EMOTION', scores.emotion), batonContribution: { emotionState: scores.emotion } }),
    ACTION: buildVariablePacket({ variableId: 'ACTION', score: scores.action, evidenceState: classify(scores.action), truthState: resolve(classify(scores.action), scores.action), reasonCodes: [], explanation: variableExplanation('ACTION', scores.action), batonContribution: { actionState: scores.action } }),
    POSITION: buildVariablePacket({ variableId: 'POSITION', score: scores.position, evidenceState: classify(scores.position), truthState: resolve(classify(scores.position), scores.position), reasonCodes: [], explanation: variableExplanation('POSITION', scores.position), batonContribution: { positionState: scores.position } }),
    TENSION: buildVariablePacket({ variableId: 'TENSION', score: scores.tension, evidenceState: classify(scores.tension), truthState: resolve(classify(scores.tension), scores.tension), reasonCodes: [], explanation: variableExplanation('TENSION', scores.tension), batonContribution: { tensionState: scores.tension } }),
    EFFICIENCY: buildVariablePacket({ variableId: 'EFFICIENCY', score: scores.efficiency, evidenceState: classify(scores.efficiency), truthState: resolve(classify(scores.efficiency), scores.efficiency), reasonCodes: [], explanation: variableExplanation('EFFICIENCY', scores.efficiency), batonContribution: { efficiencyState: scores.efficiency } }),
    MTT: buildVariablePacket({ variableId: 'MTT', score: Object.values(scores.MTT).reduce((a, b) => a + b, 0) / 8, evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: variableExplanation('MTT', Object.values(scores.MTT).reduce((a, b) => a + b, 0) / 8), batonContribution: { meaningTransferTensor: scores.MTT } }),
    DMD: buildVariablePacket({ variableId: 'DMD', score: 1 - ((scores.MTT as Record<string, number>)[scores.DMD] ?? 0), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: `Dominant meaning deficit axis: ${scores.DMD}.`, batonContribution: { dominantMeaningDeficit: scores.DMD } }),
    MTP: buildVariablePacket({ variableId: 'MTP', score: scores.MTP, evidenceState: 'PRESENT', truthState: scores.MTP >= 0.60 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('MTP', scores.MTP), batonContribution: { meaningTransferProbability: scores.MTP } }),
    MRC: buildVariablePacket({ variableId: 'MRC', score: scores.MRC, evidenceState: 'PRESENT', truthState: scores.MRC >= 0.50 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('MRC', scores.MRC), batonContribution: { meaningRecoveryState: scores.MRC } }),
    MH: buildVariablePacket({ variableId: 'MH', score: scores.MH, evidenceState: 'PRESENT', truthState: scores.MH <= 0.30 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('MH', scores.MH), batonContribution: { meaningHysteresisState: scores.MH } }),
    MCI_PROXY: buildVariablePacket({ variableId: 'MCI_PROXY', score: scores.MCI_PROXY, evidenceState: 'PRESENT', truthState: scores.MCI_PROXY >= 0.50 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('MCI_PROXY', scores.MCI_PROXY), batonContribution: { curvatureProxyState: scores.MCI_PROXY } }),
    DELTA: buildVariablePacket({ variableId: 'DELTA', score: Math.abs(scores.DELTA), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: `MTE delta is ${scores.DELTA.toFixed(2)} with movement type ${scores.MOVEMENT}.`, batonContribution: { mteDelta: scores.DELTA, movementType: scores.MOVEMENT } }),
    TRADEOFF: buildVariablePacket({ variableId: 'TRADEOFF', score: scores.TRADEOFF, evidenceState: 'PRESENT', truthState: scores.TRADEOFF <= 0.35 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('TRADEOFF', scores.TRADEOFF), batonContribution: { meaningTradeoffState: scores.TRADEOFF } }),
    PING: buildVariablePacket({ variableId: 'PING', score: scores.PING, evidenceState: 'PRESENT', truthState: scores.PING >= 1 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('PING', scores.PING), batonContribution: { replayPingState: scores.PING } }),
    ESCROW: buildVariablePacket({ variableId: 'ESCROW', score: scores.ESCROW, evidenceState: 'PRESENT', truthState: scores.ESCROW >= 0.75 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('ESCROW', scores.ESCROW), batonContribution: { escrowIntegrityState: scores.ESCROW } }),
    CATALYST: buildVariablePacket({ variableId: 'CATALYST', score: scores.CATALYST, evidenceState: 'PRESENT', truthState: scores.CATALYST >= 0.60 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('CATALYST', scores.CATALYST), batonContribution: { catalystState: scores.CATALYST } }),
  };

  const packet = buildDoctrinePacket({ mteBase: scores.mteBase, mteFinal: scores.mteFinal, variables, contributions: { clarity: scores.clarity, reciprocity: scores.reciprocity, continuity: scores.continuity, emotion: scores.emotion, action: scores.action, position: scores.position, tension: scores.tension, efficiency: scores.efficiency } });

  packet.explanation = doctrineExplanation(packet);
  packet.audit = { ...buildAuditPacket({ score: packet.mteFinal, tensor: scores.MTT, dominantDeficit: scores.DMD, replayStability: scores.PING, escrowIntegrity: scores.ESCROW, catalystFactor: scores.CATALYST }), improvement_guidance: improvementGuidance(packet), shift_summary: transferShiftSummary({ previous: inputs.previousMte ?? scores.mteBase, current: scores.mteFinal, movementType: scores.MOVEMENT }) };

  return packet;
}
