import { runRTIKernel } from '../../../../../src/verification/doctrines/rti/engine/runRTIKernel';
import { sampleExtractiveInput, sampleReciprocalInput } from '../fixtures';

describe('RTI trace packet', () => {
  it('doctrine trace includes rtiBaseStep with weights from registry', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    const dt = result.tracePacket.doctrineTrace;
    expect(dt.rtiBaseStep.weights).toEqual({ VBA: 0.30, RR: 0.20, AP: 0.20, LFM: 0.15, AR: 0.15 });
    expect(dt.rtiBaseStep.source).toBe('computeRTIBase');
    expect(typeof dt.rtiBaseStep.rawSum).toBe('number');
    expect(typeof dt.rtiBaseStep.rtiBase).toBe('number');
  });

  it('doctrine trace includes rtiFinalStep', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    const dt = result.tracePacket.doctrineTrace;
    expect(dt.rtiFinalStep.source).toBe('computeRTIFinal');
    expect(typeof dt.rtiFinalStep.riskModifier).toBe('number');
    expect(typeof dt.rtiFinalStep.supportModifier).toBe('number');
    expect(typeof dt.rtiFinalStep.rtiFinal).toBe('number');
  });

  it('doctrine trace includes band, truth, and resolution class steps', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    const dt = result.tracePacket.doctrineTrace;
    expect(dt.bandStep.source).toBe('classifyRTIBand');
    expect(dt.doctrineTruthStep.source).toBe('computeRTIDoctrineTruth');
    expect(dt.resolutionClassStep.source).toBe('computeRTIResolutionClass');
  });

  it('variable traces include evidence and truth steps with polarity', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    const vbaTrace = result.tracePacket.variableTraces.vba;
    expect(vbaTrace.evidenceStep.polarity).toBe('positive');
    expect(vbaTrace.truthStep.polarity).toBe('positive');
    expect(typeof vbaTrace.evidenceStep.result).toBe('string');
    expect(typeof vbaTrace.truthStep.result).toBe('string');

    const adTrace = result.tracePacket.variableTraces.ad;
    expect(adTrace.evidenceStep.polarity).toBe('risk');
    expect(adTrace.truthStep.polarity).toBe('risk');
  });

  it('baton trace includes all fields with derivation formulas', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    const bt = result.tracePacket.batonTrace;
    expect(bt.batonFields.exchangeLegitimacyState.derivedFrom).toContain('AR');
    expect(bt.batonFields.askSupportState.derivedFrom).toContain('VBA');
    expect(bt.backwardTraceRefs.source).toBe('buildBackwardTraceRefs');
    expect(bt.ctsBridge.source).toBe('buildCTSBridge');
  });

  it('reason trace includes variable and doctrine reasons', () => {
    const result = runRTIKernel(sampleExtractiveInput());
    const rt = result.tracePacket.reasonTrace;
    expect(rt.variableReasons.length).toBe(9);
    expect(rt.doctrineReasons.length).toBeGreaterThan(0);
    expect(rt.finalDoctrineReasonCodes.length).toBeGreaterThan(0);
  });

  it('doctrine reason code step lists escalation conditions', () => {
    const result = runRTIKernel(sampleExtractiveInput());
    const step = result.tracePacket.doctrineTrace.doctrineReasonCodeStep;
    expect(step.doctrineEscalations.length).toBeGreaterThan(0);
    expect(step.doctrineEscalations[0].reason).toBeDefined();
    expect(step.doctrineEscalations[0].condition).toBeDefined();
    expect(typeof step.doctrineEscalations[0].fired).toBe('boolean');
  });
});
