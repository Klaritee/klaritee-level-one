import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { GCInputs } from '../../contracts/inputs';

export function computeGC(inputs: GCInputs): number {
  return clamp01(
    weightedSum([
      { value: inputs.genericFollowupPhraseDensity, weight: 0.25 },
      { value: inputs.reusableContinuityLanguageDensity, weight: 0.20 },
      { value: inputs.roleBandContinuityDensity, weight: 0.15 },
      { value: inputs.contextlessReentryPenalty, weight: 0.20 },
      { value: inputs.placeholderContinuityPenalty, weight: 0.20 },
    ])
  );
}
