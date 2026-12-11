import { canonicalJson } from './canonicalize.js';
import { sha256Hex } from './hash.js';
import type { LegalKnowledgeBaseMatchInput, LegalKnowledgeBaseQueryInput, LegalKnowledgeBaseResult } from './legalKnowledgeBaseTypes.js';
import { isSupportedLegalKnowledgeBaseModule, isSupportedLegalKnowledgeBaseQueryType, sortLegalKnowledgeBaseIssues, validateLegalKnowledgeBaseMatchInput, validateLegalKnowledgeBaseQueryInput, wrapRoutedModuleIssues } from './legalKnowledgeBaseValidation.js';
import { matchTapClause } from '../modules/tap/match/tapMatchEngine.js';
import { queryTapByAnchor, queryTapByCategory, queryTapByContract, queryTapByPrimitive, queryTapByReferenceId } from '../modules/tap/query/tapQueryEngine.js';

function hashInput(input: unknown): string {
  return sha256Hex(canonicalJson(input));
}

function finalizeResult(payload: Omit<LegalKnowledgeBaseResult, 'proof'> & { proof: Omit<LegalKnowledgeBaseResult['proof'], 'routerResultHash'> }): LegalKnowledgeBaseResult {
  const routerResultHash = sha256Hex(canonicalJson({ engine: payload.engine, module: payload.module, operation: payload.operation, deterministic: payload.deterministic, result: payload.result, issues: payload.issues, proof: payload.proof }));
  return { ...payload, proof: { ...payload.proof, routerResultHash } };
}

function validationResult(input: LegalKnowledgeBaseQueryInput | LegalKnowledgeBaseMatchInput, operation: 'query' | 'match', result: unknown, issues: LegalKnowledgeBaseResult['issues']): LegalKnowledgeBaseResult {
  const module = input.module ?? 'tap';
  return finalizeResult({
    engine: 'legal_knowledge_base',
    module,
    operation,
    deterministic: true,
    result,
    issues: sortLegalKnowledgeBaseIssues(issues),
    proof: { routerInputHash: hashInput(input), routedModule: module }
  });
}

export async function queryLegalKnowledgeBase(input: LegalKnowledgeBaseQueryInput): Promise<LegalKnowledgeBaseResult> {
  const module = input.module ?? 'tap';
  const validationIssues = validateLegalKnowledgeBaseQueryInput(input);
  if (!isSupportedLegalKnowledgeBaseModule(module) || !isSupportedLegalKnowledgeBaseQueryType(input.queryType) || validationIssues.some((issue) => issue.code === 'MISSING_QUERY_VALUE' || issue.code === 'INVALID_LIMIT' || issue.code === 'INVALID_OFFSET')) {
    return validationResult(input, 'query', null, validationIssues);
  }

  const tapOptions = { limit: input.limit, offset: input.offset, includeText: input.includeText, includeFingerprint: input.includeFingerprint, runtimeRoot: input.runtimeRoot };
  const moduleResult = input.queryType === 'primitive'
    ? await queryTapByPrimitive({ ...tapOptions, primitiveId: input.value })
    : input.queryType === 'category'
      ? await queryTapByCategory({ ...tapOptions, categoryId: input.value })
      : input.queryType === 'contract'
        ? await queryTapByContract({ ...tapOptions, contractId: input.value })
        : input.queryType === 'anchor'
          ? await queryTapByAnchor({ ...tapOptions, anchor: input.value })
          : await queryTapByReferenceId({ ...tapOptions, referenceId: input.value });

  return finalizeResult({
    engine: 'legal_knowledge_base',
    module,
    operation: 'query',
    deterministic: true,
    result: moduleResult,
    issues: sortLegalKnowledgeBaseIssues([...validationIssues, ...wrapRoutedModuleIssues(module, moduleResult.issues)]),
    proof: { routerInputHash: hashInput(input), routedModule: module, moduleResultHash: moduleResult.proof.resultHash }
  });
}

export async function matchLegalKnowledgeBase(input: LegalKnowledgeBaseMatchInput): Promise<LegalKnowledgeBaseResult> {
  const module = input.module ?? 'tap';
  const validationIssues = validateLegalKnowledgeBaseMatchInput(input);
  if (!isSupportedLegalKnowledgeBaseModule(module) || validationIssues.some((issue) => issue.code === 'EMPTY_MATCH_TEXT' || issue.code === 'INVALID_LIMIT')) {
    return validationResult(input, 'match', null, validationIssues);
  }

  const moduleResult = await matchTapClause({ text: input.text, source: input.source, constraints: input.constraints, includeReferenceText: input.includeReferenceText, includeFingerprint: input.includeFingerprint });
  return finalizeResult({
    engine: 'legal_knowledge_base',
    module,
    operation: 'match',
    deterministic: true,
    result: moduleResult,
    issues: sortLegalKnowledgeBaseIssues([...validationIssues, ...wrapRoutedModuleIssues(module, moduleResult.issues)]),
    proof: { routerInputHash: hashInput(input), routedModule: module, moduleResultHash: moduleResult.proof.resultHash }
  });
}
