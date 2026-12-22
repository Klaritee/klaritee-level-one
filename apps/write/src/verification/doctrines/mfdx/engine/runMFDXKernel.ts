import { runMFDXAlgorithm } from './runMFDXAlgorithm';
import { buildVariablePacket } from '../packets/buildVariablePacket';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import { computeDoctrineTruth } from '../rollup/computeDoctrineTruth';
import { computeResolutionClass } from '../rollup/computeResolutionClass';
import { classifyMFDXBand } from '../rollup/classifyMFDXBand';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { buildMFDXBaton } from '../baton/buildMFDXBaton';
import type { MfdxAlgorithmInputs } from '../contracts/inputs';
import type { MfdxDoctrineOutput } from '../contracts/outputs';

export function runMFDXKernel(inputs: MfdxAlgorithmInputs): MfdxDoctrineOutput {
  const scores = runMFDXAlgorithm(inputs);
  const variables = {
    INTENT_DENSITY: buildVariablePacket({ variableId: 'INTENT_DENSITY', score: scores.intentDensity, evidenceState: 'PRESENT', truthState: scores.intentDensity >= 0.40 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Intent density: ${scores.intentDensity.toFixed(2)}`, batonContribution: { intentDensityState: scores.intentDensity } }),
    MEANING_FRICTION: buildVariablePacket({ variableId: 'MEANING_FRICTION', score: scores.meaningFriction, evidenceState: 'PRESENT', truthState: scores.meaningFriction <= 0.35 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Meaning friction: ${scores.meaningFriction.toFixed(2)}`, batonContribution: { meaningFrictionState: scores.meaningFriction } }),
    MFDX: buildVariablePacket({ variableId: 'MFDX', score: scores.mfdx, evidenceState: 'PRESENT', truthState: scores.mfdx > 0.10 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `MFDX differential: ${scores.mfdx.toFixed(2)}`, batonContribution: { differentialState: scores.mfdx } }),
    DRAG: buildVariablePacket({ variableId: 'DRAG', score: scores.DRAG, evidenceState: 'PRESENT', truthState: scores.DRAG <= 0.50 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Drag coefficient: ${scores.DRAG.toFixed(2)}`, batonContribution: { dragState: scores.DRAG } }),
    NET_TRANSFER: buildVariablePacket({ variableId: 'NET_TRANSFER', score: scores.NET_TRANSFER, evidenceState: 'PRESENT', truthState: scores.NET_TRANSFER >= 0.50 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Net transfer probability: ${scores.NET_TRANSFER.toFixed(2)}`, batonContribution: { netTransferState: scores.NET_TRANSFER } }),
    DELTA: buildVariablePacket({ variableId: 'DELTA', score: Math.abs(scores.DELTA), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: `MFDX delta: ${scores.DELTA.toFixed(2)}`, batonContribution: { mfdxDelta: scores.DELTA } }),
    TRADEOFF: buildVariablePacket({ variableId: 'TRADEOFF', score: scores.TRADEOFF, evidenceState: 'PRESENT', truthState: scores.TRADEOFF <= 0.35 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Tradeoff: ${scores.TRADEOFF.toFixed(2)}`, batonContribution: { tradeoffState: scores.TRADEOFF } }),
  };
  const doctrineTruthState = computeDoctrineTruth(scores.intentDensity, scores.meaningFriction);
  const resolutionClass = computeResolutionClass(scores.mfdx);
  const doctrineReasonCodes = buildDoctrineReasonCodes(variables, scores.mfdx);
  const band = classifyMFDXBand(scores.mfdx).label;
  const packet: MfdxDoctrineOutput = { doctrineId: 'MFDX', intentDensity: scores.intentDensity, meaningFriction: scores.meaningFriction, mfdx: scores.mfdx, band, doctrineTruthState, resolutionClass, doctrineReasonCodes, variables, baton: {}, explanation: '', audit: {} };
  packet.baton = buildMFDXBaton(packet);
  packet.explanation = doctrineExplanation(packet);
  packet.audit = { mfdx: scores.mfdx, intentDensity: scores.intentDensity, meaningFriction: scores.meaningFriction, classification: band };
  return packet;
}
