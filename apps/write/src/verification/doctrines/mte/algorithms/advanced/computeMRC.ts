import { clamp01 } from '../../math/clamp01';
export function computeMRC(input: { mteEarly: number; mteLate: number }) { const d = 1 - input.mteEarly; if (d <= 0) return 0; return clamp01((input.mteLate - input.mteEarly) / d); }
