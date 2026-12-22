import { computeResolutionClass } from '../../../../../src/verification/doctrines/ils/rollup/computeResolutionClass';

describe('computeResolutionClass', () => {
  it('assigns class from final score', () => {
    expect(computeResolutionClass(0.2)).toBe('GREEN');
    expect(computeResolutionClass(0.5)).toBe('AMBER');
    expect(computeResolutionClass(0.9)).toBe('RED');
  });
});
