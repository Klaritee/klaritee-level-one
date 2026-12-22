import { runOGCAlgorithm } from '../../../../../src/verification/doctrines/ogc/engine/runOGCAlgorithm';
import { sampleHighGravity, sampleInert } from '../fixtures';

describe('runOGCAlgorithm', () => {
  it('returns all core and advanced scores', () => {
    const result = runOGCAlgorithm(sampleHighGravity());
    for (const key of ['OV', 'TR', 'DE', 'CF', 'PS', 'AP', 'AM', 'OF', 'GCP', 'ogcBase', 'ogcFinal'] as const) {
      expect(typeof result[key]).toBe('number');
    }
    expect(typeof result.DGD).toBe('string');
  });

  it('high gravity produces high scores', () => {
    const result = runOGCAlgorithm(sampleHighGravity());
    expect(result.OV).toBeGreaterThan(0.60);
    expect(result.DE).toBeGreaterThan(0.60);
    expect(result.ogcFinal).toBeGreaterThan(0.20);
  });

  it('inert produces low scores', () => {
    const result = runOGCAlgorithm(sampleInert());
    expect(result.OV).toBeLessThan(0.20);
    expect(result.ogcFinal).toBeLessThan(0.10);
  });

  it('OGC base formula uses correct weights', () => {
    const result = runOGCAlgorithm(sampleHighGravity());
    const expected = result.OV * 0.30 + result.TR * 0.20 + result.DE * 0.20 + result.CF * 0.15 + result.PS * 0.15;
    expect(result.ogcBase).toBeCloseTo(expected, 10);
  });
});
