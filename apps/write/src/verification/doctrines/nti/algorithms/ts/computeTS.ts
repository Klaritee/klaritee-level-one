import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { TSInputs } from '../../contracts/inputs';
export function computeTS(inputs: TSInputs): number { return clamp01(weightedSum([{ value: inputs.avoidedStakesDensity, weight: 0.30 },{ value: inputs.politenessNeutralizationDensity, weight: 0.25 },{ value: inputs.tensionDeflectionPenalty, weight: 0.20 },{ value: inputs.lowConsequenceSuppressionPenalty, weight: 0.25 }])); }
