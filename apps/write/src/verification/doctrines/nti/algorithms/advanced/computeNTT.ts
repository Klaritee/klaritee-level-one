import { clamp01 } from '../../math/clamp01';
import type { NTTInputs } from '../../contracts/inputs';
export function computeNTT(inputs: NTTInputs) { return { presence: clamp01(inputs.TP), relevance: clamp01(inputs.TR), momentum: clamp01(inputs.TM), direction: clamp01(inputs.TD), structure: clamp01(inputs.RS) }; }
