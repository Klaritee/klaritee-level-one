import { buildDoctrineReasonCodes } from '../../../../../src/verification/doctrines/ils/rollup/buildDoctrineReasonCodes';
import { runILSAlgorithm } from '../../../../../src/verification/doctrines/ils/engine/runILSAlgorithm';
import { sampleInput } from '../fixtures';

describe('buildDoctrineReasonCodes', () => {
  it('emits threshold-driven doctrine reason codes', () => {
    const output = runILSAlgorithm(sampleInput());
    const reasons = buildDoctrineReasonCodes(output, 0.9);
    expect(reasons).toContain('ILS_INTERPRETIVE_BURDEN_ELEVATED');
    expect(reasons).toContain('ILS_INTERPRETIVE_BURDEN_SEVERE');
  });
});
