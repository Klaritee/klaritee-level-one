import { clamp01 } from '../../math/clamp01';
import type { PHInputs } from '../../contracts/inputs';
export function computePH(inputs: PHInputs): number { return clamp01(inputs.earlyMispositioning * inputs.persistenceFactor); }
