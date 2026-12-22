import { computeNTIBase } from '../../../../../src/verification/doctrines/nti/rollup/computeNTIBase';
import { computeNTIFinal } from '../../../../../src/verification/doctrines/nti/rollup/computeNTIFinal';
import { classifyNTIBand } from '../../../../../src/verification/doctrines/nti/rollup/classifyNTIBand';
import { NTI_CORE_WEIGHTS } from '../../../../../src/verification/doctrines/nti/core/constants';

describe('computeNTIBase', () => {
  it('uses registry weights', () => {
    const result = computeNTIBase({ TP: 1, TR: 1, TM: 1, TD: 1, RS: 1 });
    expect(result).toBeCloseTo(NTI_CORE_WEIGHTS.TP + NTI_CORE_WEIGHTS.TR + NTI_CORE_WEIGHTS.TM + NTI_CORE_WEIGHTS.TD + NTI_CORE_WEIGHTS.RS, 5);
  });

  it('zeroed inputs produce zero', () => {
    expect(computeNTIBase({ TP: 0, TR: 0, TM: 0, TD: 0, RS: 0 })).toBe(0);
  });
});

describe('computeNTIFinal', () => {
  it('adjustment formula reduces with FT+TF+TS penalties', () => {
    const noAdj = computeNTIFinal(0.8, { FT: 0, TF: 0, TS: 0 });
    const withAdj = computeNTIFinal(0.8, { FT: 0.5, TF: 0.5, TS: 0.5 });
    expect(withAdj).toBeLessThan(noAdj);
  });

  it('TP <= 0.20 caps at NO_TENSION_CAP', () => {
    const result = computeNTIFinal(1.0, { FT: 0, TF: 0, TS: 0, TP: 0.10 });
    expect(result).toBeLessThanOrEqual(0.20);
  });

  it('TD <= 0.20 caps at WEAK_DIRECTION_CAP', () => {
    const result = computeNTIFinal(1.0, { FT: 0, TF: 0, TS: 0, TD: 0.10 });
    expect(result).toBeLessThanOrEqual(0.45);
  });
});

describe('classifyNTIBand', () => {
  it('classifies boundaries', () => {
    expect(classifyNTIBand(0.10).key).toBe('FLAT');
    expect(classifyNTIBand(0.30).key).toBe('WEAK_TENSION');
    expect(classifyNTIBand(0.50).key).toBe('PARTIAL_TENSION');
    expect(classifyNTIBand(0.70).key).toBe('STRONG_TENSION');
    expect(classifyNTIBand(0.90).key).toBe('HIGH_INTEGRITY_TENSION');
  });

  it('does not throw for boundary values', () => {
    expect(() => classifyNTIBand(0.0)).not.toThrow();
    expect(() => classifyNTIBand(1.0)).not.toThrow();
  });
});
