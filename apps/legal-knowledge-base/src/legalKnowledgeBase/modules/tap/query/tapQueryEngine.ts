import { canonicalJson } from '../../../core/canonicalize.js';
import { sha256Hex } from '../../../core/hash.js';
import type { TapReference } from '../types.js';
import {
  loadTapReferenceShard,
  loadTapReferencesByPointers,
  loadTapRuntimeIndexByAnchor,
  loadTapRuntimeIndexByCategory,
  loadTapRuntimeIndexByContract,
  loadTapRuntimeIndexByPrimitive,
  loadTapRuntimeIndexByReferenceId,
  loadTapRuntimeManifest,
  loadTapRuntimeManifestHash
} from './tapRuntimeLoader.js';
import { normalizeTapQueryOptions } from './tapQueryValidation.js';
import type { TapAnchorQueryInput, TapCategoryQueryInput, TapContractQueryInput, TapPointerIndex, TapPrimitiveQueryInput, TapQueryInput, TapQueryIssue, TapQueryResult, TapReferenceIdQueryInput, TapReferencePointer, TapReferenceResult } from './tapQueryTypes.js';

function fingerprint(reference: TapReference): string {
  return sha256Hex(canonicalJson({ referenceId: reference.referenceId, contractId: reference.contractId, categoryId: reference.categoryId, answers: reference.answers }));
}

function toResult(reference: TapReference, input: { includeText: boolean; includeFingerprint: boolean }): TapReferenceResult {
  const base: TapReferenceResult = {
    tapReferenceId: reference.referenceId,
    referenceId: reference.referenceId,
    contractId: reference.contractId,
    categoryId: reference.categoryId,
    mappedPrimitiveIds: reference.mappedPrimitiveIds,
    question: reference.question,
    answers: input.includeText ? reference.answers : reference.answers.map((answer) => ({ ...answer, text: undefined as unknown as string })),
    sourceFile: reference.sourceFile
  };
  if (input.includeText) {
    base.rawContext = reference.rawContext;
    base.normalizedContext = reference.normalizedContext;
  }
  if (input.includeFingerprint) {
    base.fingerprint = fingerprint(reference);
  }
  return base;
}

function dedupePointers(pointers: TapReferencePointer[]): TapReferencePointer[] {
  const seen = new Set<string>();
  const deduped: TapReferencePointer[] = [];
  for (const pointer of pointers) {
    if (!seen.has(pointer.referenceId)) {
      seen.add(pointer.referenceId);
      deduped.push(pointer);
    }
  }
  return deduped;
}

async function buildResult(queryType: string, queryPayload: Record<string, unknown>, input: TapQueryInput, pointers: TapReferencePointer[], preIssues: TapQueryIssue[]): Promise<TapQueryResult> {
  const options = normalizeTapQueryOptions(input);
  const manifest = await loadTapRuntimeManifest(input);
  const dedupedPointers = dedupePointers(pointers);
  const pointerSlice = dedupedPointers.slice(options.offset, options.offset + options.limit);
  const loaded = await loadTapReferencesByPointers(pointerSlice, input);
  const results = loaded.references.map((reference) => toResult(reference, options));
  const queryHash = sha256Hex(canonicalJson({ queryType, ...queryPayload, limit: options.limit, offset: options.offset, includeText: options.includeText, includeFingerprint: options.includeFingerprint }));
  const resultHash = sha256Hex(canonicalJson({ totalMatches: dedupedPointers.length, results }));
  return {
    engine: 'legal_knowledge_base',
    module: 'tap',
    queryType,
    queryId: `TAP_QUERY_${queryHash.slice(0, 32)}`,
    deterministic: true,
    runtimeImportId: manifest.importId,
    totalMatches: dedupedPointers.length,
    returnedCount: results.length,
    offset: options.offset,
    limit: options.limit,
    results,
    issues: [...options.issues, ...preIssues, ...loaded.issues],
    proof: {
      runtimeManifestHash: await loadTapRuntimeManifestHash(input),
      queryHash,
      resultHash
    }
  };
}

function pointersFor(index: TapPointerIndex, key: string, issue: TapQueryIssue): { pointers: TapReferencePointer[]; issues: TapQueryIssue[] } {
  const pointers = index[key];
  if (!pointers) return { pointers: [], issues: [issue] };
  return { pointers, issues: [] };
}

export async function queryTapByPrimitive(input: TapPrimitiveQueryInput): Promise<TapQueryResult> {
  const index = await loadTapRuntimeIndexByPrimitive(input);
  const found = pointersFor(index, input.primitiveId, { code: 'UNKNOWN_PRIMITIVE_ID', message: `Unknown primitive ID: ${input.primitiveId}.`, key: input.primitiveId });
  return buildResult('primitive', { primitiveId: input.primitiveId }, input, found.pointers, found.issues);
}

export async function queryTapByCategory(input: TapCategoryQueryInput): Promise<TapQueryResult> {
  const index = await loadTapRuntimeIndexByCategory(input);
  const found = pointersFor(index, input.categoryId, { code: 'UNKNOWN_CATEGORY_ID', message: `Unknown category ID: ${input.categoryId}.`, key: input.categoryId });
  return buildResult('category', { categoryId: input.categoryId }, input, found.pointers, found.issues);
}

export async function queryTapByContract(input: TapContractQueryInput): Promise<TapQueryResult> {
  const index = await loadTapRuntimeIndexByContract(input);
  const found = pointersFor(index, input.contractId, { code: 'UNKNOWN_CONTRACT_ID', message: `Unknown contract ID: ${input.contractId}.`, key: input.contractId });
  return buildResult('contract', { contractId: input.contractId }, input, found.pointers, found.issues);
}

export async function queryTapByAnchor(input: TapAnchorQueryInput): Promise<TapQueryResult> {
  const index = await loadTapRuntimeIndexByAnchor(input);
  const found = pointersFor(index, input.anchor, { code: 'UNKNOWN_ANCHOR', message: `Unknown anchor: ${input.anchor}.`, key: input.anchor });
  return buildResult('anchor', { anchor: input.anchor }, input, found.pointers, found.issues);
}

export async function queryTapByReferenceId(input: TapReferenceIdQueryInput): Promise<TapQueryResult> {
  let pointers: TapReferencePointer[] = [];
  let issues: TapQueryIssue[] = [];
  try {
    const index = await loadTapRuntimeIndexByReferenceId(input);
    const found = pointersFor(index, input.referenceId, { code: 'UNKNOWN_REFERENCE_ID', message: `Unknown reference ID: ${input.referenceId}.`, key: input.referenceId, referenceId: input.referenceId });
    pointers = found.pointers;
    issues = found.issues;
  } catch {
    const manifest = await loadTapRuntimeManifest(input);
    for (let shard = 0; shard < manifest.shardCount; shard += 1) {
      const references = await loadTapReferenceShard(shard, input);
      const reference = references.find((candidate) => candidate.referenceId === input.referenceId);
      if (reference) {
        pointers = [{ referenceId: reference.referenceId, shard: `shard-${String(shard).padStart(4, '0')}.json` }];
        break;
      }
    }
    if (!pointers.length) issues = [{ code: 'UNKNOWN_REFERENCE_ID', message: `Unknown reference ID: ${input.referenceId}.`, key: input.referenceId, referenceId: input.referenceId }];
  }
  return buildResult('referenceId', { referenceId: input.referenceId }, input, pointers, issues);
}
