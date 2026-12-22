import { runESGKernel } from '../../../../../src/verification/doctrines/esg/engine/runESGKernel';
import { buildOGCBridge } from '../../../../../src/verification/doctrines/esg/baton/buildOGCBridge';
import { sampleHighPrecision, sampleGenericEmotion } from '../fixtures';

describe('ESG baton', () => {
  it('baton has correct doctrineId and version', () => {
    const result = runESGKernel(sampleHighPrecision());
    const baton = result.baton as Record<string, unknown>;
    expect(baton.doctrineId).toBe('ESG');
    expect(baton.doctrineVersion).toBe('2026.1.0');
  });

  it('baton numeric fields are in [0,1]', () => {
    const result = runESGKernel(sampleHighPrecision());
    const baton = result.baton as Record<string, unknown>;
    for (const field of ['emotionalPrecisionState', 'situationalFitState', 'readerMirrorState', 'authenticityState', 'mismatchState', 'inflationState']) {
      expect(baton[field] as number).toBeGreaterThanOrEqual(0);
      expect(baton[field] as number).toBeLessThanOrEqual(1);
    }
  });

  it('high precision produces high positive baton states', () => {
    const result = runESGKernel(sampleHighPrecision());
    const baton = result.baton as Record<string, unknown>;
    expect(baton.emotionalPrecisionState as number).toBeGreaterThan(0.60);
    expect(baton.situationalFitState as number).toBeGreaterThan(0.60);
    expect(baton.mismatchState as number).toBeLessThan(0.15);
  });

  it('generic emotion produces low precision and high mismatch/inflation baton states', () => {
    const result = runESGKernel(sampleGenericEmotion());
    const baton = result.baton as Record<string, unknown>;
    expect(baton.emotionalPrecisionState as number).toBeLessThan(0.25);
    expect(baton.mismatchState as number).toBeGreaterThan(0.40);
    expect(baton.inflationState as number).toBeGreaterThan(0.50);
  });

  it('OGC bridge contains all required fields', () => {
    const result = runESGKernel(sampleHighPrecision());
    const baton = result.baton as ReturnType<typeof import('../../../../../src/verification/doctrines/esg/baton/buildESGBaton').buildESGBaton>;
    const bridge = buildOGCBridge(baton);
    expect(typeof bridge.emotionalPrecisionState).toBe('number');
    expect(typeof bridge.situationalFitState).toBe('number');
    expect(typeof bridge.readerMirrorState).toBe('number');
    expect(typeof bridge.authenticityState).toBe('number');
    expect(typeof bridge.mismatchState).toBe('number');
    expect(Array.isArray(bridge.doctrineReasonCodeRefs)).toBe(true);
    expect(typeof bridge.resolutionClass).toBe('string');
  });

  it('OGC bridge reflects baton values', () => {
    const result = runESGKernel(sampleHighPrecision());
    const baton = result.baton as ReturnType<typeof import('../../../../../src/verification/doctrines/esg/baton/buildESGBaton').buildESGBaton>;
    const bridge = buildOGCBridge(baton);
    expect(bridge.emotionalPrecisionState).toBe(baton.emotionalPrecisionState);
    expect(bridge.mismatchState).toBe(baton.mismatchState);
  });
});
