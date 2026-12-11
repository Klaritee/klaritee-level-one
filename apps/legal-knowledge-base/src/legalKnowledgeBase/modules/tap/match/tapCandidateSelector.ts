import { TAP_PRIMITIVES } from '../primitiveRegistry.js';
import { queryTapByAnchor, queryTapByCategory, queryTapByContract, queryTapByPrimitive } from '../query/tapQueryEngine.js';
import type { TapQueryResult, TapReferenceResult } from '../query/tapQueryTypes.js';
import { findTerms, tapMatchContainsTerm } from './tapClauseAnalyzer.js';
import { normalizeTapMatchInput } from './tapMatchValidation.js';
import type { TapCandidateSelection, TapClauseAnalysis, TapMatchInput, TapMatchIssue } from './tapMatchTypes.js';

function inferPrimitiveIds(analysis: TapClauseAnalysis): { primitiveIds: string[]; issues: TapMatchIssue[] } {
  const primitiveIds: string[] = [];
  const issues: TapMatchIssue[] = [];
  for (const primitive of TAP_PRIMITIVES) {
    const required = findTerms(analysis.normalizedText, primitive.requiredAnchors);
    const optional = findTerms(analysis.normalizedText, primitive.optionalAnchors);
    const exclusions = findTerms(analysis.normalizedText, primitive.exclusionAnchors);
    if (required.length > 0 || optional.length > 1) primitiveIds.push(primitive.primitiveId);
    for (const exclusion of exclusions) issues.push({ code: 'EXCLUSION_ANCHOR_PRESENT', message: `Exclusion anchor present for ${primitive.primitiveId}: ${exclusion}.`, key: exclusion });
  }
  if (!primitiveIds.length) issues.push({ code: 'NO_CANDIDATE_PRIMITIVES_INFERRED', message: 'No TAP primitive candidates could be inferred from curated primitive anchors.' });
  return { primitiveIds: primitiveIds.sort(), issues };
}

function pushIssueFromQuery(result: TapQueryResult, issues: TapMatchIssue[]): void {
  for (const issue of result.issues) {
    const code = issue.code === 'UNKNOWN_CATEGORY_ID' || issue.code === 'UNKNOWN_CONTRACT_ID' ? issue.code : 'REFERENCE_LOADING_ISSUE';
    issues.push({ code, message: issue.message, key: issue.key, referenceId: issue.referenceId });
  }
}

function hasAnnotatedClause(reference: TapReferenceResult): boolean {
  return (reference.answers ?? []).some((answer) => Boolean(answer.text?.trim()));
}

function addReferences(target: TapReferenceResult[], seen: Set<string>, refs: TapReferenceResult[], totalLimit: number): void {
  for (const ref of refs) {
    if (target.length >= totalLimit) break;
    if (!hasAnnotatedClause(ref)) continue;
    if (!seen.has(ref.tapReferenceId)) {
      seen.add(ref.tapReferenceId);
      target.push(ref);
    }
  }
}

export async function selectTapMatchCandidates(input: TapMatchInput, analysis: TapClauseAnalysis): Promise<TapCandidateSelection> {
  const options = normalizeTapMatchInput(input);
  const issues: TapMatchIssue[] = [];
  const explicitPrimitiveIds = (input.constraints?.primitiveIds ?? []).filter((id) => TAP_PRIMITIVES.some((p) => p.primitiveId === id)).sort();
  const inferred = explicitPrimitiveIds.length ? { primitiveIds: explicitPrimitiveIds, issues: [] } : inferPrimitiveIds(analysis);
  issues.push(...inferred.issues);
  const categoryIds = [...new Set(input.constraints?.categoryIds ?? [])].sort();
  const contractIds = [...new Set(input.constraints?.contractIds ?? [])].sort();
  const anchorTerms = [...new Set([...(input.constraints?.anchorTerms ?? []), ...analysis.anchorTerms].map((term) => term.toLowerCase().trim()).filter(Boolean))].sort();
  const references: TapReferenceResult[] = [];
  const seen = new Set<string>();
  const queryBase = { runtimeRoot: options.runtimeRoot, includeText: true, includeFingerprint: true };
  const queryLimit = Math.max(options.limitPerPrimitive * 4, options.totalLimit * 4);

  for (const primitiveId of inferred.primitiveIds) {
    const result = await queryTapByPrimitive({ ...queryBase, primitiveId, limit: queryLimit });
    pushIssueFromQuery(result, issues);
    addReferences(references, seen, result.results, options.totalLimit);
    if (references.length >= options.totalLimit) break;
  }
  for (const categoryId of categoryIds) {
    if (references.length >= options.totalLimit) break;
    const result = await queryTapByCategory({ ...queryBase, categoryId, limit: queryLimit });
    pushIssueFromQuery(result, issues);
    addReferences(references, seen, result.results, options.totalLimit);
  }
  for (const contractId of contractIds) {
    if (references.length >= options.totalLimit) break;
    const result = await queryTapByContract({ ...queryBase, contractId, limit: queryLimit });
    pushIssueFromQuery(result, issues);
    addReferences(references, seen, result.results, options.totalLimit);
  }
  for (const anchor of input.constraints?.anchorTerms ?? []) {
    if (references.length >= options.totalLimit) break;
    if (!tapMatchContainsTerm(analysis.normalizedText, anchor)) continue;
    const result = await queryTapByAnchor({ ...queryBase, anchor: anchor.toLowerCase().trim(), limit: queryLimit });
    pushIssueFromQuery(result, issues);
    addReferences(references, seen, result.results, options.totalLimit);
  }
  if (!references.length) issues.push({ code: 'NO_CANDIDATE_REFERENCES_FOUND', message: 'No TAP reference candidates with annotated clause text were found for the match input.' });
  return { primitiveIds: inferred.primitiveIds, categoryIds, anchorTerms, candidateReferenceCount: references.length, references, issues };
}
