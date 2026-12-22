import type { OgcAlgorithmInputs } from '../contracts/inputs';
import { runOGCKernel } from './runOGCKernel';

export interface TextInputMetadata {
  rawInput: string;
  canonicalInput: string;
  normalizedInput: string;
  transformationApplied: boolean;
}

export const runOGCEngine = (input: OgcAlgorithmInputs, textInputs?: TextInputMetadata) => {
  const kernelResult = runOGCKernel(input);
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
