import { clamp01 } from '../../math/clamp01';
import { weightedSum } from '../../math/weightedSum';
import type { PCPInputs } from '../../contracts/inputs';
export function computePCP(inputs: PCPInputs): number { return clamp01(weightedSum([{ value: inputs.roleDeficit, weight: 0.25 },{ value: inputs.contextDeficit, weight: 0.22 },{ value: inputs.powerDeficit, weight: 0.18 },{ value: inputs.toneDeficit, weight: 0.18 },{ value: inputs.suppressionDeficit, weight: 0.17 }])); }
