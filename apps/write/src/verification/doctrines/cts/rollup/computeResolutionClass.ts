import type { CtsResolutionClass, CtsTruthState } from '../contracts/outputs';

export function computeResolutionClass(
  doctrineTruthState: CtsTruthState,
  ctsFinal: number
): CtsResolutionClass {
  if (doctrineTruthState === 'BLOCKED') return 'BLOCKED';
  if (ctsFinal >= 0.81) return 'SEAMLESS';
  if (ctsFinal >= 0.61) return 'STABLE';
  if (ctsFinal >= 0.41) return 'DEGRADED';
  if (ctsFinal >= 0.21) return 'CONTESTED';
  return 'BROKEN';
}
