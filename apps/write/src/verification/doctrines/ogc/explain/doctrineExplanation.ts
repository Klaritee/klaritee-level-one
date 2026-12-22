import type { OgcDoctrineOutput } from '../contracts/outputs';
export function doctrineExplanation(output: OgcDoctrineOutput): string {
  return [`OGC final score: ${output.ogcFinal.toFixed(2)} (${output.band}).`, `Doctrine truth state: ${output.doctrineTruthState}.`, `Action gravity is governed by visible outcome, timing relevance, execution ease, consequence framing, path simplicity, and supportive adjustments for proportionality, momentum, and fit.`, `Primary doctrine reasons: ${output.doctrineReasonCodes.join(', ') || 'none'}.`].join(' ');
}
