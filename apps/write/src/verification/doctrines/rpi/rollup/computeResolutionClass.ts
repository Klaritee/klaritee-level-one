import type { RpiResolutionClass, RpiTruthState } from '../contracts/outputs';
export function computeResolutionClass(doctrineTruthState: RpiTruthState, rpiFinal: number): RpiResolutionClass {
  if (doctrineTruthState === 'BLOCKED') return 'BLOCKED';
  if (rpiFinal >= 0.81) return 'PRECISE';
  if (rpiFinal >= 0.61) return 'STRONG';
  if (rpiFinal >= 0.41) return 'ACCEPTABLE';
  if (rpiFinal >= 0.21) return 'WEAK';
  return 'MISPOSITIONED';
}
