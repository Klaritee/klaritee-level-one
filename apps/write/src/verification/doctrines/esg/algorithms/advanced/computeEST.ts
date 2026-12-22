import { clamp01 } from '../../math/clamp01';
import type { ESTInputs } from '../../contracts/inputs';

export function computeEST(inputs: ESTInputs) {
  return {
    precision: clamp01(inputs.EP),
    situational: clamp01(inputs.SF),
    reader: clamp01(inputs.RMA),
    authenticity: clamp01(inputs.NST),
    contextual: clamp01(inputs.contextualEmbedding),
  };
}
