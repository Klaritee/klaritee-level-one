import {
  computeDelta,
  computeRTI_DeltaStructured,
  computeRTI_DeltaOrder,
  computeRTI_RPS,
  computeRTI_RTD,
  computeRTI_RGE,
  computeRTI_ELRS,
  computeRTI_Hypothetical,
} from '../../../../src/scoring/primitives/rti/computeRTIDelta';

describe('computeDelta', () => {
  it('returns positive delta for improvement', () => {
    expect(computeDelta(0.7, 0.3)).toBeCloseTo(0.4, 5);
  });

  it('returns negative delta for degradation', () => {
    expect(computeDelta(0.3, 0.7)).toBeCloseTo(-0.4, 5);
  });
});

describe('computeRTI_DeltaStructured', () => {
  it('computes correct weighted delta', () => {
    const result = computeRTI_DeltaStructured({
      deltaVBA: 0.2, deltaRR: 0.1, deltaAP: 0.15, deltaLFM: 0.1,
      deltaAR: 0.2, deltaPV: 0.1,
      beneficialDeltaAD: 0.1, beneficialDeltaEP: 0.15,
    });
    // 0.25*0.2 + 0.20*0.1 + 0.15*0.15 + 0.15*0.1 + 0.15*0.2 + 0.10*0.1 - 0.10*0.1 - 0.10*0.15
    // = 0.05 + 0.02 + 0.0225 + 0.015 + 0.03 + 0.01 - 0.01 - 0.015 = 0.1225
    expect(result).toBeCloseTo(0.1225, 4);
  });
});

describe('computeRTI_DeltaOrder', () => {
  it('computes reordering delta correctly', () => {
    const result = computeRTI_DeltaOrder({
      valueEarlier: 0.8, askLater: 0.7, recognitionEarlier: 0.6, frictionReductionEarlier: 0.5,
    });
    // 0.35*0.8 + 0.25*0.7 + 0.20*0.6 + 0.20*0.5 = 0.28 + 0.175 + 0.12 + 0.10 = 0.675
    expect(result).toBeCloseTo(0.675, 5);
  });
});

describe('computeRTI_RPS', () => {
  it('computes preservation score correctly', () => {
    const result = computeRTI_RPS({ retainedPositiveSignals: 7, originalPositiveSignals: 10 });
    // 7 / (10 + epsilon) ≈ 0.6999
    expect(result).toBeCloseTo(7 / (10 + 0.001), 3);
  });
});

describe('computeRTI_RTD', () => {
  it('computes tradeoff detector for known pairs', () => {
    const result = computeRTI_RTD([
      { positiveDelta: 0.3, negativeDelta: -0.2 },
      { positiveDelta: 0.1, negativeDelta: -0.4 },
    ]);
    // |0.3 * -0.2| + |0.1 * -0.4| = 0.06 + 0.04 = 0.10
    expect(result).toBeCloseTo(0.10, 5);
  });

  it('returns 0 for empty pairs', () => {
    expect(computeRTI_RTD([])).toBe(0);
  });
});

describe('computeRTI_RGE', () => {
  it('computes gain efficiency correctly', () => {
    const result = computeRTI_RGE({ deltaRTI: 0.15, editVolume: 5 });
    // 0.15 / (5 + epsilon) ≈ 0.03
    expect(result).toBeCloseTo(0.15 / (5 + 0.001), 4);
  });
});

describe('computeRTI_ELRS', () => {
  it('computes recovery score correctly', () => {
    const result = computeRTI_ELRS({ RTID1: 0.3, RTID2: 0.6 });
    // (0.6 - 0.3) / (1 - 0.3 + epsilon) ≈ 0.3 / 0.701 ≈ 0.4279
    expect(result).toBeCloseTo(0.3 / (1 - 0.3 + 0.001), 3);
  });
});

describe('computeRTI_Hypothetical', () => {
  it('projects RTI with expected gains', () => {
    const result = computeRTI_Hypothetical({
      currentRTI: 0.4,
      expectedEditGains: [0.1, 0.05, 0.08],
    });
    // 0.4 + 0.23 = 0.63
    expect(result).toBeCloseTo(0.63, 5);
  });

  it('clamps at 1', () => {
    const result = computeRTI_Hypothetical({
      currentRTI: 0.8,
      expectedEditGains: [0.15, 0.15],
    });
    expect(result).toBe(1);
  });
});
