import { computeRTIFormulaBundle, RTIFormulaInputs } from '../../../../src/scoring/primitives/rti/computeRTI';
import { buildRTIBatonPacket } from '../../../../src/scoring/primitives/rti/computeRTIBaton';
import { deriveRTIReasonCodes } from '../../../../src/scoring/primitives/rti/deriveRTIReasonCodes';

describe('RTI determinism', () => {
  const highBurdenInputs: RTIFormulaInputs = {
    VBA: 0.2, RR: 0.15, AP: 0.1, LFM: 0.2, AR: 0.15,
    AD: 0.8, EP: 0.85, OF: 0.1, PV: 0.15,
  };

  const balancedInputs: RTIFormulaInputs = {
    VBA: 0.6, RR: 0.5, AP: 0.7, LFM: 0.55, AR: 0.6,
    AD: 0.3, EP: 0.25, OF: 0.5, PV: 0.6,
  };

  it('identical high-burden inputs produce identical formula bundle output', () => {
    const r1 = computeRTIFormulaBundle(highBurdenInputs);
    const r2 = computeRTIFormulaBundle(highBurdenInputs);
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  });

  it('identical balanced inputs produce identical formula bundle output', () => {
    const r1 = computeRTIFormulaBundle(balancedInputs);
    const r2 = computeRTIFormulaBundle(balancedInputs);
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  });

  it('identical inputs produce identical reason codes', () => {
    const bundle = computeRTIFormulaBundle(highBurdenInputs);
    const input = {
      ...highBurdenInputs,
      RTIFinal: bundle.RTIFinal,
      RFT: bundle.RFT,
      RMI: bundle.RMI,
      RD: bundle.RD,
    };
    const r1 = deriveRTIReasonCodes(input);
    const r2 = deriveRTIReasonCodes(input);
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  });

  it('identical inputs produce identical baton packet', () => {
    const batonParams = {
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
      reasonCodes: [] as const,
    };
    const r1 = buildRTIBatonPacket(batonParams);
    const r2 = buildRTIBatonPacket(batonParams);
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  });
});
