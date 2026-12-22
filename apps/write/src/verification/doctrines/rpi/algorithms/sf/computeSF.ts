import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { SFInputs } from '../../contracts/inputs';
export function computeSF(inputs: SFInputs): number { return clamp01(weightedSum([{ value: inputs.senderCenteringDensity, weight: 0.30 },{ value: inputs.selfPromotionalWeight, weight: 0.25 },{ value: inputs.senderNarrativeDominance, weight: 0.25 },{ value: inputs.readerMarginalizationPenalty, weight: 0.20 }])); }
