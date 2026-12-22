import {
  computeRTI_RTT,
  computeRTI_DRD,
  computeRTI_RCP,
  computeRTI_RRV,
  computeRTI_RPD,
  computeRTI_RRO,
  computeRTI_RH,
} from '../../../../src/scoring/primitives/rti/computeRTITensor';

describe('computeRTI_RTT', () => {
  it('clamps all axes to [0,1]', () => {
    const result = computeRTI_RTT({ E_v: 1.5, E_r: -0.1, E_a: 0.5, E_f: 0.8, E_j: 0.3 });
    expect(result.value).toBe(1);
    expect(result.recognition).toBe(0);
    expect(result.agency).toBe(0.5);
    expect(result.friction).toBe(0.8);
    expect(result.justification).toBe(0.3);
  });
});

describe('computeRTI_DRD', () => {
  it('returns the axis with the minimum value', () => {
    const tensor = { value: 0.5, recognition: 0.3, agency: 0.7, friction: 0.6, justification: 0.4 };
    expect(computeRTI_DRD(tensor)).toBe('recognition');
  });

  it('returns correctly when value is the minimum', () => {
    const tensor = { value: 0.1, recognition: 0.3, agency: 0.7, friction: 0.6, justification: 0.4 };
    expect(computeRTI_DRD(tensor)).toBe('value');
  });
});

describe('computeRTI_RCP', () => {
  it('computes cascade probability for known inputs', () => {
    const result = computeRTI_RCP({
      valueDeficit: 0.5,
      recognitionDeficit: 0.4,
      agencyDeficit: 0.3,
      frictionDeficit: 0.2,
      justificationDeficit: 0.1,
      w_vr: 0.15, w_va: 0.12, w_vf: 0.10, w_vj: 0.08,
      w_ra: 0.12, w_rf: 0.10, w_rj: 0.08,
      w_af: 0.10, w_aj: 0.08, w_fj: 0.07,
    });
    // Manual: 0.15*0.5*0.4 + 0.12*0.5*0.3 + 0.10*0.5*0.2 + 0.08*0.5*0.1
    //       + 0.12*0.4*0.3 + 0.10*0.4*0.2 + 0.08*0.4*0.1
    //       + 0.10*0.3*0.2 + 0.08*0.3*0.1 + 0.07*0.2*0.1
    // = 0.03 + 0.018 + 0.01 + 0.004 + 0.0144 + 0.008 + 0.0032 + 0.006 + 0.0024 + 0.0014
    // = 0.0974
    expect(result).toBeCloseTo(0.0974, 3);
  });

  it('returns 0 when all deficits are 0', () => {
    const result = computeRTI_RCP({
      valueDeficit: 0, recognitionDeficit: 0, agencyDeficit: 0,
      frictionDeficit: 0, justificationDeficit: 0,
      w_vr: 0.15, w_va: 0.12, w_vf: 0.10, w_vj: 0.08,
      w_ra: 0.12, w_rf: 0.10, w_rj: 0.08,
      w_af: 0.10, w_aj: 0.08, w_fj: 0.07,
    });
    expect(result).toBe(0);
  });
});

describe('computeRTI_RRV', () => {
  it('computes velocity correctly', () => {
    const result = computeRTI_RRV({ RTIStart: 0.3, RTIEnd: 0.7, sentenceCount: 10 });
    expect(result).toBeCloseTo(0.4 / (10 + 0.001), 4);
  });
});

describe('computeRTI_RPD', () => {
  it('computes persistence deficit correctly', () => {
    const result = computeRTI_RPD({ imbalanceDurations: [2, 3, 1], totalMessageLengthUnits: 10 });
    // sum = 6, 6 / (10 + epsilon) ≈ 0.5999
    expect(result).toBeCloseTo(6 / (10 + 0.001), 3);
  });

  it('returns 0 for empty durations', () => {
    const result = computeRTI_RPD({ imbalanceDurations: [], totalMessageLengthUnits: 10 });
    expect(result).toBeCloseTo(0, 5);
  });
});

describe('computeRTI_RRO', () => {
  it('computes resolution order correctly', () => {
    const result = computeRTI_RRO({ correctExchangeTransitions: 8, totalTransitions: 10 });
    expect(result).toBeCloseTo(8 / (10 + 0.001), 3);
  });
});

describe('computeRTI_RH', () => {
  it('computes hysteresis correctly', () => {
    expect(computeRTI_RH({ earlyExtractiveSignal: 0.8, memoryCarryFactor: 0.6 })).toBeCloseTo(0.48, 5);
  });

  it('clamps to [0,1]', () => {
    expect(computeRTI_RH({ earlyExtractiveSignal: 1.0, memoryCarryFactor: 1.5 })).toBe(1);
  });
});
