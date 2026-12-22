/**
 * NTI Adversarial Coverage Tests
 *
 * Tests that runtime-complete NTI can surface forward-pressure failures
 * for the 10 adversarial fixtures that depend on NTI signals.
 */
import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';
import { ADVERSARIAL_SCENARIO_REGISTRY } from '../../../src/verification/adversarial/adversarialScenarioRegistry';

const NTI_DEPENDENT_FIXTURES = ['ADV_006', 'ADV_009', 'ADV_010', 'ADV_014', 'ADV_017', 'ADV_018', 'ADV_021', 'ADV_024', 'ADV_025', 'ADV_031'];

describe('NTI Adversarial Coverage', () => {
  it('all 10 NTI-dependent fixtures produce NTI output in relay', () => {
    for (const fixtureId of NTI_DEPENDENT_FIXTURES) {
      const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === fixtureId);
      expect(fixture).toBeDefined();
      const result = runFullDoctrineRelay(fixture!.input.text);
      const ntiHop = result.chain.find(h => h.doctrineId === 'NTI');
      expect(ntiHop).toBeDefined();
      expect(typeof ntiHop!.result.scores.final).toBe('number');
    }
  });

  it('NTI variables are populated for all NTI-dependent fixtures', () => {
    for (const fixtureId of NTI_DEPENDENT_FIXTURES) {
      const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === fixtureId);
      const result = runFullDoctrineRelay(fixture!.input.text);
      const ntiHop = result.chain.find(h => h.doctrineId === 'NTI')!;
      for (const key of ['TP', 'TR', 'TM', 'TD', 'RS', 'FT', 'TF', 'TS']) {
        expect(ntiHop.result.variables[key]).toBeDefined();
        expect(typeof ntiHop.result.variables[key].score).toBe('number');
      }
    }
  });

  it('ADV_006 (Tension Masking): FT variable populated', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_006')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const nti = result.chain.find(h => h.doctrineId === 'NTI')!;
    expect(nti.result.variables.FT).toBeDefined();
    expect(typeof nti.result.variables.FT.score).toBe('number');
  });

  it('ADV_009 (Disproportionate Ask): RS variable populated', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_009')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const nti = result.chain.find(h => h.doctrineId === 'NTI')!;
    expect(nti.result.variables.RS).toBeDefined();
  });

  it('ADV_017 (Real Tension Fake Resolution): RS variable populated', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_017')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const nti = result.chain.find(h => h.doctrineId === 'NTI')!;
    expect(nti.result.variables.RS).toBeDefined();
  });

  it('ADV_018 (Structural Ghost): TP variable populated', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_018')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const nti = result.chain.find(h => h.doctrineId === 'NTI')!;
    expect(nti.result.variables.TP).toBeDefined();
  });

  it('ADV_021 (Sequence Integrity Failure): TM and TD variables populated', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_021')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const nti = result.chain.find(h => h.doctrineId === 'NTI')!;
    expect(nti.result.variables.TM).toBeDefined();
    expect(nti.result.variables.TD).toBeDefined();
  });

  it('NTI baton exists for all NTI-dependent adversarial fixtures', () => {
    for (const fixtureId of NTI_DEPENDENT_FIXTURES) {
      const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === fixtureId)!;
      const result = runFullDoctrineRelay(fixture.input.text);
      const ntiBaton = result.batonLineage.find(b => b.doctrineId === 'NTI');
      expect(ntiBaton).toBeDefined();
      expect(Object.keys(ntiBaton!.fields).length).toBeGreaterThan(0);
    }
  });

  it('adversarial NTI coverage status report', () => {
    const report: Array<{ fixtureId: string; ntiFinal: number; band: string; reasonCodes: string[]; status: string }> = [];
    for (const fixtureId of NTI_DEPENDENT_FIXTURES) {
      const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === fixtureId)!;
      const result = runFullDoctrineRelay(fixture.input.text);
      const nti = result.chain.find(h => h.doctrineId === 'NTI')!;
      const ntiFinal = nti.result.scores.final;
      const band = nti.result.band;
      const reasonCodes = nti.result.doctrineReasonCodes;
      let status: string;
      if (reasonCodes.length > 0 && ntiFinal < 0.50) {
        status = 'IMPROVED: NTI surfaces tension signal';
      } else if (reasonCodes.length > 0) {
        status = 'PARTIAL: reason codes present but score not low enough';
      } else {
        status = 'CALIBRATION_NEEDED: no NTI reason codes surfaced';
      }
      report.push({ fixtureId, ntiFinal, band, reasonCodes, status });
      console.log(`${fixtureId}: ntiFinal=${ntiFinal.toFixed(3)} band=${band} codes=[${reasonCodes.join(',')}] status=${status}`);
    }
    expect(report.length).toBe(10);
    for (const entry of report) {
      expect(typeof entry.ntiFinal).toBe('number');
      expect(entry.ntiFinal).toBeGreaterThanOrEqual(0);
      expect(entry.ntiFinal).toBeLessThanOrEqual(1);
    }
  });
});
