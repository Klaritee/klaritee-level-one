import { isLegalTruthState } from '../core/legalStates';

export const assertLegalTruthState = (value: unknown): void => {
  if (!isLegalTruthState(value)) {
    throw new Error(`Illegal legal truth state: ${String(value)}`);
  }
};
