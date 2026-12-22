import { isCanonicalReasonCode } from '../core/reasonCodeRegistry';

export const assertCanonicalReasonCodes = (codes: string[]): void => {
  for (const code of codes) {
    if (!isCanonicalReasonCode(code)) {
      throw new Error(`Illegal canonical reason code: ${code}`);
    }
  }
};
