import { runESGAlgorithm } from '../../../../../src/verification/doctrines/esg/engine/runESGAlgorithm';
import { sampleHighPrecision, sampleGenericEmotion } from '../fixtures';

describe('runESGAlgorithm', () => {
  it('returns all 7 core scores plus advanced variables', () => {
    const result = runESGAlgorithm(sampleHighPrecision());
    expect(typeof result.EP).toBe('number');
    expect(typeof result.SF).toBe('number');
    expect(typeof result.RMA).toBe('number');
    expect(typeof result.NST).toBe('number');
    expect(typeof result.GE).toBe('number');
    expect(typeof result.EM).toBe('number');
    expect(typeof result.EI).toBe('number');
    expect(typeof result.esgBase).toBe('number');
    expect(typeof result.esgFinal).toBe('number');
    expect(typeof result.ECP).toBe('number');
    expect(typeof result.DED).toBe('string');
  });

  it('high precision produces high core scores', () => {
    const result = runESGAlgorithm(sampleHighPrecision());
    expect(result.EP).toBeGreaterThan(0.60);
    expect(result.SF).toBeGreaterThan(0.60);
    expect(result.RMA).toBeGreaterThan(0.60);
    expect(result.NST).toBeGreaterThan(0.60);
    expect(result.esgFinal).toBeGreaterThan(0.20);
  });

  it('generic emotion produces low core scores and high penalties', () => {
    const result = runESGAlgorithm(sampleGenericEmotion());
    expect(result.EP).toBeLessThan(0.25);
    expect(result.GE).toBeGreaterThan(0.70);
    expect(result.EI).toBeGreaterThan(0.50);
    expect(result.esgFinal).toBeLessThan(0.10);
  });

  it('ESG base formula uses correct weights', () => {
    const result = runESGAlgorithm(sampleHighPrecision());
    const expected = result.EP * 0.35 + result.SF * 0.25 + result.RMA * 0.20 + result.NST * 0.20;
    expect(result.esgBase).toBeCloseTo(expected, 10);
  });

  it('all core scores are in [0,1]', () => {
    const result = runESGAlgorithm(sampleHighPrecision());
    for (const key of ['EP', 'SF', 'RMA', 'NST', 'GE', 'EM', 'EI', 'esgBase', 'esgFinal', 'ECP'] as const) {
      expect(result[key]).toBeGreaterThanOrEqual(0);
      expect(result[key]).toBeLessThanOrEqual(1);
    }
  });
});
