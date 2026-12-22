import { runESGKernel } from '../../../../../src/verification/doctrines/esg/engine/runESGKernel';
import { sampleHighPrecision, sampleGenericEmotion } from '../fixtures';

const LEGAL_EVIDENCE = ['PRESENT', 'ABSENT_EXPECTED', 'ABSENT_ACCEPTABLE', 'MISALIGNED', 'SUPPRESSED', 'FRAGMENTED', 'CONFLICTING', 'INSUFFICIENT_SCOPE'];
const LEGAL_TRUTH = ['TRUE', 'FALSE', 'BLOCKED'];

describe('runESGKernel', () => {
  it('produces doctrine packet with correct doctrineId', () => {
    const result = runESGKernel(sampleHighPrecision());
    expect(result.doctrineId).toBe('ESG');
  });

  it('produces all 15 variable outputs', () => {
    const result = runESGKernel(sampleHighPrecision());
    for (const key of ['EP', 'SF', 'RMA', 'NST', 'GE', 'EM', 'EI', 'EST', 'DED', 'ECP', 'ERC', 'EH', 'EGV', 'DELTA', 'TRADEOFF']) {
      expect(result.variables[key]).toBeDefined();
      expect(typeof result.variables[key].score).toBe('number');
    }
  });

  it('core variables have legal evidence and truth states', () => {
    const result = runESGKernel(sampleHighPrecision());
    for (const key of ['EP', 'SF', 'RMA', 'NST', 'GE', 'EM', 'EI']) {
      expect(LEGAL_EVIDENCE).toContain(result.variables[key].evidenceState);
      expect(LEGAL_TRUTH).toContain(result.variables[key].truthState);
    }
  });

  it('high precision produces correct band', () => {
    const result = runESGKernel(sampleHighPrecision());
    expect(result.esgFinal).toBeGreaterThan(0.20);
    expect(['Weak Specificity', 'Moderate Specificity', 'High Specificity', 'Precision Emotion']).toContain(result.band);
  });

  it('generic emotion produces low band', () => {
    const result = runESGKernel(sampleGenericEmotion());
    expect(result.esgFinal).toBeLessThan(0.10);
    expect(result.band).toBe('Generic Emotion');
  });

  it('generic emotion produces reason codes', () => {
    const result = runESGKernel(sampleGenericEmotion());
    expect(result.doctrineReasonCodes.length).toBeGreaterThan(0);
    expect(result.doctrineReasonCodes).toContain('ESG_GENERIC_LANGUAGE');
  });

  it('baton is populated with doctrine-specific fields', () => {
    const result = runESGKernel(sampleHighPrecision());
    const baton = result.baton as Record<string, unknown>;
    expect(baton.doctrineId).toBe('ESG');
    expect(typeof baton.emotionalPrecisionState).toBe('number');
    expect(typeof baton.situationalFitState).toBe('number');
    expect(typeof baton.readerMirrorState).toBe('number');
    expect(typeof baton.authenticityState).toBe('number');
    expect(typeof baton.mismatchState).toBe('number');
    expect(typeof baton.inflationState).toBe('number');
    expect(typeof baton.resolutionClass).toBe('string');
  });

  it('audit packet contains tensor and dominant deficit', () => {
    const result = runESGKernel(sampleHighPrecision());
    const audit = result.audit as Record<string, unknown>;
    expect(audit.score).toBeDefined();
    expect(audit.tensor).toBeDefined();
    expect(audit.dominant_deficit).toBeDefined();
    expect(audit.improvement_guidance).toBeDefined();
    expect(audit.shift_summary).toBeDefined();
  });

  it('explanation is non-empty', () => {
    const result = runESGKernel(sampleHighPrecision());
    expect(typeof result.explanation).toBe('string');
    expect(result.explanation.length).toBeGreaterThan(0);
    expect(result.explanation).toContain('ESG final score');
  });

  it('resolution class is valid', () => {
    const result = runESGKernel(sampleHighPrecision());
    expect(['PRECISE', 'GROUNDED', 'PARTIAL', 'WEAK', 'GENERIC', 'BLOCKED']).toContain(result.resolutionClass);
  });

  it('variables have explanations and baton contributions', () => {
    const result = runESGKernel(sampleHighPrecision());
    for (const key of ['EP', 'SF', 'RMA', 'NST']) {
      expect(result.variables[key].explanation.length).toBeGreaterThan(0);
      expect(Object.keys(result.variables[key].batonContribution).length).toBeGreaterThan(0);
    }
  });
});
