import { runRPIAlgorithm } from '../../../../../src/verification/doctrines/rpi/engine/runRPIAlgorithm';
import { samplePrecisionPositioning, sampleMispositioned } from '../fixtures';

describe('runRPIAlgorithm', () => {
  it('returns all core and advanced scores', () => {
    const result = runRPIAlgorithm(samplePrecisionPositioning());
    for (const key of ['RA', 'CA', 'PR', 'NP', 'TS', 'SF', 'FL', 'MI', 'PCP', 'rpiBase', 'rpiFinal'] as const) {
      expect(typeof result[key]).toBe('number');
    }
    expect(typeof result.DPD).toBe('string');
  });

  it('precision positioning produces high scores', () => {
    const result = runRPIAlgorithm(samplePrecisionPositioning());
    expect(result.RA).toBeGreaterThan(0.60);
    expect(result.CA).toBeGreaterThan(0.60);
    expect(result.rpiFinal).toBeGreaterThan(0.20);
  });

  it('mispositioned produces low scores', () => {
    const result = runRPIAlgorithm(sampleMispositioned());
    expect(result.RA).toBeLessThan(0.20);
    expect(result.rpiFinal).toBeLessThan(0.10);
  });

  it('RPI base formula uses correct weights', () => {
    const result = runRPIAlgorithm(samplePrecisionPositioning());
    const expected = result.RA * 0.30 + result.CA * 0.25 + result.PR * 0.20 + result.NP * 0.15 + result.TS * 0.10;
    expect(result.rpiBase).toBeCloseTo(expected, 10);
  });

  it('adjustment penalties reduce final below base', () => {
    const result = runRPIAlgorithm(sampleMispositioned());
    expect(result.rpiFinal).toBeLessThanOrEqual(result.rpiBase);
  });

  it('RPT tensor has all 5 axes', () => {
    const result = runRPIAlgorithm(samplePrecisionPositioning());
    expect(typeof result.RPT.role).toBe('number');
    expect(typeof result.RPT.context).toBe('number');
    expect(typeof result.RPT.authority).toBe('number');
    expect(typeof result.RPT.tone).toBe('number');
    expect(typeof result.RPT.suppression).toBe('number');
  });

  it('DPD identifies weakest tensor axis', () => {
    const result = runRPIAlgorithm(samplePrecisionPositioning());
    const tensor = result.RPT;
    const entries = Object.entries(tensor) as [string, number][];
    const weakest = entries.sort((a, b) => a[1] - b[1])[0][0];
    expect(result.DPD).toBe(weakest);
  });
});
