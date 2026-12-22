import { weightedSum } from '../../math/weightedSum';
import type { TFInputs } from '../../contracts/inputs';
export function computeTF(inputs: TFInputs): number { return weightedSum([{ value: inputs.readingTimeDemand, weight: 0.30 },{ value: inputs.schedulingDemand, weight: 0.25 },{ value: inputs.turnaroundDemand, weight: 0.25 },{ value: inputs.pacingBurden, weight: 0.20 }]); }
