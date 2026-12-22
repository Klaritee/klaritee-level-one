import type { FvrDoctrineOutput } from '../contracts/outputs';
export function doctrineExplanation(output: FvrDoctrineOutput): string {
  return [`FVR score: ${output.fvr.toFixed(2)} (${output.band}).`, `Doctrine truth state: ${output.doctrineTruthState}.`, `Communication efficiency is governed by friction versus value across time, cognition, execution, relational risk, and decision cost against informational, relevance, outcome, and uncertainty-reduction value.`, `Primary doctrine reasons: ${output.doctrineReasonCodes.join(', ') || 'none'}.`].join(' ');
}
