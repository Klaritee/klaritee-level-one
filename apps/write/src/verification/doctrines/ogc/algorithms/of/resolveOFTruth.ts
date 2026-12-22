import type { OgcEvidenceState, OgcTruthState } from '../../contracts/outputs';
export function resolveOFTruth(evidenceState: OgcEvidenceState, score: number): OgcTruthState { if (evidenceState === 'INSUFFICIENT_SCOPE') return 'BLOCKED'; if (score >= 0.60 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }
