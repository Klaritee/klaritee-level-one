import type { MteAlgorithmInputs } from '../contracts/inputs';
import { runMTEKernel } from './runMTEKernel';

export const runMTEEngine = (input: MteAlgorithmInputs) => {
  return runMTEKernel(input);
};
