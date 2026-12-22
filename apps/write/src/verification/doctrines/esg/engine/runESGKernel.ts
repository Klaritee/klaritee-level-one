import { runESGAlgorithm } from './runESGAlgorithm';
import { buildVariablePacket } from '../packets/buildVariablePacket';
import { buildDoctrinePacket } from '../packets/buildDoctrinePacket';
import { buildAuditPacket } from '../packets/buildAuditPacket';
import { variableExplanation } from '../explain/variableExplanation';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { improvementGuidance } from '../explain/improvementGuidance';
import { emotionalShiftSummary } from '../explain/emotionalShiftSummary';
import { classifyEPEvidence } from '../algorithms/ep/classifyEPEvidence';
import { resolveEPTruth } from '../algorithms/ep/resolveEPTruth';
import { classifySFEvidence } from '../algorithms/sf/classifySFEvidence';
import { resolveSFTruth } from '../algorithms/sf/resolveSFTruth';
import { classifyRMAEvidence } from '../algorithms/rma/classifyRMAEvidence';
import { resolveRMATruth } from '../algorithms/rma/resolveRMATruth';
import { classifyNSTEvidence } from '../algorithms/nst/classifyNSTEvidence';
import { resolveNSTTruth } from '../algorithms/nst/resolveNSTTruth';
import { classifyGEEvidence } from '../algorithms/ge/classifyGEEvidence';
import { resolveGETruth } from '../algorithms/ge/resolveGETruth';
import { classifyEMEvidence } from '../algorithms/em/classifyEMEvidence';
import { resolveEMTruth } from '../algorithms/em/resolveEMTruth';
import { classifyEIEvidence } from '../algorithms/ei/classifyEIEvidence';
import { resolveEITruth } from '../algorithms/ei/resolveEITruth';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import type { EsgAlgorithmInputs } from '../contracts/inputs';

export function runESGKernel(inputs: EsgAlgorithmInputs) {
  const scores = runESGAlgorithm(inputs);

  const variables = {
    EP: buildVariablePacket({
      variableId: 'EP',
      score: scores.EP,
      evidenceState: classifyEPEvidence(scores.EP),
      truthState: resolveEPTruth(classifyEPEvidence(scores.EP), scores.EP),
      reasonCodes: scores.EP >= 0.70 ? ['ESG_HIGH_PRECISION'] : scores.EP <= 0.40 ? ['ESG_PRECISION_DEFICIT'] : [],
      explanation: variableExplanation('EP', scores.EP),
      batonContribution: { emotionalPrecisionState: scores.EP },
    }),
    SF: buildVariablePacket({
      variableId: 'SF',
      score: scores.SF,
      evidenceState: classifySFEvidence(scores.SF),
      truthState: resolveSFTruth(classifySFEvidence(scores.SF), scores.SF),
      reasonCodes: scores.SF >= 0.65 ? ['ESG_SITUATIONAL_MATCH'] : scores.SF <= 0.40 ? ['ESG_SITUATIONAL_MISMATCH'] : [],
      explanation: variableExplanation('SF', scores.SF),
      batonContribution: { situationalFitState: scores.SF },
    }),
    RMA: buildVariablePacket({
      variableId: 'RMA',
      score: scores.RMA,
      evidenceState: classifyRMAEvidence(scores.RMA),
      truthState: resolveRMATruth(classifyRMAEvidence(scores.RMA), scores.RMA),
      reasonCodes: scores.RMA <= 0.40 ? ['ESG_READER_MISALIGNMENT'] : [],
      explanation: variableExplanation('RMA', scores.RMA),
      batonContribution: { readerMirrorState: scores.RMA },
    }),
    NST: buildVariablePacket({
      variableId: 'NST',
      score: scores.NST,
      evidenceState: classifyNSTEvidence(scores.NST),
      truthState: resolveNSTTruth(classifyNSTEvidence(scores.NST), scores.NST),
      reasonCodes: scores.NST <= 0.40 ? ['ESG_SYNTHETIC_TONE', 'ESG_AUTHENTICITY_DEFICIT'] : [],
      explanation: variableExplanation('NST', scores.NST),
      batonContribution: { authenticityState: scores.NST },
    }),
    GE: buildVariablePacket({
      variableId: 'GE',
      score: scores.GE,
      evidenceState: classifyGEEvidence(scores.GE),
      truthState: resolveGETruth(classifyGEEvidence(scores.GE), scores.GE),
      reasonCodes: scores.GE >= 0.50 ? ['ESG_GENERIC_LANGUAGE'] : [],
      explanation: variableExplanation('GE', scores.GE),
      batonContribution: { genericEmotionState: scores.GE },
    }),
    EM: buildVariablePacket({
      variableId: 'EM',
      score: scores.EM,
      evidenceState: classifyEMEvidence(scores.EM),
      truthState: resolveEMTruth(classifyEMEvidence(scores.EM), scores.EM),
      reasonCodes: scores.EM >= 0.45 ? ['ESG_SITUATIONAL_MISMATCH'] : [],
      explanation: variableExplanation('EM', scores.EM),
      batonContribution: { mismatchState: scores.EM },
    }),
    EI: buildVariablePacket({
      variableId: 'EI',
      score: scores.EI,
      evidenceState: classifyEIEvidence(scores.EI),
      truthState: resolveEITruth(classifyEIEvidence(scores.EI), scores.EI),
      reasonCodes: scores.EI >= 0.45 ? ['ESG_EMOTIONAL_INFLATION'] : [],
      explanation: variableExplanation('EI', scores.EI),
      batonContribution: { inflationState: scores.EI },
    }),
    EST: buildVariablePacket({
      variableId: 'EST',
      score: (scores.EST.precision + scores.EST.situational + scores.EST.reader + scores.EST.authenticity + scores.EST.contextual) / 5,
      evidenceState: 'PRESENT',
      truthState: 'TRUE',
      reasonCodes: [],
      explanation: variableExplanation('EST', (scores.EST.precision + scores.EST.situational + scores.EST.reader + scores.EST.authenticity + scores.EST.contextual) / 5),
      batonContribution: { emotionalTensor: scores.EST },
    }),
    DED: buildVariablePacket({
      variableId: 'DED',
      score: 1 - (scores.EST[scores.DED] ?? 0),
      evidenceState: 'PRESENT',
      truthState: 'TRUE',
      reasonCodes: [],
      explanation: `Dominant emotional deficit axis: ${scores.DED}.`,
      batonContribution: { dominantEmotionalDeficit: scores.DED },
    }),
    ECP: buildVariablePacket({
      variableId: 'ECP',
      score: scores.ECP,
      evidenceState: scores.ECP >= 0.55 ? 'PRESENT' : 'ABSENT_ACCEPTABLE',
      truthState: scores.ECP >= 0.55 ? 'TRUE' : 'FALSE',
      reasonCodes: [],
      explanation: variableExplanation('ECP', scores.ECP),
      batonContribution: { cascadeRisk: scores.ECP },
    }),
    ERC: buildVariablePacket({
      variableId: 'ERC',
      score: scores.ERC,
      evidenceState: 'PRESENT',
      truthState: scores.ERC >= 0.50 ? 'TRUE' : 'FALSE',
      reasonCodes: [],
      explanation: variableExplanation('ERC', scores.ERC),
      batonContribution: { emotionalRecoveryState: scores.ERC },
    }),
    EH: buildVariablePacket({
      variableId: 'EH',
      score: scores.EH,
      evidenceState: 'PRESENT',
      truthState: scores.EH <= 0.30 ? 'TRUE' : 'FALSE',
      reasonCodes: [],
      explanation: variableExplanation('EH', scores.EH),
      batonContribution: { hysteresisState: scores.EH },
    }),
    EGV: buildVariablePacket({
      variableId: 'EGV',
      score: Math.abs(scores.EGV),
      evidenceState: 'PRESENT',
      truthState: 'TRUE',
      reasonCodes: [],
      explanation: variableExplanation('EGV', scores.EGV),
      batonContribution: { gradientVector: scores.EGV },
    }),
    DELTA: buildVariablePacket({
      variableId: 'DELTA',
      score: Math.abs(scores.DELTA),
      evidenceState: 'PRESENT',
      truthState: 'TRUE',
      reasonCodes: [],
      explanation: `ESG delta is ${scores.DELTA.toFixed(2)} with movement type ${scores.MOVEMENT}.`,
      batonContribution: { emotionalDelta: scores.DELTA, movementType: scores.MOVEMENT },
    }),
    TRADEOFF: buildVariablePacket({
      variableId: 'TRADEOFF',
      score: scores.TRADEOFF,
      evidenceState: 'PRESENT',
      truthState: scores.TRADEOFF <= 0.35 ? 'TRUE' : 'FALSE',
      reasonCodes: [],
      explanation: variableExplanation('TRADEOFF', scores.TRADEOFF),
      batonContribution: { emotionalTradeoffState: scores.TRADEOFF },
    }),
  };

  const packet = buildDoctrinePacket({
    esgBase: scores.esgBase,
    esgFinal: scores.esgFinal,
    variables,
  });

  packet.doctrineReasonCodes = buildDoctrineReasonCodes(packet.variables);

  const audit = buildAuditPacket({
    score: packet.esgFinal,
    tensor: scores.EST,
    dominantDeficit: scores.DED,
  });

  const doctrineText = doctrineExplanation(packet);
  const guidance = improvementGuidance(packet);
  const shift = emotionalShiftSummary({
    previous: scores.esgBase,
    current: scores.esgFinal,
    movementType: scores.MOVEMENT,
  });

  packet.explanation = doctrineText;
  packet.audit = {
    ...audit,
    improvement_guidance: guidance,
    shift_summary: shift,
  };

  return packet;
}
