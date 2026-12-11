import type { LegalKnowledgeBaseIssue, LegalKnowledgeBaseQueryInput, LegalKnowledgeBaseQueryType } from './legalKnowledgeBaseTypes.js';

const SUPPORTED_MODULES = new Set<string>(['tap']);
const SUPPORTED_QUERY_TYPES = new Set<string>(['primitive', 'category', 'contract', 'anchor', 'reference']);

export function isSupportedLegalKnowledgeBaseModule(module: string): module is 'tap' {
  return SUPPORTED_MODULES.has(module);
}

export function isSupportedLegalKnowledgeBaseQueryType(queryType: string): queryType is LegalKnowledgeBaseQueryType {
  return SUPPORTED_QUERY_TYPES.has(queryType);
}

function isInvalidNonNegativeInteger(value: unknown): boolean {
  return value !== undefined && (!Number.isInteger(value) || typeof value !== 'number' || value < 0);
}

function isInvalidPositiveInteger(value: unknown): boolean {
  return value !== undefined && (!Number.isInteger(value) || typeof value !== 'number' || value <= 0);
}

export function validateLegalKnowledgeBaseQueryInput(input: LegalKnowledgeBaseQueryInput): LegalKnowledgeBaseIssue[] {
  const module = input.module ?? 'tap';
  const issues: LegalKnowledgeBaseIssue[] = [];
  if (!isSupportedLegalKnowledgeBaseModule(module)) issues.push({ code: 'UNSUPPORTED_MODULE', message: `Unsupported Legal Knowledge Base module: ${module}.`, module });
  if (!isSupportedLegalKnowledgeBaseQueryType(input.queryType)) issues.push({ code: 'UNSUPPORTED_QUERY_TYPE', message: `Unsupported Legal Knowledge Base query type: ${input.queryType}.`, module, queryType: input.queryType });
  if (typeof input.value !== 'string' || input.value.trim().length === 0) issues.push({ code: 'MISSING_QUERY_VALUE', message: 'Query value is required.', module, queryType: input.queryType });
  if (isInvalidPositiveInteger(input.limit)) issues.push({ code: 'INVALID_LIMIT', message: 'Limit must be a positive integer when provided.', module });
  if (isInvalidNonNegativeInteger(input.offset)) issues.push({ code: 'INVALID_OFFSET', message: 'Offset must be a non-negative integer when provided.', module });
  return sortLegalKnowledgeBaseIssues(issues);
}

export function validateLegalKnowledgeBaseMatchInput(input: { module?: string; text?: string; constraints?: { limitPerPrimitive?: number; totalLimit?: number } }): LegalKnowledgeBaseIssue[] {
  const module = input.module ?? 'tap';
  const issues: LegalKnowledgeBaseIssue[] = [];
  if (!isSupportedLegalKnowledgeBaseModule(module)) issues.push({ code: 'UNSUPPORTED_MODULE', message: `Unsupported Legal Knowledge Base module: ${module}.`, module });
  if (typeof input.text !== 'string' || input.text.trim().length === 0) issues.push({ code: 'EMPTY_MATCH_TEXT', message: 'Match text is required.', module });
  if (isInvalidPositiveInteger(input.constraints?.limitPerPrimitive) || isInvalidPositiveInteger(input.constraints?.totalLimit)) issues.push({ code: 'INVALID_LIMIT', message: 'Match limits must be positive integers when provided.', module });
  return sortLegalKnowledgeBaseIssues(issues);
}

export function wrapRoutedModuleIssues(module: string, routedIssues: unknown[] | undefined): LegalKnowledgeBaseIssue[] {
  return (routedIssues ?? []).map((routedIssue) => ({ code: 'ROUTED_MODULE_ISSUE' as const, message: `Routed module ${module} returned an issue.`, module, routedIssue }));
}

export function sortLegalKnowledgeBaseIssues(issues: LegalKnowledgeBaseIssue[]): LegalKnowledgeBaseIssue[] {
  return [...issues].sort((a, b) => `${a.code}:${a.module ?? ''}:${a.queryType ?? ''}:${a.key ?? ''}:${JSON.stringify(a.routedIssue ?? '')}`.localeCompare(`${b.code}:${b.module ?? ''}:${b.queryType ?? ''}:${b.key ?? ''}:${JSON.stringify(b.routedIssue ?? '')}`));
}
