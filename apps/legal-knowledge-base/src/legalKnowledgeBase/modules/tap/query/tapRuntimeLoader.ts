import { canonicalJson } from '../../../core/canonicalize.js';
import { sha256Hex } from '../../../core/hash.js';
import type { TapReference } from '../types.js';
import { getTapRuntimeSourceKey, readTapRuntimeText } from './tapRuntimeSource.js';
import type { TapPointerIndex, TapQueryIssue, TapReferencePointer, TapRuntimeManifest, TapRuntimeQueryOptions } from './tapQueryTypes.js';

const manifestCache = new Map<string, Promise<TapRuntimeManifest>>();
const manifestHashCache = new Map<string, Promise<string>>();
const indexCache = new Map<string, Promise<TapPointerIndex>>();
const referenceShardCache = new Map<string, Promise<TapReference[]>>();

function shardCacheLimit(): number {
  const configured = Number.parseInt(process.env.LEGAL_KNOWLEDGE_BASE_RUNTIME_SHARD_CACHE_SIZE ?? '', 10);
  return Number.isFinite(configured) && configured > 0 ? configured : 2;
}

function touchShardCache(key: string, value: Promise<TapReference[]>): void {
  referenceShardCache.delete(key);
  referenceShardCache.set(key, value);
  while (referenceShardCache.size > shardCacheLimit()) {
    const oldestKey = referenceShardCache.keys().next().value as string | undefined;
    if (!oldestKey) break;
    referenceShardCache.delete(oldestKey);
  }
}

function shardFileName(shardIdOrFileName: string | number): string {
  return typeof shardIdOrFileName === 'number'
    ? `shard-${String(shardIdOrFileName).padStart(4, '0')}.json`
    : shardIdOrFileName;
}

export async function loadTapRuntimeManifest(options: TapRuntimeQueryOptions = {}): Promise<TapRuntimeManifest> {
  const sourceKey = getTapRuntimeSourceKey(options);
  let cached = manifestCache.get(sourceKey);
  if (!cached) {
    cached = (async () => {
      const manifest = JSON.parse(await readTapRuntimeText('tapRuntimeManifest.json', options)) as TapRuntimeManifest;
      const issues = validateTapRuntimeManifest(manifest);
      if (issues.length) {
        throw new Error(`Invalid TAP runtime manifest: ${issues.map((issue) => issue.message).join('; ')}`);
      }
      return manifest;
    })();
    manifestCache.set(sourceKey, cached);
    cached.catch(() => manifestCache.delete(sourceKey));
  }
  return cached;
}

export async function loadTapRuntimeManifestHash(options: TapRuntimeQueryOptions = {}): Promise<string> {
  const sourceKey = getTapRuntimeSourceKey(options);
  let cached = manifestHashCache.get(sourceKey);
  if (!cached) {
    cached = loadTapRuntimeManifest(options).then((manifest) => sha256Hex(canonicalJson(manifest)));
    manifestHashCache.set(sourceKey, cached);
    cached.catch(() => manifestHashCache.delete(sourceKey));
  }
  return cached;
}

function validateTapRuntimeManifest(manifest: TapRuntimeManifest): TapQueryIssue[] {
  const issues: TapQueryIssue[] = [];
  if (manifest.deterministic !== true) issues.push({ code: 'INVALID_MANIFEST', message: 'manifest.deterministic must be true.' });
  for (const key of ['shardCount', 'referenceCount', 'primitiveCount', 'categoryCount', 'contractCount'] as const) {
    if (typeof manifest[key] !== 'number' || !Number.isFinite(manifest[key])) {
      issues.push({ code: 'INVALID_MANIFEST', message: `manifest.${key} must be a number.` });
    }
  }
  return issues;
}

async function loadIndex(indexName: 'byCategory' | 'byPrimitive' | 'byContract' | 'byAnchor' | 'byReferenceId', options: TapRuntimeQueryOptions = {}): Promise<TapPointerIndex> {
  const cacheKey = `${getTapRuntimeSourceKey(options)}:index:${indexName}`;
  let cached = indexCache.get(cacheKey);
  if (!cached) {
    cached = readTapRuntimeText(`indexes/${indexName}.json`, options).then((text) => JSON.parse(text) as TapPointerIndex);
    indexCache.set(cacheKey, cached);
    cached.catch(() => indexCache.delete(cacheKey));
  }
  return cached;
}

export const loadTapRuntimeIndexByCategory = (options?: TapRuntimeQueryOptions) => loadIndex('byCategory', options);
export const loadTapRuntimeIndexByPrimitive = (options?: TapRuntimeQueryOptions) => loadIndex('byPrimitive', options);
export const loadTapRuntimeIndexByContract = (options?: TapRuntimeQueryOptions) => loadIndex('byContract', options);
export const loadTapRuntimeIndexByAnchor = (options?: TapRuntimeQueryOptions) => loadIndex('byAnchor', options);
export const loadTapRuntimeIndexByReferenceId = (options?: TapRuntimeQueryOptions) => loadIndex('byReferenceId', options);

export async function loadTapReferenceShard(shardIdOrFileName: string | number, options: TapRuntimeQueryOptions = {}): Promise<TapReference[]> {
  const fileName = shardFileName(shardIdOrFileName);
  const cacheKey = `${getTapRuntimeSourceKey(options)}:shard:${fileName}`;
  let cached = referenceShardCache.get(cacheKey);
  if (!cached) {
    cached = readTapRuntimeText(`references/${fileName}`, options).then((text) => JSON.parse(text) as TapReference[]);
    cached.catch(() => referenceShardCache.delete(cacheKey));
  }
  touchShardCache(cacheKey, cached);
  return cached;
}

export async function loadTapReferencesByPointers(pointers: TapReferencePointer[], options: TapRuntimeQueryOptions = {}): Promise<{ references: TapReference[]; issues: TapQueryIssue[] }> {
  const issues: TapQueryIssue[] = [];
  const shardCache = new Map<string, Map<string, TapReference>>();
  const results: TapReference[] = [];
  const seen = new Set<string>();

  for (const pointer of pointers) {
    const shardFile = pointer.shardFile ?? pointer.shard;
    if (!pointer || typeof pointer.referenceId !== 'string' || !shardFile || typeof shardFile !== 'string') {
      issues.push({ code: 'MALFORMED_POINTER', message: 'Pointer must include referenceId and shard/shardFile.', referenceId: pointer?.referenceId, shardFile });
      continue;
    }
    if (!shardCache.has(shardFile)) {
      try {
        const shard = await loadTapReferenceShard(shardFile, options);
        shardCache.set(shardFile, new Map(shard.map((reference) => [reference.referenceId, reference])));
      } catch {
        issues.push({ code: 'MISSING_SHARD_FILE', message: `Shard file not found or unreadable: ${shardFile}.`, referenceId: pointer.referenceId, shardFile });
        shardCache.set(shardFile, new Map());
      }
    }
    const reference = shardCache.get(shardFile)?.get(pointer.referenceId);
    if (!reference) {
      issues.push({ code: 'REFERENCE_NOT_FOUND_IN_SHARD', message: `Reference ${pointer.referenceId} was not found in ${shardFile}.`, referenceId: pointer.referenceId, shardFile });
      continue;
    }
    if (!seen.has(reference.referenceId)) {
      seen.add(reference.referenceId);
      results.push(reference);
    }
  }
  return { references: results, issues };
}
