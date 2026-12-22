import type { RathAlgorithmInputs } from '../contracts/inputs';
import { computeRATHBase } from '../rollup/computeRATHBase';
import { computeRATHFinal } from '../rollup/computeRATHFinal';
import { computeRATHDelta } from '../algorithms/advanced/computeRATHDelta';
import { computeActivationProbability } from '../algorithms/advanced/computeActivationProbability';
import { computeGateIntegrity } from '../algorithms/advanced/computeGateIntegrity';

export function runRATHAlgorithm(inputs: RathAlgorithmInputs) {
  const rathBase = computeRATHBase(inputs.doctrines);
  const { capped, value: rathFinal } = computeRATHFinal({ RTI: inputs.doctrines.RTI, base: rathBase });
  const DELTA = computeRATHDelta(inputs.previousRath ?? rathBase, rathFinal);
  const ACTIVATION_PROBABILITY = computeActivationProbability(rathFinal);
  const GATE_INTEGRITY = computeGateIntegrity({ rti: inputs.doctrines.RTI, capped });
  return { rathBase, rathFinal, gateApplied: capped, DELTA, ACTIVATION_PROBABILITY, GATE_INTEGRITY, ...inputs.doctrines };
}
