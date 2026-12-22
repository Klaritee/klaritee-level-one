import type { CtsEvidenceState, CtsTruthState } from '../../contracts/outputs';

export function resolveDTCTruth(evidenceState: CtsEvidenceState, score: number): CtsTruthState {
  if (evidenceState === 'INSUFFICIENT_SCOPE' || evidenceState === 'CONFLICTING') return 'BLOCKED';
  if (score >= 0.60 && evidenceState === 'PRESENT') return 'TRUE';
  return 'FALSE';
}
