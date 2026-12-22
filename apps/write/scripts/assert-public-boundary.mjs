// Public-boundary guard for the Klaritee Writing Engine release.
//
// Fails when anything that must stay out of the public release is present:
// the excluded seal product, the excluded admin lab, environment files,
// credential-shaped values, private service addresses, symlinks, Git LFS
// pointers, or generated output. Runs before lint, tests, and build in CI.
//
// It checks the release's own files: tracked files plus untracked files that
// are not ignored, so a file is caught before it is committed. Outside a Git
// checkout it walks the directory instead, skipping node_modules and .next.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// The excluded product's name, assembled so this file does not contain it.
const NAME = ['C', 'E', 'A', 'L'].join('');
const HYPHENATED = NAME.split('').join('-');
const NAME_PATH = new RegExp(`${NAME}|${HYPHENATED}`, 'i');
const NAME_TOKEN = new RegExp(`(?<![A-Za-z0-9_])(?:${NAME}|${HYPHENATED})(?![A-Za-z0-9_])`, 'i');

// The only admin-lab files the engine imports: the eight text-to-input
// converters used by the relay, and the ILS lab runner and fixtures used by
// the ILS fixture test. Every other admin-lab file stays private.
const ADMIN_PREFIX = 'src/focus/admin/';
const ADMIN_ALLOWED = new Set([
  'src/focus/admin/cts-lab/textToCTSInput.ts',
  'src/focus/admin/esg-lab/textToESGInput.ts',
  'src/focus/admin/fvr-lab/textToFVRInput.ts',
  'src/focus/admin/ils-lab/textToILSInput.ts',
  'src/focus/admin/nti-lab/textToNTIInput.ts',
  'src/focus/admin/ogc-lab/textToOGCInput.ts',
  'src/focus/admin/rpi-lab/textToRPIInput.ts',
  'src/focus/admin/rti-lab/textToRTIInput.ts',
  'src/focus/admin/ils-lab/fixtures.ts',
  'src/focus/admin/ils-lab/runILSLab.ts',
]);

const FORBIDDEN_PREFIXES = [
  'replication/',
  'issued/',
  'docs/adversarial-diagnostic/',
  'src/api/',
  'src/app/',
  'src/pages/',
];

const GENERATED = [
  /(^|\/)node_modules\//,
  /(^|\/)\.next\//,
  /(^|\/)(coverage|dist|build|out)\//,
  /(^|\/)\.vercel\//,
  /\.(zip|tar|tgz|gz|7z|rar|pdf|db|sqlite|sqlite3|tsbuildinfo|log)$/i,
];

const CREDENTIALS = [
  ['private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{30,}\b/],
  ['GitHub fine-grained token', /\bgithub_pat_[A-Za-z0-9_]{40,}\b/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ['Stripe key', /\b(sk|rk)_(live|test)_[A-Za-z0-9]{16,}\b/],
  ['API secret key', /\bsk-[A-Za-z0-9_-]{32,}\b/],
  ['Clerk secret key', /\bsk_(live|test)_[A-Za-z0-9]{20,}\b/],
  ['JSON web token', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ['database URL with password', /\b(postgres|postgresql|mysql|mongodb(\+srv)?):\/\/[^\s:@/]+:[^\s@/]+@/i],
  ['literal bearer token', /Bearer\s+[A-Za-z0-9._~+/=-]{24,}/],
];

const PRIVATE_ADDRESSES = [
  ['private Vercel deployment', /\b[a-z0-9-]+\.vercel\.app\b/i],
  ['private product domain', /\bresonancelabs\.ai\b/i],
  ['private repository', /\bKlaritee\/(resonancelabs-primary|klaritee-writing-engine)\b/],
];

// Files allowed to name the private source repository: the release record.
const MAY_NAME_SOURCE_REPOSITORY = new Set(['RELEASE_MANIFEST.json', 'README.md', 'ORIGINS.md']);

function listFiles() {
  try {
    const out = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '.'], {
      cwd: root,
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 1 << 28,
    });
    return [...new Set(out.toString().split('\0').filter(Boolean))].filter((p) => fs.existsSync(path.join(root, p)) || isSymlink(p));
  } catch {
    const files = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
        const rel = dir ? `${dir}/${entry.name}` : entry.name;
        if (entry.name === 'node_modules' || entry.name === '.next') continue;
        if (entry.isDirectory()) walk(rel);
        else files.push(rel);
      }
    };
    walk('');
    return files;
  }
}

function isSymlink(rel) {
  try {
    return fs.lstatSync(path.join(root, rel)).isSymbolicLink();
  } catch {
    return false;
  }
}

const IMPORT = /(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\s*\(\s*['"]([^'"]+)['"]\s*\)|require\(\s*['"]([^'"]+)['"]\s*\)/g;

const failures = [];
const fail = (file, why) => failures.push(`${file}: ${why}`);

const files = listFiles();
for (const rel of files) {
  const abs = path.join(root, rel);

  if (NAME_PATH.test(rel)) fail(rel, 'path names the excluded product');
  if (FORBIDDEN_PREFIXES.some((p) => rel.startsWith(p))) fail(rel, 'path is in an excluded area');
  if (rel.startsWith(ADMIN_PREFIX) && !ADMIN_ALLOWED.has(rel)) fail(rel, 'admin-lab file outside the allowed engine converters');
  if (/(^|\/)\.env(\..+)?$/.test(rel) && !rel.endsWith('.env.example')) fail(rel, 'environment file');
  if (GENERATED.some((re) => re.test(rel))) fail(rel, 'generated output, archive, document, or database');

  const stat = fs.lstatSync(abs);
  if (stat.isSymbolicLink()) {
    fail(rel, 'symlink');
    continue;
  }
  if (!stat.isFile()) continue;

  const bytes = fs.readFileSync(abs);
  if (bytes.subarray(0, 40).toString('utf8').startsWith('version https://git-lfs.github.com/spec/')) {
    fail(rel, 'Git LFS pointer');
  }
  if (bytes.includes(0)) continue; // binary file: path checks above apply, content checks do not
  const text = bytes.toString('utf8');

  if (NAME_TOKEN.test(text)) fail(rel, 'content names the excluded product');
  for (const [what, re] of CREDENTIALS) if (re.test(text)) fail(rel, `credential-shaped value (${what})`);
  for (const [what, re] of PRIVATE_ADDRESSES) {
    if (what === 'private repository' && MAY_NAME_SOURCE_REPOSITORY.has(rel)) continue;
    if (re.test(text)) fail(rel, `names a ${what}`);
  }

  if (/\.(ts|tsx|mjs|js)$/.test(rel)) {
    for (const m of text.matchAll(IMPORT)) {
      const spec = m[1] ?? m[2] ?? m[3];
      if (!spec.startsWith('.')) continue;
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec));
      if (target.startsWith('..')) fail(rel, `imports outside apps/write (${spec})`);
      if (target.startsWith(ADMIN_PREFIX)) {
        const candidates = [target, `${target}.ts`, target.replace(/\.js$/, '.ts')];
        if (!candidates.some((c) => ADMIN_ALLOWED.has(c))) fail(rel, `imports a private admin-lab file (${spec})`);
      }
      if (FORBIDDEN_PREFIXES.some((p) => target === p.slice(0, -1) || target.startsWith(p))) fail(rel, `imports an excluded area (${spec})`);
    }
  }
}

const manifestPath = path.join(root, 'RELEASE_MANIFEST.json');
if (!fs.existsSync(manifestPath)) {
  fail('RELEASE_MANIFEST.json', 'missing');
} else {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (manifest[`${NAME.toLowerCase()}Included`] !== false) fail('RELEASE_MANIFEST.json', `${NAME.toLowerCase()}Included must be false`);
}

if (failures.length > 0) {
  console.error(`Public-boundary check FAILED (${failures.length}):`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log(`Public-boundary check passed: ${files.length} files checked.`);
