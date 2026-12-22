import type { EsgEvidenceState, EsgTruthState } from '../../contracts/outputs';

export function resolveNSTTruth(evidenceState: EsgEvidenceState, score: number): EsgTruthState {
  if (evidenceState === 'INSUFFICIENT_SCOPE' || evidenceState === 'CONFLICTING') return 'BLOCKED';
  if (score >= 0.60 && evidenceState === 'PRESENT') return 'TRUE';
  return 'FALSE';
}
