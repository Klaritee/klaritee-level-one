import { loadTapRuntimeIndexByAnchor, loadTapRuntimeIndexByCategory, loadTapRuntimeIndexByContract, loadTapRuntimeIndexByPrimitive, loadTapRuntimeManifest } from './tapRuntimeLoader.js';
import { queryTapByAnchor, queryTapByCategory, queryTapByContract, queryTapByPrimitive, queryTapByReferenceId } from './tapQueryEngine.js';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

console.log('TAP_QUERY_SMOKE_START');

const manifest = await loadTapRuntimeManifest();
assert(manifest.deterministic === true, 'Runtime manifest must be deterministic.');
assert(manifest.shardCount > 0, 'Runtime manifest must report at least one shard.');
console.log('TAP_QUERY_MANIFEST_OK');

const byCategory = await loadTapRuntimeIndexByCategory();
const categoryId = Object.keys(byCategory).sort()[0];
assert(categoryId, 'Fixture runtime must include at least one category.');
const categoryResult = await queryTapByCategory({ categoryId, limit: 10 });
assert(categoryResult.totalMatches > 0, 'Known fixture category should return matches.');
assert(categoryResult.results.every((result) => !('rawContext' in result) && !('normalizedContext' in result)), 'includeText false should keep results lightweight.');
console.log('TAP_QUERY_BY_CATEGORY_OK');

const byContract = await loadTapRuntimeIndexByContract();
const contractId = Object.keys(byContract).sort()[0];
assert(contractId, 'Fixture runtime must include at least one contract.');
const contractResult = await queryTapByContract({ contractId, limit: 10 });
assert(contractResult.totalMatches > 0, 'Known fixture contract should return matches.');
console.log('TAP_QUERY_BY_CONTRACT_OK');

const byAnchor = await loadTapRuntimeIndexByAnchor();
const anchor = Object.keys(byAnchor).sort()[0];
if (anchor) {
  const anchorResult = await queryTapByAnchor({ anchor, limit: 10 });
  assert(anchorResult.totalMatches > 0, 'Known fixture anchor should return matches.');
}

const referenceId = categoryResult.results[0]?.referenceId;
assert(referenceId, 'Category query should return a reference ID.');
const referenceResult = await queryTapByReferenceId({ referenceId, includeText: true });
assert(referenceResult.totalMatches === 1, 'Known reference ID should return exactly one match.');
assert(Boolean(referenceResult.results[0]?.rawContext || referenceResult.results[0]?.normalizedContext), 'includeText true should include reference text when available.');
console.log('TAP_QUERY_BY_REFERENCE_OK');

const byPrimitive = await loadTapRuntimeIndexByPrimitive();
const primitiveId = Object.keys(byPrimitive).sort()[0];
assert(primitiveId, 'Fixture runtime must include primitive index keys.');
const primitiveResult = await queryTapByPrimitive({ primitiveId, limit: 10 });
assert(primitiveResult.deterministic === true, 'Primitive query result should be deterministic.');

const unknownResult = await queryTapByPrimitive({ primitiveId: 'TAP_PRIM_UNKNOWN_FIXTURE', limit: 10 });
assert(unknownResult.totalMatches === 0, 'Unknown primitive should return zero matches.');
assert(unknownResult.issues.some((issue) => issue.code === 'UNKNOWN_PRIMITIVE_ID'), 'Unknown primitive should return an issue.');
console.log('TAP_QUERY_UNKNOWN_OK');

console.log('TAP_QUERY_SMOKE_DONE');
