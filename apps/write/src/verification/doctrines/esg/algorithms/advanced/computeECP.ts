import { clamp01 } from '../../math/clamp01';
import { weightedSum } from '../../math/weightedSum';
import type { ECPInputs } from '../../contracts/inputs';

export function computeECP(inputs: ECPInputs): number {
  return clamp01(
    weightedSum([
      { value: inputs.precisionDeficit, weight: 0.22 },
      { value: inputs.situationalDeficit, weight: 0.20 },
      { value: inputs.readerDeficit, weight: 0.20 },
      { value: inputs.authenticityDeficit, weight: 0.18 },
      { value: inputs.contextualDeficit, weight: 0.20 },
    ])
  );
}
