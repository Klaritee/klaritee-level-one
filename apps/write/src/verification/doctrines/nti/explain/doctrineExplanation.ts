import type { NtiDoctrineOutput } from '../contracts/outputs';
export function doctrineExplanation(output: NtiDoctrineOutput): string {
  return [`NTI final score: ${output.ntiFinal.toFixed(2)} (${output.band}).`, `Doctrine truth state: ${output.doctrineTruthState}.`, `Narrative tension is governed by tension presence, relevance, momentum, directionality, resolution, and penalties for false tension, fragmentation, and suppression.`, `Primary doctrine reasons: ${output.doctrineReasonCodes.join(', ') || 'none'}.`].join(' ');
}
