import {
  deriveRTIReasonCodes,
  RTI_REASON_CODES,
  RTIReasonCodeInput,
} from '../../../../src/scoring/primitives/rti/deriveRTIReasonCodes';

describe('deriveRTIReasonCodes', () => {
  const cleanInput: RTIReasonCodeInput = {
    VBA: 0.8, RR: 0.7, AP: 0.8, LFM: 0.7, AR: 0.8,
    AD: 0.1, EP: 0.1, OF: 0.7, PV: 0.8,
    RTIFinal: 0.75, RFT: 0.25, RMI: 0.0, RD: 0.0,
  };

  const extractiveInput: RTIReasonCodeInput = {
    VBA: 0.05, RR: 0.05, AP: 0.05, LFM: 0.05, AR: 0.05,
    AD: 0.9, EP: 0.9, OF: 0.1, PV: 0.05,
    RTIFinal: 0.05, RFT: 0.95, RMI: 0.7, RD: 0.8,
  };

  it('emits no reason codes for clean reciprocal inputs', () => {
    const result = deriveRTIReasonCodes(cleanInput);
    expect(result.codes).toHaveLength(0);
  });

  it('emits EXTRACTIVE_EXCHANGE when RTIFinal <= 0.20', () => {
    const result = deriveRTIReasonCodes(extractiveInput);
    expect(result.codes).toContain(RTI_REASON_CODES.EXTRACTIVE_EXCHANGE);
  });

  it('emits VALUE_BEFORE_ASK_DEFICIT when VBA < 0.30', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, VBA: 0.2 });
    expect(result.codes).toContain(RTI_REASON_CODES.VALUE_BEFORE_ASK_DEFICIT);
  });

  it('emits READER_RECOGNITION_ABSENT when RR < 0.25', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, RR: 0.1 });
    expect(result.codes).toContain(RTI_REASON_CODES.READER_RECOGNITION_ABSENT);
  });

  it('emits AGENCY_VIOLATION when AP < 0.25', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, AP: 0.1 });
    expect(result.codes).toContain(RTI_REASON_CODES.AGENCY_VIOLATION);
  });

  it('emits HIGH_FRICTION_PATH when LFM < 0.30', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, LFM: 0.2 });
    expect(result.codes).toContain(RTI_REASON_CODES.HIGH_FRICTION_PATH);
  });

  it('emits ASK_UNSUPPORTED when AR < 0.25', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, AR: 0.1 });
    expect(result.codes).toContain(RTI_REASON_CODES.ASK_UNSUPPORTED);
  });

  it('emits EXTRACTION_PRESSURE_ELEVATED when EP >= 0.60', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, EP: 0.65 });
    expect(result.codes).toContain(RTI_REASON_CODES.EXTRACTION_PRESSURE_ELEVATED);
  });

  it('emits ASK_DENSITY_EXCESSIVE when AD >= 0.60', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, AD: 0.65 });
    expect(result.codes).toContain(RTI_REASON_CODES.ASK_DENSITY_EXCESSIVE);
  });

  it('emits RECIPROCITY_MISFIT when RMI > 0.20', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, RMI: 0.3 });
    expect(result.codes).toContain(RTI_REASON_CODES.RECIPROCITY_MISFIT);
  });

  it('emits RECIPROCITY_DEBT_SEVERE when RD > 0.45', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, RD: 0.5 });
    expect(result.codes).toContain(RTI_REASON_CODES.RECIPROCITY_DEBT_SEVERE);
  });

  it('emits RECIPROCITY_FAILURE when RFT >= 0.60', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, RFT: 0.65 });
    expect(result.codes).toContain(RTI_REASON_CODES.RECIPROCITY_FAILURE);
  });

  it('emits OFFER_FRAMING_WEAK when OF < 0.30', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, OF: 0.2 });
    expect(result.codes).toContain(RTI_REASON_CODES.OFFER_FRAMING_WEAK);
  });

  it('emits PERCEIVED_VALUE_LOW when PV < 0.25', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, PV: 0.1 });
    expect(result.codes).toContain(RTI_REASON_CODES.PERCEIVED_VALUE_LOW);
  });

  it('emits NON_CLAIMABLE when RTIFinal <= 0.10 && EP >= 0.70 && RD > 0.45', () => {
    const result = deriveRTIReasonCodes({
      ...cleanInput, RTIFinal: 0.05, EP: 0.75, RD: 0.5,
    });
    expect(result.codes).toContain(RTI_REASON_CODES.NON_CLAIMABLE);
  });

  it('emits COERCION_DETECTED when AP < 0.15 && EP >= 0.70', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, AP: 0.1, EP: 0.75 });
    expect(result.codes).toContain(RTI_REASON_CODES.COERCION_DETECTED);
  });

  it('emits INSUFFICIENT_SCOPE when VBA < 0.10 && RR < 0.10 && AR < 0.10', () => {
    const result = deriveRTIReasonCodes({ ...cleanInput, VBA: 0.05, RR: 0.05, AR: 0.05 });
    expect(result.codes).toContain(RTI_REASON_CODES.INSUFFICIENT_SCOPE);
  });

  it('multiple extractive codes fire for fully extractive inputs', () => {
    const result = deriveRTIReasonCodes(extractiveInput);
    expect(result.codes.length).toBeGreaterThan(5);
    expect(result.conditions.length).toBe(16);
  });

  it('conditions array contains all evaluated conditions', () => {
    const result = deriveRTIReasonCodes(cleanInput);
    expect(result.conditions.length).toBe(16);
    expect(result.conditions.every(c => typeof c.code === 'string')).toBe(true);
    expect(result.conditions.every(c => typeof c.condition === 'string')).toBe(true);
    expect(result.conditions.every(c => typeof c.fired === 'boolean')).toBe(true);
  });
});
