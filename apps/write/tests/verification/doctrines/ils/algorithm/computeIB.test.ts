import { computeIB } from '../../../../../src/verification/doctrines/ils/algorithms/ib/computeIB';
import { sampleInput } from '../fixtures';

describe('computeIB', () => {
  it('returns normalized score and states', () => {
    const out = computeIB({ rgScore:0.8, coScore:0.8, aaScore:0.8, vtfScore:0.8, toScore:0.8, sdScore:0.7, gcScore:0.7, crScore:0.7, earlyZoneFailureConcentration:0.9, contradictionDensity:0.8, missingTranslationBurden:0.8, missingContextBurden:0.8, structuralGhostIntensity:0.8, categorySpecificityFraudIntensity:0.8, unresolvedActionBurden:0.8 });
    expect(out.score).toBeGreaterThanOrEqual(0);
    expect(out.score).toBeLessThanOrEqual(1);
    expect(out.evidenceState).toBeDefined();
    expect(out.truthState).toBeDefined();
  });
});
