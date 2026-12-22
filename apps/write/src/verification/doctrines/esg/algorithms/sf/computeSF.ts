import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { SFInputs } from '../../contracts/inputs';

export function computeSF(inputs: SFInputs): number {
  const fitPresence = weightedSum([
    { value: inputs.toneToMessageTypeAlignment, weight: 0.25 },
    { value: inputs.stakesAlignment, weight: 0.30 },
    { value: inputs.timingAlignment, weight: 0.20 },
    { value: inputs.emotionalAppropriateness, weight: 0.25 },
  ]);
  const mismatchPenalty = weightedSum([
    { value: inputs.excitementInNegativeContextPenalty, weight: 0.50 },
    { value: inputs.neutralityInHighStakesPenalty, weight: 0.50 },
  ]);
  return clamp01(fitPresence * 0.70 + (1 - mismatchPenalty) * 0.30);
}
