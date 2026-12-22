import { runRATHAlgorithm } from './runRATHAlgorithm';
import { buildVariablePacket } from '../packets/buildVariablePacket';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import { computeDoctrineTruth } from '../rollup/computeDoctrineTruth';
import { computeResolutionClass } from '../rollup/computeResolutionClass';
import { classifyRATHBand } from '../rollup/classifyRATHBand';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { buildRATHBaton } from '../baton/buildRATHBaton';
import type { RathAlgorithmInputs } from '../contracts/inputs';
import type { RathDoctrineOutput } from '../contracts/outputs';

export function runRATHKernel(inputs: RathAlgorithmInputs): RathDoctrineOutput {
  const scores = runRATHAlgorithm(inputs);
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const ev = (s: number) => s <= 0.20 ? 'ABSENT_EXPECTED' as const : s <= 0.40 ? 'MISALIGNED' as const : s <= 0.60 ? 'FRAGMENTED' as const : 'PRESENT' as const;
  const tr = (s: number) => s >= 0.60 ? 'TRUE' as const : 'FALSE' as const;
  const variables = {
    RTI_COMPONENT: buildVariablePacket({ variableId: 'RTI_COMPONENT', score: clamp(scores.RTI), evidenceState: ev(scores.RTI), truthState: tr(scores.RTI), reasonCodes: [], explanation: `RTI component: ${scores.RTI.toFixed(2)}`, batonContribution: { rtiState: scores.RTI } }),
    OGC_COMPONENT: buildVariablePacket({ variableId: 'OGC_COMPONENT', score: clamp(scores.OGC), evidenceState: ev(scores.OGC), truthState: tr(scores.OGC), reasonCodes: [], explanation: `OGC component: ${scores.OGC.toFixed(2)}`, batonContribution: { ogcState: scores.OGC } }),
    CTS_COMPONENT: buildVariablePacket({ variableId: 'CTS_COMPONENT', score: clamp(scores.CTS), evidenceState: ev(scores.CTS), truthState: tr(scores.CTS), reasonCodes: [], explanation: `CTS component: ${scores.CTS.toFixed(2)}`, batonContribution: { ctsState: scores.CTS } }),
    ESG_COMPONENT: buildVariablePacket({ variableId: 'ESG_COMPONENT', score: clamp(scores.ESG), evidenceState: ev(scores.ESG), truthState: tr(scores.ESG), reasonCodes: [], explanation: `ESG component: ${scores.ESG.toFixed(2)}`, batonContribution: { esgState: scores.ESG } }),
    RPI_COMPONENT: buildVariablePacket({ variableId: 'RPI_COMPONENT', score: clamp(scores.RPI), evidenceState: ev(scores.RPI), truthState: tr(scores.RPI), reasonCodes: [], explanation: `RPI component: ${scores.RPI.toFixed(2)}`, batonContribution: { rpiState: scores.RPI } }),
    NTI_COMPONENT: buildVariablePacket({ variableId: 'NTI_COMPONENT', score: clamp(scores.NTI), evidenceState: ev(scores.NTI), truthState: tr(scores.NTI), reasonCodes: [], explanation: `NTI component: ${scores.NTI.toFixed(2)}`, batonContribution: { ntiState: scores.NTI } }),
    ACTIVATION_PROBABILITY: buildVariablePacket({ variableId: 'ACTIVATION_PROBABILITY', score: scores.ACTIVATION_PROBABILITY, evidenceState: 'PRESENT', truthState: scores.ACTIVATION_PROBABILITY >= 0.60 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Activation probability: ${scores.ACTIVATION_PROBABILITY.toFixed(2)}`, batonContribution: { activationProbabilityState: scores.ACTIVATION_PROBABILITY } }),
    GATE_INTEGRITY: buildVariablePacket({ variableId: 'GATE_INTEGRITY', score: scores.GATE_INTEGRITY, evidenceState: 'PRESENT', truthState: scores.GATE_INTEGRITY >= 0.75 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Gate integrity: ${scores.GATE_INTEGRITY.toFixed(2)}`, batonContribution: { gateIntegrityState: scores.GATE_INTEGRITY } }),
    DELTA: buildVariablePacket({ variableId: 'DELTA', score: Math.abs(scores.DELTA), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: `RATH delta: ${scores.DELTA.toFixed(2)}`, batonContribution: { rathDelta: scores.DELTA } }),
  };
  const doctrineTruthState = computeDoctrineTruth(scores.rathFinal);
  const resolutionClass = computeResolutionClass(scores.rathFinal);
  const doctrineReasonCodes = buildDoctrineReasonCodes(scores.rathFinal, scores.gateApplied, scores.RTI, scores.OGC);
  const band = classifyRATHBand(scores.rathFinal).label;
  const packet: RathDoctrineOutput = { doctrineId: 'RATH', rathBase: scores.rathBase, rathFinal: scores.rathFinal, gateApplied: scores.gateApplied, band, doctrineTruthState, resolutionClass, doctrineReasonCodes, variables, baton: {}, explanation: '', audit: {} };
  packet.baton = buildRATHBaton(packet);
  packet.explanation = doctrineExplanation(packet);
  packet.audit = { rath: scores.rathFinal, gate_applied: scores.gateApplied, activation_probability: scores.ACTIVATION_PROBABILITY };
  return packet;
}
