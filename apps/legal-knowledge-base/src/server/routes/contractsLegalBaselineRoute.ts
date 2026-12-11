import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildContractsLegalBaseline } from '../../legalKnowledgeBase/adapters/contracts/contractsLegalBaselineAdapter.js';
import type { ContractsLegalBaselineInput } from '../../legalKnowledgeBase/adapters/contracts/contractsAdapterTypes.js';
import { verifyServedTapRuntime } from '../lkbRuntimeVerification.js';
import type { LkbApiErrorResponse, LkbRequestContext } from '../lkbServerTypes.js';

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(body));
}

function errorBody(code: string, message: string): LkbApiErrorResponse {
  return { ok: false, engine: 'legal_knowledge_base', endpoint: 'contracts_legal_baseline', error: { code, message } };
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  const rawBody = Buffer.concat(chunks).toString('utf8');
  if (!rawBody.trim()) return {};
  return JSON.parse(rawBody);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export async function handleContractsLegalBaselineRoute(request: IncomingMessage, response: ServerResponse, context: LkbRequestContext): Promise<void> {
  if (request.method !== 'POST') {
    response.setHeader('allow', 'POST');
    sendJson(response, 405, errorBody('METHOD_NOT_ALLOWED', 'Use POST for the Contracts legal-baseline endpoint.'));
    return;
  }

  let body: unknown;
  try {
    body = await readJson(request);
  } catch {
    sendJson(response, 400, errorBody('INVALID_JSON', 'Request body must be valid JSON.'));
    return;
  }

  if (!isObject(body)) {
    sendJson(response, 400, errorBody('INVALID_BODY', 'Request body must be a JSON object.'));
    return;
  }

  // The runtime directory is server configuration. A caller may not choose which server directory is read.
  if ('runtimeRoot' in body) {
    sendJson(response, 400, errorBody('INVALID_BODY', 'runtimeRoot is not accepted in requests; the runtime is configured on the server.'));
    return;
  }

  try {
    const input: ContractsLegalBaselineInput = {
      ...(body as ContractsLegalBaselineInput),
      runtimeRoot: context.config.runtimeRoot
    };
    const verification = await verifyServedTapRuntime(input.runtimeRoot);
    if (verification.state !== 'PASS') {
      sendJson(response, 503, errorBody('LKB_RUNTIME_NOT_READY', `TAP runtime is not served: integrity verification ${verification.state} (${verification.reason}).`));
      return;
    }
    const legalBaseline = await buildContractsLegalBaseline(input);
    sendJson(response, 200, { ok: true, engine: 'legal_knowledge_base', endpoint: 'contracts_legal_baseline', authMode: context.authMode, legalBaseline });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unexpected server error.';
    sendJson(response, 500, errorBody('INTERNAL_SERVER_ERROR', message));
  }
}
