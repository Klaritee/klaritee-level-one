import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { EMInputs } from '../../contracts/inputs';

export function computeEM(inputs: EMInputs): number {
  return clamp01(
    weightedSum([
      { value: inputs.toneContextMismatch, weight: 0.30 },
      { value: inputs.stakesMismatch, weight: 0.30 },
      { value: inputs.emotionalTemperatureMismatch, weight: 0.20 },
      { value: inputs.affectiveDisplacementPenalty, weight: 0.20 },
    ])
  );
}
