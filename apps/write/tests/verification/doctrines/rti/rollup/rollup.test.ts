import { computeRTIBase } from '../../../../../src/verification/doctrines/rti/rollup/computeRTIBase';
import { computeRTIFinal } from '../../../../../src/verification/doctrines/rti/rollup/computeRTIFinal';
import { classifyRTIBandStructured } from '../../../../../src/verification/doctrines/rti/rollup/classifyRTIBand';
import { computeRTIDoctrineTruth } from '../../../../../src/verification/doctrines/rti/rollup/computeDoctrineTruth';
import { computeRTIResolutionClass } from '../../../../../src/verification/doctrines/rti/rollup/computeResolutionClass';
import { RTI_BASE_WEIGHTS } from '../../../../../src/verification/doctrines/rti/core/constants';

describe('computeRTIBase', () => {
  it('uses registry weights correctly', () => {
    const result = computeRTIBase(1, 1, 1, 1, 1);
    const expected = RTI_BASE_WEIGHTS.VBA + RTI_BASE_WEIGHTS.RR + RTI_BASE_WEIGHTS.AP + RTI_BASE_WEIGHTS.LFM + RTI_BASE_WEIGHTS.AR;
    expect(result).toBeCloseTo(expected, 5);
  });

  it('returns 0 for all-zero inputs', () => {
    expect(computeRTIBase(0, 0, 0, 0, 0)).toBe(0);
  });
});

describe('computeRTIFinal', () => {
  it('applies risk and support modifiers', () => {
    const result = computeRTIFinal(0.6, 0.3, 0.2, 0.5, 0.4);
    expect(result.rtiFinal).toBeGreaterThan(0);
    expect(result.rtiFinal).toBeLessThanOrEqual(1);
    expect(result.riskModifier).toBeCloseTo(0.20 * 0.3 + 0.20 * 0.2, 5);
    expect(result.supportModifier).toBeCloseTo(0.10 * 0.5 + 0.10 * 0.4, 5);
  });
});

describe('classifyRTIBandStructured', () => {
  it('returns correct band objects at boundaries', () => {
    expect(classifyRTIBandStructured(0.0).id).toBe('extractive');
    expect(classifyRTIBandStructured(0.19).id).toBe('extractive');
    expect(classifyRTIBandStructured(0.2).id).toBe('imbalanced');
    expect(classifyRTIBandStructured(0.4).id).toBe('neutral_exchange');
    expect(classifyRTIBandStructured(0.6).id).toBe('reciprocal');
    expect(classifyRTIBandStructured(0.8).id).toBe('high_reciprocity_tension');
    expect(classifyRTIBandStructured(1.0).id).toBe('high_reciprocity_tension');
  });

  it('band objects include label, min, max', () => {
    const band = classifyRTIBandStructured(0.5);
    expect(band.label).toBe('Neutral Exchange');
    expect(band.min).toBe(0.40);
    expect(band.max).toBe(0.60);
  });

  it('handles out-of-range by clamping', () => {
    expect(classifyRTIBandStructured(-1).id).toBe('extractive');
    expect(classifyRTIBandStructured(5).id).toBe('high_reciprocity_tension');
  });
});

describe('computeRTIDoctrineTruth', () => {
  it('returns BLOCKED for very low RTIFinal', () => {
    expect(computeRTIDoctrineTruth(0.10)).toBe('BLOCKED');
    expect(computeRTIDoctrineTruth(0.19)).toBe('BLOCKED');
  });

  it('returns TRUE for high RTIFinal', () => {
    expect(computeRTIDoctrineTruth(0.70)).toBe('TRUE');
    expect(computeRTIDoctrineTruth(0.90)).toBe('TRUE');
  });

  it('returns FALSE for middle RTIFinal', () => {
    expect(computeRTIDoctrineTruth(0.40)).toBe('FALSE');
    expect(computeRTIDoctrineTruth(0.50)).toBe('FALSE');
  });
});

describe('computeRTIResolutionClass', () => {
  it('returns CRITICAL for very low RTIFinal', () => {
    expect(computeRTIResolutionClass(0.05)).toBe('CRITICAL');
  });

  it('returns LOW for high RTIFinal', () => {
    expect(computeRTIResolutionClass(0.80)).toBe('LOW');
  });

  it('returns MEDIUM for moderate RTIFinal', () => {
    expect(computeRTIResolutionClass(0.50)).toBe('MEDIUM');
  });
});
