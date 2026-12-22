import { runMTEKernel } from '../../../../../src/verification/doctrines/mte/engine/runMTEKernel';
import { sampleHighIntegrity, sampleFailure } from '../fixtures';

describe('runMTEKernel', () => {
  it('produces doctrine packet with correct doctrineId', () => {
    expect(runMTEKernel(sampleHighIntegrity()).doctrineId).toBe('MTE');
  });

  it('produces all 19 variable outputs', () => {
    const result = runMTEKernel(sampleHighIntegrity());
    for (const key of ['CLARITY', 'RECIPROCITY', 'CONTINUITY', 'EMOTION', 'ACTION', 'POSITION', 'TENSION', 'EFFICIENCY', 'MTT', 'DMD', 'MTP', 'MRC', 'MH', 'MCI_PROXY', 'DELTA', 'TRADEOFF', 'PING', 'ESCROW', 'CATALYST']) {
      expect(result.variables[key]).toBeDefined();
    }
  });

  it('exposes contributions breakdown', () => {
    const result = runMTEKernel(sampleHighIntegrity());
    for (const key of ['clarity', 'reciprocity', 'continuity', 'emotion', 'action', 'position', 'tension', 'efficiency'] as const) {
      expect(typeof result.contributions[key]).toBe('number');
    }
  });

  it('high integrity produces stable or high band', () => {
    const result = runMTEKernel(sampleHighIntegrity());
    expect(['Stable', 'High Integrity Transfer']).toContain(result.band);
  });

  it('failure produces failure band', () => {
    const result = runMTEKernel(sampleFailure());
    expect(result.band).toBe('Failure');
    expect(result.doctrineReasonCodes).toContain('MTE_TRANSFER_FAILURE');
  });

  it('high integrity fires transfer-survived', () => {
    const result = runMTEKernel(sampleHighIntegrity());
    expect(result.doctrineReasonCodes).toContain('MTE_TRANSFER_SURVIVED');
  });

  it('failure fires composite collapse and deficit codes', () => {
    const result = runMTEKernel(sampleFailure());
    expect(result.doctrineReasonCodes).toContain('MTE_COMPOSITE_COLLAPSE');
    expect(result.doctrineReasonCodes).toContain('MTE_CHAIN_INTEGRITY_WEAK');
    expect(result.doctrineReasonCodes).toContain('MTE_REPLAY_STABILITY_WEAK');
  });

  it('baton is populated', () => {
    const result = runMTEKernel(sampleHighIntegrity());
    const baton = result.baton as Record<string, unknown>;
    expect(baton.doctrineId).toBe('MTE');
    expect(typeof baton.transferState).toBe('number');
    expect(typeof baton.replayStabilityState).toBe('number');
    expect(typeof baton.escrowIntegrityState).toBe('number');
    expect(typeof baton.catalystState).toBe('number');
  });

  it('audit contains tensor and replay/escrow/catalyst', () => {
    const result = runMTEKernel(sampleHighIntegrity());
    const audit = result.audit as Record<string, unknown>;
    expect(audit.tensor).toBeDefined();
    expect(audit.dominant_deficit).toBeDefined();
    expect(typeof audit.replay_stability).toBe('number');
    expect(typeof audit.escrow_integrity).toBe('number');
    expect(typeof audit.catalyst_factor).toBe('number');
    expect(audit.improvement_guidance).toBeDefined();
  });

  it('explanation is non-empty', () => {
    expect(runMTEKernel(sampleHighIntegrity()).explanation).toContain('MTE final score');
  });

  it('DMD score uses tensor value, not hardcoded 1', () => {
    const result = runMTEKernel(sampleHighIntegrity());
    expect(result.variables.DMD.score).toBeLessThan(1);
  });
});
