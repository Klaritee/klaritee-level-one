import { RATH_BANDS } from '../core/bands';
export function classifyRATHBand(score: number) { const s = Math.max(0, Math.min(1, score)); const match = RATH_BANDS.find(b => s >= b.min && s <= b.max); if (!match) throw new Error(`RATH band classification failed for ${s}`); return match; }
