import {
  computeRTI_SparseDraftAdjustment,
  computeRTI_RRI,
  computeRTI_ContinuityAdjusted,
  computeRTI_HighContextAdjusted,
  computeRTI_ResourceOnlyThreshold,
  computeRTI_SignalPingScore,
  computeRTI_ThreadAdjusted,
  computeRTI_DeferredAsk,
} from '../../../../src/scoring/primitives/rti/computeRTIEdge';

describe('computeRTI_SparseDraftAdjustment', () => {
  it('adjusts RTIFinal for sparse draft weight factors', () => {
    const result = computeRTI_SparseDraftAdjustment({
      RTIFinal: 0.6,
      reduceVBAWeightFactor: 0.5,
      reduceRRWeightFactor: 0.3,
      increaseLFMWeightFactor: 0.7,
      increaseARWeightFactor: 0.6,
    });
    // 0.6 * (1 - 0.10*0.5 - 0.10*0.3 + 0.10*0.7 + 0.10*0.6)
    // = 0.6 * (1 - 0.05 - 0.03 + 0.07 + 0.06) = 0.6 * 1.05 = 0.63
    expect(result).toBeCloseTo(0.63, 5);
  });
});

describe('computeRTI_RRI', () => {
  it('computes reciprocity readiness correctly', () => {
    const result = computeRTI_RRI({ VBA: 0.8, RR: 0.6, PV: 0.5 });
    // 0.50*0.8 + 0.30*0.6 + 0.20*0.5 = 0.40 + 0.18 + 0.10 = 0.68
    expect(result).toBeCloseTo(0.68, 5);
  });
});

describe('computeRTI_ContinuityAdjusted', () => {
  it('adds continuity compensation to RTIBase', () => {
    const result = computeRTI_ContinuityAdjusted({ RTIBase: 0.5, CTS: 0.8 });
    // 0.5 + 0.15*0.8 = 0.5 + 0.12 = 0.62
    expect(result).toBeCloseTo(0.62, 5);
  });
});

describe('computeRTI_HighContextAdjusted', () => {
  it('reduces weights correctly', () => {
    const result = computeRTI_HighContextAdjusted({ VBAWeight: 0.30, COPenaltyEquivalent: 0.50 });
    expect(result.adjustedVBAWeight).toBeCloseTo(0.225, 5);
    expect(result.adjustedContextPenalty).toBeCloseTo(0.35, 5);
  });
});

describe('computeRTI_ResourceOnlyThreshold', () => {
  it('reduces required RTI by 0.10', () => {
    expect(computeRTI_ResourceOnlyThreshold(0.55)).toBeCloseTo(0.45, 5);
  });

  it('clamps at 0', () => {
    expect(computeRTI_ResourceOnlyThreshold(0.05)).toBe(0);
  });
});

describe('computeRTI_SignalPingScore', () => {
  it('computes signal ping emphasis correctly', () => {
    const result = computeRTI_SignalPingScore({ LFM: 0.8, AP: 0.7, reducedVBAExpectation: 0.3 });
    // 0.40*0.8 + 0.40*0.7 + 0.20*0.3 = 0.32 + 0.28 + 0.06 = 0.66
    expect(result).toBeCloseTo(0.66, 5);
  });
});

describe('computeRTI_ThreadAdjusted', () => {
  it('adds history carryover to current RTI', () => {
    const result = computeRTI_ThreadAdjusted({ currentRTI: 0.5, historyRTI: 0.6, carryoverFactor: 0.3 });
    // 0.5 + 0.6*0.3 = 0.5 + 0.18 = 0.68
    expect(result).toBeCloseTo(0.68, 5);
  });

  it('clamps at 1', () => {
    const result = computeRTI_ThreadAdjusted({ currentRTI: 0.8, historyRTI: 0.9, carryoverFactor: 0.5 });
    expect(result).toBe(1);
  });
});

describe('computeRTI_DeferredAsk', () => {
  it('computes deferred ask score correctly', () => {
    const result = computeRTI_DeferredAsk({ VBA: 0.8, RR: 0.7, PV: 0.6 });
    // 0.45*0.8 + 0.30*0.7 + 0.25*0.6 = 0.36 + 0.21 + 0.15 = 0.72
    expect(result).toBeCloseTo(0.72, 5);
  });
});
