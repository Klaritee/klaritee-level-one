import { runRPIKernel } from '../../../../../src/verification/doctrines/rpi/engine/runRPIKernel';
import { samplePrecisionPositioning, sampleMispositioned } from '../fixtures';

const LEGAL_EVIDENCE = ['PRESENT', 'ABSENT_EXPECTED', 'ABSENT_ACCEPTABLE', 'MISALIGNED', 'SUPPRESSED', 'FRAGMENTED', 'CONFLICTING', 'INSUFFICIENT_SCOPE'];
const LEGAL_TRUTH = ['TRUE', 'FALSE', 'BLOCKED'];

describe('runRPIKernel', () => {
  it('produces doctrine packet with correct doctrineId', () => {
    const result = runRPIKernel(samplePrecisionPositioning());
    expect(result.doctrineId).toBe('RPI');
  });

  it('produces all 16 variable outputs', () => {
    const result = runRPIKernel(samplePrecisionPositioning());
    for (const key of ['RA', 'CA', 'PR', 'NP', 'TS', 'SF', 'FL', 'MI', 'RPT', 'DPD', 'PCP', 'PRC', 'PH', 'PDV', 'DELTA', 'TRADEOFF']) {
      expect(result.variables[key]).toBeDefined();
    }
  });

  it('core variables have legal evidence and truth states', () => {
    const result = runRPIKernel(samplePrecisionPositioning());
    for (const key of ['RA', 'CA', 'PR', 'NP', 'TS', 'SF', 'FL', 'MI']) {
      expect(LEGAL_EVIDENCE).toContain(result.variables[key].evidenceState);
      expect(LEGAL_TRUTH).toContain(result.variables[key].truthState);
    }
  });

  it('precision positioning produces correct band', () => {
    const result = runRPIKernel(samplePrecisionPositioning());
    expect(result.rpiFinal).toBeGreaterThan(0.20);
    expect(['Weak Positioning', 'Acceptable', 'Strong Alignment', 'Precision Positioning']).toContain(result.band);
  });

  it('mispositioned produces low band', () => {
    const result = runRPIKernel(sampleMispositioned());
    expect(result.rpiFinal).toBeLessThan(0.10);
    expect(result.band).toBe('Mispositioned');
  });

  it('mispositioned produces reason codes', () => {
    const result = runRPIKernel(sampleMispositioned());
    expect(result.doctrineReasonCodes.length).toBeGreaterThan(0);
    expect(result.doctrineReasonCodes).toContain('RPI_ROLE_MISIDENTIFIED');
  });

  it('baton is populated', () => {
    const result = runRPIKernel(samplePrecisionPositioning());
    const baton = result.baton as Record<string, unknown>;
    expect(baton.doctrineId).toBe('RPI');
    expect(typeof baton.roleAccuracyState).toBe('number');
    expect(typeof baton.contextAlignmentState).toBe('number');
    expect(typeof baton.powerRespectState).toBe('number');
    expect(typeof baton.nonPatronizingState).toBe('number');
  });

  it('audit packet contains tensor', () => {
    const result = runRPIKernel(samplePrecisionPositioning());
    const audit = result.audit as Record<string, unknown>;
    expect(audit.tensor).toBeDefined();
    expect(audit.dominant_deficit).toBeDefined();
    expect(audit.improvement_guidance).toBeDefined();
  });

  it('explanation is non-empty', () => {
    const result = runRPIKernel(samplePrecisionPositioning());
    expect(result.explanation).toContain('RPI final score');
  });

  it('resolution class is valid', () => {
    const result = runRPIKernel(samplePrecisionPositioning());
    expect(['PRECISE', 'STRONG', 'ACCEPTABLE', 'WEAK', 'MISPOSITIONED', 'BLOCKED']).toContain(result.resolutionClass);
  });

  it('DPD score uses tensor value, not hardcoded 1', () => {
    const result = runRPIKernel(samplePrecisionPositioning());
    expect(result.variables.DPD.score).toBeLessThan(1);
    expect(result.variables.DPD.score).toBeGreaterThanOrEqual(0);
  });
});
