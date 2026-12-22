import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { FLInputs } from '../../contracts/inputs';
export function computeFL(inputs: FLInputs): number { return clamp01(weightedSum([{ value: inputs.genericAudienceFraming, weight: 0.30 },{ value: inputs.situationalOversimplification, weight: 0.25 },{ value: inputs.categoryFlatteningDensity, weight: 0.20 },{ value: inputs.roleReductionPenalty, weight: 0.25 }])); }
