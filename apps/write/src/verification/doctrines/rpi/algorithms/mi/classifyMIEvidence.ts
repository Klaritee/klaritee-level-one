import type { RpiEvidenceState } from '../../contracts/outputs';
export function classifyMIEvidence(score: number): RpiEvidenceState { if (score >= 0.70) return 'MISALIGNED'; if (score >= 0.40) return 'FRAGMENTED'; return 'PRESENT'; }
