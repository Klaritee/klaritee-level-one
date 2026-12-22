import type { EsgDoctrineOutput } from '../contracts/outputs';

export function doctrineExplanation(output: EsgDoctrineOutput): string {
  return [
    `ESG final score: ${output.esgFinal.toFixed(2)} (${output.band}).`,
    `Doctrine truth state: ${output.doctrineTruthState}.`,
    `Emotional precision is governed by specificity, situational fit, reader mirroring, authenticity, and penalties for genericity, mismatch, and inflation.`,
    `Primary doctrine reasons: ${output.doctrineReasonCodes.join(', ') || 'none'}.`,
  ].join(' ');
}
