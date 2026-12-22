import { computeMTEBase } from '../../../../../src/verification/doctrines/mte/rollup/computeMTEBase';
import { classifyMTEBand } from '../../../../../src/verification/doctrines/mte/rollup/classifyMTEBand';
import { MTE_COMPONENT_WEIGHTS } from '../../../../../src/verification/doctrines/mte/core/constants';
import { normalizeFvrToEfficiency, normalizeIlsToClarity } from '../../../../../src/verification/doctrines/mte/math/safeComposite';

describe('computeMTEBase', () => {
  it('uses correct weights', () => {
    const result = computeMTEBase({ clarity: 1, reciprocity: 1, continuity: 1, emotion: 1, action: 1, position: 1, tension: 1, efficiency: 1 });
    const sum = Object.values(MTE_COMPONENT_WEIGHTS).reduce((a, b) => a + b, 0);
    expect(result).toBeCloseTo(sum, 5);
  });

  it('zeroed inputs produce zero', () => {
    expect(computeMTEBase({ clarity: 0, reciprocity: 0, continuity: 0, emotion: 0, action: 0, position: 0, tension: 0, efficiency: 0 })).toBe(0);
  });
});

describe('classifyMTEBand', () => {
  it('classifies failure', () => { expect(classifyMTEBand(0.20).key).toBe('FAILURE'); });
  it('classifies degraded', () => { expect(classifyMTEBand(0.50).key).toBe('DEGRADED'); });
  it('classifies stable', () => { expect(classifyMTEBand(0.70).key).toBe('STABLE'); });
  it('classifies high integrity', () => { expect(classifyMTEBand(0.90).key).toBe('HIGH_INTEGRITY_TRANSFER'); });
});

describe('safeComposite', () => {
  it('normalizeIlsToClarity: 1 - ils', () => {
    expect(normalizeIlsToClarity(0.30)).toBeCloseTo(0.70, 5);
    expect(normalizeIlsToClarity(0)).toBe(1);
    expect(normalizeIlsToClarity(1)).toBe(0);
  });

  it('normalizeFvrToEfficiency: maps ratio to 0-1', () => {
    expect(normalizeFvrToEfficiency(0)).toBeCloseTo(1, 5);
    expect(normalizeFvrToEfficiency(1)).toBeCloseTo(0.5, 5);
    expect(normalizeFvrToEfficiency(Infinity)).toBe(0);
    expect(normalizeFvrToEfficiency(NaN)).toBe(0);
  });
});
