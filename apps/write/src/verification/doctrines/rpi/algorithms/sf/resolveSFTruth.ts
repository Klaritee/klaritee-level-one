import type { RpiEvidenceState, RpiTruthState } from '../../contracts/outputs';
export function resolveSFTruth(evidenceState: RpiEvidenceState, score: number): RpiTruthState { if (evidenceState === 'INSUFFICIENT_SCOPE') return 'BLOCKED'; if (score <= 0.20 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }
