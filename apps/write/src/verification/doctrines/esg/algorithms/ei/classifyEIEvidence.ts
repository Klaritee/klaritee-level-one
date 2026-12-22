import type { EsgEvidenceState } from '../../contracts/outputs';

export function classifyEIEvidence(score: number): EsgEvidenceState {
  if (score >= 0.70) return 'MISALIGNED';
  if (score >= 0.50) return 'FRAGMENTED';
  return 'PRESENT';
}
