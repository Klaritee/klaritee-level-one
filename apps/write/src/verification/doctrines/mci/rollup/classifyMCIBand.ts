import { MCI_BANDS } from '../core/bands';
export function classifyMCIBand(score: number) { const match = MCI_BANDS.find(b => score >= b.min && score <= b.max); if (!match) throw new Error(`MCI band classification failed for ${score}`); return match; }
