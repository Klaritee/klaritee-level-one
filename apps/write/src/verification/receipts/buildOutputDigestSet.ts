import type { DualDigestSet } from '../core/receiptTypes';
import { computeSha256 } from './computeSha256';
import { computeSha3_512 } from './computeSha3_512';

export const buildOutputDigestSet = (outputPayload: string): DualDigestSet => ({
  primary: computeSha256(outputPayload),
  secondary: computeSha3_512(outputPayload),
});
