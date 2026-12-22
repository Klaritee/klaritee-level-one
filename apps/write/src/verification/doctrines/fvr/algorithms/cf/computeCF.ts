import { weightedSum } from '../../math/weightedSum';
import type { CFInputs } from '../../contracts/inputs';
export function computeCF(inputs: CFInputs): number { return weightedSum([{ value: inputs.conceptualDensity, weight: 0.30 },{ value: inputs.ambiguityLoad, weight: 0.25 },{ value: inputs.interpretationBurden, weight: 0.25 },{ value: inputs.multiConceptCompressionBurden, weight: 0.20 }]); }
