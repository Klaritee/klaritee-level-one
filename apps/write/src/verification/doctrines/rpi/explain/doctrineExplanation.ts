import type { RpiDoctrineOutput } from '../contracts/outputs';
export function doctrineExplanation(output: RpiDoctrineOutput): string {
  return [`RPI final score: ${output.rpiFinal.toFixed(2)} (${output.band}).`, `Doctrine truth state: ${output.doctrineTruthState}.`, `Reader positioning is governed by role accuracy, context alignment, power respect, tone integrity, target suppression, and penalties for self-framing, flattening, and misidentification.`, `Primary doctrine reasons: ${output.doctrineReasonCodes.join(', ') || 'none'}.`].join(' ');
}
