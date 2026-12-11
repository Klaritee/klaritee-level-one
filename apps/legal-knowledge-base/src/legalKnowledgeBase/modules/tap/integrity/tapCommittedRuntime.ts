import path from 'path';
import { fileURLToPath } from 'url';

/**
 * Locations of the committed TAP runtime, resolved from this module's own location so that they do not
 * depend on the working directory of the calling process.
 */
const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', '..');
const TAP_NORMALIZED_ROOT = path.join(APP_ROOT, 'data', 'sources', 'tap', 'normalized');

export const TAP_COMMITTED_RUNTIME_ROOT = path.join(TAP_NORMALIZED_ROOT, 'runtime');
export const TAP_COMMITTED_RUNTIME_DIGEST_FILE = path.join(TAP_NORMALIZED_ROOT, 'runtime.sha256');
export const TAP_COMMITTED_NORMALIZED_REFERENCES_ROOT = path.join(TAP_NORMALIZED_ROOT, 'runtime-normalized', 'references');

/** Manifest values of the committed runtime, imported from Klaritee/legal-Knowledge-base at f1fdc3200531d2cb7373347142bba3662feb06c1. */
export const TAP_COMMITTED_RUNTIME_MANIFEST = {
  importId: 'TAP_IMPORT_db3d6f9a2904f090076776109b7820ebce6cd687e70814d15760a3e9be22a1cf',
  referenceCount: 20910,
  contractCount: 510,
  categoryCount: 41,
  primitiveCount: 33,
  shardCount: 42
} as const;

export function isTapCommittedRuntimeRoot(candidate: string): boolean {
  return path.resolve(candidate) === TAP_COMMITTED_RUNTIME_ROOT;
}
