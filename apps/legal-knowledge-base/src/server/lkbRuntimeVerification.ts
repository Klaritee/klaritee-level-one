import { verifyTapRuntime } from '../legalKnowledgeBase/modules/tap/integrity/tapRuntimeIntegrity.js';
import { getTapRuntimeRoot } from '../legalKnowledgeBase/modules/tap/query/tapRuntimePaths.js';
import { isTapRemoteRuntimeConfigured } from '../legalKnowledgeBase/modules/tap/query/tapRuntimeSource.js';

/**
 * Integrity state of the runtime a request would be served from. Only a runtime in state PASS is served.
 * Reasons are codes; server filesystem paths are never included.
 */
export type LkbRuntimeVerification =
  | { state: 'PASS' | 'FAIL'; reason: string; expectedFileCount: number; verifiedFileCount: number }
  | { state: 'BLOCKED'; reason: string };

const verifications = new Map<string, Promise<LkbRuntimeVerification>>();

function reasonCode(reason: string): string {
  const separator = reason.indexOf(':');
  return separator === -1 ? reason : reason.slice(0, separator);
}

async function verifyLocalRuntime(runtimeRoot: string): Promise<LkbRuntimeVerification> {
  const result = await verifyTapRuntime(runtimeRoot);
  if (result.state === 'BLOCKED') return { state: 'BLOCKED', reason: reasonCode(result.reason) };
  return {
    state: result.state,
    reason: reasonCode(result.reason),
    expectedFileCount: result.expectedFileCount,
    verifiedFileCount: result.verifiedFileCount
  };
}

/**
 * Verifies the local runtime resolved from `runtimeRoot` against its digest inventory. A PASS is cached for the
 * life of the process; any other state is re-evaluated on the next call. A remote runtime cannot be verified
 * file by file and is reported BLOCKED.
 */
export async function verifyServedTapRuntime(runtimeRoot?: string): Promise<LkbRuntimeVerification> {
  if (isTapRemoteRuntimeConfigured()) return { state: 'BLOCKED', reason: 'REMOTE_RUNTIME_NOT_VERIFIABLE' };
  const root = getTapRuntimeRoot({ runtimeRoot });
  let pending = verifications.get(root);
  if (!pending) {
    pending = verifyLocalRuntime(root);
    verifications.set(root, pending);
  }
  try {
    const verification = await pending;
    if (verification.state !== 'PASS') verifications.delete(root);
    return verification;
  } catch (error) {
    verifications.delete(root);
    throw error;
  }
}
