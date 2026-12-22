import { ILSAlgorithmOutput } from '../contracts/outputs';

export const buildBackwardTraceRefs = (output: ILSAlgorithmOutput) => ({
  qualifiedAbsenceRefs: Object.entries(output)
    .filter(([, value]) => value.evidenceState === 'ABSENT_EXPECTED' || value.evidenceState === 'INSUFFICIENT_SCOPE')
    .map(([name]) => `ils.${name}`),
  contradictionRefs: Object.entries(output)
    .filter(([, value]) => value.evidenceState === 'CONFLICTING')
    .map(([name]) => `ils.${name}`),
});
