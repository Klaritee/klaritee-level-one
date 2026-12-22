import { weightedSum } from '../../math/weightedSum';
import type { UVInputs } from '../../contracts/inputs';
export function computeUV(inputs: UVInputs): number { return weightedSum([{ value: inputs.uncertaintyReduction, weight: 0.30 },{ value: inputs.decisionConfidenceGain, weight: 0.25 },{ value: inputs.ambiguityRemoval, weight: 0.25 },{ value: inputs.nextStepPredictabilityGain, weight: 0.20 }]); }
