import type { EsgEvidenceState, EsgTruthState } from '../../contracts/outputs';

export function resolveGETruth(evidenceState: EsgEvidenceState, score: number): EsgTruthState {
  if (evidenceState === 'INSUFFICIENT_SCOPE') return 'BLOCKED';
  if (score <= 0.25 && evidenceState === 'PRESENT') return 'TRUE';
  return 'FALSE';
}
