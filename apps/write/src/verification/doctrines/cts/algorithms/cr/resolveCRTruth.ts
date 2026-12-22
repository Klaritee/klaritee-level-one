import type { CtsEvidenceState, CtsTruthState } from '../../contracts/outputs';

export function resolveCRTruth(evidenceState: CtsEvidenceState, score: number): CtsTruthState {
  if (evidenceState === 'INSUFFICIENT_SCOPE') return 'BLOCKED';
  if (score <= 0.25 && evidenceState === 'PRESENT') return 'TRUE';
  return 'FALSE';
}
