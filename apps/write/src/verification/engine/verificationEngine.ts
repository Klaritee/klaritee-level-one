import { runMultiPassVerification } from '../passes/multiPassOrchestrator.js';
import { runMutationEngine } from '../mutation/mutationEngine.js';
import { runAdversarialSuite } from '../adversarial/adversarialRunnerFull.js';
import { runInvariantValidation } from '../validators/invariantValidator.js';
import { buildFullVerificationReport } from '../reports/fullVerificationReport.js';

export function runFullIGIVerification(engine: (input: any) => any, input: any) {
  if (typeof engine !== 'function') {
    throw new Error('BLOCKED: runFullIGIVerification requires a callable real engine.');
  }

  if (!input || typeof input !== 'object' || typeof input.text !== 'string' || input.text.trim().length === 0) {
    throw new Error('BLOCKED: runFullIGIVerification requires non-empty input.text.');
  }

  const probe = engine(input);
  const invariant = runInvariantValidation(probe);

  if (!invariant.pass) {
    throw new Error(
      `BLOCKED: engine output failed invariant validation: ${invariant.failures.join(', ')}`,
    );
  }

  const multiPass = runMultiPassVerification(engine, input);
  const mutations = runMutationEngine(input.text);
  const adversarial = runAdversarialSuite(engine);
  const report = buildFullVerificationReport(multiPass);

  return {
    multiPass,
    mutations,
    adversarial,
    invariant,
    report,
  };
}
