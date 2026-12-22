import { clamp01 } from '../../math/clamp01';
import type { GHInputs } from '../../contracts/inputs';
export function computeGH(inputs: GHInputs): number { return clamp01(inputs.weakOpeningMomentum * inputs.persistenceFactor); }
