import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { TFInputs } from '../../contracts/inputs';
export function computeTF(inputs: TFInputs): number { return clamp01(weightedSum([{ value: inputs.introducedButDroppedTension, weight: 0.30 },{ value: inputs.scatteredPressureDensity, weight: 0.25 },{ value: inputs.brokenThreadPenalty, weight: 0.20 },{ value: inputs.unresolvedBranchPenalty, weight: 0.25 }])); }
