import type { EsgEvidenceState, EsgTruthState } from '../../contracts/outputs';

export function resolveEPTruth(evidenceState: EsgEvidenceState, score: number): EsgTruthState {
  if (evidenceState === 'INSUFFICIENT_SCOPE' || evidenceState === 'CONFLICTING') return 'BLOCKED';
  if (score >= 0.65 && evidenceState === 'PRESENT') return 'TRUE';
  return 'FALSE';
}
