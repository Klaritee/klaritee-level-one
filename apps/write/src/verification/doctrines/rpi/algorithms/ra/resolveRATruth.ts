import type { RpiEvidenceState, RpiTruthState } from '../../contracts/outputs';
export function resolveRATruth(evidenceState: RpiEvidenceState, score: number): RpiTruthState { if (evidenceState === 'INSUFFICIENT_SCOPE' || evidenceState === 'CONFLICTING') return 'BLOCKED'; if (score >= 0.65 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }
