import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { authenticateLkbRequest } from './lkbAuth.js';
import { loadLkbEnv } from './lkbEnv.js';
import { getLkbReadiness } from './lkbReadiness.js';
import type { LkbApiErrorResponse, LkbServerConfig } from './lkbServerTypes.js';
import { handleContractsLegalBaselineRoute } from './routes/contractsLegalBaselineRoute.js';

export function loadLkbServerConfig(env: NodeJS.ProcessEnv = process.env): LkbServerConfig {
  return loadLkbEnv(env);
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function errorBody(endpoint: LkbApiErrorResponse['endpoint'], code: string, message: string): LkbApiErrorResponse {
  return { ok: false, engine: 'legal_knowledge_base', endpoint, error: { code, message } };
}

function pathFor(request: IncomingMessage): string {
  return new URL(request.url ?? '/', 'http://localhost').pathname;
}

export function createLkbServer(config: LkbServerConfig = loadLkbServerConfig()): Server {
  return createServer(async (request, response) => {
    const path = pathFor(request);

    if (path === '/health') {
      if (request.method !== 'GET') {
        response.setHeader('allow', 'GET');
        sendJson(response, 405, errorBody('health', 'METHOD_NOT_ALLOWED', 'Use GET for the health endpoint.'));
        return;
      }
      sendJson(response, 200, { ok: true, engine: 'legal_knowledge_base' });
      return;
    }

    if (path === '/ready') {
      if (request.method !== 'GET') {
        response.setHeader('allow', 'GET');
        sendJson(response, 405, errorBody('ready', 'METHOD_NOT_ALLOWED', 'Use GET for the readiness endpoint.'));
        return;
      }
      const readiness = await getLkbReadiness(config);
      sendJson(response, readiness.status, readiness.body);
      return;
    }

    if (path === '/api/contracts/legal-baseline') {
      const auth = authenticateLkbRequest(request, config);
      if (!auth.ok) {
        sendJson(response, auth.status, errorBody('contracts_legal_baseline', auth.code, auth.message));
        return;
      }
      await handleContractsLegalBaselineRoute(request, response, { config, authMode: auth.authMode });
      return;
    }

    sendJson(response, 404, errorBody('unknown', 'NOT_FOUND', 'Endpoint not found.'));
  });
}

export async function startLkbServer(config: LkbServerConfig = loadLkbServerConfig()): Promise<Server> {
  console.log('LKB_SERVER_START', {
    port: config.port,
    nodeEnv: config.nodeEnv ?? process.env.NODE_ENV ?? 'development',
    apiKeyRequired: Boolean(config.requireApiKey),
    runtimeRootConfigured: Boolean(config.runtimeRoot)
  });
  const server = createLkbServer(config);
  await new Promise<void>((resolve) => server.listen(config.port, resolve));
  console.log('LKB_SERVER_READY', { port: config.port });
  return server;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const config = loadLkbServerConfig();
  await startLkbServer(config);
}
