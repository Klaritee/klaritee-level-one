import { RTIInputContract } from '../contracts/inputs';
import { runRTIKernel } from './runRTIKernel';

export interface TextInputMetadata {
  rawInput: string;
  canonicalInput: string;
  normalizedInput: string;
  transformationApplied: boolean;
}

export const runRTIEngine = (input: RTIInputContract, textInputs?: TextInputMetadata) => {
  const kernelResult = runRTIKernel(input);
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
