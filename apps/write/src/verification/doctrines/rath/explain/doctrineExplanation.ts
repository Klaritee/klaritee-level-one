import type { RathDoctrineOutput } from '../contracts/outputs';
export function doctrineExplanation(output: RathDoctrineOutput): string { return [`RATH score: ${output.rathFinal.toFixed(2)} (${output.band}).`, `Gate applied: ${output.gateApplied}.`, `Primary doctrine reasons: ${output.doctrineReasonCodes.join(', ') || 'none'}.`].join(' '); }
