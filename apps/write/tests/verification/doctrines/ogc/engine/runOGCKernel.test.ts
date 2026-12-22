import { runOGCKernel } from '../../../../../src/verification/doctrines/ogc/engine/runOGCKernel';
import { sampleHighGravity, sampleInert } from '../fixtures';

const LEGAL_EVIDENCE = ['PRESENT', 'ABSENT_EXPECTED', 'ABSENT_ACCEPTABLE', 'MISALIGNED', 'SUPPRESSED', 'FRAGMENTED', 'CONFLICTING', 'INSUFFICIENT_SCOPE'];
const LEGAL_TRUTH = ['TRUE', 'FALSE', 'BLOCKED'];

describe('runOGCKernel', () => {
  it('produces doctrine packet with correct doctrineId', () => {
    const result = runOGCKernel(sampleHighGravity());
    expect(result.doctrineId).toBe('OGC');
  });

  it('produces all 16 variable outputs', () => {
    const result = runOGCKernel(sampleHighGravity());
    for (const key of ['OV', 'TR', 'DE', 'CF', 'PS', 'AP', 'AM', 'OF', 'OGT', 'DGD', 'GCP', 'GRC', 'GH', 'AC', 'DELTA', 'TRADEOFF']) {
      expect(result.variables[key]).toBeDefined();
    }
  });

  it('core variables have legal evidence and truth states', () => {
    const result = runOGCKernel(sampleHighGravity());
    for (const key of ['OV', 'TR', 'DE', 'CF', 'PS', 'AP', 'AM', 'OF']) {
      expect(LEGAL_EVIDENCE).toContain(result.variables[key].evidenceState);
      expect(LEGAL_TRUTH).toContain(result.variables[key].truthState);
    }
  });

  it('high gravity produces correct band', () => {
    const result = runOGCKernel(sampleHighGravity());
    expect(result.ogcFinal).toBeGreaterThan(0.20);
    expect(['Weak Pull', 'Moderate Pull', 'Strong Pull', 'High Gravity']).toContain(result.band);
  });

  it('inert produces low band', () => {
    const result = runOGCKernel(sampleInert());
    expect(result.ogcFinal).toBeLessThan(0.10);
    expect(result.band).toBe('Inert');
  });

  it('inert produces reason codes', () => {
    const result = runOGCKernel(sampleInert());
    expect(result.doctrineReasonCodes.length).toBeGreaterThan(0);
    expect(result.doctrineReasonCodes).toContain('OGC_OUTCOME_MISSING');
  });

  it('baton is populated', () => {
    const result = runOGCKernel(sampleHighGravity());
    const baton = result.baton as Record<string, unknown>;
    expect(baton.doctrineId).toBe('OGC');
    expect(typeof baton.outcomeVisibilityState).toBe('number');
    expect(typeof baton.timingRelevanceState).toBe('number');
    expect(typeof baton.decisionEaseState).toBe('number');
    expect(typeof baton.actionMomentumState).toBe('number');
  });

  it('audit packet contains tensor', () => {
    const result = runOGCKernel(sampleHighGravity());
    const audit = result.audit as Record<string, unknown>;
    expect(audit.tensor).toBeDefined();
    expect(audit.dominant_deficit).toBeDefined();
    expect(audit.improvement_guidance).toBeDefined();
  });

  it('explanation is non-empty', () => {
    const result = runOGCKernel(sampleHighGravity());
    expect(result.explanation).toContain('OGC final score');
  });

  it('resolution class is valid', () => {
    const result = runOGCKernel(sampleHighGravity());
    expect(['GRAVITATIONAL', 'STRONG', 'MODERATE', 'WEAK', 'INERT', 'BLOCKED']).toContain(result.resolutionClass);
  });
});
