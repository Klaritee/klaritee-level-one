import { computeSD } from '../../../../../src/verification/doctrines/ils/algorithms/sd/computeSD';
import { sampleInput } from '../fixtures';

describe('computeSD', () => {
  it('returns normalized score and states', () => {
    const input = sampleInput();
  const out = computeSD(input.sd);
    expect(out.score).toBeGreaterThanOrEqual(0);
    expect(out.score).toBeLessThanOrEqual(1);
    expect(out.evidenceState).toBeDefined();
    expect(out.truthState).toBeDefined();
  });
});
