import {
  computeRTI2,
  computeRTI_PositionalWeight,
  computeRTI_RCI,
  computeRTI_RRC,
  computeRTI_EDV,
  computeRTI_SRM,
  computeRTI_RE,
} from '../../../../src/scoring/primitives/rti/computeRTISequence';

describe('computeRTI2', () => {
  it('computes weighted average of sentence RTI values', () => {
    const result = computeRTI2([0.6, 0.4, 0.8], [1.4, 1.0, 1.2]);
    // weighted = [0.6*1.4, 0.4*1.0, 0.8*1.2] = [0.84, 0.4, 0.96]
    // avg = (0.84 + 0.4 + 0.96) / 3 = 0.7333...
    expect(result).toBeCloseTo(0.7333, 3);
  });

  it('returns 0 for empty array', () => {
    expect(computeRTI2([], [])).toBe(0);
  });
});

describe('computeRTI_PositionalWeight', () => {
  it('returns 1.4 for early positions (<=0.20)', () => {
    expect(computeRTI_PositionalWeight(0.0)).toBe(1.4);
    expect(computeRTI_PositionalWeight(0.10)).toBe(1.4);
    expect(computeRTI_PositionalWeight(0.20)).toBe(1.4);
  });

  it('returns 1.0 for middle positions', () => {
    expect(computeRTI_PositionalWeight(0.50)).toBe(1.0);
  });

  it('returns 1.2 for late positions (>=0.80)', () => {
    expect(computeRTI_PositionalWeight(0.80)).toBe(1.2);
    expect(computeRTI_PositionalWeight(1.0)).toBe(1.2);
  });
});

describe('computeRTI_RCI', () => {
  it('returns 1.0 for uniform values', () => {
    expect(computeRTI_RCI([0.5, 0.5, 0.5])).toBeCloseTo(1.0, 5);
  });

  it('returns value greater than 1 for concentrated values', () => {
    const result = computeRTI_RCI([0.1, 0.1, 0.9]);
    // mean = (0.1 + 0.1 + 0.9) / 3 ≈ 0.3667
    // max/mean = 0.9 / 0.3667 ≈ 2.4545
    expect(result).toBeGreaterThan(2.0);
  });

  it('returns 0 for all-zero values', () => {
    expect(computeRTI_RCI([0, 0, 0])).toBe(0);
  });
});

describe('computeRTI_RRC', () => {
  it('computes recovery coefficient correctly', () => {
    const result = computeRTI_RRC({ RTIEarly: 0.3, RTILate: 0.7 });
    // (0.7 - 0.3) / (1 - 0.3 + epsilon) ≈ 0.4 / 0.701 ≈ 0.5707
    expect(result).toBeCloseTo(0.4 / (1 - 0.3 + 0.001), 3);
  });
});

describe('computeRTI_EDV', () => {
  it('computes drift vector correctly', () => {
    const result = computeRTI_EDV({ RTIStart: 0.3, RTIEnd: 0.7, unitCount: 5 });
    // (0.7 - 0.3) / (5 + epsilon) ≈ 0.4 / 5.001 ≈ 0.07998
    expect(result).toBeCloseTo(0.4 / (5 + 0.001), 4);
  });
});

describe('computeRTI_SRM', () => {
  it('passes through zone scores unchanged', () => {
    const zones = { opening: 0.5, contextBridge: 0.6, valueBlock: 0.7, ask: 0.4, close: 0.8 };
    const result = computeRTI_SRM(zones);
    expect(result).toEqual(zones);
  });
});

describe('computeRTI_RE', () => {
  it('computes elasticity correctly', () => {
    const result = computeRTI_RE({ deltaRTI: 0.2, deltaTextUnit: 4 });
    // 0.2 / (4 + epsilon) ≈ 0.04999
    expect(result).toBeCloseTo(0.2 / (4 + 0.001), 4);
  });
});
