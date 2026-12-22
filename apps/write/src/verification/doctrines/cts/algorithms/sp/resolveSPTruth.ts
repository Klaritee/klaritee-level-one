import type { CtsEvidenceState, CtsTruthState } from '../../contracts/outputs';

export function resolveSPTruth(evidenceState: CtsEvidenceState, score: number): CtsTruthState {
  if (evidenceState === 'INSUFFICIENT_SCOPE' || evidenceState === 'CONFLICTING') return 'BLOCKED';
  if (score >= 0.60 && evidenceState === 'PRESENT') return 'TRUE';
  return 'FALSE';
}
