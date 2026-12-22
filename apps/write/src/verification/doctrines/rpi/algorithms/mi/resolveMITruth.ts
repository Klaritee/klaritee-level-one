import type { RpiEvidenceState, RpiTruthState } from '../../contracts/outputs';
export function resolveMITruth(evidenceState: RpiEvidenceState, score: number): RpiTruthState { if (evidenceState === 'INSUFFICIENT_SCOPE') return 'BLOCKED'; if (score <= 0.15 && evidenceState === 'PRESENT') return 'TRUE'; return 'FALSE'; }
