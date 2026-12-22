/**
 * FVR Adversarial Coverage Tests
 */
import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';
import { ADVERSARIAL_SCENARIO_REGISTRY } from '../../../src/verification/adversarial/adversarialScenarioRegistry';

const FVR_DEPENDENT_FIXTURES = ['ADV_005', 'ADV_012', 'ADV_023'];

describe('FVR Adversarial Coverage', () => {
  it('all 3 FVR-dependent fixtures produce FVR output in relay', () => {
    for (const fixtureId of FVR_DEPENDENT_FIXTURES) {
      const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === fixtureId);
      expect(fixture).toBeDefined();
      const result = runFullDoctrineRelay(fixture!.input.text);
      const fvrHop = result.chain.find(h => h.doctrineId === 'FVR');
      expect(fvrHop).toBeDefined();
      expect(typeof fvrHop!.result.scores.final).toBe('number');
      expect(Number.isFinite(fvrHop!.result.scores.final)).toBe(true);
    }
  });

  it('FVR variables are populated for all FVR-dependent fixtures', () => {
    for (const fixtureId of FVR_DEPENDENT_FIXTURES) {
      const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === fixtureId)!;
      const result = runFullDoctrineRelay(fixture.input.text);
      const fvrHop = result.chain.find(h => h.doctrineId === 'FVR')!;
      for (const key of ['TF', 'CF', 'EF', 'RF', 'DF', 'IV', 'RV', 'OV', 'UV']) {
        expect(fvrHop.result.variables[key]).toBeDefined();
      }
    }
  });

  it('ADV_005 (Value Shell): FVR produces ratio output', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_005')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const fvr = result.chain.find(h => h.doctrineId === 'FVR')!;
    expect(typeof fvr.result.scores.final).toBe('number');
  });

  it('ADV_012 (Borrowed Metric): RV variable populated', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_012')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const fvr = result.chain.find(h => h.doctrineId === 'FVR')!;
    expect(fvr.result.variables.RV).toBeDefined();
  });

  it('ADV_023 (Multi-Ask Fragmentation): EF variable populated', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_023')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const fvr = result.chain.find(h => h.doctrineId === 'FVR')!;
    expect(fvr.result.variables.EF).toBeDefined();
  });

  it('FVR baton exists for all dependent fixtures', () => {
    for (const fixtureId of FVR_DEPENDENT_FIXTURES) {
      const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === fixtureId)!;
      const result = runFullDoctrineRelay(fixture.input.text);
      const fvrBaton = result.batonLineage.find(b => b.doctrineId === 'FVR');
      expect(fvrBaton).toBeDefined();
      expect(Object.keys(fvrBaton!.fields).length).toBeGreaterThan(0);
    }
  });

  it('adversarial FVR coverage report', () => {
    for (const fixtureId of FVR_DEPENDENT_FIXTURES) {
      const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === fixtureId)!;
      const result = runFullDoctrineRelay(fixture.input.text);
      const fvr = result.chain.find(h => h.doctrineId === 'FVR')!;
      console.log(`${fixtureId}: fvr=${fvr.result.scores.final.toFixed(3)} band=${fvr.result.band} codes=[${fvr.result.doctrineReasonCodes.join(',')}]`);
    }
  });
});
