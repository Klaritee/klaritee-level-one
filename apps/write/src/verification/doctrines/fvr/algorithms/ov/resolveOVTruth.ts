import type { FvrEvidenceState, FvrTruthState } from '../../contracts/outputs';
export function resolveOVTruth(evidenceState: FvrEvidenceState, score: number): FvrTruthState { if (evidenceState === 'INSUFFICIENT_SCOPE' || evidenceState === 'CONFLICTING') return 'BLOCKED'; if (score >= 0.60 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }
