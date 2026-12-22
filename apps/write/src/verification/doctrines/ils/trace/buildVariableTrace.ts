import type { VariableTrace, ThresholdCrossing, ReasonStepCondition } from '../contracts/traceContracts';

export function buildVariableTrace(
  variableId: string,
  computeResult: { score: number; intermediates: Record<string, number> },
  evidenceState: string,
  thresholdReadout: ThresholdCrossing[],
  truthState: string,
  reasonCodes: string[],
  evaluatedConditions: ReasonStepCondition[],
  formula: string,
  source: string,
): VariableTrace {
  const preNormalize = computeResult.intermediates.preNormalize ?? computeResult.score;
  const intermediates = { ...computeResult.intermediates };
  delete intermediates.preNormalize;

  return {
    variableId,
    computeStep: {
      inputs: {},
      intermediates,
      formula,
      preNormalize,
      postNormalize: computeResult.score,
      source,
    },
    evidenceStep: {
      score: computeResult.score,
      result: evidenceState,
      thresholdsCrossed: thresholdReadout.filter(t =>
        t.key.startsWith('evidence.'),
      ),
      source: `classify${variableId}Evidence`,
    },
    truthStep: {
      score: computeResult.score,
      result: truthState,
      thresholdsCrossed: thresholdReadout.filter(t =>
        t.key.startsWith('truth.'),
      ),
      source: `resolve${variableId}Truth`,
    },
    reasonStep: {
      evaluatedConditions,
      emittedReasons: reasonCodes,
      source,
    },
  };
}
