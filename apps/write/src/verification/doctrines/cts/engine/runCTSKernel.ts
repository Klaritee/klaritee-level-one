import { runCTSAlgorithm } from './runCTSAlgorithm';
import { buildVariablePacket } from '../packets/buildVariablePacket';
import { buildDoctrinePacket } from '../packets/buildDoctrinePacket';
import { variableExplanation } from '../explain/variableExplanation';
import { classifyCCEvidence } from '../algorithms/cc/classifyCCEvidence';
import { resolveCCTruth } from '../algorithms/cc/resolveCCTruth';
import { classifyRMEvidence } from '../algorithms/rm/classifyRMEvidence';
import { resolveRMTruth } from '../algorithms/rm/resolveRMTruth';
import { classifyDTCEvidence } from '../algorithms/dtc/classifyDTCEvidence';
import { resolveDTCTruth } from '../algorithms/dtc/resolveDTCTruth';
import { classifyTCEvidence } from '../algorithms/tc/classifyTCEvidence';
import { resolveTCTruth } from '../algorithms/tc/resolveTCTruth';
import { classifyCREvidence } from '../algorithms/cr/classifyCREvidence';
import { resolveCRTruth } from '../algorithms/cr/resolveCRTruth';
import { classifyGCEvidence } from '../algorithms/gc/classifyGCEvidence';
import { resolveGCTruth } from '../algorithms/gc/resolveGCTruth';
import { classifySPEvidence } from '../algorithms/sp/classifySPEvidence';
import { resolveSPTruth } from '../algorithms/sp/resolveSPTruth';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import type { CtsAlgorithmInputs } from '../contracts/inputs';

export function runCTSKernel(inputs: CtsAlgorithmInputs) {
  const scores = runCTSAlgorithm(inputs);

  const variables = {
    CC: buildVariablePacket({
      variableId: 'CC',
      score: scores.CC,
      evidenceState: classifyCCEvidence(scores.CC),
      truthState: resolveCCTruth(classifyCCEvidence(scores.CC), scores.CC),
      reasonCodes: scores.CC <= 0.40 ? ['CTS_CONTEXT_CARRYOVER_WEAK', 'CTS_THREAD_RECONSTRUCTION_REQUIRED'] : [],
      explanation: variableExplanation('CC', scores.CC),
      batonContribution: { continuityIntegrityState: scores.CC },
    }),
    RM: buildVariablePacket({
      variableId: 'RM',
      score: scores.RM,
      evidenceState: classifyRMEvidence(scores.RM),
      truthState: resolveRMTruth(classifyRMEvidence(scores.RM), scores.RM),
      reasonCodes: scores.RM <= 0.40 ? ['CTS_RELATIONAL_MEMORY_WEAK', 'CTS_RELATIONAL_AMNESIA'] : [],
      explanation: variableExplanation('RM', scores.RM),
      batonContribution: { relationalMemoryState: scores.RM },
    }),
    DTC: buildVariablePacket({
      variableId: 'DTC',
      score: scores.DTC,
      evidenceState: classifyDTCEvidence(scores.DTC),
      truthState: resolveDTCTruth(classifyDTCEvidence(scores.DTC), scores.DTC),
      reasonCodes: scores.DTC <= 0.40 ? ['CTS_DECISION_THREAD_DROPPED', 'CTS_DECISION_CONTEXT_ERASED'] : [],
      explanation: variableExplanation('DTC', scores.DTC),
      batonContribution: { decisionCarryoverState: scores.DTC },
    }),
    TC: buildVariablePacket({
      variableId: 'TC',
      score: scores.TC,
      evidenceState: classifyTCEvidence(scores.TC),
      truthState: resolveTCTruth(classifyTCEvidence(scores.TC), scores.TC),
      reasonCodes: scores.TC <= 0.40 ? ['CTS_TEMPORAL_CONTINUITY_WEAK', 'CTS_TEMPORAL_DISCONTINUITY'] : [],
      explanation: variableExplanation('TC', scores.TC),
      batonContribution: { temporalContinuityState: scores.TC },
    }),
    CR: buildVariablePacket({
      variableId: 'CR',
      score: scores.CR,
      evidenceState: classifyCREvidence(scores.CR),
      truthState: resolveCRTruth(classifyCREvidence(scores.CR), scores.CR),
      reasonCodes: scores.CR >= 0.55 ? ['CTS_CONTEXT_RESET_PRESENT'] : [],
      explanation: variableExplanation('CR', scores.CR),
      batonContribution: { contextResetState: scores.CR },
    }),
    GC: buildVariablePacket({
      variableId: 'GC',
      score: scores.GC,
      evidenceState: classifyGCEvidence(scores.GC),
      truthState: resolveGCTruth(classifyGCEvidence(scores.GC), scores.GC),
      reasonCodes: scores.GC >= 0.50 ? ['CTS_GENERIC_REENTRY_LANGUAGE'] : [],
      explanation: variableExplanation('GC', scores.GC),
      batonContribution: { genericContinuityState: scores.GC },
    }),
    SP: buildVariablePacket({
      variableId: 'SP',
      score: scores.SP,
      evidenceState: classifySPEvidence(scores.SP),
      truthState: resolveSPTruth(classifySPEvidence(scores.SP), scores.SP),
      reasonCodes: scores.SP <= 0.35 ? ['CTS_STATE_PROGRESSION_MISSING', 'CTS_PROGRESSION_STALL'] : [],
      explanation: variableExplanation('SP', scores.SP),
      batonContribution: { progressionState: scores.SP },
    }),
    CCP: buildVariablePacket({
      variableId: 'CCP',
      score: scores.CCP,
      evidenceState: scores.CCP >= 0.55 ? 'PRESENT' : 'ABSENT_ACCEPTABLE',
      truthState: scores.CCP >= 0.55 ? 'TRUE' : 'FALSE',
      reasonCodes: scores.CCP >= 0.75 ? ['CTS_CONTINUITY_DEBT_SEVERE'] : scores.CCP >= 0.55 ? ['CTS_CONTINUITY_DEBT_ELEVATED'] : [],
      explanation: variableExplanation('CCP', scores.CCP),
      batonContribution: { cascadeRisk: scores.CCP },
    }),
    CTT: buildVariablePacket({
      variableId: 'CTT',
      score: (scores.CTT.context + scores.CTT.relational + scores.CTT.decision + scores.CTT.temporal) / 4,
      evidenceState: 'PRESENT',
      truthState: 'TRUE',
      reasonCodes: [],
      explanation: variableExplanation('CTT', (scores.CTT.context + scores.CTT.relational + scores.CTT.decision + scores.CTT.temporal) / 4),
      batonContribution: { continuityTensor: scores.CTT },
    }),
    DCD: buildVariablePacket({
      variableId: 'DCD',
      score: 1 - (scores.CTT[scores.DCD === 'CC' ? 'context' : scores.DCD === 'RM' ? 'relational' : scores.DCD === 'DTC' ? 'decision' : 'temporal'] ?? 0),
      evidenceState: 'PRESENT',
      truthState: 'TRUE',
      reasonCodes: [],
      explanation: `Dominant continuity deficit axis: ${scores.DCD}.`,
      batonContribution: { dominantContinuityDeficit: scores.DCD },
    }),
    CRC: buildVariablePacket({
      variableId: 'CRC',
      score: scores.CRC,
      evidenceState: 'PRESENT',
      truthState: scores.CRC >= 0.50 ? 'TRUE' : 'FALSE',
      reasonCodes: [],
      explanation: variableExplanation('CRC', scores.CRC),
      batonContribution: { continuityRecoveryState: scores.CRC },
    }),
    CRW: buildVariablePacket({
      variableId: 'CRW',
      score: scores.CRW,
      evidenceState: 'PRESENT',
      truthState: scores.CRW >= 0.50 ? 'TRUE' : 'FALSE',
      reasonCodes: [],
      explanation: variableExplanation('CRW', scores.CRW),
      batonContribution: { continuityRecoveryWindow: scores.CRW },
    }),
    CH: buildVariablePacket({
      variableId: 'CH',
      score: scores.CH,
      evidenceState: 'PRESENT',
      truthState: scores.CH <= 0.30 ? 'TRUE' : 'FALSE',
      reasonCodes: [],
      explanation: variableExplanation('CH', scores.CH),
      batonContribution: { resetHysteresisState: scores.CH },
    }),
    CSI: buildVariablePacket({
      variableId: 'CSI',
      score: scores.CSI,
      evidenceState: 'PRESENT',
      truthState: scores.CSI >= 0.60 ? 'TRUE' : 'FALSE',
      reasonCodes: [],
      explanation: variableExplanation('CSI', scores.CSI),
      batonContribution: { sequenceIntegrityState: scores.CSI },
    }),
    CDV: buildVariablePacket({
      variableId: 'CDV',
      score: Math.abs(scores.CDV),
      evidenceState: 'PRESENT',
      truthState: 'TRUE',
      reasonCodes: [],
      explanation: variableExplanation('CDV', scores.CDV),
      batonContribution: { continuityDrift: scores.CDV },
    }),
    SCM: buildVariablePacket({
      variableId: 'SCM',
      score: (scores.SCM.opening + scores.SCM.bridge + scores.SCM.memory + scores.SCM.decision + scores.SCM.close) / 5,
      evidenceState: 'PRESENT',
      truthState: 'TRUE',
      reasonCodes: [],
      explanation: variableExplanation('SCM', (scores.SCM.opening + scores.SCM.bridge + scores.SCM.memory + scores.SCM.decision + scores.SCM.close) / 5),
      batonContribution: { structuralContinuityMap: scores.SCM },
    }),
    CPS: buildVariablePacket({
      variableId: 'CPS',
      score: scores.CPS,
      evidenceState: 'PRESENT',
      truthState: scores.CPS >= 0.60 ? 'TRUE' : 'FALSE',
      reasonCodes: [],
      explanation: variableExplanation('CPS', scores.CPS),
      batonContribution: { continuityPreservationState: scores.CPS },
    }),
    CTD: buildVariablePacket({
      variableId: 'CTD',
      score: scores.CTD,
      evidenceState: 'PRESENT',
      truthState: scores.CTD <= 0.45 ? 'TRUE' : 'FALSE',
      reasonCodes: [],
      explanation: variableExplanation('CTD', scores.CTD),
      batonContribution: { continuityTradeoffState: scores.CTD },
    }),
    CGE: buildVariablePacket({
      variableId: 'CGE',
      score: scores.CGE,
      evidenceState: 'PRESENT',
      truthState: scores.CGE >= 0.30 ? 'TRUE' : 'FALSE',
      reasonCodes: [],
      explanation: variableExplanation('CGE', scores.CGE),
      batonContribution: { continuityGainEfficiency: scores.CGE },
    }),
  };

  const packet = buildDoctrinePacket({
    ctsBase: scores.ctsBase,
    ctsFinal: scores.ctsFinal,
    variables,
  });

  packet.doctrineReasonCodes = buildDoctrineReasonCodes(packet.variables);

  return packet;
}
