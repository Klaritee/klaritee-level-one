import { runNTIAlgorithm } from '../../../../../src/verification/doctrines/nti/engine/runNTIAlgorithm';
import { sampleHighTension, sampleFlat } from '../fixtures';

describe('runNTIAlgorithm', () => {
  it('returns all core and advanced scores', () => {
    const result = runNTIAlgorithm(sampleHighTension());
    for (const key of ['TP', 'TR', 'TM', 'TD', 'RS', 'FT', 'TF', 'TS', 'TCP', 'ntiBase', 'ntiFinal'] as const) {
      expect(typeof result[key]).toBe('number');
    }
    expect(typeof result.DTD).toBe('string');
  });

  it('high tension produces high scores', () => {
    const result = runNTIAlgorithm(sampleHighTension());
    expect(result.TP).toBeGreaterThan(0.60);
    expect(result.TR).toBeGreaterThan(0.60);
    expect(result.ntiFinal).toBeGreaterThan(0.20);
  });

  it('flat produces low scores', () => {
    const result = runNTIAlgorithm(sampleFlat());
    expect(result.TP).toBeLessThan(0.20);
    expect(result.ntiFinal).toBeLessThan(0.10);
  });

  it('NTI base formula uses correct weights', () => {
    const result = runNTIAlgorithm(sampleHighTension());
    const expected = result.TP * 0.25 + result.TR * 0.25 + result.TM * 0.20 + result.TD * 0.15 + result.RS * 0.15;
    expect(result.ntiBase).toBeCloseTo(expected, 10);
  });

  it('adjustment penalties reduce final below base', () => {
    const result = runNTIAlgorithm(sampleFlat());
    expect(result.ntiFinal).toBeLessThanOrEqual(result.ntiBase);
  });

  it('NTT tensor has all 5 axes', () => {
    const result = runNTIAlgorithm(sampleHighTension());
    for (const axis of ['presence', 'relevance', 'momentum', 'direction', 'structure'] as const) {
      expect(typeof result.NTT[axis]).toBe('number');
    }
  });

  it('DTD identifies weakest tensor axis', () => {
    const result = runNTIAlgorithm(sampleHighTension());
    const entries = Object.entries(result.NTT) as [string, number][];
    const weakest = entries.sort((a, b) => a[1] - b[1])[0][0];
    expect(result.DTD).toBe(weakest);
  });
});
