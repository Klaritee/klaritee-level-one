import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { NSTInputs } from '../../contracts/inputs';

export function computeNST(inputs: NSTInputs): number {
  const authenticityPresence = weightedSum([
    { value: inputs.uniquenessOfAffectLanguage, weight: 0.25 },
    { value: inputs.phraseOriginality, weight: 0.25 },
    { value: inputs.nonTemplatedExpressionPresence, weight: 0.25 },
    { value: inputs.groundedTonePresence, weight: 0.25 },
  ]);
  const authenticityPenalty = weightedSum([
    { value: inputs.templatedPhrasePenalty, weight: 0.55 },
    { value: inputs.syntheticWarmthPenalty, weight: 0.45 },
  ]);
  return clamp01(authenticityPresence * 0.75 + (1 - authenticityPenalty) * 0.25);
}
