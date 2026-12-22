import type { MfdxAlgorithmInputs } from '../contracts/inputs';
import { runMFDXKernel } from './runMFDXKernel';

export const runMFDXEngine = (input: MfdxAlgorithmInputs) => {
  return runMFDXKernel(input);
};
