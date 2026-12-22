import type { EsgEvidenceState, EsgTruthState } from '../../contracts/outputs';

export function resolveEITruth(evidenceState: EsgEvidenceState, score: number): EsgTruthState {
  if (evidenceState === 'INSUFFICIENT_SCOPE') return 'BLOCKED';
  if (score <= 0.20 && evidenceState === 'PRESENT') return 'TRUE';
  return 'FALSE';
}
