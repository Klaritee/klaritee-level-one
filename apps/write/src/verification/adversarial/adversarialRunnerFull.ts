import { ADVERSARIAL_SCENARIO_REGISTRY } from './adversarialScenarioRegistry.js';
import { runInvariantValidation } from '../validators/invariantValidator.js';

export function runAdversarialSuite(engine: (input: any) => any) {
  if (typeof engine !== 'function') {
    throw new Error('BLOCKED: adversarial suite requires a real engine function.');
  }

  return ADVERSARIAL_SCENARIO_REGISTRY.map((fixture) => {
    const result = engine({
      fixtureId: fixture.fixtureId,
      text: fixture.input.text,
      context: fixture.input.context,
      threadHistory: fixture.input.threadHistory,
    });

    const invariant = runInvariantValidation(result);
    if (!invariant.pass) {
      throw new Error(
        `BLOCKED: adversarial fixture ${fixture.fixtureId} produced non-claimable output (${invariant.failures.join(', ')}).`,
      );
    }

    return {
      fixtureId: fixture.fixtureId,
      result,
      expected: fixture.expectedCorrectResponses,
      violations: fixture.unacceptableFalsePassOutcomes,
      verified: true,
    };
  });
}
