import { ILSInputContract } from '../contracts/inputs';
import { runILSKernel } from './runILSKernel';

export interface TextInputMetadata {
  rawInput: string;
  canonicalInput: string;
  normalizedInput: string;
  transformationApplied: boolean;
}

export const runILSEngine = (input: ILSInputContract, textInputs?: TextInputMetadata) => {
  const kernelResult = runILSKernel(input);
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
