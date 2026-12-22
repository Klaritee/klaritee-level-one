import type { OgcEvidenceState, OgcTruthState } from '../../contracts/outputs';
export function resolveTRTruth(evidenceState: OgcEvidenceState, score: number): OgcTruthState { if (evidenceState === 'INSUFFICIENT_SCOPE' || evidenceState === 'CONFLICTING') return 'BLOCKED'; if (score >= 0.55 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }
