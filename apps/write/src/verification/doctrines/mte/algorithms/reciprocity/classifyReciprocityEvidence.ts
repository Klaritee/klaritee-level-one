import type { MteEvidenceState } from '../../contracts/outputs';
export function classifyReciprocityEvidence(score: number): MteEvidenceState { if (score <= 0.20) return 'ABSENT_EXPECTED'; if (score <= 0.40) return 'MISALIGNED'; if (score <= 0.60) return 'FRAGMENTED'; return 'PRESENT'; }
