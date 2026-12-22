import type { CtsEvidenceState } from '../../contracts/outputs';

export function classifyCREvidence(score: number): CtsEvidenceState {
  if (score >= 0.75) return 'MISALIGNED';
  if (score >= 0.55) return 'FRAGMENTED';
  return 'PRESENT';
}
