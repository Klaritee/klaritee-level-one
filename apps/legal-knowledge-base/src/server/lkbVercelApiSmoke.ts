import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import healthHandler from '../../api/health.js';
import readyHandler from '../../api/ready.js';
import contractsLegalBaselineHandler from '../../api/contracts/legal-baseline.js';
import type { ContractsLegalBaselineInput } from '../legalKnowledgeBase/adapters/contracts/contractsAdapterTypes.js';

function assertOk(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

type VercelHandler = (request: IncomingMessage, response: ServerResponse) => Promise<void> | void;

function routeFor(path: string): VercelHandler | undefined {
  if (path === '/api/health') return healthHandler;
  if (path === '/api/ready') return readyHandler;
  if (path === '/api/contracts/legal-baseline') return contractsLegalBaselineHandler;
  return undefined;
}

async function listen(server: ReturnType<typeof createServer>): Promise<number> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected test server address.');
  return address.port;
}

async function close(server: ReturnType<typeof createServer>): Promise<void> {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

console.log('LKB_VERCEL_API_SMOKE_START');

const previousApiKey = process.env.LKB_API_KEY;
const previousRequireApiKey = process.env.LKB_REQUIRE_API_KEY;
process.env.LKB_API_KEY = 'lkb-vercel-api-smoke-key';
process.env.LKB_REQUIRE_API_KEY = 'true';

const server = createServer(async (request, response) => {
  const path = new URL(request.url ?? '/', 'http://localhost').pathname;
  const handler = routeFor(path);
  if (!handler) {
    response.writeHead(404, { 'content-type': 'application/json; charset=utf-8' });
    response.end(JSON.stringify({ ok: false, error: { code: 'NOT_FOUND' } }));
    return;
  }
  await handler(request, response);
});

const port = await listen(server);
const baseUrl = `http://127.0.0.1:${port}`;

try {
  const healthResponse = await fetch(`${baseUrl}/api/health`);
  const health = await healthResponse.json() as { ok?: boolean; engine?: string };
  assertOk(healthResponse.status === 200 && health.ok === true && health.engine === 'legal_knowledge_base', 'Expected Vercel health endpoint to return ok.');
  console.log('LKB_VERCEL_API_HEALTH_OK');

  const readyResponse = await fetch(`${baseUrl}/api/ready`);
  const ready = await readyResponse.json() as Record<string, any>;
  if (readyResponse.status === 200) {
    assertOk(ready.ok === true && ready.engine === 'legal_knowledge_base', 'Expected Vercel readiness endpoint to return ok when runtime exists.');
    assertOk(ready.runtime?.manifestFound === true, 'Expected Vercel readiness runtime manifestFound true.');
    console.log('LKB_VERCEL_API_READY_OK');
  } else {
    assertOk(readyResponse.status === 503 && ready.error?.code === 'LKB_RUNTIME_NOT_READY', 'Expected Vercel readiness endpoint to return runtime-not-ready when runtime is missing.');
    console.log('LKB_VERCEL_API_READY_NOT_READY_OK');
  }

  const fixture: ContractsLegalBaselineInput = {
    runId: 'lkb-vercel-api-smoke-run',
    inputHash: 'fixture-contract-input-hash',
    contractType: 'msa',
    jurisdiction: 'NY',
    clauses: [
      {
        clauseId: 'clause-lol-1',
        heading: 'Limitation of Liability',
        text: 'Except for excluded claims, each party\'s aggregate liability under this Agreement shall not exceed the fees paid in the twelve months preceding the claim.',
        sourceSpan: { start: 10, end: 156, text: 'Except for excluded claims, each party\'s aggregate liability under this Agreement shall not exceed the fees paid in the twelve months preceding the claim.' }
      },
      {
        clauseId: 'clause-law-1',
        heading: 'Governing Law',
        text: 'This Agreement shall be governed by and construed in accordance with the laws of the State of New York.',
        sourceSpan: { start: 200, end: 296, text: 'This Agreement shall be governed by and construed in accordance with the laws of the State of New York.' }
      }
    ],
    findings: [],
    options: { includeReferenceText: false, includeFingerprint: false, limitPerTarget: 5, totalLimit: 25 }
  };

  const unauthorizedResponse = await fetch(`${baseUrl}/api/contracts/legal-baseline`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(fixture)
  });
  assertOk(unauthorizedResponse.status === 401, 'Expected Vercel legal-baseline endpoint to reject requests without x-lkb-api-key.');

  const baselineResponse = await fetch(`${baseUrl}/api/contracts/legal-baseline`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-lkb-api-key': 'lkb-vercel-api-smoke-key' },
    body: JSON.stringify(fixture)
  });
  const baseline = await baselineResponse.json() as Record<string, any>;
  assertOk(baselineResponse.status === 200 && baseline.ok === true, 'Expected Vercel legal-baseline endpoint to return ok.');
  assertOk(baseline.authMode === 'api_key', 'Expected Vercel legal-baseline endpoint API key auth mode.');
  assertOk(Boolean(baseline.legalBaseline), 'Expected Vercel legalBaseline result.');
  assertOk(Array.isArray(baseline.legalBaseline.matches), 'Expected Vercel legalBaseline.matches array.');
  console.log('LKB_VERCEL_API_CONTRACTS_BASELINE_OK');
  console.log('LKB_VERCEL_API_AUTH_OK');
} finally {
  await close(server);
  if (previousApiKey === undefined) delete process.env.LKB_API_KEY;
  else process.env.LKB_API_KEY = previousApiKey;
  if (previousRequireApiKey === undefined) delete process.env.LKB_REQUIRE_API_KEY;
  else process.env.LKB_REQUIRE_API_KEY = previousRequireApiKey;
}

console.log('LKB_VERCEL_API_SMOKE_DONE');
