import { runMCIKernel } from '../../../../src/verification/doctrines/mci/engine/runMCIKernel';
import type { MciAlgorithmInputs } from '../../../../src/verification/doctrines/mci/contracts/inputs';

const chainOk = { backwardTracePassed: true, forwardReplayPassed: true, batonIntegrityPassed: true, traceIntegrityPassed: true, canonicalHashMatch: true, upstreamCount: 11, expectedUpstreamCount: 11 };
const chainBroken = { backwardTracePassed: false, forwardReplayPassed: false, batonIntegrityPassed: false, traceIntegrityPassed: false, canonicalHashMatch: false, upstreamCount: 5, expectedUpstreamCount: 11 };
const highDoctrines = { ILS: 0.20, RTI: 0.75, CTS: 0.70, ESG: 0.72, OGC: 0.75, RPI: 0.70, NTI: 0.70, FVR: 0.30, MTE: 0.65, MFDX: 0.20, RATH: 0.60 };
const lowDoctrines = { ILS: 0.80, RTI: 0.10, CTS: 0.10, ESG: 0.10, OGC: 0.10, RPI: 0.10, NTI: 0.10, FVR: 3.0, MTE: 0.20, MFDX: -0.50, RATH: 0.15 };

const positive: MciAlgorithmInputs = { structure: { startStrength: 0.30, middleStrength: 0.50, endStrength: 0.80, variancePenalty: 0.05 }, doctrines: highDoctrines, chain: chainOk, purpose: 'PROPOSAL' };
const collapse: MciAlgorithmInputs = { structure: { startStrength: 0.80, middleStrength: 0.30, endStrength: 0.10, variancePenalty: 0.30 }, doctrines: lowDoctrines, chain: chainBroken, purpose: 'NUDGE' };
const flat: MciAlgorithmInputs = { structure: { startStrength: 0.50, middleStrength: 0.50, endStrength: 0.50, variancePenalty: 0.00 }, doctrines: highDoctrines, chain: chainOk, purpose: 'FOLLOW_UP' };

describe('MCI Final Closure Doctrine', () => {
  it('produces correct doctrineId', () => { expect(runMCIKernel(positive).doctrineId).toBe('MCI'); });

  it('canonical base: (end - start) - variance', () => {
    expect(runMCIKernel(positive).mciBase).toBeCloseTo(0.80 - 0.30 - 0.05, 10);
  });

  it('MCI ∝ NTI × OGC: action bend computed correctly', () => {
    const r = runMCIKernel(positive);
    expect(r.variables.ACTION_BEND.score).toBeCloseTo(0.70 * 0.75, 5);
  });

  it('positive curvature band for strong text', () => {
    const r = runMCIKernel(positive);
    expect(r.mciFinal).toBeGreaterThan(0.15);
    expect(r.doctrineReasonCodes).toContain('MCI_POSITIVE_CURVATURE');
  });

  it('collapse band for weak text with broken chain', () => {
    const r = runMCIKernel(collapse);
    expect(r.mciFinal).toBeLessThan(0);
    expect(r.doctrineReasonCodes).toContain('MCI_COLLAPSE');
  });

  // Prior-doctrine applicability sections
  it('applicability sections populated for all 11 doctrines', () => {
    const r = runMCIKernel(positive);
    for (const key of ['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH'] as const) {
      expect(typeof r.applicability[key]).toBe('number');
      expect(r.applicability[key]).toBeGreaterThanOrEqual(0);
      expect(r.applicability[key]).toBeLessThanOrEqual(1);
    }
  });

  // IGI overlays
  it('overlay packet bounded and deterministic', () => {
    const r = runMCIKernel(positive);
    expect(typeof r.overlays.resonanceEcho).toBe('number');
    expect(typeof r.overlays.sabrinaDiscipline).toBe('number');
    expect(typeof r.overlays.serviceFunctionality).toBe('number');
    expect(typeof r.overlays.gauntletStress).toBe('number');
    expect(typeof r.overlays.dscpDrift).toBe('number');
    expect(r.overlays.overlayEnvelope).toBeGreaterThanOrEqual(-0.12);
    expect(r.overlays.overlayEnvelope).toBeLessThanOrEqual(0.12);
  });

  // Closure variables
  it('closure coherence present', () => {
    const r = runMCIKernel(positive);
    expect(r.variables.CLOSURE_COHERENCE).toBeDefined();
    expect(typeof r.variables.CLOSURE_COHERENCE.score).toBe('number');
  });

  it('backtrace stability present', () => {
    const r = runMCIKernel(positive);
    expect(r.variables.BACKTRACE_STABILITY).toBeDefined();
    expect(r.variables.BACKTRACE_STABILITY.score).toBeGreaterThan(0.5);
  });

  it('forward projection present', () => {
    const r = runMCIKernel(positive);
    expect(r.variables.FORWARD_PROJECTION).toBeDefined();
    expect(r.variables.FORWARD_PROJECTION.score).toBeGreaterThan(0.5);
  });

  it('slingshot integrity present', () => {
    const r = runMCIKernel(positive);
    expect(r.variables.SLINGSHOT).toBeDefined();
    expect(r.variables.SLINGSHOT.score).toBeGreaterThan(0.5);
  });

  it('catalyst factor present', () => {
    const r = runMCIKernel(positive);
    expect(r.variables.CATALYST).toBeDefined();
  });

  it('resonance echo present', () => {
    const r = runMCIKernel(positive);
    expect(r.variables.RESONANCE_ECHO).toBeDefined();
  });

  it('gauntlet stress low when chain is healthy', () => {
    const r = runMCIKernel(positive);
    expect(r.variables.GAUNTLET_STRESS.score).toBeLessThan(0.10);
  });

  it('gauntlet stress high when chain is broken', () => {
    const r = runMCIKernel(collapse);
    expect(r.variables.GAUNTLET_STRESS.score).toBeGreaterThan(0.50);
  });

  // Baton
  it('baton has closure fields', () => {
    const b = runMCIKernel(positive).baton as Record<string, unknown>;
    expect(b.doctrineId).toBe('MCI');
    expect(typeof b.curvatureState).toBe('number');
    expect(typeof b.closureCoherenceState).toBe('number');
    expect(typeof b.backtraceStabilityState).toBe('number');
    expect(typeof b.forwardProjectionState).toBe('number');
    expect(typeof b.resonanceEchoState).toBe('number');
    expect(typeof b.catalystState).toBe('number');
    expect(typeof b.slingshotState).toBe('number');
  });

  // Audit
  it('audit packet has deep closure fields', () => {
    const a = runMCIKernel(positive).audit as Record<string, unknown>;
    expect(a.applicability).toBeDefined();
    expect(typeof a.closureCoherence).toBe('number');
    expect(typeof a.slingshotIntegrity).toBe('number');
    expect(typeof a.overlayEnvelope).toBe('number');
  });

  // Determinism
  it('deterministic', () => {
    expect(JSON.stringify(runMCIKernel(positive))).toBe(JSON.stringify(runMCIKernel(positive)));
  });

  // Reason codes
  it('closure codes fire when appropriate', () => {
    const r = runMCIKernel(positive);
    expect(r.doctrineReasonCodes).toContain('MCI_CLOSURE_COHERENT');
    expect(r.doctrineReasonCodes).toContain('MCI_BACKTRACE_STABLE');
    expect(r.doctrineReasonCodes).toContain('MCI_FORWARD_PROJECTION_STABLE');
    expect(r.doctrineReasonCodes).toContain('MCI_SLINGSHOT_INTEGRITY_STRONG');
  });

  it('gauntlet stress code fires when chain broken', () => {
    const r = runMCIKernel(collapse);
    expect(r.doctrineReasonCodes).toContain('MCI_GAUNTLET_STRESS_HIGH');
  });
});
