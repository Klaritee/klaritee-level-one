import type { OgcEvidenceState, OgcTruthState } from '../../contracts/outputs';
export function resolvePSTruth(evidenceState: OgcEvidenceState, score: number): OgcTruthState { if (evidenceState === 'INSUFFICIENT_SCOPE' || evidenceState === 'CONFLICTING') return 'BLOCKED'; if (score >= 0.60 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }
