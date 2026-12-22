import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { DEInputs } from '../../contracts/inputs';
export function computeDE(inputs: DEInputs): number {
  const easePresence = weightedSum([{ value: inputs.nextStepClarityPresence, weight: 0.30 },{ value: inputs.actionInstructionSpecificity, weight: 0.25 },{ value: inputs.executionUsability, weight: 0.25 },{ value: inputs.decisionCompressionPresence, weight: 0.20 }]);
  const easePenalty = weightedSum([{ value: inputs.unclearActionPenalty, weight: 0.50 },{ value: inputs.cognitiveEffortPenalty, weight: 0.50 }]);
  return clamp01(easePresence * 0.75 + (1 - easePenalty) * 0.25);
}
