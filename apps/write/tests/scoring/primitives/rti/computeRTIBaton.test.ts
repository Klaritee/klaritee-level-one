import {
  computeRTI_ExchangeLegitimacyState,
  computeRTI_AskSupportState,
  computeRTI_AgencyIntegrityState,
  computeRTI_FrictionProfile,
  computeRTI_ReciprocityDebtState,
  computeRTI_FromILS_Bridge,
  computeRTI_ToCTS_Bridge,
  computeRTI_WitnessDigestContribution,
  computeRTI_ReasoningDigestContribution,
  buildRTIBatonPacket,
} from '../../../../src/scoring/primitives/rti/computeRTIBaton';

describe('RTI baton state computations', () => {
  describe('computeRTI_ExchangeLegitimacyState', () => {
    it('computes correct weighted value', () => {
      const result = computeRTI_ExchangeLegitimacyState({
        RTIFinal: 0.7, AR: 0.6, AP: 0.5, EP: 0.3, RD: 0.2,
      });
      // 0.35*0.7 + 0.20*0.6 + 0.20*0.5 - 0.15*0.3 - 0.10*0.2
      // = 0.245 + 0.12 + 0.10 - 0.045 - 0.02 = 0.40
      expect(result).toBeCloseTo(0.40, 5);
    });
  });

  describe('computeRTI_AskSupportState', () => {
    it('computes correct weighted value', () => {
      const result = computeRTI_AskSupportState({
        VBA: 0.8, AR: 0.7, LFM: 0.6, RMI: 0.2,
      });
      // 0.35*0.8 + 0.35*0.7 + 0.20*0.6 - 0.10*0.2
      // = 0.28 + 0.245 + 0.12 - 0.02 = 0.625
      expect(result).toBeCloseTo(0.625, 5);
    });
  });

  describe('computeRTI_AgencyIntegrityState', () => {
    it('computes correct weighted value', () => {
      const result = computeRTI_AgencyIntegrityState({
        AP: 0.8, EP: 0.3, pressureMaskingPenalty: 0.2,
      });
      // 0.70*0.8 - 0.20*0.3 - 0.10*0.2 = 0.56 - 0.06 - 0.02 = 0.48
      expect(result).toBeCloseTo(0.48, 5);
    });
  });

  describe('computeRTI_FrictionProfile', () => {
    it('computes correct weighted value', () => {
      const result = computeRTI_FrictionProfile({
        LFM: 0.6, EP: 0.4, AD: 0.3, askWeight: 0.5,
      });
      // 0.40*(1-0.6) + 0.25*0.4 + 0.15*0.3 + 0.20*0.5
      // = 0.16 + 0.10 + 0.045 + 0.10 = 0.405
      expect(result).toBeCloseTo(0.405, 5);
    });
  });

  describe('computeRTI_ReciprocityDebtState', () => {
    it('computes correct weighted value', () => {
      const result = computeRTI_ReciprocityDebtState({
        RD: 0.5, RMI: 0.3, EP: 0.4,
      });
      // 0.45*0.5 + 0.30*0.3 + 0.25*0.4 = 0.225 + 0.09 + 0.10 = 0.415
      expect(result).toBeCloseTo(0.415, 5);
    });
  });

  describe('computeRTI_FromILS_Bridge', () => {
    it('computes correct bridge value', () => {
      const result = computeRTI_FromILS_Bridge({
        ILS_readerContextAnchorState: 0.8,
        ILS_timingObscurityState: 0.3,
        ILS_carryoverExpectationState: 0.6,
        ILS_resolutionClassWeight: 0.5,
      });
      // 0.40*0.8 - 0.25*0.3 + 0.20*0.6 + 0.15*0.5
      // = 0.32 - 0.075 + 0.12 + 0.075 = 0.44
      expect(result).toBeCloseTo(0.44, 5);
    });
  });

  describe('computeRTI_ToCTS_Bridge', () => {
    it('computes correct bridge value', () => {
      const result = computeRTI_ToCTS_Bridge({
        exchangeLegitimacyState: 0.6,
        askSupportState: 0.5,
        agencyIntegrityState: 0.7,
        reciprocityDebtState: 0.3,
      });
      // 0.35*0.6 + 0.25*0.5 + 0.20*0.7 - 0.20*0.3
      // = 0.21 + 0.125 + 0.14 - 0.06 = 0.415
      expect(result).toBeCloseTo(0.415, 5);
    });
  });
});

describe('RTI digest contributions', () => {
  it('computeRTI_WitnessDigestContribution computes correct value', () => {
    const result = computeRTI_WitnessDigestContribution({
      valueWitnessCoverage: 0.8,
      recognitionWitnessCoverage: 0.7,
      askWitnessCoverage: 0.6,
      sequenceWitnessCoverage: 0.5,
      contradictionCoverage: 0.4,
      absenceCoverage: 0.3,
    });
    // 0.20*0.8 + 0.15*0.7 + 0.20*0.6 + 0.20*0.5 + 0.15*0.4 + 0.10*0.3
    // = 0.16 + 0.105 + 0.12 + 0.10 + 0.06 + 0.03 = 0.575
    expect(result).toBeCloseTo(0.575, 5);
  });

  it('computeRTI_ReasoningDigestContribution computes correct value', () => {
    const result = computeRTI_ReasoningDigestContribution({
      expectationCoverage: 0.8,
      witnessOwnershipCoverage: 0.7,
      evidenceStateCoverage: 0.6,
      truthStateCoverage: 0.5,
      batonCoverage: 0.4,
    });
    // 0.20*0.8 + 0.20*0.7 + 0.20*0.6 + 0.20*0.5 + 0.20*0.4
    // = 0.16 + 0.14 + 0.12 + 0.10 + 0.08 = 0.60
    expect(result).toBeCloseTo(0.60, 5);
  });
});

describe('buildRTIBatonPacket', () => {
  it('includes all mandated baton fields', () => {
    const baton = buildRTIBatonPacket({
      doctrineVersion: '1.0.0',
      VBA: 0.6, RR: 0.5, AP: 0.7, LFM: 0.6, AR: 0.5,
      AD: 0.3, EP: 0.4, OF: 0.5, PV: 0.6,
      RTIFinal: 0.55, RFT: 0.45, RMI: 0.15, RD: 0.20,
      askWeight: 0.4,
      pressureMaskingPenalty: 0.1,
      ILS_readerContextAnchorState: 0.7,
      ILS_timingObscurityState: 0.3,
      ILS_carryoverExpectationState: 0.6,
      ILS_resolutionClassWeight: 0.5,
      reasonCodes: [],
    });

    expect(baton.doctrineId).toBe('RTI');
    expect(baton.doctrineVersion).toBe('1.0.0');
    expect(typeof baton.exchangeLegitimacyState).toBe('number');
    expect(typeof baton.askSupportState).toBe('number');
    expect(typeof baton.agencyIntegrityState).toBe('number');
    expect(typeof baton.frictionProfile).toBe('number');
    expect(typeof baton.reciprocityDebtState).toBe('number');
    expect(typeof baton.ilsBridgeInput).toBe('number');
    expect(typeof baton.ctsBridgeOutput).toBe('number');
    expect(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).toContain(baton.resolutionClass);
    expect(Array.isArray(baton.reasonCodeRefs)).toBe(true);
    expect(baton.witnessDigest).toBeNull();
    expect(baton.reasoningDigest).toBeNull();
    expect(Array.isArray(baton.receiptDigestRefs)).toBe(true);
  });

  it('all numeric fields are in [0,1] range', () => {
    const baton = buildRTIBatonPacket({
      doctrineVersion: '1.0.0',
      VBA: 0.6, RR: 0.5, AP: 0.7, LFM: 0.6, AR: 0.5,
      AD: 0.3, EP: 0.4, OF: 0.5, PV: 0.6,
      RTIFinal: 0.55, RFT: 0.45, RMI: 0.15, RD: 0.20,
      askWeight: 0.4,
      pressureMaskingPenalty: 0.1,
      ILS_readerContextAnchorState: 0.7,
      ILS_timingObscurityState: 0.3,
      ILS_carryoverExpectationState: 0.6,
      ILS_resolutionClassWeight: 0.5,
      reasonCodes: [],
    });

    for (const field of [
      'exchangeLegitimacyState', 'askSupportState', 'agencyIntegrityState',
      'frictionProfile', 'reciprocityDebtState', 'ilsBridgeInput', 'ctsBridgeOutput',
    ] as const) {
      expect(baton[field]).toBeGreaterThanOrEqual(0);
      expect(baton[field]).toBeLessThanOrEqual(1);
    }
  });
});
