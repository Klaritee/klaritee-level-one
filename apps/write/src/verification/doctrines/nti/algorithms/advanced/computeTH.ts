import { clamp01 } from '../../math/clamp01';
import type { THInputs } from '../../contracts/inputs';
export function computeTH(inputs: THInputs): number { return clamp01(inputs.weakOpening * inputs.persistenceFactor); }
