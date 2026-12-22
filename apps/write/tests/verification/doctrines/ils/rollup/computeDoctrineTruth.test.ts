import { computeDoctrineTruth } from '../../../../../src/verification/doctrines/ils/rollup/computeDoctrineTruth';

describe('computeDoctrineTruth', () => {
  it('resolves doctrinal truth states', () => {
    expect(computeDoctrineTruth(0.2)).toBe('TRUE');
    expect(computeDoctrineTruth(0.5)).toBe('FALSE');
    expect(computeDoctrineTruth(0.9)).toBe('BLOCKED');
  });
});
