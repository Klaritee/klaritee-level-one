import { computeAA } from '../../../../../src/verification/doctrines/ils/algorithms/aa/computeAA';
import { sampleInput } from '../fixtures';

describe('computeAA', () => {
  it('returns normalized score and states', () => {
    const input = sampleInput();
  const out = computeAA(input.aa);
    expect(out.score).toBeGreaterThanOrEqual(0);
    expect(out.score).toBeLessThanOrEqual(1);
    expect(out.evidenceState).toBeDefined();
    expect(out.truthState).toBeDefined();
  });
});
