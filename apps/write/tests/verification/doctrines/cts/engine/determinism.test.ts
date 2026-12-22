import { runCTSKernel } from '../../../../../src/verification/doctrines/cts/engine/runCTSKernel';
import { sampleStrongContinuity, sampleBrokenContinuity } from '../fixtures';

describe('CTS determinism', () => {
  it('identical strong continuity inputs produce identical output', () => {
    const input = sampleStrongContinuity();
    const r1 = runCTSKernel(input);
    const r2 = runCTSKernel(input);
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  });

  it('identical broken continuity inputs produce identical output', () => {
    const input = sampleBrokenContinuity();
    const r1 = runCTSKernel(input);
    const r2 = runCTSKernel(input);
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  });
});
