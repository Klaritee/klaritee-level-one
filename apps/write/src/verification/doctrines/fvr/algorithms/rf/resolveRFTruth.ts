import type { FvrEvidenceState, FvrTruthState } from '../../contracts/outputs';
export function resolveRFTruth(evidenceState: FvrEvidenceState, score: number): FvrTruthState { if (evidenceState === 'INSUFFICIENT_SCOPE') return 'BLOCKED'; if (score <= 0.35 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }
