import { loadTapRuntimeManifest } from '../legalKnowledgeBase/modules/tap/query/tapRuntimeLoader.js';
import { isTapRemoteRuntimeConfigured } from '../legalKnowledgeBase/modules/tap/query/tapRuntimeSource.js';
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
      };
    }
  | {
      ok: false;
      engine: 'legal_knowledge_base';
      error: {
        code: 'LKB_RUNTIME_NOT_READY';
        message: 'TAP runtime manifest was not found';
      };
    };

export async function getLkbReadiness(config: LkbServerConfig): Promise<{ status: 200 | 503; body: LkbReadinessResponse }> {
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
          primitiveCount: manifest.primitiveCount
        }
      }
    };
  } catch {
    return {
      status: 503,
      body: {
        ok: false,
        engine: 'legal_knowledge_base',
        error: {
          code: 'LKB_RUNTIME_NOT_READY',
          message: 'TAP runtime manifest was not found'
        }
      }
    };
  }
}
