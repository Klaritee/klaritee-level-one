import { computeESGBase } from '../../../../../src/verification/doctrines/esg/rollup/computeESGBase';
import { computeESGFinal } from '../../../../../src/verification/doctrines/esg/rollup/computeESGFinal';
import { classifyESGBand } from '../../../../../src/verification/doctrines/esg/rollup/classifyESGBand';
import { ESG_CORE_WEIGHTS } from '../../../../../src/verification/doctrines/esg/core/constants';

describe('computeESGBase', () => {
  it('uses registry weights', () => {
    const result = computeESGBase({ EP: 1, SF: 1, RMA: 1, NST: 1 });
    const expected = ESG_CORE_WEIGHTS.EP + ESG_CORE_WEIGHTS.SF + ESG_CORE_WEIGHTS.RMA + ESG_CORE_WEIGHTS.NST;
    expect(result).toBeCloseTo(expected, 5);
  });
});

describe('computeESGFinal', () => {
  it('high GE/EM/EI reduces final score', () => {
    const withPenalty = computeESGFinal(0.8, { GE: 0.8, EM: 0.8, EI: 0.8 });
    const withoutPenalty = computeESGFinal(0.8, { GE: 0.1, EM: 0.1, EI: 0.1 });
    expect(withPenalty).toBeLessThan(withoutPenalty);
  });
});

describe('classifyESGBand', () => {
  it('classifies band boundaries', () => {
    expect(classifyESGBand(0.0).key).toBe('GENERIC_EMOTION');
    expect(classifyESGBand(0.15).key).toBe('GENERIC_EMOTION');
    expect(classifyESGBand(0.25).key).toBe('WEAK_SPECIFICITY');
    expect(classifyESGBand(0.45).key).toBe('MODERATE_SPECIFICITY');
    expect(classifyESGBand(0.65).key).toBe('HIGH_SPECIFICITY');
    expect(classifyESGBand(0.85).key).toBe('PRECISION_EMOTION');
    expect(classifyESGBand(1.0).key).toBe('PRECISION_EMOTION');
  });
});
