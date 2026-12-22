import { runCTSKernel } from '../../../../../src/verification/doctrines/cts/engine/runCTSKernel';
import { buildESGBridge } from '../../../../../src/verification/doctrines/cts/baton/buildESGBridge';
import { sampleStrongContinuity, sampleBrokenContinuity } from '../fixtures';

describe('CTS baton', () => {
  it('baton has correct doctrineId', () => {
    const result = runCTSKernel(sampleStrongContinuity());
    const baton = result.baton as Record<string, unknown>;
    expect(baton.doctrineId).toBe('CTS');
    expect(baton.doctrineVersion).toBe('2026.1.0');
  });

  it('baton numeric fields are in [0,1]', () => {
    const result = runCTSKernel(sampleStrongContinuity());
    const baton = result.baton as Record<string, unknown>;
    for (const field of ['continuityIntegrityState', 'relationalMemoryState', 'decisionCarryoverState', 'temporalContinuityState', 'contextResetState', 'progressionState']) {
      expect(baton[field] as number).toBeGreaterThanOrEqual(0);
      expect(baton[field] as number).toBeLessThanOrEqual(1);
    }
  });

  it('strong continuity produces high baton states', () => {
    const result = runCTSKernel(sampleStrongContinuity());
    const baton = result.baton as Record<string, unknown>;
    expect(baton.continuityIntegrityState as number).toBeGreaterThan(0.50);
    expect(baton.contextResetState as number).toBeLessThan(0.15);
  });

  it('broken continuity produces low baton states and high reset', () => {
    const result = runCTSKernel(sampleBrokenContinuity());
    const baton = result.baton as Record<string, unknown>;
    expect(baton.continuityIntegrityState as number).toBeLessThan(0.15);
    expect(baton.contextResetState as number).toBeGreaterThan(0.70);
  });

  it('ESG bridge contains baton state fields', () => {
    const result = runCTSKernel(sampleStrongContinuity());
    const baton = result.baton as ReturnType<typeof import('../../../../../src/verification/doctrines/cts/baton/buildCTSBaton').buildCTSBaton>;
    const bridge = buildESGBridge(baton);
    expect(typeof bridge.continuityIntegrityState).toBe('number');
    expect(typeof bridge.relationalMemoryState).toBe('number');
    expect(typeof bridge.progressionState).toBe('number');
    expect(bridge.resolutionClass).toBeDefined();
  });
});
