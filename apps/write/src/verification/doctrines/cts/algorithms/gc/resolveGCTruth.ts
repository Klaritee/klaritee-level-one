import type { CtsEvidenceState, CtsTruthState } from '../../contracts/outputs';

export function resolveGCTruth(evidenceState: CtsEvidenceState, score: number): CtsTruthState {
  if (evidenceState === 'INSUFFICIENT_SCOPE') return 'BLOCKED';
  if (score <= 0.30 && evidenceState === 'PRESENT') return 'TRUE';
  return 'FALSE';
}
