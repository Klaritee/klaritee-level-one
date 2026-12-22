import type { CtsDoctrineOutput } from '../contracts/outputs';

export function doctrineExplanation(output: CtsDoctrineOutput): string {
  return [
    `CTS final score: ${output.ctsFinal.toFixed(2)} (${output.band}).`,
    `Doctrine truth state: ${output.doctrineTruthState}.`,
    `Continuity is governed by context carryover, relational memory, decision-thread carryover, temporal continuity, reset pressure, generic re-entry, and progression strength.`,
    `Primary doctrine reasons: ${output.doctrineReasonCodes.join(', ') || 'none'}.`,
  ].join(' ');
}
