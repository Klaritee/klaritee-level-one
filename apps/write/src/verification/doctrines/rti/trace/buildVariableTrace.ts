import type { VariableTrace, ThresholdCrossing, ReasonStepCondition } from '../contracts/traceContracts';

export function buildRTIVariableTrace(
  variableId: string,
  score: number,
  intermediates: Record<string, number>,
  evidenceState: string,
  thresholdReadout: ThresholdCrossing[],
  truthState: string,
  reasonCodes: string[],
  evaluatedConditions: ReasonStepCondition[],
  formula: string,
  source: string,
  polarity: 'positive' | 'risk',
): VariableTrace {
  return {
    variableId,
    computeStep: {
      inputs: {},
      intermediates,
      formula,
      score,
      source,
    },
    evidenceStep: {
      score,
      result: evidenceState,
      thresholdsCrossed: thresholdReadout.filter(t => t.key.startsWith('evidence.')),
      polarity,
      source: `classify${variableId}Evidence`,
    },
    truthStep: {
      score,
      result: truthState,
      thresholdsCrossed: thresholdReadout.filter(t => t.key.startsWith('truth.')),
      polarity,
      source: `resolve${variableId}Truth`,
    },
    reasonStep: {
      evaluatedConditions,
      emittedReasons: reasonCodes,
      source,
    },
  };
}
