import {
  computeRTI_DraftClassMultiplier,
  computeRTI_BasePurposeThreshold,
  computeRTI_AskBurdenThreshold,
  computeRTI_RelationshipStateAdjustment,
  computeRTI_MessageTemperatureAdjustment,
  computeRTI_AskBurdenAdjustment,
  computeRTI_RequiredComposite,
  computeRTI_Fit,
  computeRTI_WeightsByPurpose,
  computeRTI_BaseCalibrated,
} from '../../../../src/scoring/primitives/rti/computeRTICalibration';

describe('computeRTI_DraftClassMultiplier', () => {
  it('returns exact values for each draft class', () => {
    expect(computeRTI_DraftClassMultiplier('micro')).toBe(0.85);
    expect(computeRTI_DraftClassMultiplier('short')).toBe(1.00);
    expect(computeRTI_DraftClassMultiplier('standard')).toBe(1.10);
    expect(computeRTI_DraftClassMultiplier('extended')).toBe(1.20);
  });
});

describe('computeRTI_BasePurposeThreshold', () => {
  it('returns exact values for each purpose class', () => {
    expect(computeRTI_BasePurposeThreshold('nudge')).toBe(0.55);
    expect(computeRTI_BasePurposeThreshold('follow_up')).toBe(0.58);
    expect(computeRTI_BasePurposeThreshold('intro')).toBe(0.52);
    expect(computeRTI_BasePurposeThreshold('post_meeting')).toBe(0.50);
    expect(computeRTI_BasePurposeThreshold('proposal')).toBe(0.60);
    expect(computeRTI_BasePurposeThreshold('pricing')).toBe(0.68);
    expect(computeRTI_BasePurposeThreshold('resource_share')).toBe(0.40);
    expect(computeRTI_BasePurposeThreshold('reconnect')).toBe(0.57);
  });
});

describe('computeRTI_AskBurdenThreshold', () => {
  it('returns exact values for each ask burden level', () => {
    expect(computeRTI_AskBurdenThreshold('AB1')).toBe(0.30);
    expect(computeRTI_AskBurdenThreshold('AB2')).toBe(0.45);
    expect(computeRTI_AskBurdenThreshold('AB3')).toBe(0.55);
    expect(computeRTI_AskBurdenThreshold('AB4')).toBe(0.65);
    expect(computeRTI_AskBurdenThreshold('AB5')).toBe(0.72);
  });
});

describe('computeRTI_RelationshipStateAdjustment', () => {
  it('returns exact values for each relationship state', () => {
    expect(computeRTI_RelationshipStateAdjustment('cold')).toBe(0.10);
    expect(computeRTI_RelationshipStateAdjustment('warm')).toBe(0.05);
    expect(computeRTI_RelationshipStateAdjustment('active')).toBe(0.00);
    expect(computeRTI_RelationshipStateAdjustment('established')).toBe(-0.05);
  });
});

describe('computeRTI_MessageTemperatureAdjustment', () => {
  it('returns exact values for each temperature', () => {
    expect(computeRTI_MessageTemperatureAdjustment('cool')).toBe(0.00);
    expect(computeRTI_MessageTemperatureAdjustment('warm')).toBe(0.03);
    expect(computeRTI_MessageTemperatureAdjustment('hot')).toBe(0.08);
  });
});

describe('computeRTI_AskBurdenAdjustment', () => {
  it('returns positive adjustment when burden exceeds base', () => {
    expect(computeRTI_AskBurdenAdjustment({ basePurposeThreshold: 0.50, askBurdenThreshold: 0.65 })).toBeCloseTo(0.15, 10);
  });

  it('returns zero when burden is below base', () => {
    expect(computeRTI_AskBurdenAdjustment({ basePurposeThreshold: 0.60, askBurdenThreshold: 0.45 })).toBe(0);
  });
});

describe('computeRTI_RequiredComposite', () => {
  it('sums adjustments and clamps', () => {
    const result = computeRTI_RequiredComposite({
      basePurposeThreshold: 0.52,
      relationshipAdjustment: 0.10,
      messageTemperatureAdjustment: 0.03,
      askBurdenAdjustment: 0.05,
    });
    expect(result).toBeCloseTo(0.70, 5);
  });
});

describe('computeRTI_Fit', () => {
  it('returns positive when RTI exceeds required', () => {
    expect(computeRTI_Fit({ RTIFinal: 0.70, requiredComposite: 0.55 })).toBeCloseTo(0.15, 5);
  });

  it('returns negative when RTI is below required', () => {
    expect(computeRTI_Fit({ RTIFinal: 0.40, requiredComposite: 0.55 })).toBeCloseTo(-0.15, 5);
  });
});

describe('computeRTI_WeightsByPurpose', () => {
  it('returns pricing-specific weights', () => {
    const w = computeRTI_WeightsByPurpose('pricing');
    expect(w).toEqual({ VBA: 0.20, RR: 0.20, AP: 0.20, LFM: 0.10, AR: 0.30 });
    expect(w.VBA + w.RR + w.AP + w.LFM + w.AR).toBeCloseTo(1.0, 5);
  });

  it('returns nudge-specific weights', () => {
    const w = computeRTI_WeightsByPurpose('nudge');
    expect(w).toEqual({ VBA: 0.20, RR: 0.15, AP: 0.20, LFM: 0.25, AR: 0.20 });
    expect(w.VBA + w.RR + w.AP + w.LFM + w.AR).toBeCloseTo(1.0, 5);
  });

  it('returns proposal-specific weights', () => {
    const w = computeRTI_WeightsByPurpose('proposal');
    expect(w).toEqual({ VBA: 0.30, RR: 0.15, AP: 0.15, LFM: 0.10, AR: 0.30 });
    expect(w.VBA + w.RR + w.AP + w.LFM + w.AR).toBeCloseTo(1.0, 5);
  });

  it('returns default weights for other purpose classes', () => {
    const w = computeRTI_WeightsByPurpose('intro');
    expect(w).toEqual({ VBA: 0.30, RR: 0.20, AP: 0.20, LFM: 0.15, AR: 0.15 });
    expect(w.VBA + w.RR + w.AP + w.LFM + w.AR).toBeCloseTo(1.0, 5);
  });
});

describe('computeRTI_BaseCalibrated', () => {
  it('computes correct calibrated base with custom weights', () => {
    const result = computeRTI_BaseCalibrated({
      VBA: 0.8, RR: 0.7, AP: 0.6, LFM: 0.5, AR: 0.9,
      weights: { VBA: 0.20, RR: 0.20, AP: 0.20, LFM: 0.10, AR: 0.30 },
    });
    // 0.20*0.8 + 0.20*0.7 + 0.20*0.6 + 0.10*0.5 + 0.30*0.9
    // = 0.16 + 0.14 + 0.12 + 0.05 + 0.27 = 0.74
    expect(result).toBeCloseTo(0.74, 5);
  });
});
