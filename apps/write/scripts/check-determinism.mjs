// Proves that fixed drafts produce byte-identical responses and receipts:
// three runs inside each of two separate processes, compared with each other
// and with the committed values in tests/release/determinism-expected.json.
//
// npm run test:determinism              check
// npm run test:determinism -- --update  rewrite the expected values after an
//                                       intentional engine behavior change
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const expectedPath = path.join(root, 'tests/release/determinism-expected.json');
const update = process.argv.includes('--update');

function runChild() {
  const out = execFileSync(
    process.execPath,
    ['-r', 'ts-node/register/transpile-only', path.join(root, 'scripts/determinism-runner.ts')],
    { cwd: root, env: { ...process.env, TS_NODE_PROJECT: path.join(root, 'tsconfig.test.json') }, maxBuffer: 1 << 26 },
  );
  return out.toString();
}

const first = runChild();
const second = runChild();
if (first !== second) {
  console.error('FAIL: two separate processes produced different results.');
  process.exit(1);
}
const actual = JSON.parse(first);
const ids = Object.keys(actual);

if (update) {
  fs.writeFileSync(expectedPath, JSON.stringify(actual, null, 2) + '\n');
  console.log(`Updated ${path.relative(root, expectedPath)} for ${ids.length} fixtures.`);
  process.exit(0);
}

const expected = JSON.parse(fs.readFileSync(expectedPath, 'utf8'));
let failures = 0;
for (const id of new Set([...ids, ...Object.keys(expected)])) {
  const a = JSON.stringify(actual[id] ?? null);
  const e = JSON.stringify(expected[id] ?? null);
  if (a !== e) {
    failures++;
    console.error(`FAIL ${id}\n  expected ${e}\n  actual   ${a}`);
  }
}
if (failures > 0) {
  console.error(`${failures} fixture(s) differ from tests/release/determinism-expected.json.`);
  process.exit(1);
}
console.log(`PASS: ${ids.length} fixtures, 3 runs in each of 2 processes, byte-identical and equal to the committed hashes.`);
