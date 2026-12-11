import { canonicalJson } from '../../../core/canonicalize.js';
import { sha256Hex } from '../../../core/hash.js';
import { TAP_PRIMITIVES } from '../primitiveRegistry.js';
import type { TapReferenceResult } from '../query/tapQueryTypes.js';
import { analyzeTapClause, normalizeTapMatchText } from './tapClauseAnalyzer.js';
import type { TapClauseAnalysis, TapMatchIssue, TapReferenceMatch } from './tapMatchTypes.js';

export const TAP_MATCH_SCORE_WEIGHTS = { anchorCoverage: 0.35, tokenOverlap: 0.25, structuralSimilarity: 0.25, primitiveCoverage: 0.15 } as const;
const CONTEXT_LIMIT = 600;

function roundScore(value: number): number { return Math.max(0, Math.min(1, Number(value.toFixed(6)))); }

function overlap(a: string[], b: string[]): number {
  const aa = new Set(a), bb = new Set(b);
  const union = new Set([...aa, ...bb]);
  if (!union.size) return 0;
  let inter = 0;
  for (const item of aa) if (bb.has(item)) inter += 1;
  return inter / union.size;
}

function anchorsForPrimitiveIds(primitiveIds: string[]) {
  const primitives = TAP_PRIMITIVES.filter((primitive) => primitiveIds.includes(primitive.primitiveId));
  return {
    requiredOptional: [...new Set(primitives.flatMap((p) => [...p.requiredAnchors, ...p.optionalAnchors]).map(normalizeTapMatchText))].sort(),
    exclusions: [...new Set(primitives.flatMap((p) => p.exclusionAnchors).map(normalizeTapMatchText))].sort()
  };
}

function referenceClause(reference: TapReferenceResult): string {
  return (reference.answers ?? [])
    .map((answer) => answer.text?.trim())
    .filter((text): text is string => Boolean(text))
    .join('\n\n')
    .trim();
}

function cleanSourceAgreement(sourceFile: string | undefined): string {
  return (sourceFile ?? '')
    .replace(/\.txt$/i, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function clauseIndex(reference: TapReferenceResult, clause: string): number {
  const context = reference.rawContext ?? '';
  const answerStart = reference.answers?.find((answer) => answer.text?.trim())?.answerStart;
  if (typeof answerStart === 'number' && answerStart >= 0 && context.slice(answerStart, answerStart + clause.length) === clause) {
    return answerStart;
  }
  const exact = context.lastIndexOf(clause);
  if (exact >= 0) return exact;
  return -1;
}

function sourceLocation(reference: TapReferenceResult, clause: string): string {
  const context = reference.rawContext ?? '';
  const index = clauseIndex(reference, clause);
  if (index < 0) return 'Location not resolved';

  const before = context.slice(Math.max(0, index - 2500), index);
  const lines = before.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  let mainSection = '';
  let subSection = '';

  for (const line of lines) {
    const main = line.match(/^(\d+)\.\s*([^\n]{1,120})$/);
    if (main) mainSection = `${main[1]}. ${main[2].trim()}`;
    const sub = line.match(/^\(([a-z0-9]+)\)\s*([^\n]{1,120})$/i);
    if (sub) subSection = `(${sub[1]}) ${sub[2].trim()}`;
  }

  if (mainSection && subSection) {
    const mainNumber = mainSection.match(/^(\d+)\./)?.[1] ?? '';
    return `${mainNumber}${subSection}`;
  }
  return subSection || mainSection || `Character ${index}`;
}

function compactContext(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function nearbyContext(reference: TapReferenceResult, clause: string): { before: string; after: string } {
  const context = reference.rawContext ?? '';
  const index = clauseIndex(reference, clause);
  if (index < 0) return { before: '', after: '' };

  const beforeRaw = context.slice(Math.max(0, index - CONTEXT_LIMIT), index);
  const afterRaw = context.slice(index + clause.length, Math.min(context.length, index + clause.length + CONTEXT_LIMIT));
  return {
    before: compactContext(beforeRaw),
    after: compactContext(afterRaw)
  };
}

function structuralDistance(input: TapClauseAnalysis, ref: TapClauseAnalysis): number {
  const tokenDelta = Math.abs(input.fingerprint.tokenCount - ref.fingerprint.tokenCount) / Math.max(input.fingerprint.tokenCount, ref.fingerprint.tokenCount, 1);
  const sentenceDelta = Math.abs(input.fingerprint.sentenceCount - ref.fingerprint.sentenceCount) / Math.max(input.fingerprint.sentenceCount, ref.fingerprint.sentenceCount, 1);
  const modalGap = 1 - overlap(input.modalTerms, ref.modalTerms);
  const negationGap = 1 - overlap(input.negationTerms, ref.negationTerms);
  const flagGap = [input.fingerprint.hasMonetaryTerm !== ref.fingerprint.hasMonetaryTerm, input.fingerprint.hasTimeTerm !== ref.fingerprint.hasTimeTerm, input.fingerprint.hasExceptionTerm !== ref.fingerprint.hasExceptionTerm].filter(Boolean).length / 3;
  return roundScore((tokenDelta * 0.30) + (sentenceDelta * 0.20) + (modalGap * 0.15) + (negationGap * 0.15) + (flagGap * 0.20));
}

export function compareTapReference(inputAnalysis: TapClauseAnalysis, reference: TapReferenceResult, candidatePrimitiveIds: string[], includeReferenceText: boolean, includeFingerprint: boolean): { match: TapReferenceMatch; issues: TapMatchIssue[] } {
  const issues: TapMatchIssue[] = [];
  if (!reference.fingerprint) issues.push({ code: 'CANDIDATE_REFERENCE_MISSING_FINGERPRINT', message: `Candidate reference is missing fingerprint: ${reference.tapReferenceId}.`, referenceId: reference.tapReferenceId });

  const exactClause = referenceClause(reference);
  const mappedPrimitiveIds = [...(reference.mappedPrimitiveIds ?? [])].sort();
  const relevantPrimitiveIds = [...new Set([...candidatePrimitiveIds, ...mappedPrimitiveIds])].sort();
  const anchors = anchorsForPrimitiveIds(relevantPrimitiveIds);
  const refAnalysis = analyzeTapClause(exactClause);
  const presentAnchors = anchors.requiredOptional.filter((anchor) => inputAnalysis.anchorTerms.includes(anchor) || refAnalysis.anchorTerms.includes(anchor)).sort();
  const missingAnchors = anchors.requiredOptional.filter((anchor) => !inputAnalysis.anchorTerms.includes(anchor)).sort();
  const conflictingAnchors = anchors.exclusions.filter((anchor) => inputAnalysis.anchorTerms.includes(anchor) || refAnalysis.anchorTerms.includes(anchor)).sort();
  const anchorCoverage = anchors.requiredOptional.length ? presentAnchors.length / anchors.requiredOptional.length : 0;
  const tokenOverlap = overlap(inputAnalysis.fingerprint.uniqueTokens, refAnalysis.fingerprint.uniqueTokens);
  const distance = structuralDistance(inputAnalysis, refAnalysis);
  const primitiveCoverage = candidatePrimitiveIds.length ? overlap(candidatePrimitiveIds, mappedPrimitiveIds) : (mappedPrimitiveIds.length ? 1 : 0);
  let combinedScore = (anchorCoverage * TAP_MATCH_SCORE_WEIGHTS.anchorCoverage) + (tokenOverlap * TAP_MATCH_SCORE_WEIGHTS.tokenOverlap) + ((1 - distance) * TAP_MATCH_SCORE_WEIGHTS.structuralSimilarity) + (primitiveCoverage * TAP_MATCH_SCORE_WEIGHTS.primitiveCoverage);
  if (conflictingAnchors.length) combinedScore *= 0.85;
  combinedScore = roundScore(combinedScore);
  const matchStatus = combinedScore >= 0.75 ? 'strong_match' : combinedScore >= 0.50 ? 'partial_match' : combinedScore >= 0.25 ? 'weak_match' : 'no_match';
  const sourceFile = reference.sourceFile;

  return { match: {
    tapReferenceId: reference.tapReferenceId,
    tapContractId: reference.contractId ?? '',
    tapCategoryId: reference.categoryId ?? '',
    mappedPrimitiveIds,
    matchStatus,
    scores: { anchorCoverage: roundScore(anchorCoverage), tokenOverlap: roundScore(tokenOverlap), structuralDistance: distance, primitiveCoverage: roundScore(primitiveCoverage), combinedScore },
    presentAnchors,
    missingAnchors,
    conflictingAnchors,
    referencePointer: { referenceId: reference.tapReferenceId, contractId: reference.contractId, categoryId: reference.categoryId, sourceFile },
    referenceCitation: sourceFile,
    ...(includeReferenceText ? {
      referenceClause: exactClause,
      sourceAgreement: cleanSourceAgreement(sourceFile),
      sourceLocation: sourceLocation(reference, exactClause),
      nearbyContext: nearbyContext(reference, exactClause)
    } : {}),
    ...(includeFingerprint ? { fingerprint: reference.fingerprint ?? sha256Hex(canonicalJson({ referenceId: reference.tapReferenceId, answers: reference.answers })) } : {})
  }, issues };
}
