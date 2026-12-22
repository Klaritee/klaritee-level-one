import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { AMInputs } from '../../contracts/inputs';
export function computeAM(inputs: AMInputs): number {
  const motionPresence = weightedSum([{ value: inputs.motionCarryoverPresence, weight: 0.35 },{ value: inputs.contextLinkedMovementPresence, weight: 0.30 },{ value: inputs.activeMomentumPresence, weight: 0.35 }]);
  return clamp01(motionPresence * 0.75 + (1 - inputs.inertResetPenalty) * 0.25);
}
