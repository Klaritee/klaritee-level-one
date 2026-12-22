import type { NtiEvidenceState, NtiTruthState } from '../../contracts/outputs';
export function resolveRSTruth(evidenceState: NtiEvidenceState, score: number): NtiTruthState { if (evidenceState === 'INSUFFICIENT_SCOPE' || evidenceState === 'CONFLICTING') return 'BLOCKED'; if (score >= 0.50 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }
