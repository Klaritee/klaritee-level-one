import { computeCTSBase } from '../../../../../src/verification/doctrines/cts/rollup/computeCTSBase';
import { computeCTSFinal } from '../../../../../src/verification/doctrines/cts/rollup/computeCTSFinal';
import { classifyCTSBand } from '../../../../../src/verification/doctrines/cts/rollup/classifyCTSBand';
import { CTS_CORE_WEIGHTS } from '../../../../../src/verification/doctrines/cts/core/constants';

describe('computeCTSBase', () => {
  it('uses registry weights', () => {
    const result = computeCTSBase({ CC: 1, RM: 1, DTC: 1, TC: 1 });
    const expected = CTS_CORE_WEIGHTS.CC + CTS_CORE_WEIGHTS.RM + CTS_CORE_WEIGHTS.DTC + CTS_CORE_WEIGHTS.TC;
    expect(result).toBeCloseTo(expected, 5);
  });

  it('returns 0 for all-zero', () => {
    expect(computeCTSBase({ CC: 0, RM: 0, DTC: 0, TC: 0 })).toBe(0);
  });
});

describe('computeCTSFinal', () => {
  it('applies adjustment and support modifiers', () => {
    const result = computeCTSFinal(0.8, { CR: 0.1, GC: 0.1, SP: 0.8 });
    expect(result).toBeGreaterThan(0);
    expect(result).toBeLessThanOrEqual(1);
  });

  it('high CR/GC reduces final score', () => {
    const withReset = computeCTSFinal(0.8, { CR: 0.9, GC: 0.9, SP: 0.1 });
    const withoutReset = computeCTSFinal(0.8, { CR: 0.1, GC: 0.1, SP: 0.1 });
    expect(withReset).toBeLessThan(withoutReset);
  });
});

describe('classifyCTSBand', () => {
  it('classifies band boundaries', () => {
    expect(classifyCTSBand(0.0).key).toBe('BROKEN_CONTINUITY');
    expect(classifyCTSBand(0.15).key).toBe('BROKEN_CONTINUITY');
    expect(classifyCTSBand(0.25).key).toBe('WEAK_CONTINUITY');
    expect(classifyCTSBand(0.45).key).toBe('PARTIAL_CONTINUITY');
    expect(classifyCTSBand(0.65).key).toBe('STRONG_CONTINUITY');
    expect(classifyCTSBand(0.85).key).toBe('SEAMLESS_CONTINUITY');
    expect(classifyCTSBand(1.0).key).toBe('SEAMLESS_CONTINUITY');
  });

  it('band objects include label and behavioral meaning', () => {
    const band = classifyCTSBand(0.5);
    expect(band.label).toBe('Partial Continuity');
    expect(band.behavioralMeaning.length).toBeGreaterThan(0);
    expect(band.doctrineExplanation.length).toBeGreaterThan(0);
  });
});
