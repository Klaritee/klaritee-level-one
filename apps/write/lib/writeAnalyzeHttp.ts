/**
 * HTTP adapter for POST /api/write-analyze.
 *
 * This file is the only place where HTTP concerns live. The engine below it
 * (src/application/handleWriteAnalyze.ts and everything it imports) has no
 * network, authentication, database, telemetry, or persistence imports.
 *
 * The response body is exactly what handleWriteAnalyze returns. This adapter
 * adds only request parsing, the optional bearer gate, and a body size limit.
 */
import { handleWriteAnalyze } from '../src/application/handleWriteAnalyze';

/** Largest accepted request body, matching the private service's 1 MB JSON limit. */
export const MAX_BODY_BYTES = 1024 * 1024;

export type HttpResult = { status: number; body: unknown };

export type WriteAnalyzeEnv = {
  /** When set, every request must send `Authorization: Bearer <WRITE_ENGINE_KEY>`. */
  WRITE_ENGINE_KEY?: string;
};

export async function handleWriteAnalyzeRequest(request: Request, env: WriteAnalyzeEnv): Promise<HttpResult> {
  const expectedKey = env.WRITE_ENGINE_KEY;
  if (expectedKey) {
    if (request.headers.get('authorization') !== `Bearer ${expectedKey}`) {
      return { status: 401, body: { success: false, error: 'Unauthorized' } };
    }
  }

  const raw = await request.arrayBuffer();
  if (raw.byteLength > MAX_BODY_BYTES) {
    return { status: 413, body: { success: false, error: 'Request body exceeds 1 MB' } };
  }

  let text: string;
  try {
    const body: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw));
    const field = typeof body === 'object' && body !== null ? (body as { text?: unknown }).text : undefined;
    text = typeof field === 'string' ? field : '';
  } catch {
    return { status: 400, body: { success: false, error: 'Invalid JSON body' } };
  }

  try {
    const result = handleWriteAnalyze(text);
    const status = result.success ? 200 : result.error.startsWith('Missing') ? 400 : 500;
    return { status, body: result };
  } catch {
    return { status: 500, body: { success: false, error: 'Internal engine failure' } };
  }
}
