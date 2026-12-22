import type { MteDoctrineOutput } from '../contracts/outputs';
export function doctrineExplanation(output: MteDoctrineOutput): string {
  return [`MTE final score: ${output.mteFinal.toFixed(2)} (${output.band}).`, `Doctrine truth state: ${output.doctrineTruthState}.`, `Meaning transfer is governed by clarity, reciprocity, continuity, emotion, action, position, tension, and efficiency, with replay and escrow integrity preserving deterministic survival across the chain.`, `Primary doctrine reasons: ${output.doctrineReasonCodes.join(', ') || 'none'}.`].join(' ');
}
