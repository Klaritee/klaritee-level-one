import { runMFDXKernel } from '../../../../src/verification/doctrines/mfdx/engine/runMFDXKernel';
import type { MfdxAlgorithmInputs } from '../../../../src/verification/doctrines/mfdx/contracts/inputs';

const highIntent: MfdxAlgorithmInputs = { intent: { RV: 0.80, OV: 0.75, RR: 0.70, AR: 0.65, TR: 0.60 }, friction: { GE: 0.10, SF: 0.05, ILS: 0.10, EP: 0.05, toneArtificiality: 0.05, contextReset: 0.05 }, purpose: 'PROPOSAL' };
const highFriction: MfdxAlgorithmInputs = { intent: { RV: 0.10, OV: 0.10, RR: 0.10, AR: 0.10, TR: 0.10 }, friction: { GE: 0.80, SF: 0.70, ILS: 0.75, EP: 0.65, toneArtificiality: 0.60, contextReset: 0.70 }, purpose: 'NUDGE' };

describe('MFDX Doctrine Engine', () => {
  it('produces correct doctrineId', () => { expect(runMFDXKernel(highIntent).doctrineId).toBe('MFDX'); });
  it('high intent produces positive MFDX', () => { expect(runMFDXKernel(highIntent).mfdx).toBeGreaterThan(0.10); });
  it('high friction produces negative MFDX', () => { expect(runMFDXKernel(highFriction).mfdx).toBeLessThan(0); });
  it('exact ID formula', () => {
    const r = runMFDXKernel(highIntent);
    const expected = 0.80*0.30 + 0.75*0.25 + 0.70*0.20 + 0.65*0.15 + 0.60*0.10;
    expect(r.intentDensity).toBeCloseTo(expected, 10);
  });
  it('exact MF formula', () => {
    const r = runMFDXKernel(highFriction);
    const expected = 0.80*0.25 + 0.70*0.20 + 0.75*0.20 + 0.65*0.15 + 0.60*0.10 + 0.70*0.10;
    expect(r.meaningFriction).toBeCloseTo(expected, 10);
  });
  it('MFDX = ID - MF', () => {
    const r = runMFDXKernel(highIntent);
    expect(r.mfdx).toBeCloseTo(r.intentDensity - r.meaningFriction, 5);
  });
  it('band classification works', () => {
    expect(runMFDXKernel(highIntent).band).toBe('Strong Transfer');
    expect(runMFDXKernel(highFriction).band).toBe('Friction Dominant');
  });
  it('baton has required fields', () => {
    const b = runMFDXKernel(highIntent).baton as Record<string, unknown>;
    expect(b.doctrineId).toBe('MFDX');
    expect(typeof b.intentDensityState).toBe('number');
    expect(typeof b.meaningFrictionState).toBe('number');
    expect(typeof b.differentialState).toBe('number');
  });
  it('deterministic', () => {
    expect(JSON.stringify(runMFDXKernel(highIntent))).toBe(JSON.stringify(runMFDXKernel(highIntent)));
  });
  it('friction-dominant fires correct codes', () => {
    expect(runMFDXKernel(highFriction).doctrineReasonCodes).toContain('MFDX_FRICTION_DOMINANT');
    expect(runMFDXKernel(highFriction).doctrineReasonCodes).toContain('MFDX_MEANING_FRICTION_HIGH');
  });
});
