import fs from 'fs/promises';
import { createReadStream } from 'fs';
import { createHash } from 'crypto';
import path from 'path';
import { canonicalJson } from '../../../core/canonicalize.js';

/**
 * Integrity of a TAP runtime directory.
 *
 * A runtime directory `R` is verified against the digest inventory `R.sha256`, which lists the
 * SHA-256 of every file in `R` as `<64 hex>  <relative/posix/path>`, one entry per line, sorted by
 * path in byte order, LF line endings. A runtime is valid only when the files on disk and the
 * inventory match exactly: no missing file, no unexpected file, no digest mismatch.
 *
 * Reference shards are distributed in normalized form: each reference record omits
 * `normalizedContext` and `rawContext`, which are exact copies of its contract's `normalizedText`
 * and `rawText`. Hydration restores both fields from `contracts/<contractId>.json` and serializes the
 * shard with the runtime builder's canonical serializer, which reproduces the original bytes.
 */

export type TapRuntimeVerificationState = 'PASS' | 'FAIL' | 'BLOCKED';

export interface TapRuntimeDigestEntry {
  sha256: string;
  relativePath: string;
}

export interface TapRuntimeDigestMismatch {
  relativePath: string;
  expectedSha256: string;
  actualSha256: string;
}

/** BLOCKED carries no file counts: when the runtime or its inventory cannot be read, nothing was compared. */
export type TapRuntimeVerificationResult =
  | {
      state: 'PASS' | 'FAIL';
      runtimeRoot: string;
      digestFile: string;
      expectedFileCount: number;
      verifiedFileCount: number;
      missingFiles: string[];
      unexpectedFiles: string[];
      mismatchedFiles: TapRuntimeDigestMismatch[];
      reason: string;
    }
  | {
      state: 'BLOCKED';
      runtimeRoot: string;
      digestFile: string;
      reason: string;
    };

/** `ALREADY_HYDRATED`: every shard on disk already matches the inventory, so nothing was rewritten. */
export type TapRuntimeHydrationResult =
  | { outcome: 'ALREADY_HYDRATED'; shardCount: number }
  | { outcome: 'HYDRATED'; shardCount: number; referenceCount: number; bytesWritten: number };

export class TapRuntimeIntegrityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TapRuntimeIntegrityError';
  }
}

const DIGEST_LINE = /^([0-9a-f]{64}) {2}([^\n\r]+)$/;
const REFERENCES_DIRECTORY = 'references';
const CONTEXT_FIELDS = ['normalizedContext', 'rawContext'] as const;

/** Byte-order comparison of ASCII paths; identical to `LC_ALL=C sort`. */
function compareBytes(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function toPosix(relativePath: string): string {
  return relativePath.split(path.sep).join('/');
}

export function getTapRuntimeDigestFilePath(runtimeRoot: string): string {
  return `${path.resolve(runtimeRoot)}.sha256`;
}

export async function sha256OfFile(filePath: string): Promise<string> {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(filePath)) hash.update(chunk);
  return hash.digest('hex');
}

function sha256OfBuffer(buffer: Buffer): string {
  return createHash('sha256').update(buffer).digest('hex');
}

async function pathExists(target: string): Promise<boolean> {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

/** Lists every regular file under `root` as sorted, POSIX-style relative paths. */
export async function listRuntimeFiles(root: string): Promise<string[]> {
  const files: string[] = [];
  async function walk(directory: string): Promise<void> {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) await walk(absolute);
      else if (entry.isFile()) files.push(toPosix(path.relative(root, absolute)));
      else throw new TapRuntimeIntegrityError(`Unsupported entry in runtime directory: ${toPosix(path.relative(root, absolute))}`);
    }
  }
  await walk(root);
  return files.sort(compareBytes);
}

export function parseTapRuntimeDigestFile(text: string): TapRuntimeDigestEntry[] {
  if (!text.endsWith('\n')) throw new TapRuntimeIntegrityError('Digest inventory must end with a line feed.');
  const lines = text.slice(0, -1).split('\n');
  const entries = lines.map((line, index) => {
    const match = DIGEST_LINE.exec(line);
    if (!match) throw new TapRuntimeIntegrityError(`Digest inventory line ${index + 1} is malformed.`);
    const relativePath = match[2];
    if (relativePath.startsWith('/') || relativePath.split('/').some((segment) => segment === '' || segment === '.' || segment === '..')) {
      throw new TapRuntimeIntegrityError(`Digest inventory line ${index + 1} has an invalid path.`);
    }
    return { sha256: match[1], relativePath };
  });
  for (let index = 1; index < entries.length; index += 1) {
    if (compareBytes(entries[index - 1].relativePath, entries[index].relativePath) >= 0) {
      throw new TapRuntimeIntegrityError(`Digest inventory is not strictly sorted at line ${index + 1}.`);
    }
  }
  return entries;
}

export function formatTapRuntimeDigestFile(entries: TapRuntimeDigestEntry[]): string {
  const sorted = [...entries].sort((a, b) => compareBytes(a.relativePath, b.relativePath));
  return sorted.map((entry) => `${entry.sha256}  ${entry.relativePath}\n`).join('');
}

export async function readTapRuntimeDigestFile(digestFile: string): Promise<TapRuntimeDigestEntry[]> {
  return parseTapRuntimeDigestFile(await fs.readFile(digestFile, 'utf8'));
}

/** Writes the digest inventory `R.sha256` for every file currently in runtime directory `R`. */
export async function writeTapRuntimeDigestFile(runtimeRoot: string): Promise<{ digestFile: string; fileCount: number }> {
  const root = path.resolve(runtimeRoot);
  const entries: TapRuntimeDigestEntry[] = [];
  for (const relativePath of await listRuntimeFiles(root)) {
    entries.push({ sha256: await sha256OfFile(path.join(root, relativePath)), relativePath });
  }
  const digestFile = getTapRuntimeDigestFilePath(root);
  await fs.writeFile(digestFile, formatTapRuntimeDigestFile(entries), 'utf8');
  return { digestFile, fileCount: entries.length };
}

function blocked(runtimeRoot: string, digestFile: string, reason: string): TapRuntimeVerificationResult {
  return { state: 'BLOCKED', runtimeRoot, digestFile, reason };
}

/**
 * Verifies every file of a runtime directory against its digest inventory.
 * PASS: the directory and the inventory match exactly. FAIL: any file is missing, unexpected, or differs.
 * BLOCKED: the runtime directory or the inventory cannot be read, so no verdict on content is possible.
 */
export async function verifyTapRuntime(runtimeRoot: string, digestFile = getTapRuntimeDigestFilePath(runtimeRoot)): Promise<TapRuntimeVerificationResult> {
  const root = path.resolve(runtimeRoot);
  if (!(await pathExists(root))) return blocked(root, digestFile, 'RUNTIME_DIRECTORY_NOT_FOUND');
  if (!(await pathExists(digestFile))) return blocked(root, digestFile, 'DIGEST_INVENTORY_NOT_FOUND');

  let expected: TapRuntimeDigestEntry[];
  try {
    expected = await readTapRuntimeDigestFile(digestFile);
  } catch (error) {
    return blocked(root, digestFile, `DIGEST_INVENTORY_INVALID: ${error instanceof Error ? error.message : String(error)}`);
  }

  let actualFiles: string[];
  try {
    actualFiles = await listRuntimeFiles(root);
  } catch (error) {
    return blocked(root, digestFile, `RUNTIME_DIRECTORY_UNREADABLE: ${error instanceof Error ? error.message : String(error)}`);
  }

  const expectedPaths = new Set(expected.map((entry) => entry.relativePath));
  const actualPaths = new Set(actualFiles);
  const missingFiles = expected.filter((entry) => !actualPaths.has(entry.relativePath)).map((entry) => entry.relativePath);
  const unexpectedFiles = actualFiles.filter((relativePath) => !expectedPaths.has(relativePath));
  const mismatchedFiles: TapRuntimeDigestMismatch[] = [];
  let verifiedFileCount = 0;

  for (const entry of expected) {
    if (!actualPaths.has(entry.relativePath)) continue;
    const actualSha256 = await sha256OfFile(path.join(root, entry.relativePath));
    if (actualSha256 === entry.sha256) verifiedFileCount += 1;
    else mismatchedFiles.push({ relativePath: entry.relativePath, expectedSha256: entry.sha256, actualSha256 });
  }

  const failed = missingFiles.length > 0 || unexpectedFiles.length > 0 || mismatchedFiles.length > 0;
  return {
    state: failed ? 'FAIL' : 'PASS',
    runtimeRoot: root,
    digestFile,
    expectedFileCount: expected.length,
    verifiedFileCount,
    missingFiles,
    unexpectedFiles,
    mismatchedFiles,
    reason: failed
      ? `RUNTIME_CONTENT_MISMATCH: ${missingFiles.length} missing, ${unexpectedFiles.length} unexpected, ${mismatchedFiles.length} differing`
      : 'RUNTIME_MATCHES_DIGEST_INVENTORY'
  };
}

type ReferenceRecord = Record<string, unknown> & { contractId?: unknown };
type ContractTexts = { normalizedText: string; rawText: string };

async function loadContractTexts(runtimeRoot: string): Promise<Map<string, ContractTexts>> {
  const contractsDirectory = path.join(runtimeRoot, 'contracts');
  const contracts = new Map<string, ContractTexts>();
  for (const fileName of (await fs.readdir(contractsDirectory)).filter((name) => name.endsWith('.json')).sort(compareBytes)) {
    const contract = JSON.parse(await fs.readFile(path.join(contractsDirectory, fileName), 'utf8')) as Record<string, unknown>;
    if (typeof contract.contractId !== 'string' || typeof contract.normalizedText !== 'string' || typeof contract.rawText !== 'string') {
      throw new TapRuntimeIntegrityError(`Contract file ${fileName} lacks contractId, normalizedText, or rawText.`);
    }
    contracts.set(contract.contractId, { normalizedText: contract.normalizedText, rawText: contract.rawText });
  }
  return contracts;
}

/** Rebuilds one full reference shard from its normalized form. The result is the original shard's bytes. */
export function hydrateTapReferenceShard(normalizedShard: unknown, contracts: Map<string, ContractTexts>, shardName: string): Buffer {
  if (!Array.isArray(normalizedShard)) throw new TapRuntimeIntegrityError(`Normalized shard ${shardName} is not an array.`);
  const records = normalizedShard.map((record: ReferenceRecord, index) => {
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
      throw new TapRuntimeIntegrityError(`Normalized shard ${shardName} record ${index} is not an object.`);
    }
    for (const field of CONTEXT_FIELDS) {
      if (field in record) throw new TapRuntimeIntegrityError(`Normalized shard ${shardName} record ${index} already contains ${field}.`);
    }
    const contract = typeof record.contractId === 'string' ? contracts.get(record.contractId) : undefined;
    if (!contract) throw new TapRuntimeIntegrityError(`Normalized shard ${shardName} record ${index} references a contract that is not in the runtime.`);
    return { ...record, normalizedContext: contract.normalizedText, rawContext: contract.rawText };
  });
  return Buffer.from(canonicalJson(records), 'utf8');
}

/**
 * Restores `R/references/` from normalized shards. Every non-shard runtime file is verified against the
 * inventory first. Each rebuilt shard is written to a staging directory and verified against the inventory;
 * only when all shards match does the staging directory replace `R/references/` by rename. Any failure removes
 * the staging directory and leaves the previous state of `R/references/` untouched.
 */
export async function hydrateTapRuntime(options: { runtimeRoot: string; normalizedReferencesRoot: string; digestFile?: string }): Promise<TapRuntimeHydrationResult> {
  const root = path.resolve(options.runtimeRoot);
  const digestFile = options.digestFile ?? getTapRuntimeDigestFilePath(root);
  const expected = await readTapRuntimeDigestFile(digestFile);
  const shardEntries = expected.filter((entry) => entry.relativePath.startsWith(`${REFERENCES_DIRECTORY}/`));
  const baseEntries = expected.filter((entry) => !entry.relativePath.startsWith(`${REFERENCES_DIRECTORY}/`));

  for (const entry of baseEntries) {
    const filePath = path.join(root, entry.relativePath);
    if (!(await pathExists(filePath))) throw new TapRuntimeIntegrityError(`Runtime file is missing: ${entry.relativePath}`);
    const actual = await sha256OfFile(filePath);
    if (actual !== entry.sha256) {
      throw new TapRuntimeIntegrityError(`Runtime file differs from the digest inventory: ${entry.relativePath} expected ${entry.sha256} actual ${actual}`);
    }
  }

  const referencesRoot = path.join(root, REFERENCES_DIRECTORY);
  if (await pathExists(referencesRoot)) {
    const present = await listRuntimeFiles(referencesRoot);
    const expectedNames = shardEntries.map((entry) => entry.relativePath.slice(REFERENCES_DIRECTORY.length + 1));
    if (present.length === expectedNames.length && present.every((name, index) => name === expectedNames[index])) {
      let allMatch = true;
      for (const entry of shardEntries) {
        if ((await sha256OfFile(path.join(root, entry.relativePath))) !== entry.sha256) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) return { outcome: 'ALREADY_HYDRATED', shardCount: shardEntries.length };
    }
  }

  const contracts = await loadContractTexts(root);
  const stagingRoot = path.join(root, `.${REFERENCES_DIRECTORY}-staging-${process.pid}`);
  const previousRoot = path.join(root, `.${REFERENCES_DIRECTORY}-previous-${process.pid}`);
  await fs.rm(stagingRoot, { recursive: true, force: true });
  await fs.mkdir(stagingRoot, { recursive: true });

  let referenceCount = 0;
  let bytesWritten = 0;
  try {
    for (const entry of shardEntries) {
      const shardName = entry.relativePath.slice(REFERENCES_DIRECTORY.length + 1);
      const normalizedPath = path.join(options.normalizedReferencesRoot, shardName);
      if (!(await pathExists(normalizedPath))) throw new TapRuntimeIntegrityError(`Normalized shard is missing: ${shardName}`);
      const normalized = JSON.parse(await fs.readFile(normalizedPath, 'utf8')) as unknown;
      const rebuilt = hydrateTapReferenceShard(normalized, contracts, shardName);
      const actual = sha256OfBuffer(rebuilt);
      if (actual !== entry.sha256) {
        throw new TapRuntimeIntegrityError(`Hydrated shard differs from the digest inventory: ${entry.relativePath} expected ${entry.sha256} actual ${actual}`);
      }
      await fs.writeFile(path.join(stagingRoot, shardName), rebuilt);
      referenceCount += (normalized as unknown[]).length;
      bytesWritten += rebuilt.length;
    }
    const normalizedNames = (await fs.readdir(options.normalizedReferencesRoot)).filter((name) => name.endsWith('.json'));
    if (normalizedNames.length !== shardEntries.length) {
      throw new TapRuntimeIntegrityError(`Normalized shard count ${normalizedNames.length} does not equal inventory shard count ${shardEntries.length}.`);
    }

    const hadPrevious = await pathExists(referencesRoot);
    if (hadPrevious) await fs.rename(referencesRoot, previousRoot);
    await fs.rename(stagingRoot, referencesRoot);
    if (hadPrevious) await fs.rm(previousRoot, { recursive: true, force: true });
  } catch (error) {
    await fs.rm(stagingRoot, { recursive: true, force: true });
    if ((await pathExists(previousRoot)) && !(await pathExists(referencesRoot))) await fs.rename(previousRoot, referencesRoot);
    throw error;
  }

  return { outcome: 'HYDRATED', shardCount: shardEntries.length, referenceCount, bytesWritten };
}
