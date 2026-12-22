import { clamp01 } from '../../math/clamp01';
import { weightedSum } from '../../math/weightedSum';
import type { CCPInputs } from '../../contracts/inputs';

export function computeCCP(inputs: CCPInputs): number {
  return clamp01(
    weightedSum([
      { value: inputs.ccDeficit, weight: 0.18 },
      { value: inputs.rmDeficit, weight: 0.18 },
      { value: inputs.dtcDeficit, weight: 0.22 },
      { value: inputs.tcDeficit, weight: 0.14 },
      { value: inputs.resetPersistence, weight: 0.14 },
      { value: inputs.downstreamInstability, weight: 0.14 },
    ])
  );
}
