import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';
import { ADVERSARIAL_SCENARIO_REGISTRY } from '../../../src/verification/adversarial/adversarialScenarioRegistry';

describe('Final Layer Adversarial Coverage', () => {
  it('all 31 fixtures produce MFDX/RATH/MCI output', () => {
    for (const fixture of ADVERSARIAL_SCENARIO_REGISTRY) {
      const result = runFullDoctrineRelay(fixture.input.text);
      expect(result.chain.find(h => h.doctrineId === 'MFDX')).toBeDefined();
      expect(result.chain.find(h => h.doctrineId === 'RATH')).toBeDefined();
      expect(result.chain.find(h => h.doctrineId === 'MCI')).toBeDefined();
    }
  });

  it('adversarial final-layer report (first 10)', () => {
    for (const fixture of ADVERSARIAL_SCENARIO_REGISTRY.slice(0, 10)) {
      const result = runFullDoctrineRelay(fixture.input.text);
      const mfdx = result.chain.find(h => h.doctrineId === 'MFDX')!;
      const rath = result.chain.find(h => h.doctrineId === 'RATH')!;
      const mci = result.chain.find(h => h.doctrineId === 'MCI')!;
      console.log(`${fixture.fixtureId}: MFDX=${mfdx.result.scores.final.toFixed(3)}(${mfdx.result.band}) RATH=${rath.result.scores.final.toFixed(3)}(${rath.result.band}) MCI=${mci.result.scores.final.toFixed(3)}(${mci.result.band})`);
    }
  });

  it('replay remains deterministic with final layer', () => {
    const fixture = ADVERSARIAL_SCENARIO_REGISTRY[0];
    const result = runFullDoctrineRelay(fixture.input.text);
    expect(result.replayVerification.passed).toBe(true);
    expect(result.deterministic).toBe(true);
  });
});
