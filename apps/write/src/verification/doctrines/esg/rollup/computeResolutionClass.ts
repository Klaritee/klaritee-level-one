import type { EsgResolutionClass, EsgTruthState } from '../contracts/outputs';

export function computeResolutionClass(
  doctrineTruthState: EsgTruthState,
  esgFinal: number
): EsgResolutionClass {
  if (doctrineTruthState === 'BLOCKED') return 'BLOCKED';
  if (esgFinal >= 0.81) return 'PRECISE';
  if (esgFinal >= 0.61) return 'GROUNDED';
  if (esgFinal >= 0.41) return 'PARTIAL';
  if (esgFinal >= 0.21) return 'WEAK';
  return 'GENERIC';
}
