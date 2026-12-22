import { computeILSBase } from '../../../../../src/verification/doctrines/ils/rollup/computeILSBase';

describe('computeILSBase', () => {
  it('implements exact base formula weights', () => {
    const score = computeILSBase(1, 1, 1, 1, 1);
    expect(score).toBeCloseTo(1, 5);
    const partial = computeILSBase(0.5, 0.5, 0.5, 0.5, 0.5);
    expect(partial).toBeCloseTo(0.5, 5);
  });
});
