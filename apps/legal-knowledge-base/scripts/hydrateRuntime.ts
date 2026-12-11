import path from 'path';
import { hydrateTapRuntime } from '../src/legalKnowledgeBase/modules/tap/integrity/tapRuntimeIntegrity.js';
import {
  TAP_COMMITTED_NORMALIZED_REFERENCES_ROOT,
  TAP_COMMITTED_RUNTIME_DIGEST_FILE,
  TAP_COMMITTED_RUNTIME_ROOT
} from '../src/legalKnowledgeBase/modules/tap/integrity/tapCommittedRuntime.js';

/**
 * Rebuilds runtime/references/ from runtime-normalized/references/ and verifies every rebuilt shard against
 * runtime.sha256 before it is put in place. Exits non-zero, leaving the previous state untouched, on any mismatch.
 */
async function main(): Promise<void> {
  const relative = (target: string) => path.relative(process.cwd(), target) || '.';
  console.log('TAP_RUNTIME_HYDRATE_START', { runtimeRoot: relative(TAP_COMMITTED_RUNTIME_ROOT) });
  const startedAt = process.hrtime.bigint();
  const result = await hydrateTapRuntime({
    runtimeRoot: TAP_COMMITTED_RUNTIME_ROOT,
    normalizedReferencesRoot: TAP_COMMITTED_NORMALIZED_REFERENCES_ROOT,
    digestFile: TAP_COMMITTED_RUNTIME_DIGEST_FILE
  });
  const elapsedMs = Number((process.hrtime.bigint() - startedAt) / 1_000_000n);
  if (result.outcome === 'ALREADY_HYDRATED') {
    console.log('TAP_RUNTIME_HYDRATE_PASS', { outcome: result.outcome, shards: result.shardCount, elapsedMs });
  } else {
    console.log('TAP_RUNTIME_HYDRATE_PASS', {
      outcome: result.outcome,
      shards: result.shardCount,
      references: result.referenceCount,
      bytesWritten: result.bytesWritten,
      elapsedMs
    });
  }
}

main().catch((error) => {
  console.error('TAP_RUNTIME_HYDRATE_FAIL', error instanceof Error ? error.message : error);
  process.exit(1);
});
