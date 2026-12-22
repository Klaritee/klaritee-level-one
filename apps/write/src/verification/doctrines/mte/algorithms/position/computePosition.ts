import { clamp01 } from '../../math/clamp01';
export function computePosition(rpi: number): number { return clamp01(rpi); }
