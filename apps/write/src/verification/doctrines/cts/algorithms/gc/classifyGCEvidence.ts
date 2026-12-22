import type { CtsEvidenceState } from '../../contracts/outputs';

export function classifyGCEvidence(score: number): CtsEvidenceState {
  if (score >= 0.70) return 'MISALIGNED';
  if (score >= 0.50) return 'FRAGMENTED';
  return 'PRESENT';
}
