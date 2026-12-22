import { computeOGCBase } from '../../../../../src/verification/doctrines/ogc/rollup/computeOGCBase';
import { computeOGCFinal } from '../../../../../src/verification/doctrines/ogc/rollup/computeOGCFinal';
import { classifyOGCBand } from '../../../../../src/verification/doctrines/ogc/rollup/classifyOGCBand';
import { OGC_CORE_WEIGHTS } from '../../../../../src/verification/doctrines/ogc/core/constants';

describe('computeOGCBase', () => {
  it('uses registry weights', () => {
    const result = computeOGCBase({ OV: 1, TR: 1, DE: 1, CF: 1, PS: 1 });
    expect(result).toBeCloseTo(OGC_CORE_WEIGHTS.OV + OGC_CORE_WEIGHTS.TR + OGC_CORE_WEIGHTS.DE + OGC_CORE_WEIGHTS.CF + OGC_CORE_WEIGHTS.PS, 5);
  });
});

describe('computeOGCFinal', () => {
  it('adjustment formula adds AP+AM+OF modifiers', () => {
    const base = computeOGCFinal(0.5, { AP: 0.8, AM: 0.7, OF: 0.6 });
    const noAdj = computeOGCFinal(0.5, { AP: 0, AM: 0, OF: 0 });
    expect(base).toBeGreaterThan(noAdj);
  });
});

describe('classifyOGCBand', () => {
  it('classifies boundaries', () => {
    expect(classifyOGCBand(0.10).key).toBe('INERT');
    expect(classifyOGCBand(0.30).key).toBe('WEAK_PULL');
    expect(classifyOGCBand(0.50).key).toBe('MODERATE_PULL');
    expect(classifyOGCBand(0.70).key).toBe('STRONG_PULL');
    expect(classifyOGCBand(0.90).key).toBe('HIGH_GRAVITY');
  });
});
