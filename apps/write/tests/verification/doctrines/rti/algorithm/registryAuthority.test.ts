import { RTI_BASE_WEIGHTS, RTI_RISK_WEIGHTS, RTI_SUPPORT_WEIGHTS, RTI_THRESHOLDS } from '../../../../../src/verification/doctrines/rti/core/constants';
import { computeRTIBase } from '../../../../../src/verification/doctrines/rti/rollup/computeRTIBase';
import { computeRTIFinal } from '../../../../../src/verification/doctrines/rti/rollup/computeRTIFinal';

describe('RTI registry authority', () => {
  it('RTI_BASE_WEIGHTS sum to 1.00', () => {
    const sum = RTI_BASE_WEIGHTS.VBA + RTI_BASE_WEIGHTS.RR + RTI_BASE_WEIGHTS.AP + RTI_BASE_WEIGHTS.LFM + RTI_BASE_WEIGHTS.AR;
    expect(sum).toBeCloseTo(1.0, 5);
  });

  it('computeRTIBase uses registry weights (verified by computation)', () => {
    const result = computeRTIBase(1, 0, 0, 0, 0);
    expect(result).toBeCloseTo(RTI_BASE_WEIGHTS.VBA, 5);
  });

  it('computeRTIFinal uses registry risk weights', () => {
    const result = computeRTIFinal(1.0, 1.0, 0, 0, 0);
    // riskModifier = 0.20*1.0 + 0.20*0 = 0.20
    // supportModifier = 0
    // final = 1.0 * (1 - 0.20) = 0.80
    expect(result.rtiFinal).toBeCloseTo(0.80, 5);
    expect(result.riskModifier).toBeCloseTo(RTI_RISK_WEIGHTS.AD * 1.0, 5);
  });

  it('computeRTIFinal uses registry support weights', () => {
    const result = computeRTIFinal(1.0, 0, 0, 1.0, 0);
    // riskModifier = 0
    // supportModifier = 0.10*1.0 = 0.10
    // final = 1.0 * (1 + 0.10) = 1.0 (clamped)
    expect(result.supportModifier).toBeCloseTo(RTI_SUPPORT_WEIGHTS.OF * 1.0, 5);
  });

  it('RTI_THRESHOLDS are self-consistent', () => {
    expect(RTI_THRESHOLDS.evidence.strong).toBeLessThan(RTI_THRESHOLDS.evidence.weak);
    expect(RTI_THRESHOLDS.evidence.weak).toBeLessThan(RTI_THRESHOLDS.evidence.severe);
    expect(RTI_THRESHOLDS.truth.trueMax).toBeLessThan(RTI_THRESHOLDS.truth.blockedMin);
    expect(RTI_THRESHOLDS.resolutionClass.medium).toBeLessThan(RTI_THRESHOLDS.resolutionClass.high);
    expect(RTI_THRESHOLDS.resolutionClass.high).toBeLessThan(RTI_THRESHOLDS.resolutionClass.critical);
  });

  it('registry re-exports from doctrine/registry/rti match core constants', () => {
    // The doctrine registry re-exports from core/constants, so they must be the same objects.
    const registryModule = require('../../../../../src/doctrine/registry/rti');
    expect(registryModule.RTI_BASE_WEIGHTS).toEqual(RTI_BASE_WEIGHTS);
    expect(registryModule.RTI_RISK_WEIGHTS).toEqual(RTI_RISK_WEIGHTS);
    expect(registryModule.RTI_THRESHOLDS).toEqual(RTI_THRESHOLDS);
  });
});
