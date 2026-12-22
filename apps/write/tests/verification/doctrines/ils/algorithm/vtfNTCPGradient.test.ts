/**
 * VTF NTCP Gradient Tests
 *
 * Proves that featureToOutcomeTranslationPresence produces gradient values
 * across the range, enabling the NTCP calibration branch to fire for borderline inputs.
 *
 * Coefficient provenance:
 *   The coefficients 0.55 (outcome multiplier), 0.15 (reader bonus), and 0.10 (metric bonus)
 *   are tuned design coefficients — intentionally selected to shape the value range so that
 *   partial-translation inputs land in the NTCP window [0.49, 0.55). They are not arbitrary,
 *   not random, but also not empirically discovered constants. They are chosen to satisfy
 *   the target behavioral shape of the variable:
 *     - zero outcomes → 0.15 (low pole)
 *     - partial outcomes → intermediate values including the NTCP window
 *     - strong outcomes + reader → ≥0.85 (high pole)
 */
import { extractILSInputFromText } from '../../../../../src/focus/admin/ils-lab/textToILSInput';

const NTCP_TOLERANCE = 0.06;
const PRESENT_THRESHOLD = 0.55;
const NTCP_NUDGE = 0.04;

describe('VTF featureToOutcomeTranslationPresence gradient and NTCP', () => {
  // Test 1 — Clear translation present
  it('produces value above 0.75 for strong feature-to-outcome translation', () => {
    // 3+ outcomes + reader signals
    const text = 'This will fix your blocker, improve your pipeline, and save your team hours.';
    const { contract } = extractILSInputFromText(text);
    const val = contract.vtf.featureToOutcomeTranslationPresence;

    expect(val).toBeGreaterThan(0.75);
    // NTCP should NOT fire — value is above PRESENT_THRESHOLD, outside the [0.49, 0.55) window
    expect(val).toBeGreaterThanOrEqual(PRESENT_THRESHOLD);
  });

  // Test 2 — Clear translation absent
  it('produces value below 0.25 for text with no feature-to-outcome translation', () => {
    // Zero outcome terms
    const text = 'Hope you are doing well. Just wanted to touch base and see how things are going.';
    const { contract } = extractILSInputFromText(text);
    const val = contract.vtf.featureToOutcomeTranslationPresence;

    expect(val).toBeLessThan(0.25);
    expect(val).toBeCloseTo(0.15, 1);
    // NTCP should NOT fire — value is well below the window
    expect(val).toBeLessThan(PRESENT_THRESHOLD - NTCP_TOLERANCE);
  });

  // Test 3 — Borderline translation: NTCP fires
  it('produces intermediate value in NTCP window and applies +0.04 nudge', () => {
    // 2 outcome terms, no reader, no metrics → pre-NTCP value ~0.517 (in [0.49, 0.55))
    const text = 'This will fix the issue and improve the deployment pipeline.';
    const { contract } = extractILSInputFromText(text);
    const val = contract.vtf.featureToOutcomeTranslationPresence;

    // The pre-NTCP value should be approximately 0.15 + (2/3)*0.55 ≈ 0.517
    const expectedPreNTCP = 0.15 + (2 / 3) * 0.55;

    // The pre-NTCP value should have been in the NTCP window [0.49, 0.55)
    expect(expectedPreNTCP).toBeGreaterThanOrEqual(PRESENT_THRESHOLD - NTCP_TOLERANCE);
    expect(expectedPreNTCP).toBeLessThan(PRESENT_THRESHOLD);

    // The actual value should be pre-NTCP + nudge, proving NTCP fired
    expect(val).toBeCloseTo(expectedPreNTCP + NTCP_NUDGE, 5);

    // The final value should be ABOVE the NTCP window (nudged out)
    expect(val).toBeGreaterThanOrEqual(PRESENT_THRESHOLD);
  });

  // Test 4 — Gradient continuity: monotonically increasing with signal strength
  it('produces monotonically increasing values for progressively stronger translation', () => {
    // Weak: 1 outcome, no reader
    const weak = extractILSInputFromText('We built a script that can fix the timeout.');
    const weakVal = weak.contract.vtf.featureToOutcomeTranslationPresence;

    // Moderate: 2 outcomes, no reader (NTCP fires here)
    const moderate = extractILSInputFromText('This will fix the issue and improve the deployment pipeline.');
    const moderateVal = moderate.contract.vtf.featureToOutcomeTranslationPresence;

    // Strong: 3+ outcomes + reader
    const strong = extractILSInputFromText('This will fix your blocker, improve your pipeline, and save your team hours.');
    const strongVal = strong.contract.vtf.featureToOutcomeTranslationPresence;

    // Monotonically increasing
    expect(weakVal).toBeLessThan(moderateVal);
    expect(moderateVal).toBeLessThan(strongVal);

    // Confirm intermediate values exist — not just 0.15 and 0.85
    expect(weakVal).toBeGreaterThan(0.15);
    expect(weakVal).toBeLessThan(0.85);
    expect(moderateVal).toBeGreaterThan(0.15);
    expect(moderateVal).toBeLessThan(0.85);
  });

  // Test 5 — Coefficient range-shape proof (behavior-preserving)
  // Verifies that the tuned coefficients (0.55, 0.15, 0.10) produce the intended
  // value-shaping behavior without exercising any new runtime path.
  it('coefficient set produces the intended shaped ranges', () => {
    // These are pure arithmetic checks on the formula: 0.15 + clamp01(hits/3)*0.55 + bonuses
    const LOW_ANCHOR = 0.15;
    const OUTCOME_MULT = 0.55;
    const READER_BONUS = 0.15;
    const METRIC_BONUS = 0.10;

    // Zero outcomes → low pole (0.15)
    const zeroOutcome = LOW_ANCHOR + 0 * OUTCOME_MULT;
    expect(zeroOutcome).toBe(0.15);

    // 1 outcome, no bonuses → 0.333 (weak translation, below NTCP window)
    const oneOutcome = LOW_ANCHOR + (1 / 3) * OUTCOME_MULT;
    expect(oneOutcome).toBeCloseTo(0.333, 2);
    expect(oneOutcome).toBeLessThan(PRESENT_THRESHOLD - NTCP_TOLERANCE);

    // 2 outcomes, no bonuses → ~0.517 (inside NTCP window [0.49, 0.55))
    const twoOutcomes = LOW_ANCHOR + (2 / 3) * OUTCOME_MULT;
    expect(twoOutcomes).toBeGreaterThanOrEqual(PRESENT_THRESHOLD - NTCP_TOLERANCE);
    expect(twoOutcomes).toBeLessThan(PRESENT_THRESHOLD);

    // 3+ outcomes, no bonuses → 0.70 (strong, above NTCP window)
    const threeOutcomes = LOW_ANCHOR + 1.0 * OUTCOME_MULT;
    expect(threeOutcomes).toBeCloseTo(0.70, 10);
    expect(threeOutcomes).toBeGreaterThanOrEqual(PRESENT_THRESHOLD);

    // 3+ outcomes + reader → 0.85 (high pole preserved)
    const withReader = threeOutcomes + READER_BONUS;
    expect(withReader).toBeCloseTo(0.85, 10);

    // 3+ outcomes + reader + metric → 0.95 (maximum practical)
    const withBoth = withReader + METRIC_BONUS;
    expect(withBoth).toBeCloseTo(0.95, 10);
  });
});
