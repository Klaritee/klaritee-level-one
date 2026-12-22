import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { SPInputs } from '../../contracts/inputs';

export function computeSP(inputs: SPInputs): number {
  const progressionPresence = weightedSum([
    { value: inputs.stateAdvancePresence, weight: 0.25 },
    { value: inputs.progressionMarkerPresence, weight: 0.25 },
    { value: inputs.decisionMovementPresence, weight: 0.25 },
    { value: inputs.momentumContinuationPresence, weight: 0.25 },
  ]);

  const progressionPenalty = weightedSum([
    { value: inputs.progressionStallPenalty, weight: 0.55 },
    { value: inputs.circularRestatementPenalty, weight: 0.45 },
  ]);

  return clamp01(progressionPresence * 0.70 + (1 - progressionPenalty) * 0.30);
}
