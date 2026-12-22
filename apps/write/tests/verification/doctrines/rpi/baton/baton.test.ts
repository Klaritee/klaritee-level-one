import { runRPIKernel } from '../../../../../src/verification/doctrines/rpi/engine/runRPIKernel';
import { buildNTIBridge } from '../../../../../src/verification/doctrines/rpi/baton/buildNTIBridge';
import { samplePrecisionPositioning, sampleMispositioned } from '../fixtures';

describe('RPI baton', () => {
  it('baton has correct doctrineId', () => {
    const result = runRPIKernel(samplePrecisionPositioning());
    expect((result.baton as Record<string, unknown>).doctrineId).toBe('RPI');
  });

  it('baton fields in [0,1]', () => {
    const result = runRPIKernel(samplePrecisionPositioning());
    const baton = result.baton as Record<string, unknown>;
    for (const f of ['roleAccuracyState', 'contextAlignmentState', 'powerRespectState', 'nonPatronizingState', 'targetSuppressionState', 'selfFramingBiasState', 'flatteningState', 'misidentificationState']) {
      expect(baton[f] as number).toBeGreaterThanOrEqual(0);
      expect(baton[f] as number).toBeLessThanOrEqual(1);
    }
  });

  it('NTI bridge contains all required fields', () => {
    const result = runRPIKernel(samplePrecisionPositioning());
    const baton = result.baton as ReturnType<typeof import('../../../../../src/verification/doctrines/rpi/baton/buildRPIBaton').buildRPIBaton>;
    const bridge = buildNTIBridge(baton);
    expect(typeof bridge.roleAccuracyState).toBe('number');
    expect(typeof bridge.contextAlignmentState).toBe('number');
    expect(typeof bridge.powerRespectState).toBe('number');
    expect(typeof bridge.nonPatronizingState).toBe('number');
    expect(typeof bridge.targetSuppressionState).toBe('number');
    expect(typeof bridge.resolutionClass).toBe('string');
    expect(Array.isArray(bridge.doctrineReasonCodeRefs)).toBe(true);
  });
});
