import { clamp01 } from '../../math/clamp01';
export function computeMTP(input: { mteBase: number; replayStability: number; escrowIntegrity: number; }) { return clamp01((input.mteBase * 0.70) + (input.replayStability * 0.15) + (input.escrowIntegrity * 0.15)); }
