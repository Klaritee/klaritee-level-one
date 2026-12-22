import { runFVRKernel } from '../../../../../src/verification/doctrines/fvr/engine/runFVRKernel';
import { sampleHighEfficiency, sampleRejectionLikely } from '../fixtures';

const LEGAL_EVIDENCE = ['PRESENT', 'ABSENT_EXPECTED', 'ABSENT_ACCEPTABLE', 'MISALIGNED', 'SUPPRESSED', 'FRAGMENTED', 'CONFLICTING', 'INSUFFICIENT_SCOPE'];
const LEGAL_TRUTH = ['TRUE', 'FALSE', 'BLOCKED'];

describe('runFVRKernel', () => {
  it('produces doctrine packet with correct doctrineId', () => {
    const result = runFVRKernel(sampleHighEfficiency());
    expect(result.doctrineId).toBe('FVR');
  });

  it('produces all 15 variable outputs', () => {
    const result = runFVRKernel(sampleHighEfficiency());
    for (const key of ['TF', 'CF', 'EF', 'RF', 'DF', 'IV', 'RV', 'OV', 'UV', 'FRICTION', 'VALUE', 'FVT', 'DELTA', 'TRADEOFF', 'EFFICIENCY_PRESSURE']) {
      expect(result.variables[key]).toBeDefined();
    }
  });

  it('core variables have legal evidence and truth states', () => {
    const result = runFVRKernel(sampleHighEfficiency());
    for (const key of ['TF', 'CF', 'EF', 'RF', 'DF', 'IV', 'RV', 'OV', 'UV']) {
      expect(LEGAL_EVIDENCE).toContain(result.variables[key].evidenceState);
      expect(LEGAL_TRUTH).toContain(result.variables[key].truthState);
    }
  });

  it('high efficiency produces correct band', () => {
    const result = runFVRKernel(sampleHighEfficiency());
    expect(result.fvr).toBeLessThan(0.50);
    expect(result.band).toBe('High Efficiency');
  });

  it('rejection likely produces correct band', () => {
    const result = runFVRKernel(sampleRejectionLikely());
    expect(result.fvr).toBeGreaterThan(1.50);
    expect(result.band).toBe('Rejection Likely');
  });

  it('high efficiency fires value-exceeds-effort codes', () => {
    const result = runFVRKernel(sampleHighEfficiency());
    expect(result.doctrineReasonCodes).toContain('FVR_HIGH_EFFICIENCY');
    expect(result.doctrineReasonCodes).toContain('FVR_VALUE_EXCEEDS_EFFORT');
  });

  it('rejection likely fires friction-dominant codes', () => {
    const result = runFVRKernel(sampleRejectionLikely());
    expect(result.doctrineReasonCodes).toContain('FVR_REJECTION_LIKELY');
    expect(result.doctrineReasonCodes).toContain('FVR_FRICTION_DOMINANT');
  });

  it('baton is populated', () => {
    const result = runFVRKernel(sampleHighEfficiency());
    const baton = result.baton as Record<string, unknown>;
    expect(baton.doctrineId).toBe('FVR');
    expect(typeof baton.frictionState).toBe('number');
    expect(typeof baton.valueState).toBe('number');
    expect(typeof baton.ratioState).toBe('number');
    expect(typeof baton.timeFrictionState).toBe('number');
  });

  it('audit packet contains friction/value/classification', () => {
    const result = runFVRKernel(sampleHighEfficiency());
    const audit = result.audit as Record<string, unknown>;
    expect(typeof audit.FVR).toBe('number');
    expect(typeof audit.friction).toBe('number');
    expect(typeof audit.value).toBe('number');
    expect(typeof audit.classification).toBe('string');
    expect(audit.improvement_guidance).toBeDefined();
  });

  it('explanation is non-empty', () => {
    const result = runFVRKernel(sampleHighEfficiency());
    expect(result.explanation).toContain('FVR score');
  });

  it('resolution class is valid', () => {
    const result = runFVRKernel(sampleHighEfficiency());
    expect(['HIGH_EFFICIENCY', 'ACCEPTABLE', 'INEFFICIENT', 'REJECTION_LIKELY', 'BLOCKED']).toContain(result.resolutionClass);
  });

  it('friction-dominant detection works', () => {
    const result = runFVRKernel(sampleRejectionLikely());
    expect(result.friction).toBeGreaterThan(result.value);
    expect(result.doctrineReasonCodes).toContain('FVR_FRICTION_DOMINANT');
  });

  it('high friction variables fire reason codes', () => {
    const result = runFVRKernel(sampleRejectionLikely());
    expect(result.doctrineReasonCodes).toContain('FVR_HIGH_TIME_FRICTION');
    expect(result.doctrineReasonCodes).toContain('FVR_HIGH_COGNITIVE_FRICTION');
    expect(result.doctrineReasonCodes).toContain('FVR_HIGH_EXECUTION_FRICTION');
  });

  it('high value variables fire reason codes', () => {
    const result = runFVRKernel(sampleHighEfficiency());
    expect(result.doctrineReasonCodes).toContain('FVR_STRONG_INFORMATIONAL_VALUE');
    expect(result.doctrineReasonCodes).toContain('FVR_STRONG_RELEVANCE_VALUE');
    expect(result.doctrineReasonCodes).toContain('FVR_STRONG_OUTCOME_VALUE');
  });
});
