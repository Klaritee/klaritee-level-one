import { clamp01 } from '../../math/clamp01';
export function computeMH(input: { weakestOpeningComponent: number; persistenceFactor: number }) { return clamp01((1 - input.weakestOpeningComponent) * input.persistenceFactor); }
