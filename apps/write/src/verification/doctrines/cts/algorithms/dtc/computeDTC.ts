import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { DTCInputs } from '../../contracts/inputs';

export function computeDTC(inputs: DTCInputs): number {
  const decisionCarryover = weightedSum([
    { value: inputs.priorDecisionReferencePresence, weight: 0.25 },
    { value: inputs.unresolvedDecisionCarryoverPresence, weight: 0.25 },
    { value: inputs.actionStateContinuityPresence, weight: 0.25 },
    { value: inputs.nextStepContinuationPresence, weight: 0.25 },
  ]);

  const decisionPenalty = weightedSum([
    { value: inputs.decisionDropPenalty, weight: 0.55 },
    { value: inputs.threadRestartPenalty, weight: 0.45 },
  ]);

  return clamp01(decisionCarryover * 0.70 + (1 - decisionPenalty) * 0.30);
}
