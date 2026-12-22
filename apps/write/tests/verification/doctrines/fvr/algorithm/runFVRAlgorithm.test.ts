import { runFVRAlgorithm } from '../../../../../src/verification/doctrines/fvr/engine/runFVRAlgorithm';
import { sampleHighEfficiency, sampleRejectionLikely } from '../fixtures';

describe('runFVRAlgorithm', () => {
  it('returns all scores', () => {
    const result = runFVRAlgorithm(sampleHighEfficiency());
    for (const key of ['TF', 'CF', 'EF', 'RF', 'DF', 'IV', 'RV', 'OV', 'UV', 'friction', 'value', 'fvr'] as const) {
      expect(typeof result[key]).toBe('number');
    }
  });

  it('high efficiency produces low FVR ratio', () => {
    const result = runFVRAlgorithm(sampleHighEfficiency());
    expect(result.fvr).toBeLessThan(0.50);
    expect(result.value).toBeGreaterThan(result.friction);
  });

  it('rejection likely produces high FVR ratio', () => {
    const result = runFVRAlgorithm(sampleRejectionLikely());
    expect(result.fvr).toBeGreaterThan(1.50);
    expect(result.friction).toBeGreaterThan(result.value);
  });

  it('friction formula uses correct weights', () => {
    const result = runFVRAlgorithm(sampleHighEfficiency());
    const expected = result.TF * 0.25 + result.CF * 0.20 + result.EF * 0.20 + result.RF * 0.20 + result.DF * 0.15;
    expect(result.friction).toBeCloseTo(expected, 10);
  });

  it('value formula uses correct weights', () => {
    const result = runFVRAlgorithm(sampleHighEfficiency());
    const expected = result.IV * 0.30 + result.RV * 0.30 + result.OV * 0.25 + result.UV * 0.15;
    expect(result.value).toBeCloseTo(expected, 10);
  });

  it('safe epsilon division prevents NaN on zero value', () => {
    const input = sampleRejectionLikely();
    input.IV = { newInformationPresence: 0, clarityGainPresence: 0, usefulSpecificityPresence: 0, signalDensityPresence: 0 };
    input.RV = { readerNeedAlignment: 0, contextualFit: 0, situationalRelevance: 0, roleMatchedValuePresence: 0 };
    input.OV = { outcomeClarity: 0, resolutionValue: 0, progressionValue: 0, actionBenefitPresence: 0 };
    input.UV = { uncertaintyReduction: 0, decisionConfidenceGain: 0, ambiguityRemoval: 0, nextStepPredictabilityGain: 0 };
    const result = runFVRAlgorithm(input);
    expect(Number.isFinite(result.fvr)).toBe(true);
    expect(Number.isNaN(result.fvr)).toBe(false);
  });

  it('FVT tensor has friction and value', () => {
    const result = runFVRAlgorithm(sampleHighEfficiency());
    expect(typeof result.FVT.friction).toBe('number');
    expect(typeof result.FVT.value).toBe('number');
  });
});
