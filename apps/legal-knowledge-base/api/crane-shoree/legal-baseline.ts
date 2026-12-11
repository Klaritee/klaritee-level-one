import type { IncomingMessage, ServerResponse } from 'node:http';
import { authenticateLkbRequest } from '../../src/server/lkbAuth.js';
import { loadLkbServerConfig } from '../../src/server/lkbServer.js';
import { handleContractsLegalBaselineRoute } from '../../src/server/routes/contractsLegalBaselineRoute.js';
import type { LkbApiErrorResponse } from '../../src/server/lkbServerTypes.js';

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function errorBody(code: string, message: string): LkbApiErrorResponse {
  return { ok: false, engine: 'legal_knowledge_base', endpoint: 'contracts_legal_baseline', error: { code, message } };
}

export default async function handler(request: IncomingMessage, response: ServerResponse): Promise<void> {
  let config;
  try {
    config = loadLkbServerConfig();
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected server configuration error.';
    sendJson(response, 500, errorBody('INTERNAL_SERVER_ERROR', message));
    return;
  }

  const auth = authenticateLkbRequest(request, config);
  if (!auth.ok) {
    sendJson(response, auth.status, errorBody(auth.code, auth.message));
    return;
  }

  await handleContractsLegalBaselineRoute(request, response, { config, authMode: auth.authMode });
}
