import type { OgcResolutionClass, OgcTruthState } from '../contracts/outputs';
export function computeResolutionClass(doctrineTruthState: OgcTruthState, ogcFinal: number): OgcResolutionClass {
  if (doctrineTruthState === 'BLOCKED') return 'BLOCKED';
  if (ogcFinal >= 0.81) return 'GRAVITATIONAL';
  if (ogcFinal >= 0.61) return 'STRONG';
  if (ogcFinal >= 0.41) return 'MODERATE';
  if (ogcFinal >= 0.21) return 'WEAK';
  return 'INERT';
}
