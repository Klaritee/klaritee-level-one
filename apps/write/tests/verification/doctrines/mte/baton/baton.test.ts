import { runMTEKernel } from '../../../../../src/verification/doctrines/mte/engine/runMTEKernel';
import { buildMFDXBridge } from '../../../../../src/verification/doctrines/mte/baton/buildMFDXBridge';
import { sampleHighIntegrity } from '../fixtures';

describe('MTE baton', () => {
  it('baton has correct doctrineId', () => {
    expect((runMTEKernel(sampleHighIntegrity()).baton as Record<string, unknown>).doctrineId).toBe('MTE');
  });

  it('baton contains transfer/replay/escrow/catalyst fields', () => {
    const baton = runMTEKernel(sampleHighIntegrity()).baton as Record<string, unknown>;
    expect(typeof baton.transferState).toBe('number');
    expect(typeof baton.replayStabilityState).toBe('number');
    expect(typeof baton.escrowIntegrityState).toBe('number');
    expect(typeof baton.catalystState).toBe('number');
  });

  it('MFDX bridge contains all contribution fields', () => {
    const result = runMTEKernel(sampleHighIntegrity());
    const baton = result.baton as ReturnType<typeof import('../../../../../src/verification/doctrines/mte/baton/buildMTEBaton').buildMTEBaton>;
    const bridge = buildMFDXBridge(baton, result);
    expect(typeof bridge.transferState).toBe('number');
    expect(typeof bridge.clarityState).toBe('number');
    expect(typeof bridge.reciprocityState).toBe('number');
    expect(typeof bridge.resolutionClass).toBe('string');
    expect(Array.isArray(bridge.doctrineReasonCodeRefs)).toBe(true);
  });
});
