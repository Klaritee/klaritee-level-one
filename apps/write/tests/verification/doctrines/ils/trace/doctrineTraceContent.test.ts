import { runILSKernel } from '../../../../../src/verification/doctrines/ils/engine/runILSKernel';
import { sampleInput } from '../fixtures';
import { ILS_BASE_WEIGHTS } from '../../../../../src/verification/doctrines/ils/core/constants';

describe('doctrine trace content', () => {
  const input = sampleInput();
  const result = runILSKernel(input);
  const dt = result.tracePacket.doctrineTrace;
  const packet = result.doctrinePacket;

  it('ilsBaseStep inputs match variable scores', () => {
    expect(dt.ilsBaseStep.inputs.rg).toBe(result.variables.rg.score);
    expect(dt.ilsBaseStep.inputs.co).toBe(result.variables.co.score);
    expect(dt.ilsBaseStep.inputs.aa).toBe(result.variables.aa.score);
    expect(dt.ilsBaseStep.inputs.vtf).toBe(result.variables.vtf.score);
    expect(dt.ilsBaseStep.inputs.to).toBe(result.variables.to.score);
  });

  it('ilsBaseStep weights match ILS_BASE_WEIGHTS', () => {
    expect(dt.ilsBaseStep.weights.rg).toBe(ILS_BASE_WEIGHTS.rg);
    expect(dt.ilsBaseStep.weights.co).toBe(ILS_BASE_WEIGHTS.co);
    expect(dt.ilsBaseStep.weights.aa).toBe(ILS_BASE_WEIGHTS.aa);
    expect(dt.ilsBaseStep.weights.vtf).toBe(ILS_BASE_WEIGHTS.vtf);
    expect(dt.ilsBaseStep.weights.to).toBe(ILS_BASE_WEIGHTS.to);
  });

  it('ilsBaseStep ilsBase matches doctrine packet', () => {
    expect(dt.ilsBaseStep.ilsBase).toBe(packet.ilsBase);
  });

  it('ilsFinalStep adjustmentMultiplier matches doctrine packet', () => {
    expect(dt.ilsFinalStep.adjustmentMultiplier).toBe(packet.adjustmentMultiplier);
  });

  it('ilsFinalStep ilsFinal matches doctrine packet', () => {
    expect(dt.ilsFinalStep.ilsFinal).toBe(packet.ilsFinal);
  });

  it('bandStep bandId matches doctrine packet band', () => {
    expect(dt.bandStep.bandId).toBe(packet.band.id);
  });

  it('doctrineTruthStep result matches doctrine packet', () => {
    expect(dt.doctrineTruthStep.result).toBe(packet.doctrineTruthState);
  });

  it('resolutionClassStep result matches doctrine packet', () => {
    expect(dt.resolutionClassStep.result).toBe(packet.resolutionClass);
  });

  it('doctrineReasonCodeStep finalCodes match doctrine packet', () => {
    expect(dt.doctrineReasonCodeStep.finalCodes).toEqual([...packet.doctrineReasonCodes]);
  });
});
