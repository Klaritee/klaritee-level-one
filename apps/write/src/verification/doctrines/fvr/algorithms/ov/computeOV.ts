import { weightedSum } from '../../math/weightedSum';
import type { OVInputs } from '../../contracts/inputs';
export function computeOV(inputs: OVInputs): number { return weightedSum([{ value: inputs.outcomeClarity, weight: 0.30 },{ value: inputs.resolutionValue, weight: 0.25 },{ value: inputs.progressionValue, weight: 0.25 },{ value: inputs.actionBenefitPresence, weight: 0.20 }]); }
