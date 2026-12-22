// Verifies that every engine file copied from the source commit is still
// byte-identical to the SHA-256 recorded in RELEASE_MANIFEST.json.
//
// A failure here means an engine file changed after release. That is allowed
// in a fork, but the result is then no longer the released engine.

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'RELEASE_MANIFEST.json'), 'utf8'));
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

let missing = 0;
let changed = 0;
for (const entry of manifest.engineFiles) {
  const abs = path.join(root, entry.path);
  if (!fs.existsSync(abs)) {
    missing++;
    console.error(`MISSING ${entry.path}`);
    continue;
  }
  if (sha256(fs.readFileSync(abs)) !== entry.sha256) {
    changed++;
    console.error(`CHANGED ${entry.path}`);
  }
}

const listHash = sha256(JSON.stringify(manifest.engineFiles));
const listOk = listHash === manifest.engineFileListSha256;
if (!listOk) console.error('The engineFiles list does not match engineFileListSha256.');

if (missing || changed || !listOk || manifest.engineFiles.length !== manifest.counts.engineFiles) {
  console.error(`Release verification FAILED: ${missing} missing, ${changed} changed of ${manifest.engineFiles.length}.`);
  process.exit(1);
}
console.log(
  `Release verification passed: ${manifest.engineFiles.length} engine files are byte-identical to ` +
    `${manifest.source.repository} at ${manifest.source.commit}.`,
);
