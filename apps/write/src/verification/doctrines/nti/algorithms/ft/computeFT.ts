import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { FTInputs } from '../../contracts/inputs';
export function computeFT(inputs: FTInputs): number { return clamp01(weightedSum([{ value: inputs.artificialUrgencyDensity, weight: 0.30 },{ value: inputs.manufacturedStakesDensity, weight: 0.25 },{ value: inputs.falseScarcityPenalty, weight: 0.20 },{ value: inputs.forcedPressurePenalty, weight: 0.25 }])); }
