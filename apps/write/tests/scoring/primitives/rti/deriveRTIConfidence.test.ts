import {
  computeRTI_RTCS,
  computeRTI_CCS,
  computeRTI_ECS,
  computeRTI_DisplayScore,
} from '../../../../src/scoring/primitives/rti/deriveRTIConfidence';

describe('computeRTI_RTCS', () => {
  it('computes average of three inputs', () => {
    const result = computeRTI_RTCS({
      exchangeSignalCoverage: 0.8,
      orderingClarity: 0.6,
      askClassificationConfidence: 0.7,
    });
    // (0.8 + 0.6 + 0.7) / 3 = 0.7
    expect(result).toBeCloseTo(0.7, 5);
  });
});

describe('computeRTI_CCS', () => {
  it('computes average of four inputs', () => {
    const result = computeRTI_CCS({
      purposeConfidence: 0.8,
      askBurdenConfidence: 0.6,
      relationshipConfidence: 0.7,
      draftClassConfidence: 0.9,
    });
    // (0.8 + 0.6 + 0.7 + 0.9) / 4 = 0.75
    expect(result).toBeCloseTo(0.75, 5);
  });
});

describe('computeRTI_ECS', () => {
  it('computes average of three inputs', () => {
    const result = computeRTI_ECS({
      edgeSignalStrength: 0.6,
      patternMatchConfidence: 0.8,
      structuralFit: 0.7,
    });
    // (0.6 + 0.8 + 0.7) / 3 = 0.7
    expect(result).toBeCloseTo(0.7, 5);
  });
});

describe('computeRTI_DisplayScore', () => {
  it('computes confidence-weighted display score', () => {
    const result = computeRTI_DisplayScore({ RTIFinal: 0.6, RTCS: 0.8 });
    // 0.6 * (0.70 + 0.30 * 0.8) = 0.6 * 0.94 = 0.564
    expect(result).toBeCloseTo(0.564, 5);
  });

  it('at zero confidence, applies 0.70 floor', () => {
    const result = computeRTI_DisplayScore({ RTIFinal: 0.6, RTCS: 0.0 });
    // 0.6 * 0.70 = 0.42
    expect(result).toBeCloseTo(0.42, 5);
  });

  it('at full confidence, applies full score', () => {
    const result = computeRTI_DisplayScore({ RTIFinal: 0.6, RTCS: 1.0 });
    // 0.6 * 1.0 = 0.6
    expect(result).toBeCloseTo(0.6, 5);
  });
});
