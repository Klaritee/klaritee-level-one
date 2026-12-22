import type { NtiEvidenceState, NtiTruthState } from '../../contracts/outputs';
export function resolveTSTruth(evidenceState: NtiEvidenceState, score: number): NtiTruthState { if (evidenceState === 'INSUFFICIENT_SCOPE') return 'BLOCKED'; if (score <= 0.20 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }
