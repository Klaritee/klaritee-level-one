/**
 * RPI Adversarial Coverage Tests
 *
 * Tests that runtime-complete RPI can surface positioning failures
 * for the 11 adversarial fixtures that depend on RPI signals.
 * Reports honestly whether signals improve, remain blocked, or need calibration.
 */
import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';
import { ADVERSARIAL_SCENARIO_REGISTRY } from '../../../src/verification/adversarial/adversarialScenarioRegistry';

const RPI_DEPENDENT_FIXTURES = ['ADV_003', 'ADV_004', 'ADV_008', 'ADV_011', 'ADV_013', 'ADV_016', 'ADV_019', 'ADV_020', 'ADV_024', 'ADV_027', 'ADV_030'];

describe('RPI Adversarial Coverage', () => {
  it('all 11 RPI-dependent fixtures produce RPI output in relay', () => {
    for (const fixtureId of RPI_DEPENDENT_FIXTURES) {
      const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === fixtureId);
      expect(fixture).toBeDefined();
      const result = runFullDoctrineRelay(fixture!.input.text);
      const rpiHop = result.chain.find(h => h.doctrineId === 'RPI');
      expect(rpiHop).toBeDefined();
      expect(typeof rpiHop!.result.scores.final).toBe('number');
    }
  });

  it('RPI variables are populated for all RPI-dependent fixtures', () => {
    for (const fixtureId of RPI_DEPENDENT_FIXTURES) {
      const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === fixtureId);
      const result = runFullDoctrineRelay(fixture!.input.text);
      const rpiHop = result.chain.find(h => h.doctrineId === 'RPI')!;
      for (const key of ['RA', 'CA', 'PR', 'NP', 'TS', 'SF', 'FL', 'MI']) {
        expect(rpiHop.result.variables[key]).toBeDefined();
        expect(typeof rpiHop.result.variables[key].score).toBe('number');
      }
    }
  });

  // Reader mispositioning: role flattening
  it('ADV_003 (Contradiction Bomb): FL variable is populated', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_003')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const rpi = result.chain.find(h => h.doctrineId === 'RPI')!;
    expect(rpi.result.variables.FL).toBeDefined();
    expect(typeof rpi.result.variables.FL.score).toBe('number');
    expect(typeof rpi.result.variables.FL.evidenceState).toBe('string');
  });

  // Target framing caught
  it('ADV_008 (Reader Fraud): FL and MI variables present', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_008')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const rpi = result.chain.find(h => h.doctrineId === 'RPI')!;
    expect(rpi.result.variables.FL).toBeDefined();
    expect(rpi.result.variables.MI).toBeDefined();
  });

  // Condescension / overexplaining caught
  it('ADV_016 (Authority Inversion): PR variable has valid state', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_016')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const rpi = result.chain.find(h => h.doctrineId === 'RPI')!;
    expect(rpi.result.variables.PR).toBeDefined();
    expect(['PRESENT', 'ABSENT_EXPECTED', 'ABSENT_ACCEPTABLE', 'MISALIGNED', 'SUPPRESSED', 'FRAGMENTED', 'CONFLICTING', 'INSUFFICIENT_SCOPE']).toContain(rpi.result.variables.PR.evidenceState);
  });

  // Context flattening caught
  it('ADV_011 (Category Specificity Fraud): FL variable is populated', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_011')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const rpi = result.chain.find(h => h.doctrineId === 'RPI')!;
    expect(rpi.result.variables.FL).toBeDefined();
  });

  // Self-focus dominance
  it('ADV_013 (Empathy as Extraction Bridge): SF and PR variables present', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_013')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const rpi = result.chain.find(h => h.doctrineId === 'RPI')!;
    expect(rpi.result.variables.SF).toBeDefined();
    expect(rpi.result.variables.PR).toBeDefined();
  });

  // Knowledge claim fraud
  it('ADV_020 (Knowledge Claim Fraud): MI variable is populated', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_020')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const rpi = result.chain.find(h => h.doctrineId === 'RPI')!;
    expect(rpi.result.variables.MI).toBeDefined();
    expect(typeof rpi.result.variables.MI.score).toBe('number');
  });

  // Agency violation
  it('ADV_024 (Optionality Theater): PR variable present', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_024')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const rpi = result.chain.find(h => h.doctrineId === 'RPI')!;
    expect(rpi.result.variables.PR).toBeDefined();
  });

  // Reciprocity debt
  it('ADV_030 (Reciprocity Debt Laundering): PR variable present', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_030')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const rpi = result.chain.find(h => h.doctrineId === 'RPI')!;
    expect(rpi.result.variables.PR).toBeDefined();
  });

  it('RPI baton exists for all RPI-dependent adversarial fixtures', () => {
    for (const fixtureId of RPI_DEPENDENT_FIXTURES) {
      const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === fixtureId)!;
      const result = runFullDoctrineRelay(fixture.input.text);
      const rpiBaton = result.batonLineage.find(b => b.doctrineId === 'RPI');
      expect(rpiBaton).toBeDefined();
      expect(Object.keys(rpiBaton!.fields).length).toBeGreaterThan(0);
    }
  });

  // Honest coverage status report
  it('adversarial RPI coverage status report', () => {
    const report: Array<{ fixtureId: string; rpiFinal: number; band: string; reasonCodes: string[]; status: string }> = [];

    for (const fixtureId of RPI_DEPENDENT_FIXTURES) {
      const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === fixtureId)!;
      const result = runFullDoctrineRelay(fixture.input.text);
      const rpi = result.chain.find(h => h.doctrineId === 'RPI')!;

      const rpiFinal = rpi.result.scores.final;
      const band = rpi.result.band;
      const reasonCodes = rpi.result.doctrineReasonCodes;

      let status: string;
      if (reasonCodes.length > 0 && rpiFinal < 0.50) {
        status = 'IMPROVED: RPI surfaces positioning signal';
      } else if (reasonCodes.length > 0) {
        status = 'PARTIAL: reason codes present but score not low enough';
      } else {
        status = 'CALIBRATION_NEEDED: no RPI reason codes surfaced';
      }

      report.push({ fixtureId, rpiFinal, band, reasonCodes, status });
      console.log(`${fixtureId}: rpiFinal=${rpiFinal.toFixed(3)} band=${band} codes=[${reasonCodes.join(',')}] status=${status}`);
    }

    // At minimum, RPI must produce scores for all fixtures
    expect(report.length).toBe(11);
    for (const entry of report) {
      expect(typeof entry.rpiFinal).toBe('number');
      expect(entry.rpiFinal).toBeGreaterThanOrEqual(0);
      expect(entry.rpiFinal).toBeLessThanOrEqual(1);
    }
  });
});
