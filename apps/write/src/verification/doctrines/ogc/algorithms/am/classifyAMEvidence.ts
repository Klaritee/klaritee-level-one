import type { OgcEvidenceState } from '../../contracts/outputs';
export function classifyAMEvidence(score: number): OgcEvidenceState { if (score <= 0.25) return 'MISALIGNED'; if (score <= 0.45) return 'FRAGMENTED'; return 'PRESENT'; }
