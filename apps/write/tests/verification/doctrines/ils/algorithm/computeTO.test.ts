import { computeTO } from '../../../../../src/verification/doctrines/ils/algorithms/to/computeTO';
import { sampleInput } from '../fixtures';

describe('computeTO', () => {
  it('returns normalized score and states', () => {
    const input = sampleInput();
  const out = computeTO(input.to);
    expect(out.score).toBeGreaterThanOrEqual(0);
    expect(out.score).toBeLessThanOrEqual(1);
    expect(out.evidenceState).toBeDefined();
    expect(out.truthState).toBeDefined();
  });
});
