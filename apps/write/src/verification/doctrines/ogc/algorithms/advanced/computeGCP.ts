import { clamp01 } from '../../math/clamp01';
import { weightedSum } from '../../math/weightedSum';
import type { GCPInputs } from '../../contracts/inputs';
export function computeGCP(inputs: GCPInputs): number {
  return clamp01(weightedSum([{ value: inputs.outcomeDeficit, weight: 0.25 },{ value: inputs.timingDeficit, weight: 0.18 },{ value: inputs.executionDeficit, weight: 0.20 },{ value: inputs.consequenceDeficit, weight: 0.17 },{ value: inputs.pathDeficit, weight: 0.20 }]));
}
