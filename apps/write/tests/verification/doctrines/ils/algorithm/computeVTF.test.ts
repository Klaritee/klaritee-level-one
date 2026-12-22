import { computeVTF } from '../../../../../src/verification/doctrines/ils/algorithms/vtf/computeVTF';
import { sampleInput } from '../fixtures';

describe('computeVTF', () => {
  it('returns normalized score and states', () => {
    const input = sampleInput();
  const out = computeVTF(input.vtf);
    expect(out.score).toBeGreaterThanOrEqual(0);
    expect(out.score).toBeLessThanOrEqual(1);
    expect(out.evidenceState).toBeDefined();
    expect(out.truthState).toBeDefined();
  });
});
