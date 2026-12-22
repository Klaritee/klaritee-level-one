import { weightedSum } from '../../math/weightedSum';
import type { EFInputs } from '../../contracts/inputs';
export function computeEF(inputs: EFInputs): number { return weightedSum([{ value: inputs.stepsRequired, weight: 0.30 },{ value: inputs.operationalCoordinationBurden, weight: 0.25 },{ value: inputs.setupBurden, weight: 0.20 },{ value: inputs.followThroughBurden, weight: 0.25 }]); }
