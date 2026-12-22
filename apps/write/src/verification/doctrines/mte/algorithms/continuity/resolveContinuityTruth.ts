import type { MteEvidenceState, MteTruthState } from '../../contracts/outputs';
export function resolveContinuityTruth(evidenceState: MteEvidenceState, score: number): MteTruthState { if (evidenceState === 'CONFLICTING' || evidenceState === 'BLOCKED') return 'BLOCKED'; if (score >= 0.60 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }
