import type { IncomingMessage, ServerResponse } from 'node:http';

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function methodNotAllowed(response: ServerResponse): void {
  response.setHeader('allow', 'GET');
  sendJson(response, 405, {
    ok: false,
    engine: 'legal_knowledge_base',
    endpoint: 'health',
    error: { code: 'METHOD_NOT_ALLOWED', message: 'Use GET for the health endpoint.' }
  });
}

export default async function handler(request: IncomingMessage, response: ServerResponse): Promise<void> {
  if (request.method !== 'GET') {
    methodNotAllowed(response);
    return;
  }

  sendJson(response, 200, { ok: true, engine: 'legal_knowledge_base' });
}
