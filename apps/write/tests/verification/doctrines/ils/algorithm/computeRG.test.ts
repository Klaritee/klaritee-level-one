import { computeRG } from '../../../../../src/verification/doctrines/ils/algorithms/rg/computeRG';
import { sampleInput } from '../fixtures';

describe('computeRG', () => {
  it('returns normalized score and states', () => {
    const input = sampleInput();
  const out = computeRG(input.rg);
    expect(out.score).toBeGreaterThanOrEqual(0);
    expect(out.score).toBeLessThanOrEqual(1);
    expect(out.evidenceState).toBeDefined();
    expect(out.truthState).toBeDefined();
  });
});
