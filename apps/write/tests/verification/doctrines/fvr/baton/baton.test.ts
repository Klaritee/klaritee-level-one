import { runFVRKernel } from '../../../../../src/verification/doctrines/fvr/engine/runFVRKernel';
import { buildMTEBridge } from '../../../../../src/verification/doctrines/fvr/baton/buildMTEBridge';
import { sampleHighEfficiency } from '../fixtures';

describe('FVR baton', () => {
  it('baton has correct doctrineId', () => {
    const result = runFVRKernel(sampleHighEfficiency());
    expect((result.baton as Record<string, unknown>).doctrineId).toBe('FVR');
  });

  it('baton contains friction/value/ratio fields', () => {
    const result = runFVRKernel(sampleHighEfficiency());
    const baton = result.baton as Record<string, unknown>;
    expect(typeof baton.frictionState).toBe('number');
    expect(typeof baton.valueState).toBe('number');
    expect(typeof baton.ratioState).toBe('number');
    expect(typeof baton.timeFrictionState).toBe('number');
    expect(typeof baton.cognitiveFrictionState).toBe('number');
    expect(typeof baton.executionFrictionState).toBe('number');
    expect(typeof baton.relationalRiskState).toBe('number');
    expect(typeof baton.decisionFrictionState).toBe('number');
  });

  it('MTE bridge contains required fields', () => {
    const result = runFVRKernel(sampleHighEfficiency());
    const baton = result.baton as ReturnType<typeof import('../../../../../src/verification/doctrines/fvr/baton/buildFVRBaton').buildFVRBaton>;
    const bridge = buildMTEBridge(baton);
    expect(typeof bridge.frictionState).toBe('number');
    expect(typeof bridge.valueState).toBe('number');
    expect(typeof bridge.ratioState).toBe('number');
    expect(typeof bridge.resolutionClass).toBe('string');
    expect(Array.isArray(bridge.doctrineReasonCodeRefs)).toBe(true);
  });
});
