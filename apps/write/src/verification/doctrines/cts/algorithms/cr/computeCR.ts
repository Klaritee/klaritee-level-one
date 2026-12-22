import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { CRInputs } from '../../contracts/inputs';

export function computeCR(inputs: CRInputs): number {
  return clamp01(
    weightedSum([
      { value: inputs.openerResetSignal, weight: 0.25 },
      { value: inputs.restartWithoutCarryoverSignal, weight: 0.30 },
      { value: inputs.genericReentryPattern, weight: 0.15 },
      { value: inputs.ignoredKnownStatePenalty, weight: 0.30 },
    ])
  );
}
