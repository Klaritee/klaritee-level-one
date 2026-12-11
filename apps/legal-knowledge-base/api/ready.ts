import type { IncomingMessage, ServerResponse } from 'node:http';
import { getLkbReadiness } from '../src/server/lkbReadiness.js';

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function methodNotAllowed(response: ServerResponse): void {
  response.setHeader('allow', 'GET');
  sendJson(response, 405, {
    ok: false,
    engine: 'legal_knowledge_base',
    endpoint: 'ready',
    error: { code: 'METHOD_NOT_ALLOWED', message: 'Use GET for the readiness endpoint.' }
  });
}

export default async function handler(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (request.method !== 'GET') {
    methodNotAllowed(response);
    return;
  }

  const readiness = await getLkbReadiness({ port: 0, runtimeRoot: process.env.LEGAL_KNOWLEDGE_BASE_RUNTIME_ROOT });
  sendJson(response, readiness.status, readiness.body);
}
