import fs from 'fs/promises';
import { createReadStream } from 'fs';
import { createHash } from 'crypto';
import path from 'path';
import { canonicalJson } from '../../../core/canonicalize.js';
import { getTapRuntimeDigestFilePath, writeTapRuntimeDigestFile } from '../integrity/tapRuntimeIntegrity.js';
import { assertNotCommittedRuntimeRoot, resolveTapBuildTarget, type TapBuildTarget } from './tapBuildTargets.js';
import type { TapCategory, TapContract, TapPrimitive, TapReference } from '../types.js';

function resolveTargetOrExit(): TapBuildTarget {
  try {
    return resolveTapBuildTarget();
  } catch (error) {
    console.error('TAP runtime artifact build failed:', error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

const TARGET = resolveTargetOrExit();
const TAP_NORMALIZED_ROOT = TARGET.normalizedRoot;
const TAP_RUNTIME_ROOT = TARGET.runtimeRoot;
const REFERENCES_PER_SHARD = 500;

const SOURCE_FILES = [
  'tapCorpusManifest.json',
  'tapCategories.json',
  'tapContracts.json',
  'tapReferences.json',
  'tapPrimitiveSeed.json',
  'tapSpanIndex.json',
  'tapLookupIndex.json',
  'tapValidationReport.json'
];

interface ReferenceLocation {
  referenceId: string;
  shard: string;
}

interface RuntimeReferencePointer extends ReferenceLocation {}

type PointerIndex = Record<string, RuntimeReferencePointer[]>;

function sortPointers(pointers: RuntimeReferencePointer[]): RuntimeReferencePointer[] {
  return [...pointers].sort((a, b) => a.referenceId.localeCompare(b.referenceId) || a.shard.localeCompare(b.shard));
}

function addPointer(index: PointerIndex, key: string, pointer: RuntimeReferencePointer): void {
  index[key] = [...(index[key] || []), pointer];
}

function shardName(shardIndex: number): string {
  return `shard-${String(shardIndex).padStart(4, '0')}.json`;
}

async function ensureCleanRuntimeRoot(): Promise<void> {
  assertNotCommittedRuntimeRoot(TAP_RUNTIME_ROOT);
  await fs.rm(getTapRuntimeDigestFilePath(TAP_RUNTIME_ROOT), { force: true });
  await fs.rm(TAP_RUNTIME_ROOT, { recursive: true, force: true });
  await Promise.all([
    fs.mkdir(path.join(TAP_RUNTIME_ROOT, 'categories'), { recursive: true }),
    fs.mkdir(path.join(TAP_RUNTIME_ROOT, 'primitives'), { recursive: true }),
    fs.mkdir(path.join(TAP_RUNTIME_ROOT, 'contracts'), { recursive: true }),
    fs.mkdir(path.join(TAP_RUNTIME_ROOT, 'references'), { recursive: true }),
    fs.mkdir(path.join(TAP_RUNTIME_ROOT, 'indexes'), { recursive: true })
  ]);
}

async function fileHash(filePath: string): Promise<string> {
  const hash = createHash('sha256');
  const stream = createReadStream(filePath);
  for await (const chunk of stream) {
    hash.update(chunk);
  }
  return hash.digest('hex');
}

async function sourceFileHashes(): Promise<Record<string, string>> {
  const hashes: Record<string, string> = {};
  for (const fileName of SOURCE_FILES) {
    hashes[fileName] = await fileHash(path.join(TAP_NORMALIZED_ROOT, fileName));
  }
  return Object.fromEntries(Object.entries(hashes).sort(([a], [b]) => a.localeCompare(b)));
}

async function writeCanonical(filePath: string, value: unknown): Promise<void> {
  await fs.writeFile(filePath, canonicalJson(value), 'utf8');
}

async function forEachArrayItem<T>(filePath: string, onItem: (item: T) => Promise<void> | void): Promise<void> {
  const stream = createReadStream(filePath, { encoding: 'utf8' });
  let depth = 0;
  let inString = false;
  let escaping = false;
  let collecting = false;
  let item = '';

  for await (const chunk of stream) {
    for (const char of chunk) {
      if (!collecting) {
        if (char === '{') {
          collecting = true;
          depth = 1;
          item = char;
        }
        continue;
      }

      item += char;

      if (escaping) {
        escaping = false;
        continue;
      }
      if (char === '\\') {
        escaping = inString;
        continue;
      }
      if (char === '"') {
        inString = !inString;
        continue;
      }
      if (inString) {
        continue;
      }
      if (char === '{') {
        depth += 1;
      } else if (char === '}') {
        depth -= 1;
        if (depth === 0) {
          await onItem(JSON.parse(item) as T);
          collecting = false;
          item = '';
          inString = false;
        }
      }
    }
  }
}

async function writeReferenceShards(): Promise<{
  byCategory: PointerIndex;
  byContract: PointerIndex;
  referenceLocations: Map<string, ReferenceLocation>;
  byPrimitive: PointerIndex;
  byAnchor: PointerIndex;
  byReferenceId: PointerIndex;
  referenceCount: number;
  shardCount: number;
}> {
  const byCategory: PointerIndex = {};
  const byContract: PointerIndex = {};
  const referenceLocations = new Map<string, ReferenceLocation>();
  const byPrimitive: PointerIndex = {};
  const byAnchor: PointerIndex = {};
  const byReferenceId: PointerIndex = {};
  const primitiveAnchors = new Map<string, string[]>();
  try {
    const primitiveSeed = JSON.parse(await fs.readFile(path.join(TAP_NORMALIZED_ROOT, 'tapPrimitiveSeed.json'), 'utf8')) as TapPrimitive[];
    for (const primitive of primitiveSeed) {
      primitiveAnchors.set(primitive.primitiveId, [...primitive.requiredAnchors, ...primitive.optionalAnchors, ...primitive.exclusionAnchors].sort());
    }
  } catch {
    // Primitive validation later in the build will surface malformed or missing primitive seed files.
  }
  let currentShard: TapReference[] = [];
  let referenceCount = 0;
  let shardedReferenceCount = 0;
  let shardIndex = 0;

  async function flushShard(): Promise<void> {
    if (!currentShard.length) {
      return;
    }
    const name = shardName(shardIndex);
    await writeCanonical(path.join(TAP_RUNTIME_ROOT, 'references', name), currentShard);
    shardedReferenceCount += currentShard.length;
    currentShard = [];
    shardIndex += 1;
  }

  await forEachArrayItem<TapReference>(path.join(TAP_NORMALIZED_ROOT, 'tapReferences.json'), async (reference) => {
    const name = shardName(shardIndex);
    const pointer = { referenceId: reference.referenceId, shard: name };
    if (referenceLocations.has(reference.referenceId)) {
      throw new Error(`Duplicate referenceId found while sharding: ${reference.referenceId}`);
    }
    referenceLocations.set(reference.referenceId, pointer);
    addPointer(byCategory, reference.categoryId, pointer);
    addPointer(byContract, reference.contractId, pointer);
    addPointer(byReferenceId, reference.referenceId, pointer);
    for (const primitiveId of reference.mappedPrimitiveIds) {
      addPointer(byPrimitive, primitiveId, pointer);
      for (const anchor of primitiveAnchors.get(primitiveId) || []) {
        addPointer(byAnchor, anchor, pointer);
      }
    }
    currentShard.push(reference);
    referenceCount += 1;
    if (currentShard.length === REFERENCES_PER_SHARD) {
      await flushShard();
    }
  });

  await flushShard();
  if (shardedReferenceCount !== referenceCount) {
    throw new Error(`Shard validation failed: wrote ${shardedReferenceCount} references across shards but read ${referenceCount} references.`);
  }

  return { byCategory, byContract, referenceLocations, byPrimitive, byAnchor, byReferenceId, referenceCount, shardCount: shardIndex };
}

async function writeCategories(): Promise<number> {
  let count = 0;
  await forEachArrayItem<TapCategory>(path.join(TAP_NORMALIZED_ROOT, 'tapCategories.json'), async (category) => {
    await writeCanonical(path.join(TAP_RUNTIME_ROOT, 'categories', `${category.categoryId}.json`), category);
    count += 1;
  });
  return count;
}

async function writeContracts(): Promise<number> {
  let count = 0;
  await forEachArrayItem<TapContract>(path.join(TAP_NORMALIZED_ROOT, 'tapContracts.json'), async (contract) => {
    await writeCanonical(path.join(TAP_RUNTIME_ROOT, 'contracts', `${contract.contractId}.json`), contract);
    count += 1;
  });
  return count;
}

async function writePrimitives(byPrimitive: PointerIndex): Promise<number> {
  const registryIds = new Set<string>();
  let primitiveCount = 0;

  await forEachArrayItem<TapPrimitive>(path.join(TAP_NORMALIZED_ROOT, 'tapPrimitiveSeed.json'), async (primitive) => {
    if (!primitive.primitiveId.startsWith('TAP_PRIM_')) {
      throw new Error(`Invalid primitive ID ${primitive.primitiveId}; curated TAP primitive IDs must start with TAP_PRIM_.`);
    }
    if (registryIds.has(primitive.primitiveId)) {
      throw new Error(`Duplicate primitiveId found in registry: ${primitive.primitiveId}`);
    }
    registryIds.add(primitive.primitiveId);
    byPrimitive[primitive.primitiveId] = byPrimitive[primitive.primitiveId] || [];
    await writeCanonical(path.join(TAP_RUNTIME_ROOT, 'primitives', `${primitive.primitiveId}.json`), primitive);
    primitiveCount += 1;
  });

  for (const primitiveId of Object.keys(byPrimitive)) {
    if (!registryIds.has(primitiveId)) {
      throw new Error(`Reference maps to missing primitiveId: ${primitiveId}`);
    }
  }

  await validateRuntimePrimitiveFiles(registryIds);

  return primitiveCount;
}

async function validateRuntimePrimitiveFiles(registryIds: Set<string>): Promise<void> {
  const files = (await fs.readdir(path.join(TAP_RUNTIME_ROOT, 'primitives'))).filter((fileName) => fileName.endsWith('.json')).sort();
  const expectedFiles = Array.from(registryIds).sort().map((primitiveId) => `${primitiveId}.json`);
  if (JSON.stringify(files) !== JSON.stringify(expectedFiles)) {
    throw new Error('Runtime primitive files do not match the curated primitive registry.');
  }
}

function normalizeIndex(index: PointerIndex): PointerIndex {
  return Object.fromEntries(
    Object.entries(index)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, pointers]) => [key, sortPointers(pointers)])
  );
}

function validateIndexes(indexes: PointerIndex[], referenceLocations: Map<string, ReferenceLocation>): void {
  for (const index of indexes) {
    for (const pointers of Object.values(index)) {
      for (const pointer of pointers) {
        const location = referenceLocations.get(pointer.referenceId);
        if (!location || location.shard !== pointer.shard) {
          throw new Error(`Index points to missing reference ${pointer.referenceId} in ${pointer.shard}.`);
        }
      }
    }
  }
}

async function main(): Promise<void> {
  await ensureCleanRuntimeRoot();

  const normalizedHashes = await sourceFileHashes();
  const manifest = JSON.parse(await fs.readFile(path.join(TAP_NORMALIZED_ROOT, 'tapCorpusManifest.json'), 'utf8')) as { importId: string };
  const { byCategory, byContract, referenceLocations, byPrimitive, byAnchor, byReferenceId, referenceCount, shardCount } = await writeReferenceShards();
  const categoryCount = await writeCategories();
  const contractCount = await writeContracts();
  const primitiveCount = await writePrimitives(byPrimitive);

  const normalizedByCategory = normalizeIndex(byCategory);
  const normalizedByContract = normalizeIndex(byContract);
  const normalizedByPrimitive = normalizeIndex(byPrimitive);
  const normalizedByAnchor = normalizeIndex(byAnchor);
  const normalizedByReferenceId = normalizeIndex(byReferenceId);

  validateIndexes([normalizedByCategory, normalizedByContract, normalizedByPrimitive, normalizedByAnchor, normalizedByReferenceId], referenceLocations);
  if (referenceLocations.size !== referenceCount) {
    throw new Error(`Reference uniqueness validation failed: saw ${referenceCount} references but only ${referenceLocations.size} unique IDs.`);
  }

  await writeCanonical(path.join(TAP_RUNTIME_ROOT, 'indexes', 'byCategory.json'), normalizedByCategory);
  await writeCanonical(path.join(TAP_RUNTIME_ROOT, 'indexes', 'byContract.json'), normalizedByContract);
  await writeCanonical(path.join(TAP_RUNTIME_ROOT, 'indexes', 'byPrimitive.json'), normalizedByPrimitive);
  await writeCanonical(path.join(TAP_RUNTIME_ROOT, 'indexes', 'byAnchor.json'), normalizedByAnchor);
  await writeCanonical(path.join(TAP_RUNTIME_ROOT, 'indexes', 'byReferenceId.json'), normalizedByReferenceId);
  await writeCanonical(path.join(TAP_RUNTIME_ROOT, 'tapRuntimeManifest.json'), {
    categoryCount,
    contractCount,
    createdBy: 'tap_runtime_builder_v1',
    deterministic: true,
    importId: manifest.importId,
    primitiveCount,
    referenceCount,
    shardCount,
    sourceNormalizedFileHashes: normalizedHashes
  });

  const digest = await writeTapRuntimeDigestFile(TAP_RUNTIME_ROOT);

  console.log('TAP runtime artifacts completed.', { target: TARGET.name, runtimeRoot: path.relative(process.cwd(), TAP_RUNTIME_ROOT) });
  console.log('Reference count:', referenceCount);
  console.log('Shard count:', shardCount);
  console.log('Digest inventory:', { file: path.relative(process.cwd(), digest.digestFile), files: digest.fileCount });
}

main().catch((error) => {
  console.error('TAP runtime artifact build failed:', error);
  process.exit(1);
});
