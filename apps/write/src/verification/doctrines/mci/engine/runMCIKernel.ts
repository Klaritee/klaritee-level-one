import { runMCIAlgorithm } from './runMCIAlgorithm';
import { buildVariablePacket } from '../packets/buildVariablePacket';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import { computeDoctrineTruth } from '../rollup/computeDoctrineTruth';
import { computeResolutionClass } from '../rollup/computeResolutionClass';
import { classifyMCIBand } from '../rollup/classifyMCIBand';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { buildMCIBaton } from '../baton/buildMCIBaton';
import type { MciAlgorithmInputs } from '../contracts/inputs';
import type { MciDoctrineOutput } from '../contracts/outputs';

export function runMCIKernel(inputs: MciAlgorithmInputs): MciDoctrineOutput {
  const s = runMCIAlgorithm(inputs);
  const ev = (v: number) => v <= 0.20 ? 'ABSENT_EXPECTED' as const : v <= 0.40 ? 'MISALIGNED' as const : v <= 0.60 ? 'FRAGMENTED' as const : 'PRESENT' as const;
  const variables = {
    START_STRENGTH: buildVariablePacket({ variableId: 'START_STRENGTH', score: s.startStrength, evidenceState: ev(s.startStrength), truthState: s.startStrength >= 0.40 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Start strength: ${s.startStrength.toFixed(2)}`, batonContribution: { startState: s.startStrength } }),
    MIDDLE_STRENGTH: buildVariablePacket({ variableId: 'MIDDLE_STRENGTH', score: s.middleStrength, evidenceState: ev(s.middleStrength), truthState: s.middleStrength >= 0.40 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Middle strength: ${s.middleStrength.toFixed(2)}`, batonContribution: { middleState: s.middleStrength } }),
    END_STRENGTH: buildVariablePacket({ variableId: 'END_STRENGTH', score: s.endStrength, evidenceState: ev(s.endStrength), truthState: s.endStrength >= 0.40 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `End strength: ${s.endStrength.toFixed(2)}`, batonContribution: { endState: s.endStrength } }),
    VARIANCE_PENALTY: buildVariablePacket({ variableId: 'VARIANCE_PENALTY', score: s.variancePenalty, evidenceState: 'PRESENT', truthState: s.variancePenalty <= 0.15 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Variance penalty: ${s.variancePenalty.toFixed(2)}`, batonContribution: { varianceState: s.variancePenalty } }),
    ACTION_BEND: buildVariablePacket({ variableId: 'ACTION_BEND', score: s.actionBend, evidenceState: 'PRESENT', truthState: s.actionBend >= 0.30 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Action bend (NTI×OGC): ${s.actionBend.toFixed(2)}`, batonContribution: { actionBendState: s.actionBend } }),
    TRAJECTORY_INTEGRITY: buildVariablePacket({ variableId: 'TRAJECTORY_INTEGRITY', score: s.trajectoryIntegrity, evidenceState: 'PRESENT', truthState: s.trajectoryIntegrity >= 0.50 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Trajectory integrity: ${s.trajectoryIntegrity.toFixed(2)}`, batonContribution: { trajectoryIntegrityState: s.trajectoryIntegrity } }),
    CLOSURE_COHERENCE: buildVariablePacket({ variableId: 'CLOSURE_COHERENCE', score: s.closureCoherence, evidenceState: 'PRESENT', truthState: s.closureCoherence >= 0.50 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Closure coherence: ${s.closureCoherence.toFixed(2)}`, batonContribution: { closureCoherenceState: s.closureCoherence } }),
    BACKTRACE_STABILITY: buildVariablePacket({ variableId: 'BACKTRACE_STABILITY', score: s.backtraceStability, evidenceState: 'PRESENT', truthState: s.backtraceStability >= 0.75 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Backtrace stability: ${s.backtraceStability.toFixed(2)}`, batonContribution: { backtraceStabilityState: s.backtraceStability } }),
    FORWARD_PROJECTION: buildVariablePacket({ variableId: 'FORWARD_PROJECTION', score: s.forwardProjectionStability, evidenceState: 'PRESENT', truthState: s.forwardProjectionStability >= 0.75 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Forward projection: ${s.forwardProjectionStability.toFixed(2)}`, batonContribution: { forwardProjectionState: s.forwardProjectionStability } }),
    RESONANCE_ECHO: buildVariablePacket({ variableId: 'RESONANCE_ECHO', score: s.resonanceEcho, evidenceState: 'PRESENT', truthState: s.resonanceEcho >= 0.50 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Resonance echo: ${s.resonanceEcho.toFixed(2)}`, batonContribution: { resonanceEchoState: s.resonanceEcho } }),
    GAUNTLET_STRESS: buildVariablePacket({ variableId: 'GAUNTLET_STRESS', score: s.gauntletStress, evidenceState: 'PRESENT', truthState: s.gauntletStress <= 0.30 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Gauntlet stress: ${s.gauntletStress.toFixed(2)}`, batonContribution: { gauntletStressState: s.gauntletStress } }),
    CATALYST: buildVariablePacket({ variableId: 'CATALYST', score: s.catalystFactor, evidenceState: 'PRESENT', truthState: s.catalystFactor >= 0.50 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Catalyst factor: ${s.catalystFactor.toFixed(2)}`, batonContribution: { catalystState: s.catalystFactor } }),
    SLINGSHOT: buildVariablePacket({ variableId: 'SLINGSHOT', score: s.slingshotIntegrity, evidenceState: 'PRESENT', truthState: s.slingshotIntegrity >= 0.75 ? 'TRUE' : 'FALSE', reasonCodes: [], explanation: `Slingshot integrity: ${s.slingshotIntegrity.toFixed(2)}`, batonContribution: { slingshotState: s.slingshotIntegrity } }),
    DELTA: buildVariablePacket({ variableId: 'DELTA', score: Math.abs(s.DELTA), evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: `MCI delta: ${s.DELTA.toFixed(2)}`, batonContribution: { mciDelta: s.DELTA } }),
  };

  const doctrineTruthState = computeDoctrineTruth(s.mciFinal);
  const resolutionClass = computeResolutionClass(s.mciFinal);
  const doctrineReasonCodes = buildDoctrineReasonCodes(s.mciFinal, s.startStrength, s.endStrength, s.variancePenalty, s.actionBend, s.trajectoryIntegrity, s.closureCoherence, s.backtraceStability, s.forwardProjectionStability, s.resonanceEcho, s.sabrinaDiscipline, s.serviceFunctionality, s.gauntletStress, s.dscpDrift, s.slingshotIntegrity, s.catalystFactor);
  const band = classifyMCIBand(s.mciFinal).label;

  const packet: MciDoctrineOutput = {
    doctrineId: 'MCI', mciBase: s.mciBase, mciFinal: s.mciFinal, band, doctrineTruthState, resolutionClass, doctrineReasonCodes, variables,
    applicability: s.applicability,
    overlays: { resonanceEcho: s.resonanceEcho, sabrinaDiscipline: s.sabrinaDiscipline, serviceFunctionality: s.serviceFunctionality, gauntletStress: s.gauntletStress, dscpDrift: s.dscpDrift, overlayEnvelope: s.overlayEnvelope },
    baton: {}, explanation: '', audit: {},
  };

  packet.baton = buildMCIBaton(packet);
  packet.explanation = doctrineExplanation(packet);
  packet.audit = {
    mci: s.mciFinal, mciBase: s.mciBase, start: s.startStrength, middle: s.middleStrength, end: s.endStrength,
    variancePenalty: s.variancePenalty, actionBend: s.actionBend, trajectoryIntegrity: s.trajectoryIntegrity,
    closureCoherence: s.closureCoherence, backtraceStability: s.backtraceStability, forwardProjection: s.forwardProjectionStability,
    resonanceEcho: s.resonanceEcho, sabrinaDiscipline: s.sabrinaDiscipline, serviceFunctionality: s.serviceFunctionality,
    gauntletStress: s.gauntletStress, dscpDrift: s.dscpDrift, overlayEnvelope: s.overlayEnvelope,
    catalystFactor: s.catalystFactor, slingshotIntegrity: s.slingshotIntegrity, pingStability: s.pingStability,
    escrowIntegrity: s.escrowIntegrity, applicability: s.applicability,
  };
  return packet;
}
