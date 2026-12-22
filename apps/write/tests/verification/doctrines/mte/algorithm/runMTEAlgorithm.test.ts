import { runMTEAlgorithm } from '../../../../../src/verification/doctrines/mte/engine/runMTEAlgorithm';
import { sampleHighIntegrity, sampleFailure } from '../fixtures';

describe('runMTEAlgorithm', () => {
  it('returns all scores', () => {
    const result = runMTEAlgorithm(sampleHighIntegrity());
    for (const key of ['clarity', 'reciprocity', 'continuity', 'emotion', 'action', 'position', 'tension', 'efficiency', 'mteBase', 'mteFinal'] as const) {
      expect(typeof result[key]).toBe('number');
    }
    expect(typeof result.DMD).toBe('string');
  });

  it('high integrity produces high MTE', () => {
    const result = runMTEAlgorithm(sampleHighIntegrity());
    expect(result.mteFinal).toBeGreaterThan(0.40);
    expect(result.clarity).toBeGreaterThan(0.60);
  });

  it('failure produces low MTE', () => {
    const result = runMTEAlgorithm(sampleFailure());
    expect(result.mteFinal).toBeLessThan(0.40);
    expect(result.clarity).toBeLessThan(0.30);
  });

  it('composite formula uses correct weights', () => {
    const result = runMTEAlgorithm(sampleHighIntegrity());
    const expected = result.clarity * 0.20 + result.reciprocity * 0.15 + result.continuity * 0.15 + result.emotion * 0.15 + result.action * 0.10 + result.position * 0.10 + result.tension * 0.10 + result.efficiency * 0.05;
    expect(result.mteBase).toBeCloseTo(expected, 10);
  });

  it('1 - ILS produces clarity correctly', () => {
    const result = runMTEAlgorithm(sampleHighIntegrity());
    expect(result.clarity).toBeCloseTo(1 - 0.15, 10);
  });

  it('FVR ratio normalized to efficiency correctly', () => {
    const result = runMTEAlgorithm(sampleHighIntegrity());
    expect(result.efficiency).toBeCloseTo(1 / (1 + 0.30), 5);
  });

  it('PING is 1 when replay passes', () => {
    const result = runMTEAlgorithm(sampleHighIntegrity());
    expect(result.PING).toBe(1);
  });

  it('PING is 0 when replay fails', () => {
    const result = runMTEAlgorithm(sampleFailure());
    expect(result.PING).toBe(0);
  });

  it('MTT tensor has all 8 axes', () => {
    const result = runMTEAlgorithm(sampleHighIntegrity());
    for (const axis of ['clarity', 'reciprocity', 'continuity', 'emotion', 'action', 'position', 'tension', 'efficiency'] as const) {
      expect(typeof result.MTT[axis]).toBe('number');
    }
  });

  it('DMD identifies weakest tensor axis', () => {
    const result = runMTEAlgorithm(sampleHighIntegrity());
    const entries = Object.entries(result.MTT) as [string, number][];
    const weakest = entries.sort((a, b) => a[1] - b[1])[0][0];
    expect(result.DMD).toBe(weakest);
  });

  it('composite collapse caps MTE when weakest component <= 0.10', () => {
    const result = runMTEAlgorithm(sampleFailure());
    expect(result.mteFinal).toBeLessThanOrEqual(0.39);
  });

  it('safe epsilon division handles extreme FVR', () => {
    const result = runMTEAlgorithm(sampleFailure());
    expect(Number.isFinite(result.efficiency)).toBe(true);
    expect(result.efficiency).toBeGreaterThanOrEqual(0);
    expect(result.efficiency).toBeLessThanOrEqual(1);
  });
});
