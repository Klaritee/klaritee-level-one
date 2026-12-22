import { createHash } from 'node:crypto';

export const computeSha3_512 = (input: string): string =>
  createHash('sha3-512').update(input, 'utf8').digest('hex');
