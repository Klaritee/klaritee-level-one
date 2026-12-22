import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { TCInputs } from '../../contracts/inputs';

export function computeTC(inputs: TCInputs): number {
  const temporalPresence = weightedSum([
    { value: inputs.temporalMarkerPresence, weight: 0.25 },
    { value: inputs.sequencePlacementPresence, weight: 0.25 },
    { value: inputs.whyNowContinuityPresence, weight: 0.25 },
    { value: inputs.intervalCoherencePresence, weight: 0.25 },
  ]);

  const temporalPenalty = weightedSum([
    { value: inputs.temporalGapPenalty, weight: 0.50 },
    { value: inputs.displacedTimingPenalty, weight: 0.50 },
  ]);

  return clamp01(temporalPresence * 0.70 + (1 - temporalPenalty) * 0.30);
}
