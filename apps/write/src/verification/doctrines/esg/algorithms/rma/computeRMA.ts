import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { RMAInputs } from '../../contracts/inputs';

export function computeRMA(inputs: RMAInputs): number {
  const reflectionPresence = weightedSum([
    { value: inputs.readerConcernReflectionPresence, weight: 0.30 },
    { value: inputs.likelyStateMirroringPresence, weight: 0.30 },
    { value: inputs.pressureRecognitionPresence, weight: 0.20 },
    { value: inputs.internalConditionRecognitionPresence, weight: 0.20 },
  ]);
  const reflectionPenalty = weightedSum([
    { value: inputs.readerMissPenalty, weight: 0.55 },
    { value: inputs.wrongStateProjectionPenalty, weight: 0.45 },
  ]);
  return clamp01(reflectionPresence * 0.75 + (1 - reflectionPenalty) * 0.25);
}
