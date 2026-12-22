import { weightedSum } from '../../math/weightedSum';
import type { DFInputs } from '../../contracts/inputs';
export function computeDF(inputs: DFInputs): number { return weightedSum([{ value: inputs.decisionScopeBurden, weight: 0.30 },{ value: inputs.choiceComplexity, weight: 0.25 },{ value: inputs.unclearDecisionFrame, weight: 0.25 },{ value: inputs.commitmentAmbiguityPenalty, weight: 0.20 }]); }
