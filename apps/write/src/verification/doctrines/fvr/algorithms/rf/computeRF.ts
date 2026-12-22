import { weightedSum } from '../../math/weightedSum';
import type { RFInputs } from '../../contracts/inputs';
export function computeRF(inputs: RFInputs): number { return weightedSum([{ value: inputs.socialExposureRisk, weight: 0.25 },{ value: inputs.reputationalRisk, weight: 0.25 },{ value: inputs.relationalOverreachRisk, weight: 0.25 },{ value: inputs.awkwardnessPenalty, weight: 0.25 }]); }
