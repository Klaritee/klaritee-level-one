import { isLegalEvidenceState } from '../core/legalStates';

export const assertLegalEvidenceState = (value: unknown): void => {
  if (!isLegalEvidenceState(value)) {
    throw new Error(`Illegal legal evidence state: ${String(value)}`);
  }
};
