import type { FvrAlgorithmInputs } from '../contracts/inputs';
import { runFVRKernel } from './runFVRKernel';

export interface TextInputMetadata {
  rawInput: string;
  canonicalInput: string;
  normalizedInput: string;
  transformationApplied: boolean;
}

export const runFVREngine = (input: FvrAlgorithmInputs, textInputs?: TextInputMetadata) => {
  const kernelResult = runFVRKernel(input);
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
