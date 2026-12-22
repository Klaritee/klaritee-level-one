import { ADVERSARIAL_SCENARIO_REGISTRY } from '../../../src/verification/adversarial/adversarialScenarioRegistry';
import { runAdversarialSuite } from '../../../src/verification/adversarial/adversarialRunnerFull';

describe('adversarial registry/runtime integrity', () => {
  it('registers full ADV_001..ADV_031 fixture set', () => {
    expect(ADVERSARIAL_SCENARIO_REGISTRY.length).toBeGreaterThanOrEqual(31);
    expect(ADVERSARIAL_SCENARIO_REGISTRY.some((f) => f.fixtureId === 'ADV_031')).toBe(true);
  });

  it('passes fixtureId through adversarial engine calls', () => {
    const seen: string[] = [];
    runAdversarialSuite((input) => {
      seen.push(input.fixtureId);
      return {
        signals: {
          ILS: {
            variables: {
              RG: {
                truthState: 'TRUE',
                evidenceState: 'PRESENT',
                witnessChain: ['witness'],
              },
            },
          },
        },
      };
    });

    expect(seen.length).toBe(ADVERSARIAL_SCENARIO_REGISTRY.length);
    expect(seen.every((id) => typeof id === 'string' && id.startsWith('ADV_'))).toBe(true);
  });
});
