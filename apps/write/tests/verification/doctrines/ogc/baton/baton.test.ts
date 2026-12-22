import { runOGCKernel } from '../../../../../src/verification/doctrines/ogc/engine/runOGCKernel';
import { buildRPIBridge } from '../../../../../src/verification/doctrines/ogc/baton/buildRPIBridge';
import { sampleHighGravity, sampleInert } from '../fixtures';

describe('OGC baton', () => {
  it('baton has correct doctrineId', () => {
    const result = runOGCKernel(sampleHighGravity());
    expect((result.baton as Record<string, unknown>).doctrineId).toBe('OGC');
  });

  it('baton fields in [0,1]', () => {
    const result = runOGCKernel(sampleHighGravity());
    const baton = result.baton as Record<string, unknown>;
    for (const f of ['outcomeVisibilityState', 'timingRelevanceState', 'decisionEaseState', 'consequenceState', 'pathSimplicityState', 'actionMomentumState']) {
      expect(baton[f] as number).toBeGreaterThanOrEqual(0);
      expect(baton[f] as number).toBeLessThanOrEqual(1);
    }
  });

  it('RPI bridge contains all required fields', () => {
    const result = runOGCKernel(sampleHighGravity());
    const baton = result.baton as ReturnType<typeof import('../../../../../src/verification/doctrines/ogc/baton/buildOGCBaton').buildOGCBaton>;
    const bridge = buildRPIBridge(baton);
    expect(typeof bridge.outcomeVisibilityState).toBe('number');
    expect(typeof bridge.actionMomentumState).toBe('number');
    expect(typeof bridge.resolutionClass).toBe('string');
    expect(Array.isArray(bridge.doctrineReasonCodeRefs)).toBe(true);
  });
});
