import type { NtiResolutionClass, NtiTruthState } from '../contracts/outputs';
export function computeResolutionClass(doctrineTruthState: NtiTruthState, ntiFinal: number): NtiResolutionClass {
  if (doctrineTruthState === 'BLOCKED') return 'BLOCKED';
  if (ntiFinal >= 0.81) return 'HIGH_INTEGRITY';
  if (ntiFinal >= 0.61) return 'STRONG';
  if (ntiFinal >= 0.41) return 'PARTIAL';
  if (ntiFinal >= 0.21) return 'WEAK';
  return 'FLAT';
}
