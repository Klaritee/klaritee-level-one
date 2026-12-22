import { RTIAlgorithmOutput } from '../contracts/outputs';

export const buildBackwardTraceRefs = (output: RTIAlgorithmOutput) => ({
  qualifiedAbsenceRefs: Object.entries(output)
    .filter(([, value]) => value.evidenceState === 'ABSENT_EXPECTED' || value.evidenceState === 'INSUFFICIENT_SCOPE')
    .map(([name]) => `rti.${name}`),
  contradictionRefs: Object.entries(output)
    .filter(([, value]) => value.evidenceState === 'CONFLICTING')
    .map(([name]) => `rti.${name}`),
});
