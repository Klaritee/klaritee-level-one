import { loadTapRuntimeIndexByCategory, loadTapRuntimeIndexByPrimitive } from '../modules/tap/query/tapRuntimeLoader.js';
import { matchLegalKnowledgeBase, queryLegalKnowledgeBase } from './legalKnowledgeBaseRouter.js';

function assertOk(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertProof(result: { proof?: { routerInputHash?: string; routerResultHash?: string; routedModule?: string; moduleResultHash?: string } }, requireModuleHash = true): void {
  assertOk(Boolean(result.proof?.routerInputHash), 'Expected router input hash.');
  assertOk(Boolean(result.proof?.routerResultHash), 'Expected router result hash.');
  assertOk(Boolean(result.proof?.routedModule), 'Expected routed module proof.');
  if (requireModuleHash) assertOk(Boolean(result.proof?.moduleResultHash), 'Expected module result hash.');
}

console.log('LKB_SMOKE_START');

const primitiveIndex = await loadTapRuntimeIndexByPrimitive();
const primitiveId = Object.keys(primitiveIndex).sort()[0];
assertOk(primitiveId, 'Expected TAP runtime primitive index.');
const primitive = await queryLegalKnowledgeBase({ operation: 'query', queryType: 'primitive', value: primitiveId, limit: 5 });
assertOk(primitive.engine === 'legal_knowledge_base' && primitive.module === 'tap' && primitive.operation === 'query', 'Expected primitive query wrapper metadata.');
assertProof(primitive);
console.log('LKB_QUERY_PRIMITIVE_OK');

const categoryIndex = await loadTapRuntimeIndexByCategory();
const categoryId = Object.keys(categoryIndex).sort()[0];
assertOk(categoryId, 'Expected TAP runtime category index.');
const category = await queryLegalKnowledgeBase({ operation: 'query', queryType: 'category', value: categoryId, limit: 5 });
assertOk((category.result as { totalMatches?: number }).totalMatches! > 0, 'Expected category query results.');
assertProof(category);
console.log('LKB_QUERY_CATEGORY_OK');

const referenceId = ((category.result as { results?: { referenceId?: string }[] }).results ?? [])[0]?.referenceId;
assertOk(referenceId, 'Expected category query reference ID.');
const reference = await queryLegalKnowledgeBase({ operation: 'query', queryType: 'reference', value: referenceId, includeText: true });
assertOk((reference.result as { totalMatches?: number }).totalMatches === 1, 'Expected reference query result.');
assertProof(reference);
console.log('LKB_QUERY_REFERENCE_OK');

const match = await matchLegalKnowledgeBase({ operation: 'match', text: 'This Agreement shall be governed by the governing law and construed in accordance with the laws of the State of New York.' });
assertOk(((match.result as { matches?: unknown[] }).matches ?? []).length > 0, 'Expected match results.');
assertProof(match);
console.log('LKB_MATCH_OK');

const unknownModule = await queryLegalKnowledgeBase({ module: 'harvard_case_law' as 'tap', operation: 'query', queryType: 'primitive', value: primitiveId });
assertOk(unknownModule.issues.some((issue) => issue.code === 'UNSUPPORTED_MODULE'), 'Expected unsupported module issue.');
assertProof(unknownModule, false);
console.log('LKB_UNKNOWN_MODULE_OK');

console.log('LKB_SMOKE_DONE');
