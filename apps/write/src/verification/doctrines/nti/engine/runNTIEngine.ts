import type { NtiAlgorithmInputs } from '../contracts/inputs';
import { runNTIKernel } from './runNTIKernel';

export interface TextInputMetadata {
  rawInput: string;
  canonicalInput: string;
  normalizedInput: string;
  transformationApplied: boolean;
}

export const runNTIEngine = (input: NtiAlgorithmInputs, textInputs?: TextInputMetadata) => {
  const kernelResult = runNTIKernel(input);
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
