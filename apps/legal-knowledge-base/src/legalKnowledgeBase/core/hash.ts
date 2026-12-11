import { createHash } from 'crypto';

export function sha256Hex(value: string | Uint8Array | Buffer): string {
  const data = typeof value === 'string' ? Buffer.from(value, 'utf8') : Buffer.from(value);
  return createHash('sha256').update(data).digest('hex');
}
