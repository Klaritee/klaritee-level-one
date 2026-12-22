import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';
import { ADVERSARIAL_SCENARIO_REGISTRY } from '../../../src/verification/adversarial/adversarialScenarioRegistry';

describe('MTE Adversarial Coverage', () => {
  it('all 31 adversarial fixtures produce MTE output in relay', () => {
    for (const fixture of ADVERSARIAL_SCENARIO_REGISTRY) {
      const result = runFullDoctrineRelay(fixture.input.text);
      const mteHop = result.chain.find(h => h.doctrineId === 'MTE');
      expect(mteHop).toBeDefined();
      expect(typeof mteHop!.result.scores.final).toBe('number');
    }
  });

  it('MTE drops under multi-doctrine weakness', () => {
    const weakText = 'Hello.';
    const result = runFullDoctrineRelay(weakText);
    const mte = result.chain.find(h => h.doctrineId === 'MTE')!;
    expect(mte.result.scores.final).toBeLessThan(0.60);
  });

  it('adversarial MTE coverage report', () => {
    const fixtures = ADVERSARIAL_SCENARIO_REGISTRY.slice(0, 10);
    for (const fixture of fixtures) {
      const result = runFullDoctrineRelay(fixture.input.text);
      const mte = result.chain.find(h => h.doctrineId === 'MTE')!;
      console.log(`${fixture.fixtureId}: mteFinal=${mte.result.scores.final.toFixed(3)} band=${mte.result.band} codes=[${mte.result.doctrineReasonCodes.join(',')}]`);
    }
  });

  it('MTE surfaces deficit reason codes under adversarial pressure', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY.find(f => f.fixtureId === 'ADV_001')!;
    const result = runFullDoctrineRelay(fixture.input.text);
    const mte = result.chain.find(h => h.doctrineId === 'MTE')!;
    expect(mte.result.doctrineReasonCodes.length).toBeGreaterThan(0);
  });
});
