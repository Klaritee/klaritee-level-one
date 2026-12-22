import { runRTIAlgorithm } from '../../../../../src/verification/doctrines/rti/engine/runRTIAlgorithm';
import { sampleExtractiveInput, sampleReciprocalInput } from '../fixtures';

const LEGAL_EVIDENCE_STATES = ['PRESENT', 'ABSENT_EXPECTED', 'ABSENT_ACCEPTABLE', 'MISALIGNED', 'SUPPRESSED', 'FRAGMENTED', 'CONFLICTING', 'INSUFFICIENT_SCOPE'];
const LEGAL_TRUTH_STATES = ['TRUE', 'FALSE', 'BLOCKED'];

describe('runRTIAlgorithm', () => {
  it('produces all 9 variable outputs for extractive input', () => {
    const output = runRTIAlgorithm(sampleExtractiveInput());
    for (const key of ['vba', 'rr', 'ap', 'lfm', 'ar', 'ad', 'ep', 'of', 'pv'] as const) {
      const v = output[key];
      expect(v.variableId).toBeDefined();
      expect(typeof v.score).toBe('number');
      expect(v.score).toBeGreaterThanOrEqual(0);
      expect(v.score).toBeLessThanOrEqual(1);
    }
  });

  it('every variable has a legal evidence state', () => {
    const output = runRTIAlgorithm(sampleExtractiveInput());
    for (const v of Object.values(output)) {
      expect(LEGAL_EVIDENCE_STATES).toContain(v.evidenceState);
    }
  });

  it('every variable has a legal truth state', () => {
    const output = runRTIAlgorithm(sampleExtractiveInput());
    for (const v of Object.values(output)) {
      expect(LEGAL_TRUTH_STATES).toContain(v.truthState);
    }
  });

  it('extractive input produces low positive scores and high risk scores', () => {
    const output = runRTIAlgorithm(sampleExtractiveInput());
    expect(output.vba.score).toBeLessThan(0.20);
    expect(output.rr.score).toBeLessThan(0.20);
    expect(output.ep.score).toBeGreaterThan(0.50);
    expect(output.ad.score).toBeGreaterThan(0.30);
  });

  it('reciprocal input produces high positive scores and low risk scores', () => {
    const output = runRTIAlgorithm(sampleReciprocalInput());
    expect(output.vba.score).toBeGreaterThan(0.50);
    expect(output.rr.score).toBeGreaterThan(0.50);
    expect(output.ep.score).toBeLessThan(0.20);
  });

  it('variable outputs include explanation, subcomponentReadout, and thresholdReadout', () => {
    const output = runRTIAlgorithm(sampleReciprocalInput());
    for (const v of Object.values(output)) {
      expect(typeof v.explanation).toBe('string');
      expect(v.explanation.length).toBeGreaterThan(0);
      expect(typeof v.subcomponentReadout).toBe('object');
      expect(Array.isArray(v.thresholdReadout)).toBe(true);
      expect(v.thresholdReadout.length).toBeGreaterThan(0);
    }
  });

  it('variable outputs include legalClaim and blockingReason', () => {
    const output = runRTIAlgorithm(sampleExtractiveInput());
    for (const v of Object.values(output)) {
      expect(typeof v.legalClaim).toBe('boolean');
      if (v.truthState === 'BLOCKED') {
        expect(v.legalClaim).toBe(false);
        expect(typeof v.blockingReason).toBe('string');
      } else {
        expect(v.legalClaim).toBe(true);
        expect(v.blockingReason).toBeNull();
      }
    }
  });

  it('reason codes are emitted for extractive variables', () => {
    const output = runRTIAlgorithm(sampleExtractiveInput());
    expect(output.vba.reasons.length).toBeGreaterThan(0);
    expect(output.ep.reasons.length).toBeGreaterThan(0);
  });

  it('no reason codes for healthy reciprocal variables', () => {
    const output = runRTIAlgorithm(sampleReciprocalInput());
    expect(output.vba.reasons.length).toBe(0);
    expect(output.rr.reasons.length).toBe(0);
    expect(output.ep.reasons.length).toBe(0);
  });

  it('absence refs populated for ABSENT_EXPECTED variables', () => {
    const output = runRTIAlgorithm(sampleExtractiveInput());
    const absentVars = Object.values(output).filter(v => v.evidenceState === 'ABSENT_EXPECTED');
    for (const v of absentVars) {
      expect(v.absenceRefs.length).toBeGreaterThan(0);
    }
  });
});
