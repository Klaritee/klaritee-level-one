import type { NtiEvidenceState } from '../../contracts/outputs';
export function classifyFTEvidence(score: number): NtiEvidenceState { if (score >= 0.70) return 'MISALIGNED'; if (score >= 0.45) return 'FRAGMENTED'; return 'PRESENT'; }
