import { computeCO } from '../../../../../src/verification/doctrines/ils/algorithms/co/computeCO';
import { sampleInput } from '../fixtures';

describe('computeCO', () => {
  it('returns normalized score and states', () => {
    const input = sampleInput();
  const out = computeCO(input.co);
    expect(out.score).toBeGreaterThanOrEqual(0);
    expect(out.score).toBeLessThanOrEqual(1);
    expect(out.evidenceState).toBeDefined();
    expect(out.truthState).toBeDefined();
  });
});
