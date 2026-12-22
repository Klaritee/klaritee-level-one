import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { PRInputs } from '../../contracts/inputs';
export function computePR(inputs: PRInputs): number {
  const presence = weightedSum([{ value: inputs.authorityAcknowledgment, weight: 0.30 },{ value: inputs.constraintAcknowledgment, weight: 0.25 },{ value: inputs.responsibilityRecognition, weight: 0.20 },{ value: inputs.decisionRespectPresence, weight: 0.25 }]);
  const penalty = weightedSum([{ value: inputs.authorityMismatchPenalty, weight: 0.60 },{ value: inputs.senderOverpositionPenalty, weight: 0.40 }]);
  return clamp01(presence * 0.75 + (1 - penalty) * 0.25);
}
