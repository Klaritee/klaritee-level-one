import { runRATHKernel } from '../../../../src/verification/doctrines/rath/engine/runRATHKernel';
import type { RathAlgorithmInputs } from '../../../../src/verification/doctrines/rath/contracts/inputs';

const strong: RathAlgorithmInputs = { doctrines: { RTI: 0.80, OGC: 0.75, CTS: 0.70, ESG: 0.65, RPI: 0.70, NTI: 0.65 }, purpose: 'PROPOSAL' };
const weakRTI: RathAlgorithmInputs = { doctrines: { RTI: 0.20, OGC: 0.80, CTS: 0.70, ESG: 0.65, RPI: 0.70, NTI: 0.65 }, purpose: 'PROPOSAL' };
const passive: RathAlgorithmInputs = { doctrines: { RTI: 0.10, OGC: 0.10, CTS: 0.10, ESG: 0.10, RPI: 0.10, NTI: 0.10 }, purpose: 'NUDGE' };

describe('RATH Doctrine Engine', () => {
  it('produces correct doctrineId', () => { expect(runRATHKernel(strong).doctrineId).toBe('RATH'); });
  it('exact weighted formula', () => {
    const r = runRATHKernel(strong);
    const expected = 0.80*0.30 + 0.75*0.25 + 0.70*0.15 + 0.65*0.10 + 0.70*0.10 + 0.65*0.10;
    expect(r.rathBase).toBeCloseTo(expected, 10);
  });
  it('RTI gate cap rule fires when RTI < 0.40', () => {
    const r = runRATHKernel(weakRTI);
    expect(r.gateApplied).toBe(true);
    expect(r.rathFinal).toBeLessThanOrEqual(0.60);
    expect(r.doctrineReasonCodes).toContain('RATH_RTI_CAP_APPLIED');
    expect(r.doctrineReasonCodes).toContain('RATH_RECIPROCITY_TOO_WEAK');
  });
  it('no gate when RTI >= 0.40', () => {
    expect(runRATHKernel(strong).gateApplied).toBe(false);
  });
  it('passive band', () => {
    expect(runRATHKernel(passive).band).toBe('Passive');
    expect(runRATHKernel(passive).doctrineReasonCodes).toContain('RATH_PASSIVE');
  });
  it('baton has required fields', () => {
    const b = runRATHKernel(strong).baton as Record<string, unknown>;
    expect(b.doctrineId).toBe('RATH');
    expect(typeof b.thresholdState).toBe('number');
    expect(typeof b.activationProbabilityState).toBe('number');
    expect(typeof b.gateIntegrityState).toBe('number');
  });
  it('deterministic', () => {
    expect(JSON.stringify(runRATHKernel(strong))).toBe(JSON.stringify(runRATHKernel(strong)));
  });
  it('strong OGC fires action pull code', () => {
    expect(runRATHKernel(strong).doctrineReasonCodes).toContain('RATH_ACTION_PULL_STRONG');
  });
});
