import {
  computeRTI_Base,
  computeRTI_Final,
  computeRTI_RMI,
  computeRTI_RD,
  computeRTI_ReciprocityCapacity,
  computeRTI_AskWeight,
  computeRTI_ExchangeSupport,
  computeRTI_RFT,
  computeRTIFormulaBundle,
  classifyRTIBand,
  classifyRTI_RFT_Band,
  classifyRTI_RCI_Band,
  classifyRTI_RRC_Band,
  classifyRTI_RPD_Band,
  classifyRTI_RRO_Band,
  classifyRTI_RMI_Band,
  classifyRTI_RD_Band,
  classifyRTI_PNRC_Band,
  computeRTI_PNRC,
  computeRTI_DebtAmplified,
  computeRTI_ResolutionClass,
  RTIFormulaInputs,
} from '../../../../src/scoring/primitives/rti/computeRTI';

describe('computeRTI_Base', () => {
  it('computes correct weighted sum', () => {
    const result = computeRTI_Base({ VBA: 0.8, RR: 0.7, AP: 0.6, LFM: 0.5, AR: 0.4 });
    // 0.30*0.8 + 0.20*0.7 + 0.20*0.6 + 0.15*0.5 + 0.15*0.4
    // = 0.24 + 0.14 + 0.12 + 0.075 + 0.06 = 0.635
    expect(result).toBeCloseTo(0.635, 5);
  });
});

describe('computeRTI_Final', () => {
  it('applies modifiers correctly', () => {
    const result = computeRTI_Final({ RTIBase: 0.6, AD: 0.3, EP: 0.2, OF: 0.5, PV: 0.4 });
    // 0.6 * (1 - 0.20*0.3 - 0.20*0.2 + 0.10*0.5 + 0.10*0.4)
    // = 0.6 * (1 - 0.06 - 0.04 + 0.05 + 0.04) = 0.6 * 0.99 = 0.594
    expect(result).toBeCloseTo(0.594, 5);
  });
});

describe('computeRTI_RMI', () => {
  it('returns zero when capacity exceeds ask weight', () => {
    expect(computeRTI_RMI({ askWeight: 0.3, reciprocityCapacity: 0.5 })).toBe(0);
  });

  it('returns deficit when ask weight exceeds capacity', () => {
    expect(computeRTI_RMI({ askWeight: 0.7, reciprocityCapacity: 0.3 })).toBeCloseTo(0.4, 5);
  });
});

describe('computeRTI_RD', () => {
  it('returns zero when exchange support exceeds ask weight', () => {
    expect(computeRTI_RD({ askWeight: 0.2, exchangeSupport: 0.6 })).toBe(0);
  });

  it('returns debt when ask weight exceeds exchange support', () => {
    expect(computeRTI_RD({ askWeight: 0.8, exchangeSupport: 0.3 })).toBeCloseTo(0.5, 5);
  });
});

describe('computeRTI_ReciprocityCapacity', () => {
  it('computes correct weighted sum', () => {
    const result = computeRTI_ReciprocityCapacity({
      VBA: 0.8, RR: 0.7, AP: 0.6, LFM: 0.5, AR: 0.4, PV: 0.3, OF: 0.2,
    });
    // 0.25*0.8 + 0.15*0.7 + 0.15*0.6 + 0.15*0.5 + 0.15*0.4 + 0.10*0.3 + 0.05*0.2
    // = 0.20 + 0.105 + 0.09 + 0.075 + 0.06 + 0.03 + 0.01 = 0.57
    expect(result).toBeCloseTo(0.57, 5);
  });
});

describe('computeRTI_AskWeight', () => {
  it('computes correct weighted sum with multi-ask penalty', () => {
    const result = computeRTI_AskWeight({
      askBurdenScore: 0.6,
      requestCount: 3,
      branchingComplexity: 0.4,
      pathComplexity: 0.3,
    });
    // multiAskPenalty = clamp01(3/3) = 1.0
    // 0.45*0.6 + 0.20*1.0 + 0.20*0.4 + 0.15*0.3
    // = 0.27 + 0.20 + 0.08 + 0.045 = 0.595
    expect(result).toBeCloseTo(0.595, 5);
  });
});

describe('computeRTI_ExchangeSupport', () => {
  it('computes correct weighted sum', () => {
    const result = computeRTI_ExchangeSupport({
      VBA: 0.8, RR: 0.6, AR: 0.5, PV: 0.4, continuityCompensation: 0.3,
    });
    // 0.35*0.8 + 0.20*0.6 + 0.20*0.5 + 0.15*0.4 + 0.10*0.3
    // = 0.28 + 0.12 + 0.10 + 0.06 + 0.03 = 0.59
    expect(result).toBeCloseTo(0.59, 5);
  });
});

describe('computeRTI_RFT', () => {
  it('returns inverse of RTIFinal', () => {
    expect(computeRTI_RFT(0.7)).toBeCloseTo(0.3, 5);
    expect(computeRTI_RFT(0.0)).toBeCloseTo(1.0, 5);
    expect(computeRTI_RFT(1.0)).toBeCloseTo(0.0, 5);
  });
});

describe('RTI band classifiers', () => {
  describe('classifyRTIBand', () => {
    it('classifies all band boundaries correctly', () => {
      expect(classifyRTIBand(0.00)).toBe('extractive');
      expect(classifyRTIBand(0.20)).toBe('extractive');
      expect(classifyRTIBand(0.21)).toBe('imbalanced');
      expect(classifyRTIBand(0.40)).toBe('imbalanced');
      expect(classifyRTIBand(0.41)).toBe('neutral_exchange');
      expect(classifyRTIBand(0.60)).toBe('neutral_exchange');
      expect(classifyRTIBand(0.61)).toBe('reciprocal');
      expect(classifyRTIBand(0.80)).toBe('reciprocal');
      expect(classifyRTIBand(0.81)).toBe('high_reciprocity_tension');
      expect(classifyRTIBand(1.00)).toBe('high_reciprocity_tension');
    });
  });

  describe('classifyRTI_RFT_Band', () => {
    it('classifies boundaries correctly', () => {
      expect(classifyRTI_RFT_Band(0.00)).toBe('low_imbalance_risk');
      expect(classifyRTI_RFT_Band(0.19)).toBe('low_imbalance_risk');
      expect(classifyRTI_RFT_Band(0.20)).toBe('manageable_imbalance');
      expect(classifyRTI_RFT_Band(0.40)).toBe('manageable_imbalance');
      expect(classifyRTI_RFT_Band(0.41)).toBe('active_extractive_feel');
      expect(classifyRTI_RFT_Band(0.60)).toBe('active_extractive_feel');
      expect(classifyRTI_RFT_Band(0.61)).toBe('reciprocity_failure');
    });
  });

  describe('classifyRTI_RCI_Band', () => {
    it('classifies boundaries correctly', () => {
      expect(classifyRTI_RCI_Band(1.0)).toBe('balanced_reciprocity_field');
      expect(classifyRTI_RCI_Band(1.2)).toBe('balanced_reciprocity_field');
      expect(classifyRTI_RCI_Band(1.5)).toBe('localized_reciprocity');
      expect(classifyRTI_RCI_Band(1.8)).toBe('localized_reciprocity');
      expect(classifyRTI_RCI_Band(2.0)).toBe('narrow_value_spike');
      expect(classifyRTI_RCI_Band(2.5)).toBe('narrow_value_spike');
      expect(classifyRTI_RCI_Band(3.0)).toBe('token_value_behavior');
    });
  });

  describe('classifyRTI_RRC_Band', () => {
    it('classifies boundaries correctly', () => {
      expect(classifyRTI_RRC_Band(0.50)).toBe('strong_recovery');
      expect(classifyRTI_RRC_Band(0.31)).toBe('strong_recovery');
      expect(classifyRTI_RRC_Band(0.20)).toBe('partial_recovery');
      expect(classifyRTI_RRC_Band(0.11)).toBe('partial_recovery');
      expect(classifyRTI_RRC_Band(0.05)).toBe('weak_recovery');
      expect(classifyRTI_RRC_Band(0.00)).toBe('weak_recovery');
      expect(classifyRTI_RRC_Band(-0.10)).toBe('reciprocity_degradation');
    });
  });

  describe('classifyRTI_RPD_Band', () => {
    it('classifies boundaries correctly', () => {
      expect(classifyRTI_RPD_Band(0.10)).toBe('quickly_corrected');
      expect(classifyRTI_RPD_Band(0.19)).toBe('quickly_corrected');
      expect(classifyRTI_RPD_Band(0.20)).toBe('acceptable');
      expect(classifyRTI_RPD_Band(0.45)).toBe('acceptable');
      expect(classifyRTI_RPD_Band(0.46)).toBe('prolonged_imbalance');
      expect(classifyRTI_RPD_Band(0.70)).toBe('prolonged_imbalance');
      expect(classifyRTI_RPD_Band(0.71)).toBe('chronic_extractive_posture');
    });
  });

  describe('classifyRTI_RRO_Band', () => {
    it('classifies boundaries correctly', () => {
      expect(classifyRTI_RRO_Band(0.95)).toBe('strong_reciprocal_sequence');
      expect(classifyRTI_RRO_Band(0.90)).toBe('strong_reciprocal_sequence');
      expect(classifyRTI_RRO_Band(0.80)).toBe('acceptable');
      expect(classifyRTI_RRO_Band(0.70)).toBe('acceptable');
      expect(classifyRTI_RRO_Band(0.60)).toBe('disordered');
      expect(classifyRTI_RRO_Band(0.50)).toBe('disordered');
      expect(classifyRTI_RRO_Band(0.40)).toBe('extractive_sequence_failure');
    });
  });

  describe('classifyRTI_RMI_Band', () => {
    it('classifies boundaries correctly', () => {
      expect(classifyRTI_RMI_Band(0.00)).toBe('ask_supported');
      expect(classifyRTI_RMI_Band(-0.10)).toBe('ask_supported');
      expect(classifyRTI_RMI_Band(0.10)).toBe('mild_mismatch');
      expect(classifyRTI_RMI_Band(0.20)).toBe('mild_mismatch');
      expect(classifyRTI_RMI_Band(0.30)).toBe('serious_mismatch');
      expect(classifyRTI_RMI_Band(0.40)).toBe('serious_mismatch');
      expect(classifyRTI_RMI_Band(0.50)).toBe('unsupported_ask_structure');
    });
  });

  describe('classifyRTI_RD_Band', () => {
    it('classifies boundaries correctly', () => {
      expect(classifyRTI_RD_Band(0.00)).toBe('exchange_supported');
      expect(classifyRTI_RD_Band(-0.10)).toBe('exchange_supported');
      expect(classifyRTI_RD_Band(0.10)).toBe('mild_debt');
      expect(classifyRTI_RD_Band(0.20)).toBe('mild_debt');
      expect(classifyRTI_RD_Band(0.30)).toBe('moderate_debt');
      expect(classifyRTI_RD_Band(0.45)).toBe('moderate_debt');
      expect(classifyRTI_RD_Band(0.50)).toBe('severe_reciprocity_debt');
    });
  });

  describe('classifyRTI_PNRC_Band', () => {
    it('classifies boundaries correctly', () => {
      expect(classifyRTI_PNRC_Band(0.10)).toBe('low');
      expect(classifyRTI_PNRC_Band(0.19)).toBe('low');
      expect(classifyRTI_PNRC_Band(0.20)).toBe('moderate');
      expect(classifyRTI_PNRC_Band(0.45)).toBe('moderate');
      expect(classifyRTI_PNRC_Band(0.46)).toBe('high');
      expect(classifyRTI_PNRC_Band(0.70)).toBe('high');
      expect(classifyRTI_PNRC_Band(0.71)).toBe('severe');
    });
  });
});

describe('computeRTI_PNRC', () => {
  it('produces correct risk score', () => {
    const result = computeRTI_PNRC({
      RTI: 0.4, EP: 0.6, AD: 0.5, RMI: 0.3,
      alpha: 0.30, beta: 0.25, gamma: 0.25, delta: 0.20,
    });
    // 0.30*(1-0.4) + 0.25*0.6 + 0.25*0.5 + 0.20*0.3
    // = 0.18 + 0.15 + 0.125 + 0.06 = 0.515
    expect(result).toBeCloseTo(0.515, 5);
  });
});

describe('computeRTI_DebtAmplified', () => {
  it('produces correct amplified score', () => {
    const result = computeRTI_DebtAmplified({
      RD: 0.5, relationshipLeverage: 0.4, warmthMaskingPressure: 0.3,
    });
    // 0.60*0.5 + 0.20*0.4 + 0.20*0.3 = 0.30 + 0.08 + 0.06 = 0.44
    expect(result).toBeCloseTo(0.44, 5);
  });
});

describe('computeRTI_ResolutionClass', () => {
  it('returns CRITICAL for severe severity', () => {
    expect(computeRTI_ResolutionClass({ RTIFinal: 0.1, RFT: 0.9, EP: 0.9, RMI: 0.9 })).toBe('CRITICAL');
  });

  it('returns LOW for low severity', () => {
    expect(computeRTI_ResolutionClass({ RTIFinal: 0.9, RFT: 0.1, EP: 0.1, RMI: 0.1 })).toBe('LOW');
  });
});

describe('computeRTIFormulaBundle', () => {
  const highReciprocityInputs: RTIFormulaInputs = {
    VBA: 0.8, RR: 0.7, AP: 0.8, LFM: 0.7, AR: 0.8,
    AD: 0.1, EP: 0.1, OF: 0.7, PV: 0.8,
  };

  const extractiveInputs: RTIFormulaInputs = {
    VBA: 0.1, RR: 0.1, AP: 0.1, LFM: 0.1, AR: 0.1,
    AD: 0.9, EP: 0.9, OF: 0.1, PV: 0.1,
  };

  it('produces high RTIFinal for reciprocal inputs', () => {
    const result = computeRTIFormulaBundle(highReciprocityInputs);
    expect(result.RTIFinal).toBeGreaterThan(0.6);
    expect(['reciprocal', 'high_reciprocity_tension']).toContain(result.band);
  });

  it('produces low RTIFinal for extractive inputs', () => {
    const result = computeRTIFormulaBundle(extractiveInputs);
    expect(result.RTIFinal).toBeLessThan(0.2);
    expect(result.band).toBe('extractive');
  });

  it('RFT equals 1 - RTIFinal', () => {
    const result = computeRTIFormulaBundle(highReciprocityInputs);
    expect(result.RFT).toBeCloseTo(1 - result.RTIFinal, 10);
  });

  it('all outputs are in [0,1] range', () => {
    const result = computeRTIFormulaBundle(highReciprocityInputs);
    expect(result.RTIBase).toBeGreaterThanOrEqual(0);
    expect(result.RTIBase).toBeLessThanOrEqual(1);
    expect(result.RTIFinal).toBeGreaterThanOrEqual(0);
    expect(result.RTIFinal).toBeLessThanOrEqual(1);
    expect(result.RFT).toBeGreaterThanOrEqual(0);
    expect(result.RFT).toBeLessThanOrEqual(1);
    expect(result.RMI).toBeGreaterThanOrEqual(0);
    expect(result.RMI).toBeLessThanOrEqual(1);
    expect(result.RD).toBeGreaterThanOrEqual(0);
    expect(result.RD).toBeLessThanOrEqual(1);
  });
});
