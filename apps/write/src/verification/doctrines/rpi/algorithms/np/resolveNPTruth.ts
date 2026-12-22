import type { RpiEvidenceState, RpiTruthState } from '../../contracts/outputs';
export function resolveNPTruth(evidenceState: RpiEvidenceState, score: number): RpiTruthState { if (evidenceState === 'INSUFFICIENT_SCOPE' || evidenceState === 'CONFLICTING') return 'BLOCKED'; if (score >= 0.60 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }
