import { runRTIKernel } from '../../../../../src/verification/doctrines/rti/engine/runRTIKernel';
import { sampleExtractiveInput, sampleReciprocalInput } from '../fixtures';

describe('RTI baton', () => {
  it('baton fields are all in [0,1] range', () => {
    const result = runRTIKernel(sampleExtractiveInput());
    const baton = result.doctrinePacket.baton;
    for (const field of [
      baton.exchangeLegitimacyState,
      baton.askSupportState,
      baton.agencyIntegrityState,
      baton.frictionProfile,
      baton.reciprocityDebtState,
    ]) {
      expect(field).toBeGreaterThanOrEqual(0);
      expect(field).toBeLessThanOrEqual(1);
    }
  });

  it('extractive input produces high friction and debt, low legitimacy', () => {
    const result = runRTIKernel(sampleExtractiveInput());
    const baton = result.doctrinePacket.baton;
    expect(baton.frictionProfile).toBeGreaterThan(0.40);
    expect(baton.reciprocityDebtState).toBeGreaterThan(0.40);
    expect(baton.exchangeLegitimacyState).toBeLessThan(0.40);
  });

  it('reciprocal input produces low friction and debt, high legitimacy', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    const baton = result.doctrinePacket.baton;
    expect(baton.frictionProfile).toBeLessThan(0.40);
    expect(baton.reciprocityDebtState).toBeLessThan(0.40);
    expect(baton.exchangeLegitimacyState).toBeGreaterThan(0.20);
  });

  it('CTS bridge reflects baton states', () => {
    const result = runRTIKernel(sampleReciprocalInput());
    expect(result.ctsBridge.exchangeLegitimacyState).toBe(result.doctrinePacket.baton.exchangeLegitimacyState);
    expect(result.ctsBridge.askSupportState).toBe(result.doctrinePacket.baton.askSupportState);
  });

  it('backward trace refs populated for extractive input', () => {
    const result = runRTIKernel(sampleExtractiveInput());
    const baton = result.doctrinePacket.baton;
    const hasAbsence = baton.qualifiedAbsenceRefs.length > 0;
    const hasContradiction = baton.contradictionRefs.length > 0;
    expect(hasAbsence || hasContradiction).toBe(true);
  });
});
