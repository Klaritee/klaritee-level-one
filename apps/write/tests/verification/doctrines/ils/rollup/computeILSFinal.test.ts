import { computeILSFinal } from '../../../../../src/verification/doctrines/ils/rollup/computeILSFinal';

describe('computeILSFinal', () => {
  it('applies adjustment multiplier and clamps output', () => {
    const result1 = computeILSFinal(0.5, 1, 1, 1);
    expect(result1.ilsFinal).toBeCloseTo(0.675, 5);
    expect(result1.adjustmentMultiplier).toBeCloseTo(1.35, 5);
    const result2 = computeILSFinal(1, 1, 1, 1);
    expect(result2.ilsFinal).toBe(1);
    expect(result2.adjustmentMultiplier).toBeCloseTo(1.35, 5);
  });
});
