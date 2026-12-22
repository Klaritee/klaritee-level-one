import type { RpiAlgorithmInputs } from '../contracts/inputs';
import { runRPIKernel } from './runRPIKernel';

export interface TextInputMetadata {
  rawInput: string;
  canonicalInput: string;
  normalizedInput: string;
  transformationApplied: boolean;
}

export const runRPIEngine = (input: RpiAlgorithmInputs, textInputs?: TextInputMetadata) => {
  const kernelResult = runRPIKernel(input);
  return {
    ...kernelResult,
    textInputs: textInputs ?? {
      rawInput: '',
      canonicalInput: '',
      normalizedInput: '',
      transformationApplied: false,
    },
  };
};
