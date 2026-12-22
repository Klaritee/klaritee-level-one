import type { EsgEvidenceState } from '../../contracts/outputs';

export function classifyNSTEvidence(score: number): EsgEvidenceState {
  if (score <= 0.20) return 'ABSENT_EXPECTED';
  if (score <= 0.40) return 'MISALIGNED';
  if (score <= 0.55) return 'FRAGMENTED';
  return 'PRESENT';
}
