import type { TapQueryInput, TapQueryIssue } from './tapQueryTypes.js';

export const TAP_QUERY_DEFAULT_LIMIT = 25;
export const TAP_QUERY_DEFAULT_OFFSET = 0;

export interface NormalizedTapQueryOptions {
  limit: number;
  offset: number;
  includeText: boolean;
  includeFingerprint: boolean;
  issues: TapQueryIssue[];
}

export function normalizeTapQueryOptions(input: TapQueryInput): NormalizedTapQueryOptions {
  const issues: TapQueryIssue[] = [];
  let limit = input.limit ?? TAP_QUERY_DEFAULT_LIMIT;
  let offset = input.offset ?? TAP_QUERY_DEFAULT_OFFSET;

  if (!Number.isInteger(limit) || limit < 0) {
    issues.push({ code: 'INVALID_LIMIT', message: 'limit must be a non-negative integer.' });
    limit = TAP_QUERY_DEFAULT_LIMIT;
  }
  if (!Number.isInteger(offset) || offset < 0) {
    issues.push({ code: 'INVALID_OFFSET', message: 'offset must be a non-negative integer.' });
    offset = TAP_QUERY_DEFAULT_OFFSET;
  }

  return {
    limit,
    offset,
    includeText: input.includeText ?? false,
    includeFingerprint: input.includeFingerprint ?? false,
    issues
  };
}
