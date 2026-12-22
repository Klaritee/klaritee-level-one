import { runOGCAlgorithm } from './runOGCAlgorithm';
import { buildVariablePacket } from '../packets/buildVariablePacket';
import { buildDoctrinePacket } from '../packets/buildDoctrinePacket';
import { buildAuditPacket } from '../packets/buildAuditPacket';
import { variableExplanation } from '../explain/variableExplanation';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { improvementGuidance } from '../explain/improvementGuidance';
import { actionShiftSummary } from '../explain/actionShiftSummary';
import { classifyOVEvidence } from '../algorithms/ov/classifyOVEvidence';
import { resolveOVTruth } from '../algorithms/ov/resolveOVTruth';
import { classifyTREvidence } from '../algorithms/tr/classifyTREvidence';
import { resolveTRTruth } from '../algorithms/tr/resolveTRTruth';
import { classifyDEEvidence } from '../algorithms/de/classifyDEEvidence';
import { resolveDETruth } from '../algorithms/de/resolveDETruth';
import { classifyCFEvidence } from '../algorithms/cf/classifyCFEvidence';
import { resolveCFTruth } from '../algorithms/cf/resolveCFTruth';
import { classifyPSEvidence } from '../algorithms/ps/classifyPSEvidence';
import { resolvePSTruth } from '../algorithms/ps/resolvePSTruth';
import { classifyAPEvidence } from '../algorithms/ap/classifyAPEvidence';
import { resolveAPTruth } from '../algorithms/ap/resolveAPTruth';
import { classifyAMEvidence } from '../algorithms/am/classifyAMEvidence';
import { resolveAMTruth } from '../algorithms/am/resolveAMTruth';
import { classifyOFEvidence } from '../algorithms/of/classifyOFEvidence';
import { resolveOFTruth } from '../algorithms/of/resolveOFTruth';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import type { OgcAlgorithmInputs } from '../contracts/inputs';

export function runOGCKernel(inputs: OgcAlgorithmInputs) {
  const scores = runOGCAlgorithm(inputs);

  const variables = {
    OV: buildVariablePacket({ variableId: 'OV', score: scores.OV, evidenceState: classifyOVEvidence(scores.OV), truthState: resolveOVTruth(classifyOVEvidence(scores.OV), scores.OV), reasonCodes: scores.OV >= 0.65 ? ['OGC_OUTCOME_VISIBLE'] : scores.OV <= 0.40 ? ['OGC_OUTCOME_MISSING'] : [], explanation: variableExplanation('OV', scores.OV), batonContribution: { outcomeVisibilityState: scores.OV } }),
    TR: buildVariablePacket({ variableId: 'TR', score: scores.TR, evidenceState: classifyTREvidence(scores.TR), truthState: resolveTRTruth(classifyTREvidence(scores.TR), scores.TR), reasonCodes: scores.TR >= 0.55 ? ['OGC_TIMING_PRESENT'] : scores.TR <= 0.40 ? ['OGC_TIMING_WEAK', 'OGC_ARTIFICIAL_URGENCY'] : [], explanation: variableExplanation('TR', scores.TR), batonContribution: { timingRelevanceState: scores.TR } }),
    DE: buildVariablePacket({ variableId: 'DE', score: scores.DE, evidenceState: classifyDEEvidence(scores.DE), truthState: resolveDETruth(classifyDEEvidence(scores.DE), scores.DE), reasonCodes: scores.DE >= 0.60 ? ['OGC_LOW_FRICTION_ACTION'] : scores.DE <= 0.35 ? ['OGC_HIGH_FRICTION_ACTION', 'OGC_DECISION_EASE_COLLAPSED'] : scores.DE <= 0.40 ? ['OGC_HIGH_FRICTION_ACTION'] : [], explanation: variableExplanation('DE', scores.DE), batonContribution: { decisionEaseState: scores.DE } }),
    CF: buildVariablePacket({ variableId: 'CF', score: scores.CF, evidenceState: classifyCFEvidence(scores.CF), truthState: resolveCFTruth(classifyCFEvidence(scores.CF), scores.CF), reasonCodes: scores.CF >= 0.50 ? ['OGC_CONSEQUENCE_PRESENT'] : scores.CF <= 0.40 ? ['OGC_CONSEQUENCE_ABSENT'] : [], explanation: variableExplanation('CF', scores.CF), batonContribution: { consequenceState: scores.CF } }),
    PS: buildVariablePacket({ variableId: 'PS', score: scores.PS, evidenceState: classifyPSEvidence(scores.PS), truthState: resolvePSTruth(classifyPSEvidence(scores.PS), scores.PS), reasonCodes: scores.PS >= 0.60 ? ['OGC_PATH_SIMPLE'] : scores.PS <= 0.40 ? ['OGC_HIGH_FRICTION_ACTION'] : [], explanation: variableExplanation('PS', scores.PS), batonContribution: { pathSimplicityState: scores.PS } }),
    AP: buildVariablePacket({ variableId: 'AP', score: scores.AP, evidenceState: classifyAPEvidence(scores.AP), truthState: resolveAPTruth(classifyAPEvidence(scores.AP), scores.AP), reasonCodes: scores.AP <= 0.45 ? ['OGC_ASK_DISPROPORTIONATE'] : [], explanation: variableExplanation('AP', scores.AP), batonContribution: { askProportionalityState: scores.AP } }),
    AM: buildVariablePacket({ variableId: 'AM', score: scores.AM, evidenceState: classifyAMEvidence(scores.AM), truthState: resolveAMTruth(classifyAMEvidence(scores.AM), scores.AM), reasonCodes: scores.AM <= 0.40 ? ['OGC_OPTIONAL_ACTION', 'OGC_ACTION_MOMENTUM_WEAK'] : [], explanation: variableExplanation('AM', scores.AM), batonContribution: { actionMomentumState: scores.AM } }),
    OF: buildVariablePacket({ variableId: 'OF', score: scores.OF, evidenceState: classifyOFEvidence(scores.OF), truthState: resolveOFTruth(classifyOFEvidence(scores.OF), scores.OF), reasonCodes: scores.OF <= 0.45 ? ['OGC_OUTCOME_FIT_WEAK'] : [], explanation: variableExplanation('OF', scores.OF), batonContribution: { outcomeFitState: scores.OF } }),
    OGT: buildVariablePacket({ variableId: 'OGT', score: (scores.OGT.outcome + scores.OGT.timing + scores.OGT.execution + scores.OGT.consequence + scores.OGT.path) / 5, evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: variableExplanation('OGT', (scores.OGT.outcome + scores.OGT.timing + scores.OGT.execution + scores.OGT.consequence + scores.OGT.path) / 5), batonContribution: { outcomeGravityTensor: scores.OGT } }),
    DGD: buildVariablePacket({ variableId: 'DGD', score: 1 - (scores.OGT[scores.DGD] ?? 0), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: `Dominant gravity deficit axis: ${scores.DGD}.`, batonContribution: { dominantGravityDeficit: scores.DGD } }),
    GCP: buildVariablePacket({ variableId: 'GCP', score: scores.GCP, evidenceState: scores.GCP >= 0.55 ? 'PRESENT' : 'ABSENT_ACCEPTABLE', truthState: scores.GCP >= 0.55 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('GCP', scores.GCP), batonContribution: { gravityCascadeRisk: scores.GCP } }),
    GRC: buildVariablePacket({ variableId: 'GRC', score: scores.GRC, evidenceState: 'PRESENT', truthState: scores.GRC >= 0.50 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('GRC', scores.GRC), batonContribution: { gravityRecoveryState: scores.GRC } }),
    GH: buildVariablePacket({ variableId: 'GH', score: scores.GH, evidenceState: 'PRESENT', truthState: scores.GH <= 0.30 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('GH', scores.GH), batonContribution: { gravityHysteresisState: scores.GH } }),
    AC: buildVariablePacket({ variableId: 'AC', score: Math.abs(scores.AC), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: variableExplanation('AC', scores.AC), batonContribution: { actionCurveState: scores.AC } }),
    DELTA: buildVariablePacket({ variableId: 'DELTA', score: Math.abs(scores.DELTA), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: `OGC delta is ${scores.DELTA.toFixed(2)} with movement type ${scores.MOVEMENT}.`, batonContribution: { ogcDelta: scores.DELTA, movementType: scores.MOVEMENT } }),
    TRADEOFF: buildVariablePacket({ variableId: 'TRADEOFF', score: scores.TRADEOFF, evidenceState: 'PRESENT', truthState: scores.TRADEOFF <= 0.35 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: variableExplanation('TRADEOFF', scores.TRADEOFF), batonContribution: { actionTradeoffState: scores.TRADEOFF } }),
  };

  const packet = buildDoctrinePacket({ ogcBase: scores.ogcBase, ogcFinal: scores.ogcFinal, variables });
  packet.doctrineReasonCodes = buildDoctrineReasonCodes(packet.variables);

  const audit = buildAuditPacket({ score: packet.ogcFinal, tensor: scores.OGT, dominantDeficit: scores.DGD });
  const doctrineText = doctrineExplanation(packet);
  const guidance = improvementGuidance(packet);
  const shift = actionShiftSummary({ previous: scores.ogcBase, current: scores.ogcFinal, movementType: scores.MOVEMENT });

  packet.explanation = doctrineText;
  packet.audit = { ...audit, improvement_guidance: guidance, shift_summary: shift };

  return packet;
}
