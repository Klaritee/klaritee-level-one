import { computeGC } from '../../../../../src/verification/doctrines/ils/algorithms/gc/computeGC';
import { sampleInput } from '../fixtures';

describe('computeGC', () => {
  it('returns normalized score and states', () => {
    const input = sampleInput();
  const out = computeGC(input.gc);
    expect(out.score).toBeGreaterThanOrEqual(0);
    expect(out.score).toBeLessThanOrEqual(1);
    expect(out.evidenceState).toBeDefined();
    expect(out.truthState).toBeDefined();
  });
});
