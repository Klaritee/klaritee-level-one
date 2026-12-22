/**
 * RTI AOR (Absence-of-Recognition) Penalty Wiring Tests
 *
 * Proves that absenceOfRecognitionPenalty from textToRTIInput is consumed by
 * computeRTI_RR and affects rr.score and downstream reason codes.
 */
import { extractRTIInputFromText } from '../../../../src/focus/admin/rti-lab/textToRTIInput';
import { runRTIKernel } from '../../../../src/verification/doctrines/rti/engine/runRTIKernel';
import { computeRTI_RR } from '../../../../src/scoring/primitives/rti/computeRTIComponents';

describe('RTI AOR penalty wiring', () => {
  // Test 1 — Ask present, recognition absent, readerHits < 3: penalty = 0.65
  it('applies max penalty (0.65) for ask-heavy text with context but no reader recognition', () => {
    // Text: has asks ("reply", "approve", "confirm"), context ("following up", "staging"),
    // but zero recognition signals and fewer than 3 "you/your" hits
    const text = 'Following up on the staging issue. Reply approve to move forward. Confirm the timeline by Friday.';
    const { contract } = extractRTIInputFromText(text);

    // Confirm the penalty is at its highest value
    expect(contract.rr.absenceOfRecognitionPenalty).toBeCloseTo(0.65, 1);

    // Compute RR with and without the penalty to prove it matters
    const rrWithPenalty = computeRTI_RR(contract.rr);
    const rrWithMinimal = computeRTI_RR({ ...contract.rr, absenceOfRecognitionPenalty: 0.05 });
    expect(rrWithPenalty).toBeLessThan(rrWithMinimal);

    // Run full kernel and verify rr.score reflects the penalty
    const result = runRTIKernel(contract);
    expect(result.variables.rr.score).toBe(rrWithPenalty);
  });

  // Test 2 — Ask present, recognition absent, readerHits >= 3: penalty = 0.35
  it('applies medium penalty (0.35) when asks present, no recognition, but readerHits >= 3', () => {
    // Text: has asks but no recognition signals; does have multiple "you/your" (>= 3)
    const text = 'As discussed, you should review the document and reply with your approval. You can confirm by Thursday.';
    const { contract } = extractRTIInputFromText(text);

    // Confirm medium penalty
    expect(contract.rr.absenceOfRecognitionPenalty).toBeCloseTo(0.35, 1);

    const rrWithPenalty = computeRTI_RR(contract.rr);
    const rrWithMinimal = computeRTI_RR({ ...contract.rr, absenceOfRecognitionPenalty: 0.05 });
    expect(rrWithPenalty).toBeLessThan(rrWithMinimal);
  });

  // Test 3 — Ask present, recognition present: penalty = 0.05 (minimum)
  it('applies minimal penalty (0.05) when recognition signals are present', () => {
    // Text: has asks AND recognition signals ("your team", "your pipeline")
    const text = 'Following up on your team deployment. Your pipeline is blocked. Reply approve to unblock your staging.';
    const { contract } = extractRTIInputFromText(text);

    // Confirm minimum penalty
    expect(contract.rr.absenceOfRecognitionPenalty).toBeCloseTo(0.05, 1);

    // With minimal penalty, score should be close to score with zero penalty
    const rrWithPenalty = computeRTI_RR(contract.rr);
    const rrWithZero = computeRTI_RR({ ...contract.rr, absenceOfRecognitionPenalty: 0 });
    expect(Math.abs(rrWithPenalty - rrWithZero)).toBeLessThan(0.01);
  });

  // Test 4 — No ask present: penalty = 0.05 (minimum)
  it('applies minimal penalty (0.05) when no ask is present', () => {
    // Text: no ask signals at all
    const text = 'Hope you are doing well. Just wanted to touch base and see how things are going.';
    const { contract } = extractRTIInputFromText(text);

    // No ask → minimum penalty
    expect(contract.rr.absenceOfRecognitionPenalty).toBeCloseTo(0.05, 1);

    // Score should not be degraded by AOR when no ask was made
    const rrWithPenalty = computeRTI_RR(contract.rr);
    const rrWithZero = computeRTI_RR({ ...contract.rr, absenceOfRecognitionPenalty: 0 });
    expect(Math.abs(rrWithPenalty - rrWithZero)).toBeLessThan(0.01);
  });

  // Test 5 — Downstream reason code fires: RTI_READER_RECOGNITION_ABSENT
  it('fires RTI_READER_RECOGNITION_ABSENT for ask-heavy, recognition-absent text', () => {
    // Text: asks + context but no recognition → high AOR penalty → low RR → reason code fires
    const text = 'Following up on the staging issue. Reply approve to move forward. Confirm the timeline by Friday.';
    const { contract } = extractRTIInputFromText(text);

    expect(contract.rr.absenceOfRecognitionPenalty).toBeCloseTo(0.65, 1);

    const result = runRTIKernel(contract);

    // The RR score must be low enough to fire RTI_READER_RECOGNITION_ABSENT (threshold: RR < 0.25)
    expect(result.variables.rr.score).toBeLessThan(0.25);

    // The reason code must fire at the variable level
    expect(result.variables.rr.reasons).toContain('RTI_READER_RECOGNITION_ABSENT');

    // The reason code must fire at the doctrine level
    expect(result.doctrinePacket.doctrineReasonCodes).toContain('RTI_READER_RECOGNITION_ABSENT');
  });
});
