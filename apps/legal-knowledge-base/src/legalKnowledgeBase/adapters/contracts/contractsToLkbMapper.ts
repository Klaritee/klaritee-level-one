import type { LegalKnowledgeBaseMatchInput } from '../../core/legalKnowledgeBaseTypes.js';
import type { ContractClauseLike, ContractFindingLike, ContractFindingOccurrence, ContractsLegalBaselineInput, ContractsLkbTarget, ContractSourceSpan } from './contractsAdapterTypes.js';

const DEFAULT_LIMIT_PER_TARGET = 5;
const DEFAULT_TOTAL_LIMIT = 25;

const PRIMITIVE_HINTS: Array<{ patterns: string[]; primitiveIds: string[] }> = [
  { patterns: ['limitation', 'liability', 'liability_cap', 'cap_on_liability'], primitiveIds: ['TAP_PRIM_LIMITATION_OF_LIABILITY', 'TAP_PRIM_CAP_ON_LIABILITY'] },
  { patterns: ['indemnity', 'indemnification', 'indemnify'], primitiveIds: ['TAP_PRIM_INDEMNIFICATION'] },
  { patterns: ['assignment', 'anti_assignment'], primitiveIds: ['TAP_PRIM_ASSIGNMENT'] },
  { patterns: ['change_of_control', 'change of control'], primitiveIds: ['TAP_PRIM_CHANGE_OF_CONTROL'] },
  { patterns: ['governing_law', 'governing law'], primitiveIds: ['TAP_PRIM_GOVERNING_LAW'] },
  { patterns: ['termination'], primitiveIds: ['TAP_PRIM_TERMINATION'] },
  { patterns: ['confidentiality', 'confidential'], primitiveIds: ['TAP_PRIM_CONFIDENTIALITY'] },
  { patterns: ['audit', 'audit_rights'], primitiveIds: ['TAP_PRIM_AUDIT_RIGHTS'] },
  { patterns: ['insurance'], primitiveIds: ['TAP_PRIM_INSURANCE'] }
];

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function primitiveHintsForFinding(finding?: ContractFindingLike): string[] | undefined {
  if (!finding) return undefined;
  const haystack = [finding.code, finding.reasonCode, finding.contractCategory, ...(finding.tags ?? [])]
    .filter((value): value is string => Boolean(value))
    .map((value) => value.toLowerCase());
  const primitiveIds = PRIMITIVE_HINTS.flatMap((hint) => hint.patterns.some((pattern) => haystack.some((value) => value === pattern || value.includes(pattern))) ? hint.primitiveIds : []);
  return primitiveIds.length > 0 ? unique(primitiveIds) : undefined;
}

function baseInput(
  input: ContractsLegalBaselineInput,
  text: string,
  clauseId: string | undefined,
  sourceSpan: ContractSourceSpan | undefined,
  finding?: ContractFindingLike,
  explicitPrimitiveIds?: string[]
): LegalKnowledgeBaseMatchInput {
  const primitiveIds = explicitPrimitiveIds?.length
    ? unique(explicitPrimitiveIds)
    : primitiveHintsForFinding(finding);

  return {
    module: 'tap',
    operation: 'match',
    text,
    source: { sourceEngine: 'contracts', runId: input.runId, clauseId, sourceSpan },
    constraints: {
      ...(primitiveIds ? { primitiveIds } : {}),
      limitPerPrimitive: input.options?.limitPerTarget ?? DEFAULT_LIMIT_PER_TARGET,
      totalLimit: input.options?.totalLimit ?? DEFAULT_TOTAL_LIMIT,
      ...(input.runtimeRoot ? { runtimeRoot: input.runtimeRoot } : {})
    },
    includeReferenceText: input.options?.includeReferenceText ?? false,
    includeFingerprint: input.options?.includeFingerprint ?? false
  };
}

export function buildLkbMatchInputFromClause(input: ContractsLegalBaselineInput, clause: ContractClauseLike): LegalKnowledgeBaseMatchInput {
  return baseInput(input, clause.text, clause.clauseId, clause.sourceSpan, undefined, clause.primitiveIds);
}

export function buildLkbMatchInputFromFindingOccurrence(input: ContractsLegalBaselineInput, finding: ContractFindingLike, occurrence: ContractFindingOccurrence): LegalKnowledgeBaseMatchInput {
  return baseInput(input, occurrence.text, undefined, { start: occurrence.start, end: occurrence.end, text: occurrence.text }, finding);
}

export function buildContractsLegalBaselineTargets(input: ContractsLegalBaselineInput): ContractsLkbTarget[] {
  const clauseTargets = (input.clauses ?? []).map((clause) => ({
    targetType: 'clause' as const,
    targetId: clause.clauseId,
    clauseId: clause.clauseId,
    text: clause.text,
    sourceSpan: clause.sourceSpan,
    lkbInput: buildLkbMatchInputFromClause(input, clause)
  }));

  const findingTargets = (input.findings ?? []).flatMap((finding, findingIndex) => {
    if (finding.occurrences?.length) {
      return finding.occurrences.map((occurrence) => ({
        targetType: 'finding_occurrence' as const,
        targetId: occurrence.id,
        findingCode: finding.code,
        text: occurrence.text,
        sourceSpan: { start: occurrence.start, end: occurrence.end, text: occurrence.text },
        lkbInput: buildLkbMatchInputFromFindingOccurrence(input, finding, occurrence)
      }));
    }
    return (finding.evidence ?? []).map((evidence, evidenceIndex) => ({
      targetType: 'finding_occurrence' as const,
      targetId: `${finding.code || `finding_${findingIndex}`}:evidence:${evidenceIndex}`,
      findingCode: finding.code,
      text: evidence,
      lkbInput: baseInput(input, evidence, undefined, undefined, finding)
    }));
  });

  return [...clauseTargets, ...findingTargets];
}
