import {
  clamp01,
  safeDiv,
  EPSILON,
  computeRTI_VBA,
  computeRTI_RR,
  computeRTI_AP,
  computeRTI_LFM,
  computeRTI_AR,
  computeRTI_AD,
  computeRTI_EP,
  computeRTI_OF,
  computeRTI_PV,
} from '../../../../src/scoring/primitives/rti/computeRTIComponents';

describe('RTI utility functions', () => {
  it('clamp01 clamps below zero', () => {
    expect(clamp01(-0.5)).toBe(0);
  });

  it('clamp01 clamps above one', () => {
    expect(clamp01(1.5)).toBe(1);
  });

  it('clamp01 passes through valid values', () => {
    expect(clamp01(0.5)).toBe(0.5);
  });

  it('safeDiv avoids division by zero', () => {
    const result = safeDiv(1, 0);
    expect(result).toBeCloseTo(1 / EPSILON, 0);
  });

  it('safeDiv produces correct result for normal denominator', () => {
    expect(safeDiv(1, 2)).toBeCloseTo(1 / (2 + EPSILON), 5);
  });
});

describe('computeRTI_VBA', () => {
  it('produces correct score for known inputs (all-high positive, zero penalties)', () => {
    const result = computeRTI_VBA({
      valueBeforeAskCoverage: 1.0,
      valueReaderFit: 1.0,
      valueOutcomeLinkage: 1.0,
      valueAdjacencyToAskSupport: 1.0,
      genericValuePenalty: 0,
      borrowedValuePenalty: 0,
      lateValuePenalty: 0,
      promotionalValuePenalty: 0,
    });
    // 0.35 + 0.20 + 0.15 + 0.10 = 0.80
    expect(result).toBeCloseTo(0.80, 5);
  });

  it('produces correct score with penalties', () => {
    const result = computeRTI_VBA({
      valueBeforeAskCoverage: 0.5,
      valueReaderFit: 0.5,
      valueOutcomeLinkage: 0.5,
      valueAdjacencyToAskSupport: 0.5,
      genericValuePenalty: 0.5,
      borrowedValuePenalty: 0.5,
      lateValuePenalty: 0.5,
      promotionalValuePenalty: 0.5,
    });
    // 0.35*0.5 + 0.20*0.5 + 0.15*0.5 + 0.10*0.5 - 0.20*0.5 - 0.20*0.5 - 0.15*0.5 - 0.10*0.5
    // = 0.175 + 0.10 + 0.075 + 0.05 - 0.10 - 0.10 - 0.075 - 0.05 = 0.075
    expect(result).toBeCloseTo(0.075, 5);
  });

  it('clamps negative results to zero', () => {
    const result = computeRTI_VBA({
      valueBeforeAskCoverage: 0,
      valueReaderFit: 0,
      valueOutcomeLinkage: 0,
      valueAdjacencyToAskSupport: 0,
      genericValuePenalty: 1,
      borrowedValuePenalty: 1,
      lateValuePenalty: 1,
      promotionalValuePenalty: 1,
    });
    expect(result).toBe(0);
  });
});

describe('computeRTI_RR', () => {
  it('produces correct score for known inputs', () => {
    const result = computeRTI_RR({
      readerSpecificRecognition: 1.0,
      roleAccuracy: 1.0,
      situationalRecognition: 1.0,
      continuitySupportedRecognition: 1.0,
      categoryRecognitionPenalty: 0,
      flatteningPenalty: 0,
      performedPersonalizationPenalty: 0,
    });
    // 0.30 + 0.20 + 0.20 + 0.10 = 0.80
    expect(result).toBeCloseTo(0.80, 5);
  });
});

describe('computeRTI_AP', () => {
  it('produces correct score for known inputs', () => {
    const result = computeRTI_AP({
      realOptionality: 1.0,
      softDirection: 1.0,
      readerControlPreserved: 1.0,
      falseOptionalityPenalty: 0,
      coercionPenalty: 0,
      assumedClosePenalty: 0,
      relationalPressurePenalty: 0,
    });
    // 0.30 + 0.20 + 0.20 = 0.70
    expect(result).toBeCloseTo(0.70, 5);
  });
});

describe('computeRTI_LFM', () => {
  it('produces correct score for known inputs', () => {
    const result = computeRTI_LFM({
      lowFrictionPath: 1.0,
      boundedCommitment: 1.0,
      responseSimplicity: 1.0,
      highEffortPenalty: 0,
      branchingPenalty: 0,
      reviewBurdenPenalty: 0,
      orphanedAskPenalty: 0,
    });
    // 0.30 + 0.20 + 0.20 = 0.70
    expect(result).toBeCloseTo(0.70, 5);
  });
});

describe('computeRTI_AR', () => {
  it('produces correct score for known inputs', () => {
    const result = computeRTI_AR({
      askJustificationSupport: 1.0,
      proportionalitySupport: 1.0,
      sequenceSupport: 1.0,
      continuitySupport: 1.0,
      unsupportedAskPenalty: 0,
      supportMisfitPenalty: 0,
      sequenceInvalidationPenalty: 0,
    });
    // 0.30 + 0.20 + 0.20 + 0.10 = 0.80
    expect(result).toBeCloseTo(0.80, 5);
  });
});

describe('computeRTI_AD', () => {
  it('produces correct score for known inputs', () => {
    const result = computeRTI_AD({
      requestCount: 3,
      valueBearingSentenceCount: 5,
      totalSentenceCount: 10,
      requestConcentration: 0.5,
    });
    // baseDensity = 3 / max(1,10) = 0.3, clamped
    // valueCompDensity = 3 / max(1,5) = 0.6, /2 = 0.3, clamped
    // 0.45*0.3 + 0.35*0.3 + 0.20*0.5 = 0.135 + 0.105 + 0.10 = 0.34
    expect(result).toBeCloseTo(0.34, 2);
  });
});

describe('computeRTI_EP', () => {
  it('produces correct score for known inputs', () => {
    const result = computeRTI_EP({
      askBurdenScore: 0.8,
      timeDemand: 0.6,
      attentionDemand: 0.5,
      commitmentDemand: 0.4,
      valueSupportScore: 0.3,
      pressureSignals: 0.5,
      urgencyPressure: 0.3,
      relationalPressure: 0.2,
    });
    // demand = 0.30*0.8 + 0.20*0.6 + 0.15*0.5 + 0.15*0.4 + 0.10*0.5 + 0.05*0.3 + 0.05*0.2
    // = 0.24 + 0.12 + 0.075 + 0.06 + 0.05 + 0.015 + 0.01 = 0.57
    // raw = clamp01(0.57 - 0.40*0.3) = clamp01(0.57 - 0.12) = 0.45
    expect(result).toBeCloseTo(0.45, 2);
  });
});

describe('computeRTI_OF', () => {
  it('produces correct score for known inputs', () => {
    const result = computeRTI_OF({
      readerUsefulFraming: 0.8,
      senderPromotionalPenalty: 0.2,
      mixedOfferPenalty: 0.1,
    });
    // 0.70*0.8 - 0.20*0.2 - 0.10*0.1 = 0.56 - 0.04 - 0.01 = 0.51
    expect(result).toBeCloseTo(0.51, 5);
  });
});

describe('computeRTI_PV', () => {
  it('produces correct score for known inputs', () => {
    const result = computeRTI_PV({
      usefulValueVisibility: 0.8,
      readerFit: 0.7,
      immediateUsability: 0.6,
      borrowedValuePenalty: 0.2,
      genericValuePenalty: 0.1,
      pressureSuppressionPenalty: 0.1,
    });
    // 0.35*0.8 + 0.25*0.7 + 0.20*0.6 - 0.10*0.2 - 0.10*0.1 - 0.10*0.1
    // = 0.28 + 0.175 + 0.12 - 0.02 - 0.01 - 0.01 = 0.535
    expect(result).toBeCloseTo(0.535, 5);
  });
});
