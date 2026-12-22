import { clamp01 } from '../../math/clamp01';
export function computeEfficiencyPressure(input: { friction: number; value: number; }): number { return clamp01(input.friction - input.value + 0.5); }
