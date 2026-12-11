import { createLkbServer } from './lkbServer.js';
import type { ContractsLegalBaselineInput } from '../legalKnowledgeBase/adapters/contracts/contractsAdapterTypes.js';

function assertOk(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

async function listen(server: ReturnType<typeof createLkbServer>): Promise<number> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected test server address.');
  return address.port;
}

async function close(server: ReturnType<typeof createLkbServer>): Promise<void> {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

console.log('LKB_API_SMOKE_START');

const server = createLkbServer({ port: 0, apiKey: 'lkb-api-smoke-key', runtimeRoot: process.env.LEGAL_KNOWLEDGE_BASE_RUNTIME_ROOT });
const port = await listen(server);
const baseUrl = `http://127.0.0.1:${port}`;

try {
  const healthResponse = await fetch(`${baseUrl}/health`);
  const health = await healthResponse.json() as { ok?: boolean; engine?: string };
  assertOk(healthResponse.status === 200 && health.ok === true && health.engine === 'legal_knowledge_base', 'Expected health endpoint to return ok.');
  console.log('LKB_API_HEALTH_OK');

  const readyResponse = await fetch(`${baseUrl}/ready`);
  const ready = await readyResponse.json() as Record<string, any>;
  if (readyResponse.status === 200) {
    assertOk(ready.ok === true && ready.engine === 'legal_knowledge_base', 'Expected readiness endpoint to return ok when runtime exists.');
    assertOk(ready.runtime?.manifestFound === true, 'Expected readiness runtime manifestFound true.');
    assertOk(typeof ready.runtime?.referenceCount === 'number', 'Expected readiness referenceCount.');
    console.log('LKB_API_READY_OK');
  } else {
    assertOk(readyResponse.status === 503 && ready.error?.code === 'LKB_RUNTIME_NOT_READY', 'Expected readiness endpoint to return runtime-not-ready when runtime is missing.');
    console.log('LKB_API_READY_NOT_READY_OK');
  }

  const fixture: ContractsLegalBaselineInput = {
    runId: 'lkb-api-smoke-run',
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
  assertOk(unauthorizedResponse.status === 401, 'Expected API key auth to reject requests without x-lkb-api-key.');

  const baselineResponse = await fetch(`${baseUrl}/api/contracts/legal-baseline`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-lkb-api-key': 'lkb-api-smoke-key' },
    body: JSON.stringify(fixture)
  });
  const baseline = await baselineResponse.json() as Record<string, any>;
  assertOk(baselineResponse.status === 200 && baseline.ok === true, 'Expected legal-baseline endpoint to return ok.');
  assertOk(baseline.authMode === 'api_key', 'Expected API key auth mode.');
  assertOk(Boolean(baseline.legalBaseline), 'Expected legalBaseline result.');
  assertOk(Array.isArray(baseline.legalBaseline.matches), 'Expected legalBaseline.matches array.');
  assertOk(!Array.isArray(baseline.legalBaseline), 'Expected legalBaseline object, not a findings array.');
  assertOk(Boolean(baseline.legalBaseline.proof), 'Expected legalBaseline proof.');
  console.log('LKB_API_CONTRACTS_BASELINE_OK');
  console.log('LKB_API_AUTH_OK');
} finally {
  await close(server);
}

console.log('LKB_API_SMOKE_DONE');
