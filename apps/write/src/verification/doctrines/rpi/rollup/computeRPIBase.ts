import { RPI_CORE_WEIGHTS } from '../core/constants';
export function computeRPIBase(scores: { RA: number; CA: number; PR: number; NP: number; TS: number; }): number {
  return scores.RA * RPI_CORE_WEIGHTS.RA + scores.CA * RPI_CORE_WEIGHTS.CA + scores.PR * RPI_CORE_WEIGHTS.PR + scores.NP * RPI_CORE_WEIGHTS.NP + scores.TS * RPI_CORE_WEIGHTS.TS;
}
