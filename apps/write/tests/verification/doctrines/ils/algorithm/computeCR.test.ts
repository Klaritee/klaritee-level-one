import { computeCR } from '../../../../../src/verification/doctrines/ils/algorithms/cr/computeCR';
import { sampleInput } from '../fixtures';

describe('computeCR', () => {
  it('returns normalized score and states', () => {
    const input = sampleInput();
  const out = computeCR(input.cr);
    expect(out.score).toBeGreaterThanOrEqual(0);
    expect(out.score).toBeLessThanOrEqual(1);
    expect(out.evidenceState).toBeDefined();
    expect(out.truthState).toBeDefined();
  });
});
