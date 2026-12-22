import type { MciAlgorithmInputs } from '../contracts/inputs';
import { runMCIKernel } from './runMCIKernel';

export const runMCIEngine = (input: MciAlgorithmInputs) => {
  return runMCIKernel(input);
};
