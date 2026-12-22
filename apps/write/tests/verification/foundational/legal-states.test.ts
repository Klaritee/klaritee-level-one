import { LEGAL_EVIDENCE_STATES, LEGAL_TRUTH_STATES, isLegalEvidenceState, isLegalTruthState } from '../../../src/verification/core/legalStates';
import { assertLegalEvidenceState } from '../../../src/verification/invariants/assertLegalEvidenceState';
import { assertLegalTruthState } from '../../../src/verification/invariants/assertLegalTruthState';

describe('legal states law', () => {
  test('evidence states are canonical and validated', () => {
    expect(LEGAL_EVIDENCE_STATES).toEqual([
      'PRESENT', 'ABSENT_EXPECTED', 'ABSENT_ACCEPTABLE', 'MISALIGNED', 'SUPPRESSED', 'FRAGMENTED', 'CONFLICTING', 'INSUFFICIENT_SCOPE',
    ]);
    expect(isLegalEvidenceState('PRESENT')).toBe(true);
    expect(() => assertLegalEvidenceState('PRESENT')).not.toThrow();
  });

  test('truth states are canonical and validated', () => {
    expect(LEGAL_TRUTH_STATES).toEqual(['TRUE', 'FALSE', 'BLOCKED']);
    expect(isLegalTruthState('BLOCKED')).toBe(true);
    expect(() => assertLegalTruthState('BLOCKED')).not.toThrow();
  });

  test('illegal states are rejected', () => {
    expect(isLegalEvidenceState('UNKNOWN')).toBe(false);
    expect(isLegalTruthState('MAYBE')).toBe(false);
    expect(() => assertLegalEvidenceState('UNKNOWN')).toThrow();
    expect(() => assertLegalTruthState('MAYBE')).toThrow();
  });
});
