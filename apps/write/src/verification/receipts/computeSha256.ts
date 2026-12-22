import { createHash } from 'node:crypto';

export const computeSha256 = (input: string): string =>
  createHash('sha256').update(input, 'utf8').digest('hex');
