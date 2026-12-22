import { MFDX_BANDS } from '../core/bands';
export function classifyMFDXBand(score: number) { const match = MFDX_BANDS.find(b => score >= b.min && score <= b.max); if (!match) throw new Error(`MFDX band classification failed for ${score}`); return match; }
