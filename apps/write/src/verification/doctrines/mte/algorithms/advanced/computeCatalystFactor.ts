import { clamp01 } from '../../math/clamp01';
export function computeCatalystFactor(input: { replayStability: number; escrowIntegrity: number; mteBase: number; }) { return clamp01((input.replayStability * 0.40) + (input.escrowIntegrity * 0.40) + (input.mteBase * 0.20)); }
