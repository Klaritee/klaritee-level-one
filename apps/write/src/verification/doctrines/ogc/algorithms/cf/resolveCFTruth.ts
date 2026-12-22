import type { OgcEvidenceState, OgcTruthState } from '../../contracts/outputs';
export function resolveCFTruth(evidenceState: OgcEvidenceState, score: number): OgcTruthState { if (evidenceState === 'INSUFFICIENT_SCOPE' || evidenceState === 'CONFLICTING') return 'BLOCKED'; if (score >= 0.50 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }
