import { runRTIKernel } from '../../../../../src/verification/doctrines/rti/engine/runRTIKernel';
import { sampleExtractiveInput, sampleReciprocalInput } from '../fixtures';

describe('runRTIKernel', () => {
  it('produces complete doctrine packet for extractive input', () => {
    const result = runRTIKernel(sampleExtractiveInput());
    expect(result.doctrinePacket.doctrineId).toBe('RTI');
    expect(result.doctrinePacket.doctrineVersion).toBe('1.0.0');
    expect(typeof result.doctrinePacket.rtiBase).toBe('number');
    expect(typeof result.doctrinePacket.rtiFinal).toBe('number');
    expect(result.doctrinePacket.band).toBeDefined();
    expect(['TRUE', 'FALSE', 'BLOCKED']).toContain(result.doctrinePacket.doctrineTruthState);
    expect(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).toContain(result.doctrinePacket.resolutionClass);
  });

  it('produces baton with all required fields', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    const baton = result.doctrinePacket.baton;
    expect(baton.doctrineId).toBe('RTI');
    expect(typeof baton.exchangeLegitimacyState).toBe('number');
    expect(typeof baton.askSupportState).toBe('number');
    expect(typeof baton.agencyIntegrityState).toBe('number');
    expect(typeof baton.frictionProfile).toBe('number');
    expect(typeof baton.reciprocityDebtState).toBe('number');
    expect(Array.isArray(baton.qualifiedAbsenceRefs)).toBe(true);
    expect(Array.isArray(baton.contradictionRefs)).toBe(true);
    expect(baton.witnessDigest).toBeNull();
    expect(baton.reasoningDigest).toBeNull();
    expect(Array.isArray(baton.receiptDigestRefs)).toBe(true);
  });

  it('produces CTS bridge', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    expect(result.ctsBridge.upstreamDoctrineId).toBe('RTI');
    expect(typeof result.ctsBridge.exchangeLegitimacyState).toBe('number');
    expect(typeof result.ctsBridge.askSupportState).toBe('number');
  });

  it('produces trace packet with variable traces', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    expect(result.tracePacket).toBeDefined();
    expect(result.tracePacket.doctrineTrace).toBeDefined();
    expect(result.tracePacket.variableTraces).toBeDefined();
    expect(result.tracePacket.reasonTrace).toBeDefined();
    expect(result.tracePacket.batonTrace).toBeDefined();
    for (const key of ['vba', 'rr', 'ap', 'lfm', 'ar', 'ad', 'ep', 'of', 'pv']) {
      expect(result.tracePacket.variableTraces[key]).toBeDefined();
      expect(result.tracePacket.variableTraces[key].variableId).toBeDefined();
    }
  });

  it('produces variable readouts', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    for (const key of ['vba', 'rr', 'ap', 'lfm', 'ar', 'ad', 'ep', 'of', 'pv']) {
      expect(result.variableReadouts[key]).toBeDefined();
      expect(result.variableReadouts[key].subcomponentReadout).toBeDefined();
      expect(result.variableReadouts[key].thresholdReadout).toBeDefined();
    }
  });

  it('produces explanation in doctrine packet', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    expect(result.doctrinePacket.explanation).toBeDefined();
    expect(typeof result.doctrinePacket.explanation.summary).toBe('string');
    expect(result.doctrinePacket.explanation.summary.length).toBeGreaterThan(0);
    expect(typeof result.doctrinePacket.explanation.behavioralInterpretation).toBe('string');
    expect(Array.isArray(result.doctrinePacket.explanation.guidance)).toBe(true);
    expect(result.doctrinePacket.explanation.band).toBeDefined();
  });

  it('extractive input produces low RTIFinal and extractive/imbalanced band', () => {
    const result = runRTIKernel(sampleExtractiveInput());
    expect(result.doctrinePacket.rtiFinal).toBeLessThan(0.30);
    expect(['extractive', 'imbalanced']).toContain(result.doctrinePacket.band.id);
  });

  it('reciprocal input produces high RTIFinal and reciprocal+ band', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    expect(result.doctrinePacket.rtiFinal).toBeGreaterThan(0.50);
    expect(['reciprocal', 'high_reciprocity_tension']).toContain(result.doctrinePacket.band.id);
  });

  it('extractive input emits doctrine-level reason codes', () => {
    const result = runRTIKernel(sampleExtractiveInput());
    expect(result.doctrinePacket.doctrineReasonCodes.length).toBeGreaterThan(0);
  });

  it('reciprocal input emits no or minimal doctrine-level reason codes', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    expect(result.doctrinePacket.doctrineReasonCodes.length).toBeLessThan(3);
  });

  it('reasoning packet contains formula strings', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    expect(result.doctrinePacket.reasoning.formula).toContain('VBA');
    expect(result.doctrinePacket.reasoning.modifierFormula).toContain('AD');
  });
});
