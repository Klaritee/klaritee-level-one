import { runFVRAlgorithm } from './runFVRAlgorithm';
import { buildVariablePacket } from '../packets/buildVariablePacket';
import { buildDoctrinePacket } from '../packets/buildDoctrinePacket';
import { buildAuditPacket } from '../packets/buildAuditPacket';
import { variableExplanation } from '../explain/variableExplanation';
import { improvementGuidance } from '../explain/improvementGuidance';
import { efficiencyShiftSummary } from '../explain/efficiencyShiftSummary';
import { classifyTFEvidence } from '../algorithms/tf/classifyTFEvidence';
import { resolveTFTruth } from '../algorithms/tf/resolveTFTruth';
import { classifyCFEvidence } from '../algorithms/cf/classifyCFEvidence';
import { resolveCFTruth } from '../algorithms/cf/resolveCFTruth';
import { classifyEFEvidence } from '../algorithms/ef/classifyEFEvidence';
import { resolveEFTruth } from '../algorithms/ef/resolveEFTruth';
import { classifyRFEvidence } from '../algorithms/rf/classifyRFEvidence';
import { resolveRFTruth } from '../algorithms/rf/resolveRFTruth';
import { classifyDFEvidence } from '../algorithms/df/classifyDFEvidence';
import { resolveDFTruth } from '../algorithms/df/resolveDFTruth';
import { classifyIVEvidence } from '../algorithms/iv/classifyIVEvidence';
import { resolveIVTruth } from '../algorithms/iv/resolveIVTruth';
import { classifyRVEvidence } from '../algorithms/rv/classifyRVEvidence';
import { resolveRVTruth } from '../algorithms/rv/resolveRVTruth';
import { classifyOVEvidence } from '../algorithms/ov/classifyOVEvidence';
import { resolveOVTruth } from '../algorithms/ov/resolveOVTruth';
import { classifyUVEvidence } from '../algorithms/uv/classifyUVEvidence';
import { resolveUVTruth } from '../algorithms/uv/resolveUVTruth';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import type { FvrAlgorithmInputs } from '../contracts/inputs';

export function runFVRKernel(inputs: FvrAlgorithmInputs) {
  const scores = runFVRAlgorithm(inputs);

  const variables = {
    TF: buildVariablePacket({ variableId: 'TF', score: scores.TF, evidenceState: classifyTFEvidence(scores.TF), truthState: resolveTFTruth(classifyTFEvidence(scores.TF), scores.TF), reasonCodes: scores.TF >= 0.65 ? ['FVR_HIGH_TIME_FRICTION'] : [], explanation: variableExplanation('TF', scores.TF), batonContribution: { timeFrictionState: scores.TF } }),
    CF: buildVariablePacket({ variableId: 'CF', score: scores.CF, evidenceState: classifyCFEvidence(scores.CF), truthState: resolveCFTruth(classifyCFEvidence(scores.CF), scores.CF), reasonCodes: scores.CF >= 0.65 ? ['FVR_HIGH_COGNITIVE_FRICTION'] : [], explanation: variableExplanation('CF', scores.CF), batonContribution: { cognitiveFrictionState: scores.CF } }),
    EF: buildVariablePacket({ variableId: 'EF', score: scores.EF, evidenceState: classifyEFEvidence(scores.EF), truthState: resolveEFTruth(classifyEFEvidence(scores.EF), scores.EF), reasonCodes: scores.EF >= 0.65 ? ['FVR_HIGH_EXECUTION_FRICTION'] : [], explanation: variableExplanation('EF', scores.EF), batonContribution: { executionFrictionState: scores.EF } }),
    RF: buildVariablePacket({ variableId: 'RF', score: scores.RF, evidenceState: classifyRFEvidence(scores.RF), truthState: resolveRFTruth(classifyRFEvidence(scores.RF), scores.RF), reasonCodes: scores.RF >= 0.65 ? ['FVR_HIGH_RELATIONAL_RISK'] : [], explanation: variableExplanation('RF', scores.RF), batonContribution: { relationalRiskState: scores.RF } }),
    DF: buildVariablePacket({ variableId: 'DF', score: scores.DF, evidenceState: classifyDFEvidence(scores.DF), truthState: resolveDFTruth(classifyDFEvidence(scores.DF), scores.DF), reasonCodes: scores.DF >= 0.65 ? ['FVR_HIGH_DECISION_FRICTION'] : [], explanation: variableExplanation('DF', scores.DF), batonContribution: { decisionFrictionState: scores.DF } }),
    IV: buildVariablePacket({ variableId: 'IV', score: scores.IV, evidenceState: classifyIVEvidence(scores.IV), truthState: resolveIVTruth(classifyIVEvidence(scores.IV), scores.IV), reasonCodes: scores.IV >= 0.65 ? ['FVR_STRONG_INFORMATIONAL_VALUE'] : [], explanation: variableExplanation('IV', scores.IV), batonContribution: { informationalValueState: scores.IV } }),
    RV: buildVariablePacket({ variableId: 'RV', score: scores.RV, evidenceState: classifyRVEvidence(scores.RV), truthState: resolveRVTruth(classifyRVEvidence(scores.RV), scores.RV), reasonCodes: scores.RV >= 0.65 ? ['FVR_STRONG_RELEVANCE_VALUE'] : [], explanation: variableExplanation('RV', scores.RV), batonContribution: { relevanceValueState: scores.RV } }),
    OV: buildVariablePacket({ variableId: 'OV', score: scores.OV, evidenceState: classifyOVEvidence(scores.OV), truthState: resolveOVTruth(classifyOVEvidence(scores.OV), scores.OV), reasonCodes: scores.OV >= 0.65 ? ['FVR_STRONG_OUTCOME_VALUE'] : [], explanation: variableExplanation('OV', scores.OV), batonContribution: { outcomeValueState: scores.OV } }),
    UV: buildVariablePacket({ variableId: 'UV', score: scores.UV, evidenceState: classifyUVEvidence(scores.UV), truthState: resolveUVTruth(classifyUVEvidence(scores.UV), scores.UV), reasonCodes: scores.UV >= 0.65 ? ['FVR_STRONG_UNCERTAINTY_REDUCTION'] : [], explanation: variableExplanation('UV', scores.UV), batonContribution: { uncertaintyReductionState: scores.UV } }),
    FRICTION: buildVariablePacket({ variableId: 'FRICTION', score: scores.friction, evidenceState: 'PRESENT', truthState: scores.friction <= 0.35 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('FRICTION', scores.friction), batonContribution: { frictionState: scores.friction } }),
    VALUE: buildVariablePacket({ variableId: 'VALUE', score: scores.value, evidenceState: 'PRESENT', truthState: scores.value >= 0.60 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('VALUE', scores.value), batonContribution: { valueState: scores.value } }),
    FVT: buildVariablePacket({ variableId: 'FVT', score: (scores.FVT.friction + scores.FVT.value) / 2, evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: variableExplanation('FVT', (scores.FVT.friction + scores.FVT.value) / 2), batonContribution: { frictionValueTensor: scores.FVT } }),
    DELTA: buildVariablePacket({ variableId: 'DELTA', score: Math.abs(scores.DELTA), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: `FVR delta is ${scores.DELTA.toFixed(2)}.`, batonContribution: { fvrDelta: scores.DELTA } }),
    TRADEOFF: buildVariablePacket({ variableId: 'TRADEOFF', score: scores.TRADEOFF, evidenceState: 'PRESENT', truthState: scores.TRADEOFF <= 0.35 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('TRADEOFF', scores.TRADEOFF), batonContribution: { fvrTradeoffState: scores.TRADEOFF } }),
    EFFICIENCY_PRESSURE: buildVariablePacket({ variableId: 'EFFICIENCY_PRESSURE', score: scores.EFFICIENCY_PRESSURE, evidenceState: 'PRESENT', truthState: scores.EFFICIENCY_PRESSURE <= 0.50 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('EFFICIENCY_PRESSURE', scores.EFFICIENCY_PRESSURE), batonContribution: { efficiencyPressureState: scores.EFFICIENCY_PRESSURE } }),
  };

  const packet = buildDoctrinePacket({ friction: scores.friction, value: scores.value, fvr: scores.fvr, variables });
  packet.doctrineReasonCodes = buildDoctrineReasonCodes(packet.variables, packet.fvr);

  const audit = buildAuditPacket({ fvr: packet.fvr, friction: packet.friction, value: packet.value, classification: scores.classification });
  packet.explanation = doctrineExplanation(packet);
  packet.audit = { ...audit, improvement_guidance: improvementGuidance(packet), shift_summary: efficiencyShiftSummary({ previous: scores.friction, current: scores.fvr, movementType: scores.fvr < 1 ? 'VALUE_EXCEEDS_EFFORT' : 'FRICTION_DOMINANT' }) };

  return packet;
}
