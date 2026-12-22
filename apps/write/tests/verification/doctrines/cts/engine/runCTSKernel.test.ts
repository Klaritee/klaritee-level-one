import { runCTSKernel } from '../../../../../src/verification/doctrines/cts/engine/runCTSKernel';
import { sampleStrongContinuity, sampleBrokenContinuity } from '../fixtures';

const LEGAL_EVIDENCE = ['PRESENT', 'ABSENT_EXPECTED', 'ABSENT_ACCEPTABLE', 'MISALIGNED', 'SUPPRESSED', 'FRAGMENTED', 'CONFLICTING', 'INSUFFICIENT_SCOPE'];
const LEGAL_TRUTH = ['TRUE', 'FALSE', 'BLOCKED'];

describe('runCTSKernel', () => {
  it('produces doctrine packet with correct doctrineId', () => {
    const result = runCTSKernel(sampleStrongContinuity());
    expect(result.doctrineId).toBe('CTS');
  });

  it('produces all 19 variable outputs', () => {
    const result = runCTSKernel(sampleStrongContinuity());
    for (const key of ['CC', 'RM', 'DTC', 'TC', 'CR', 'GC', 'SP', 'CCP', 'CTT', 'DCD', 'CRC', 'CRW', 'CH', 'CSI', 'CDV', 'SCM', 'CPS', 'CTD', 'CGE']) {
      expect(result.variables[key]).toBeDefined();
      expect(typeof result.variables[key].score).toBe('number');
    }
  });

  it('every core variable has legal evidence and truth states', () => {
    const result = runCTSKernel(sampleStrongContinuity());
    for (const key of ['CC', 'RM', 'DTC', 'TC', 'CR', 'GC', 'SP']) {
      expect(LEGAL_EVIDENCE).toContain(result.variables[key].evidenceState);
      expect(LEGAL_TRUTH).toContain(result.variables[key].truthState);
    }
  });

  it('strong continuity produces high ctsFinal and correct band', () => {
    const result = runCTSKernel(sampleStrongContinuity());
    expect(result.ctsFinal).toBeGreaterThan(0.60);
    expect(['Seamless Continuity', 'Strong Continuity']).toContain(result.band);
  });

  it('broken continuity produces low ctsFinal and correct band', () => {
    const result = runCTSKernel(sampleBrokenContinuity());
    expect(result.ctsFinal).toBeLessThan(0.15);
    expect(result.band).toBe('Broken Continuity');
  });

  it('broken continuity produces reason codes', () => {
    const result = runCTSKernel(sampleBrokenContinuity());
    expect(result.doctrineReasonCodes.length).toBeGreaterThan(0);
    expect(result.doctrineReasonCodes).toContain('CTS_CONTEXT_CARRYOVER_WEAK');
    expect(result.doctrineReasonCodes).toContain('CTS_CONTEXT_RESET_PRESENT');
  });

  it('baton is populated', () => {
    const result = runCTSKernel(sampleStrongContinuity());
    expect(result.baton).toBeDefined();
    expect((result.baton as Record<string, unknown>).doctrineId).toBe('CTS');
    expect(typeof (result.baton as Record<string, unknown>).continuityIntegrityState).toBe('number');
  });

  it('explanation is non-empty', () => {
    const result = runCTSKernel(sampleStrongContinuity());
    expect(typeof result.explanation).toBe('string');
    expect(result.explanation.length).toBeGreaterThan(0);
    expect(result.explanation).toContain('CTS final score');
  });

  it('variables have explanations', () => {
    const result = runCTSKernel(sampleStrongContinuity());
    for (const key of ['CC', 'RM', 'DTC', 'TC', 'CR', 'GC', 'SP']) {
      expect(result.variables[key].explanation.length).toBeGreaterThan(0);
    }
  });

  it('resolution class is valid', () => {
    const result = runCTSKernel(sampleStrongContinuity());
    expect(['SEAMLESS', 'STABLE', 'DEGRADED', 'CONTESTED', 'BROKEN', 'BLOCKED']).toContain(result.resolutionClass);
  });
});
