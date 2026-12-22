import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { EPInputs } from '../../contracts/inputs';

export function computeEP(inputs: EPInputs): number {
  const precisionPresence = weightedSum([
    { value: inputs.situationLinkedEmotionPresence, weight: 0.30 },
    { value: inputs.stateSpecificNounPresence, weight: 0.20 },
    { value: inputs.nonAbstractEmotionPresence, weight: 0.20 },
    { value: inputs.contextualEmbeddingPresence, weight: 0.30 },
  ]);
  const precisionPenalty = weightedSum([
    { value: inputs.vagueEmotionPenalty, weight: 0.50 },
    { value: inputs.abstractPositivityPenalty, weight: 0.50 },
  ]);
  return clamp01(precisionPresence * 0.75 + (1 - precisionPenalty) * 0.25);
}
