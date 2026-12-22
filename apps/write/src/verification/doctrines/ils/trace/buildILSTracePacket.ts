import type { ILSTracePacket, ReasonStepCondition } from '../contracts/traceContracts';
import type { ILSInputContract } from '../contracts/inputs';
import type { ILSAlgorithmOutput, VariableOutput } from '../contracts/outputs';
import type { DoctrinePacket } from '../contracts/packets';
import type { CTSBridge } from '../contracts/baton';
import { ILS_REASON_CODES } from '../core/reasonCodes';
import { buildVariableTrace } from './buildVariableTrace';
import { buildDoctrineTrace } from './buildDoctrineTrace';
import { buildReasonTrace } from './buildReasonTrace';
import { buildBatonTrace } from './buildBatonTrace';

interface VariableSpec {
  key: string;
  id: string;
  formula: string;
  source: string;
  getConditions: (v: VariableOutput, input: ILSInputContract) => ReasonStepCondition[];
}

const VARIABLE_SPECS: VariableSpec[] = [
  {
    key: 'rg', id: 'RG', formula: '(1 - anchor) * 0.55 + penalties * 0.45', source: 'computeRG',
    getConditions: (v, input) => [
      { reason: ILS_REASON_CODES.HIGH_RELEVANCE_GAP, condition: 'score >= 0.6', fired: v.score >= 0.6 },
      { reason: ILS_REASON_CODES.ROLE_CONTEXT_FLATTENED, condition: 'categoryOnlyTargetingPenalty > 0.6', fired: input.rg.categoryOnlyTargetingPenalty > 0.6 },
      { reason: ILS_REASON_CODES.OPENING_SPECIFICITY_WEAK, condition: 'genericOpenerPenalty > 0.6', fired: input.rg.genericOpenerPenalty > 0.6 },
    ],
  },
  {
    key: 'co', id: 'CO', formula: '(1 - framing) * 0.6 + penalties * 0.4', source: 'computeCO',
    getConditions: (v, input) => [
      { reason: ILS_REASON_CODES.CONTEXT_MISSING, condition: 'score >= 0.6', fired: v.score >= 0.6 },
      { reason: ILS_REASON_CODES.TEMPORAL_CONTEXT_DISPLACED, condition: 'contextDisplacementPenalty > 0.7', fired: input.co.contextDisplacementPenalty > 0.7 },
    ],
  },
  {
    key: 'aa', id: 'AA', formula: '(1 - clarity) * 0.5 + penalties * 0.5', source: 'computeAA',
    getConditions: (v) => [
      { reason: ILS_REASON_CODES.AMBIGUOUS_ASK, condition: 'score >= 0.6', fired: v.score >= 0.6 },
    ],
  },
  {
    key: 'vtf', id: 'VTF', formula: '(1 - translation) * 0.52 + penalties * 0.48', source: 'computeVTF',
    getConditions: (v, input) => [
      { reason: ILS_REASON_CODES.VALUE_NOT_TRANSLATED, condition: 'score >= 0.6', fired: v.score >= 0.6 },
      { reason: ILS_REASON_CODES.BORROWED_METRIC_NOT_TRANSLATED, condition: 'borrowedMetricPenalty > 0.6', fired: input.vtf.borrowedMetricPenalty > 0.6 },
      { reason: ILS_REASON_CODES.STRUCTURAL_GHOST, condition: 'structuralGhostPenalty > 0.6', fired: input.vtf.structuralGhostPenalty > 0.6 },
    ],
  },
  {
    key: 'to', id: 'TO', formula: '(1 - timing) * 0.55 + penalties * 0.45', source: 'computeTO',
    getConditions: (v, input) => [
      { reason: ILS_REASON_CODES.NO_TIMING_SIGNAL, condition: 'score >= 0.6', fired: v.score >= 0.6 },
      { reason: ILS_REASON_CODES.TEMPORAL_CONTEXT_DISPLACED, condition: 'temporalDisplacementPenalty > 0.6', fired: input.to.temporalDisplacementPenalty > 0.6 },
    ],
  },
  {
    key: 'sd', id: 'SD', formula: 'sender - readerOffset + 0.5', source: 'computeSD',
    getConditions: (v) => [
      { reason: ILS_REASON_CODES.SELF_FOCUS_DOMINANT, condition: 'score >= 0.6', fired: v.score >= 0.6 },
    ],
  },
  {
    key: 'gc', id: 'GC', formula: 'abstractions * 0.6 + penalties * 0.4', source: 'computeGC',
    getConditions: (v, input) => [
      { reason: ILS_REASON_CODES.GENERIC_LANGUAGE, condition: 'score >= 0.6', fired: v.score >= 0.6 },
      { reason: ILS_REASON_CODES.CATEGORY_SPECIFICITY_FRAUD, condition: 'roleAbstractionDensity > 0.7 && industryAbstractionDensity > 0.7', fired: input.gc.roleAbstractionDensity > 0.7 && input.gc.industryAbstractionDensity > 0.7 },
    ],
  },
  {
    key: 'cr', id: 'CR', formula: 'reset', source: 'computeCR',
    getConditions: (v) => [
      { reason: ILS_REASON_CODES.CONTEXT_RESET, condition: 'score >= 0.6', fired: v.score >= 0.6 },
    ],
  },
  {
    key: 'ib', id: 'IB', formula: 'base * 0.55 + supporting * 0.15 + escalators * 0.3', source: 'computeIB',
    getConditions: (v, input) => [
      { reason: ILS_REASON_CODES.INTERPRETIVE_BURDEN_ELEVATED, condition: 'score >= 0.6', fired: v.score >= 0.6 },
      { reason: ILS_REASON_CODES.INTERPRETIVE_BURDEN_SEVERE, condition: 'score >= 0.85', fired: v.score >= 0.85 },
      { reason: ILS_REASON_CODES.CATEGORY_SPECIFICITY_FRAUD, condition: 'categorySpecificityFraudIntensity > 0.6', fired: (input.ib?.categorySpecificityFraudIntensity ?? 0) > 0.6 },
    ],
  },
];

export function buildILSTracePacket(
  input: ILSInputContract,
  variables: ILSAlgorithmOutput,
  doctrinePacket: DoctrinePacket,
  ctsBridge: CTSBridge,
): ILSTracePacket {
  const variableTraces: Record<string, ReturnType<typeof buildVariableTrace>> = {};
  const variableConditions: Record<string, ReasonStepCondition[]> = {};

  for (const spec of VARIABLE_SPECS) {
    const v = variables[spec.key as keyof ILSAlgorithmOutput];
    const conditions = spec.getConditions(v, input);
    variableConditions[spec.key] = conditions;

    variableTraces[spec.key] = buildVariableTrace(
      spec.id,
      { score: v.score, intermediates: v.intermediates },
      v.evidenceState,
      v.thresholdReadout,
      v.truthState,
      [...v.reasons],
      conditions,
      spec.formula,
      spec.source,
    );
  }

  const doctrineTrace = buildDoctrineTrace(variables, doctrinePacket);
  const reasonTrace = buildReasonTrace(variables, doctrinePacket, variableConditions);
  const batonTrace = buildBatonTrace(doctrinePacket.baton, ctsBridge);

  return { doctrineTrace, variableTraces, reasonTrace, batonTrace };
}
