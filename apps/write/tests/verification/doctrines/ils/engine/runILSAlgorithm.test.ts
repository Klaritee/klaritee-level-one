import { runILSAlgorithm } from '../../../../../src/verification/doctrines/ils/engine/runILSAlgorithm';
import { sampleInput } from '../fixtures';

describe('runILSAlgorithm', () => {
  it('computes all doctrine variables', () => {
    const output = runILSAlgorithm(sampleInput());
    expect(output.ib.score).toBeGreaterThanOrEqual(0);
    expect(output.rg.score).toBeGreaterThanOrEqual(0);
  });
});
