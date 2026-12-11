import { canonicalJson } from '../../../core/canonicalize.js';
import { sha256Hex } from '../../../core/hash.js';
import { loadTapRuntimeManifest, loadTapRuntimeManifestHash } from '../query/tapRuntimeLoader.js';
import { analyzeTapClause } from './tapClauseAnalyzer.js';
import { selectTapMatchCandidates } from './tapCandidateSelector.js';
import { compareTapReference } from './tapReferenceComparator.js';
import { normalizeTapMatchInput, validateTapMatchInput } from './tapMatchValidation.js';
import type { TapCandidateSelection, TapMatchInput, TapMatchResult, TapReferenceMatch } from './tapMatchTypes.js';

function proofMatch(match: TapReferenceMatch): Omit<TapReferenceMatch, 'referenceClause' | 'sourceAgreement' | 'sourceLocation' | 'nearbyContext' | 'fingerprint'> {
  const {
    referenceClause: _referenceClause,
    sourceAgreement: _sourceAgreement,
    sourceLocation: _sourceLocation,
    nearbyContext: _nearbyContext,
    fingerprint: _fingerprint,
    ...rest
  } = match;
  return rest;
}

export async function matchTapClause(input: TapMatchInput): Promise<TapMatchResult> {
  const options = normalizeTapMatchInput(input);
  const validationIssues = validateTapMatchInput(input);
  const analysis = analyzeTapClause(input.text ?? '');
  const manifest = await loadTapRuntimeManifest({ runtimeRoot: options.runtimeRoot });
  const runtimeManifestHash = await loadTapRuntimeManifestHash({ runtimeRoot: options.runtimeRoot });
  const matchId = `TAP_MATCH_${sha256Hex(canonicalJson({ normalizedInputHash: analysis.normalizedInputHash, constraints: input.constraints ?? {}, runtimeImportId: manifest.importId })).slice(0, 32)}`;
  const queryHash = sha256Hex(canonicalJson({ text: input.text, source: input.source, constraints: input.constraints ?? {}, includeReferenceText: options.includeReferenceText, includeFingerprint: options.includeFingerprint }));

  let selection: TapCandidateSelection = {
    primitiveIds: [],
    categoryIds: input.constraints?.categoryIds ?? [],
    anchorTerms: analysis.anchorTerms,
    candidateReferenceCount: 0,
    references: [],
    issues: []
  };
  if (!validationIssues.some((issue) => issue.code === 'EMPTY_INPUT_TEXT' || issue.code === 'INVALID_LIMIT')) selection = await selectTapMatchCandidates(input, analysis);
  const comparisonResults = selection.references.map((reference) => compareTapReference(analysis, reference, selection.primitiveIds, options.includeReferenceText, options.includeFingerprint));
  const matches = comparisonResults.map((result) => result.match).sort((a, b) => b.scores.combinedScore - a.scores.combinedScore || a.tapReferenceId.localeCompare(b.tapReferenceId));
  const issues = [...validationIssues, ...selection.issues, ...comparisonResults.flatMap((result) => result.issues)];
  const lightweightPayload = {
    matchId,
    runtimeImportId: manifest.importId,
    input: { inputHash: analysis.inputHash, normalizedInputHash: analysis.normalizedInputHash, textLength: input.text.length },
    candidateSelection: { primitiveIds: selection.primitiveIds, categoryIds: selection.categoryIds, anchorTerms: selection.anchorTerms, candidateReferenceCount: selection.candidateReferenceCount },
    matches: matches.map(proofMatch),
    issues
  };

  return {
    engine: 'legal_knowledge_base', module: 'tap', operation: 'match', deterministic: true, matchId, runtimeImportId: manifest.importId,
    input: { inputHash: analysis.inputHash, normalizedInputHash: analysis.normalizedInputHash, textLength: input.text.length },
    candidateSelection: { primitiveIds: selection.primitiveIds, categoryIds: selection.categoryIds, anchorTerms: selection.anchorTerms, candidateReferenceCount: selection.candidateReferenceCount },
    matches,
    issues,
    proof: { runtimeManifestHash, queryHash, resultHash: sha256Hex(canonicalJson(lightweightPayload)) }
  };
}
