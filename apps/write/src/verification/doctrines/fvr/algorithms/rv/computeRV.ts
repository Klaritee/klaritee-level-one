import { weightedSum } from '../../math/weightedSum';
import type { RVInputs } from '../../contracts/inputs';
export function computeRV(inputs: RVInputs): number { return weightedSum([{ value: inputs.readerNeedAlignment, weight: 0.30 },{ value: inputs.contextualFit, weight: 0.25 },{ value: inputs.situationalRelevance, weight: 0.25 },{ value: inputs.roleMatchedValuePresence, weight: 0.20 }]); }
