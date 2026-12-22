import { computeFVRBase } from '../../../../../src/verification/doctrines/fvr/rollup/computeFVRBase';
import { classifyFVRBand } from '../../../../../src/verification/doctrines/fvr/rollup/classifyFVRBand';
import { FVR_EPSILON } from '../../../../../src/verification/doctrines/fvr/core/constants';

describe('computeFVRBase', () => {
  it('produces correct ratio', () => {
    const result = computeFVRBase(0.5, 1.0);
    expect(result).toBeCloseTo(0.5 / (1.0 + FVR_EPSILON), 5);
  });

  it('handles near-zero value with epsilon safety', () => {
    const result = computeFVRBase(0.5, 0);
    expect(Number.isFinite(result)).toBe(true);
    expect(result).toBeGreaterThan(0);
  });

  it('zero friction zero value produces near-zero', () => {
    const result = computeFVRBase(0, 0);
    expect(result).toBeCloseTo(0, 5);
  });
});

describe('classifyFVRBand', () => {
  it('classifies high efficiency', () => {
    expect(classifyFVRBand(0.25).key).toBe('HIGH_EFFICIENCY');
  });

  it('classifies acceptable', () => {
    expect(classifyFVRBand(0.75).key).toBe('ACCEPTABLE');
  });

  it('classifies inefficient', () => {
    expect(classifyFVRBand(1.25).key).toBe('INEFFICIENT');
  });

  it('classifies rejection likely', () => {
    expect(classifyFVRBand(2.00).key).toBe('REJECTION_LIKELY');
  });
});
