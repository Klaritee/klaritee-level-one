import { runNTIKernel } from '../../../../../src/verification/doctrines/nti/engine/runNTIKernel';
import { sampleHighTension, sampleFlat } from '../fixtures';

const LEGAL_EVIDENCE = ['PRESENT', 'ABSENT_EXPECTED', 'ABSENT_ACCEPTABLE', 'MISALIGNED', 'SUPPRESSED', 'FRAGMENTED', 'CONFLICTING', 'INSUFFICIENT_SCOPE'];
const LEGAL_TRUTH = ['TRUE', 'FALSE', 'BLOCKED'];

describe('runNTIKernel', () => {
  it('produces doctrine packet with correct doctrineId', () => {
    const result = runNTIKernel(sampleHighTension());
    expect(result.doctrineId).toBe('NTI');
  });

  it('produces all 16 variable outputs', () => {
    const result = runNTIKernel(sampleHighTension());
    for (const key of ['TP', 'TR', 'TM', 'TD', 'RS', 'FT', 'TF', 'TS', 'NTT', 'DTD', 'TCP', 'TRC', 'TH', 'TC', 'DELTA', 'TRADEOFF']) {
      expect(result.variables[key]).toBeDefined();
    }
  });

  it('core variables have legal evidence and truth states', () => {
    const result = runNTIKernel(sampleHighTension());
    for (const key of ['TP', 'TR', 'TM', 'TD', 'RS', 'FT', 'TF', 'TS']) {
      expect(LEGAL_EVIDENCE).toContain(result.variables[key].evidenceState);
      expect(LEGAL_TRUTH).toContain(result.variables[key].truthState);
    }
  });

  it('high tension produces correct band', () => {
    const result = runNTIKernel(sampleHighTension());
    expect(result.ntiFinal).toBeGreaterThan(0.20);
    expect(['Weak Tension', 'Partial Tension', 'Strong Tension', 'High Integrity Tension']).toContain(result.band);
  });

  it('flat produces low band', () => {
    const result = runNTIKernel(sampleFlat());
    expect(result.ntiFinal).toBeLessThan(0.10);
    expect(result.band).toBe('Flat');
  });

  it('flat produces no-tension reason codes', () => {
    const result = runNTIKernel(sampleFlat());
    expect(result.doctrineReasonCodes.length).toBeGreaterThan(0);
    expect(result.doctrineReasonCodes).toContain('NTI_NO_TENSION');
  });

  it('high tension produces tension-present reason codes', () => {
    const result = runNTIKernel(sampleHighTension());
    expect(result.doctrineReasonCodes).toContain('NTI_TENSION_PRESENT');
    expect(result.doctrineReasonCodes).toContain('NTI_TENSION_RELEVANT');
    expect(result.doctrineReasonCodes).toContain('NTI_RESOLUTION_PRESENT');
  });

  it('baton is populated', () => {
    const result = runNTIKernel(sampleHighTension());
    const baton = result.baton as Record<string, unknown>;
    expect(baton.doctrineId).toBe('NTI');
    expect(typeof baton.tensionPresenceState).toBe('number');
    expect(typeof baton.tensionRelevanceState).toBe('number');
    expect(typeof baton.tensionMomentumState).toBe('number');
    expect(typeof baton.tensionDirectionState).toBe('number');
    expect(typeof baton.resolutionStructureState).toBe('number');
  });

  it('audit packet contains tensor', () => {
    const result = runNTIKernel(sampleHighTension());
    const audit = result.audit as Record<string, unknown>;
    expect(audit.tensor).toBeDefined();
    expect(audit.dominant_deficit).toBeDefined();
    expect(audit.improvement_guidance).toBeDefined();
  });

  it('explanation is non-empty', () => {
    const result = runNTIKernel(sampleHighTension());
    expect(result.explanation).toContain('NTI final score');
  });

  it('resolution class is valid', () => {
    const result = runNTIKernel(sampleHighTension());
    expect(['HIGH_INTEGRITY', 'STRONG', 'PARTIAL', 'WEAK', 'FLAT', 'BLOCKED']).toContain(result.resolutionClass);
  });

  it('DTD score uses tensor value, not hardcoded 1', () => {
    const result = runNTIKernel(sampleHighTension());
    expect(result.variables.DTD.score).toBeLessThan(1);
    expect(result.variables.DTD.score).toBeGreaterThanOrEqual(0);
  });

  it('no-tension detection works', () => {
    const result = runNTIKernel(sampleFlat());
    expect(result.variables.TP.score).toBeLessThan(0.20);
    expect(result.doctrineReasonCodes).toContain('NTI_NO_TENSION');
  });

  it('false urgency detection works', () => {
    const result = runNTIKernel(sampleFlat());
    expect(result.variables.FT.score).toBeGreaterThan(0.45);
    expect(result.doctrineReasonCodes).toContain('NTI_FALSE_URGENCY');
  });

  it('fragmentation detection works', () => {
    const result = runNTIKernel(sampleFlat());
    expect(result.doctrineReasonCodes).toContain('NTI_TENSION_FRAGMENTED');
  });

  it('weak direction detection works', () => {
    const result = runNTIKernel(sampleFlat());
    expect(result.doctrineReasonCodes).toContain('NTI_DIRECTION_WEAK');
  });

  it('resolution presence detection works', () => {
    const result = runNTIKernel(sampleHighTension());
    expect(result.variables.RS.score).toBeGreaterThan(0.50);
    expect(result.doctrineReasonCodes).toContain('NTI_RESOLUTION_PRESENT');
  });
});
