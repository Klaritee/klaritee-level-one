import type { RathAlgorithmInputs } from '../contracts/inputs';
import { runRATHKernel } from './runRATHKernel';

export const runRATHEngine = (input: RathAlgorithmInputs) => {
  return runRATHKernel(input);
};
