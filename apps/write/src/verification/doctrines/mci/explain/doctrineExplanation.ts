import type { MciDoctrineOutput } from '../contracts/outputs';
export function doctrineExplanation(output: MciDoctrineOutput): string { return [`MCI score: ${output.mciFinal.toFixed(2)} (${output.band}).`, `Primary doctrine reasons: ${output.doctrineReasonCodes.join(', ') || 'none'}.`].join(' '); }
