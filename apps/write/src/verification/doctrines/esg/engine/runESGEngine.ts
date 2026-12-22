import type { EsgAlgorithmInputs } from '../contracts/inputs';
import { runESGKernel } from './runESGKernel';

export interface TextInputMetadata {
  rawInput: string;
  canonicalInput: string;
  normalizedInput: string;
  transformationApplied: boolean;
}

export const runESGEngine = (input: EsgAlgorithmInputs, textInputs?: TextInputMetadata) => {
  const kernelResult = runESGKernel(input);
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
