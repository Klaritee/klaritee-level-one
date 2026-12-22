import { runCTSAlgorithm } from '../../../../../src/verification/doctrines/cts/engine/runCTSAlgorithm';
import { sampleStrongContinuity, sampleBrokenContinuity } from '../fixtures';

describe('runCTSAlgorithm', () => {
  it('returns all 7 core scores plus advanced variables', () => {
    const result = runCTSAlgorithm(sampleStrongContinuity());
    expect(typeof result.CC).toBe('number');
    expect(typeof result.RM).toBe('number');
    expect(typeof result.DTC).toBe('number');
    expect(typeof result.TC).toBe('number');
    expect(typeof result.CR).toBe('number');
    expect(typeof result.GC).toBe('number');
    expect(typeof result.SP).toBe('number');
    expect(typeof result.ctsBase).toBe('number');
    expect(typeof result.ctsFinal).toBe('number');
    expect(typeof result.CCP).toBe('number');
    expect(typeof result.DCD).toBe('string');
  });

  it('strong continuity produces high core scores', () => {
    const result = runCTSAlgorithm(sampleStrongContinuity());
    expect(result.CC).toBeGreaterThan(0.60);
    expect(result.RM).toBeGreaterThan(0.60);
    expect(result.DTC).toBeGreaterThan(0.60);
    expect(result.ctsFinal).toBeGreaterThan(0.60);
  });

  it('broken continuity produces low core scores and high reset', () => {
    const result = runCTSAlgorithm(sampleBrokenContinuity());
    expect(result.CC).toBeLessThan(0.20);
    expect(result.RM).toBeLessThan(0.20);
    expect(result.CR).toBeGreaterThan(0.70);
    expect(result.GC).toBeGreaterThan(0.60);
    expect(result.ctsFinal).toBeLessThan(0.15);
  });

  it('all scores are in [0,1] except CDV which can be negative', () => {
    const result = runCTSAlgorithm(sampleStrongContinuity());
    for (const key of ['CC', 'RM', 'DTC', 'TC', 'CR', 'GC', 'SP', 'ctsBase', 'ctsFinal', 'CCP', 'CRC', 'CRW', 'CH', 'CSI', 'CPS', 'CGE'] as const) {
      expect(result[key]).toBeGreaterThanOrEqual(0);
      expect(result[key]).toBeLessThanOrEqual(1);
    }
  });

  it('CTS base formula uses correct weights', () => {
    const result = runCTSAlgorithm(sampleStrongContinuity());
    const expected = result.CC * 0.35 + result.RM * 0.25 + result.DTC * 0.25 + result.TC * 0.15;
    expect(result.ctsBase).toBeCloseTo(expected, 10);
  });
});
