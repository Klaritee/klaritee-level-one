import { runNTIKernel } from '../../../../../src/verification/doctrines/nti/engine/runNTIKernel';
import { buildFVRBridge } from '../../../../../src/verification/doctrines/nti/baton/buildFVRBridge';
import { sampleHighTension, sampleFlat } from '../fixtures';

describe('NTI baton', () => {
  it('baton has correct doctrineId', () => {
    const result = runNTIKernel(sampleHighTension());
    expect((result.baton as Record<string, unknown>).doctrineId).toBe('NTI');
  });

  it('baton fields in [0,1]', () => {
    const result = runNTIKernel(sampleHighTension());
    const baton = result.baton as Record<string, unknown>;
    for (const f of ['tensionPresenceState', 'tensionRelevanceState', 'tensionMomentumState', 'tensionDirectionState', 'resolutionStructureState', 'falseTensionState', 'fragmentationState', 'suppressionState']) {
      expect(baton[f] as number).toBeGreaterThanOrEqual(0);
      expect(baton[f] as number).toBeLessThanOrEqual(1);
    }
  });

  it('FVR bridge contains all required fields', () => {
    const result = runNTIKernel(sampleHighTension());
    const baton = result.baton as ReturnType<typeof import('../../../../../src/verification/doctrines/nti/baton/buildNTIBaton').buildNTIBaton>;
    const bridge = buildFVRBridge(baton);
    expect(typeof bridge.tensionPresenceState).toBe('number');
    expect(typeof bridge.tensionRelevanceState).toBe('number');
    expect(typeof bridge.tensionMomentumState).toBe('number');
    expect(typeof bridge.tensionDirectionState).toBe('number');
    expect(typeof bridge.resolutionStructureState).toBe('number');
    expect(typeof bridge.resolutionClass).toBe('string');
    expect(Array.isArray(bridge.doctrineReasonCodeRefs)).toBe(true);
  });
});
