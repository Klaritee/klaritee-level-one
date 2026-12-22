import type { FvrEvidenceState } from '../../contracts/outputs';
export function classifyRVEvidence(score: number): FvrEvidenceState { if (score <= 0.20) return 'ABSENT_EXPECTED'; if (score <= 0.40) return 'MISALIGNED'; if (score <= 0.55) return 'FRAGMENTED'; return 'PRESENT'; }
