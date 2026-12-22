import type { RpiEvidenceState } from '../../contracts/outputs';
export function classifySFEvidence(score: number): RpiEvidenceState { if (score >= 0.70) return 'MISALIGNED'; if (score >= 0.45) return 'FRAGMENTED'; return 'PRESENT'; }
