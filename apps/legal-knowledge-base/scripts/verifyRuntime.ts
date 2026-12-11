import fs from 'fs/promises';
import path from 'path';
import { verifyTapRuntime } from '../src/legalKnowledgeBase/modules/tap/integrity/tapRuntimeIntegrity.js';
import {
  TAP_COMMITTED_RUNTIME_DIGEST_FILE,
  TAP_COMMITTED_RUNTIME_MANIFEST,
  TAP_COMMITTED_RUNTIME_ROOT
} from '../src/legalKnowledgeBase/modules/tap/integrity/tapCommittedRuntime.js';

type CheckState = 'PASS' | 'FAIL' | 'BLOCKED';
interface Check {
  name: string;
  state: CheckState;
  detail: string;
}

const MAX_LISTED = 5;

async function countJsonFiles(directory: string): Promise<number | Error> {
  try {
    return (await fs.readdir(directory)).filter((name) => name.endsWith('.json')).length;
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
}

async function readManifest(): Promise<Record<string, unknown> | Error> {
  try {
    return JSON.parse(await fs.readFile(path.join(TAP_COMMITTED_RUNTIME_ROOT, 'tapRuntimeManifest.json'), 'utf8')) as Record<string, unknown>;
  } catch (error) {
    return error instanceof Error ? error : new Error(String(error));
  }
}

async function main(): Promise<void> {
  const checks: Check[] = [];

  const integrity = await verifyTapRuntime(TAP_COMMITTED_RUNTIME_ROOT, TAP_COMMITTED_RUNTIME_DIGEST_FILE);
  if (integrity.state === 'BLOCKED') {
    checks.push({ name: 'files match runtime.sha256', state: 'BLOCKED', detail: integrity.reason });
  } else {
    checks.push({
      name: 'files match runtime.sha256',
      state: integrity.state,
      detail: `${integrity.verifiedFileCount}/${integrity.expectedFileCount} verified; ${integrity.reason}`
    });
    for (const mismatch of integrity.mismatchedFiles.slice(0, MAX_LISTED)) {
      console.log('  differs', mismatch.relativePath, 'expected', mismatch.expectedSha256, 'actual', mismatch.actualSha256);
    }
    for (const missing of integrity.missingFiles.slice(0, MAX_LISTED)) console.log('  missing', missing);
    for (const unexpected of integrity.unexpectedFiles.slice(0, MAX_LISTED)) console.log('  unexpected', unexpected);
  }

  const manifest = await readManifest();
  for (const [field, expected] of Object.entries(TAP_COMMITTED_RUNTIME_MANIFEST)) {
    if (manifest instanceof Error) {
      checks.push({ name: `manifest ${field}`, state: 'BLOCKED', detail: `manifest unreadable: ${manifest.message}` });
      continue;
    }
    const actual = manifest[field];
    checks.push({ name: `manifest ${field}`, state: actual === expected ? 'PASS' : 'FAIL', detail: `expected ${expected}, actual ${String(actual)}` });
  }

  const directoryCounts: Array<[string, string, number]> = [
    ['references', 'shardCount', TAP_COMMITTED_RUNTIME_MANIFEST.shardCount],
    ['contracts', 'contractCount', TAP_COMMITTED_RUNTIME_MANIFEST.contractCount],
    ['categories', 'categoryCount', TAP_COMMITTED_RUNTIME_MANIFEST.categoryCount],
    ['primitives', 'primitiveCount', TAP_COMMITTED_RUNTIME_MANIFEST.primitiveCount]
  ];
  for (const [directory, field, expected] of directoryCounts) {
    const count = await countJsonFiles(path.join(TAP_COMMITTED_RUNTIME_ROOT, directory));
    if (count instanceof Error) {
      checks.push({ name: `${directory}/ file count equals ${field}`, state: 'BLOCKED', detail: `directory unreadable: ${count.message}` });
    } else {
      checks.push({ name: `${directory}/ file count equals ${field}`, state: count === expected ? 'PASS' : 'FAIL', detail: `expected ${expected}, actual ${count}` });
    }
  }

  for (const check of checks) console.log(`${check.state.padEnd(7)} ${check.name} (${check.detail})`);
  const passed = checks.every((check) => check.state === 'PASS');
  console.log(passed ? 'TAP_RUNTIME_VERIFY_PASS' : 'TAP_RUNTIME_VERIFY_FAIL', {
    checks: checks.length,
    passed: checks.filter((check) => check.state === 'PASS').length
  });
  if (!passed) process.exit(1);
}

main().catch((error) => {
  console.error('TAP_RUNTIME_VERIFY_FAIL', error instanceof Error ? error.message : error);
  process.exit(1);
});
