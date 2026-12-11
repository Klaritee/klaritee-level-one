import type { ContractSourceSpan, ContractsLegalBaselineIssue } from './contractsAdapterTypes.js';

export function isValidSourceSpan(span: ContractSourceSpan | undefined): boolean {
  if (!span) return true;
  return Number.isInteger(span.start) && Number.isInteger(span.end) && span.start >= 0 && span.end >= span.start && typeof span.text === 'string';
}

export function invalidSourceSpanIssue(targetType: 'clause' | 'finding_occurrence', targetId: string, clauseId?: string, findingCode?: string): ContractsLegalBaselineIssue {
  return { code: 'INVALID_SOURCE_SPAN', message: `Invalid source span for ${targetType} ${targetId}.`, targetType, targetId, clauseId, findingCode };
}
