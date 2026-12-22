import type { FvrEvidenceState } from '../../contracts/outputs';
export function classifyCFEvidence(score: number): FvrEvidenceState { if (score >= 0.80) return 'MISALIGNED'; if (score >= 0.60) return 'FRAGMENTED'; return 'PRESENT'; }
