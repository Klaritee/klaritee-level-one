import { loadTapRuntimeManifest } from '../legalKnowledgeBase/modules/tap/query/tapRuntimeLoader.js';
import { isTapRemoteRuntimeConfigured } from '../legalKnowledgeBase/modules/tap/query/tapRuntimeSource.js';
import { verifyServedTapRuntime, type LkbRuntimeVerification } from './lkbRuntimeVerification.js';
import type { LkbServerConfig } from './lkbServerTypes.js';

export type LkbReadinessResponse =
  | {
      ok: true;
      engine: 'legal_knowledge_base';
      runtime: {
        configured: boolean;
        manifestFound: true;
        importId: string;
        referenceCount: number;
        shardCount: number;
        primitiveCount: number;
        verification: LkbRuntimeVerification;
      };
    }
  | {
      ok: false;
      engine: 'legal_knowledge_base';
      error: {
        code: 'LKB_RUNTIME_NOT_READY';
        message: 'TAP runtime failed integrity verification' | 'TAP runtime integrity could not be verified' | 'TAP runtime manifest was not found';
      };
      runtime: {
        verification: LkbRuntimeVerification;
      };
    };

function notReady(message: Extract<LkbReadinessResponse, { ok: false }>['error']['message'], verification: LkbRuntimeVerification): { status: 503; body: LkbReadinessResponse } {
  return {
    status: 503,
    body: { ok: false, engine: 'legal_knowledge_base', error: { code: 'LKB_RUNTIME_NOT_READY', message }, runtime: { verification } }
  };
}

/** Ready only when the runtime passes integrity verification and its manifest is readable. */
export async function getLkbReadiness(config: LkbServerConfig): Promise<{ status: 200 | 503; body: LkbReadinessResponse }> {
  const verification = await verifyServedTapRuntime(config.runtimeRoot);
  if (verification.state === 'FAIL') return notReady('TAP runtime failed integrity verification', verification);
  if (verification.state === 'BLOCKED') return notReady('TAP runtime integrity could not be verified', verification);

  try {
    const manifest = await loadTapRuntimeManifest({ runtimeRoot: config.runtimeRoot });
    return {
      status: 200,
      body: {
        ok: true,
        engine: 'legal_knowledge_base',
        runtime: {
          configured: Boolean(config.runtimeRoot) || isTapRemoteRuntimeConfigured(),
          manifestFound: true,
          importId: manifest.importId,
          referenceCount: manifest.referenceCount,
          shardCount: manifest.shardCount,
          primitiveCount: manifest.primitiveCount,
          verification
        }
      }
    };
  } catch {
    return notReady('TAP runtime manifest was not found', verification);
  }
}
