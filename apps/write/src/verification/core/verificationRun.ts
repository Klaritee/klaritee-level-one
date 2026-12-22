import { randomUUID } from 'crypto';
import { VERIFICATION_VERSION } from './verificationConfig.js';

export function createVerificationRunId(prefix = 'vf'): string {
  return `${prefix}_${VERIFICATION_VERSION}_${randomUUID()}`;
}
