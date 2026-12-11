import type { IncomingMessage } from 'node:http';
import type { LkbAuthMode, LkbServerConfig } from './lkbServerTypes.js';

export type LkbAuthResult =
  | { ok: true; authMode: LkbAuthMode }
  | { ok: false; status: 401; code: 'UNAUTHORIZED'; message: string };

export function authenticateLkbRequest(request: IncomingMessage, config: LkbServerConfig): LkbAuthResult {
  if (!config.apiKey) {
    if (config.requireApiKey) return { ok: false, status: 401, code: 'UNAUTHORIZED', message: 'Missing Legal Knowledge Base API key configuration.' };
    return { ok: true, authMode: 'dev_no_api_key' };
  }
  const providedKey = request.headers['x-lkb-api-key'];
  if (providedKey === config.apiKey) return { ok: true, authMode: 'api_key' };
  return { ok: false, status: 401, code: 'UNAUTHORIZED', message: 'Missing or invalid Legal Knowledge Base API key.' };
}
