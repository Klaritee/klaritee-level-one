import { TAP_PRIMITIVES } from '../primitiveRegistry.js';
import type { TapMatchInput, TapMatchIssue } from './tapMatchTypes.js';

export const TAP_MATCH_DEFAULT_LIMIT_PER_PRIMITIVE = 10;
export const TAP_MATCH_DEFAULT_TOTAL_LIMIT = 25;

export function normalizeTapMatchInput(input: TapMatchInput): Required<Pick<TapMatchInput, 'includeReferenceText' | 'includeFingerprint'>> & { limitPerPrimitive: number; totalLimit: number; runtimeRoot?: string } {
  return {
    includeReferenceText: input.includeReferenceText ?? false,
    includeFingerprint: input.includeFingerprint ?? false,
    limitPerPrimitive: input.constraints?.limitPerPrimitive ?? TAP_MATCH_DEFAULT_LIMIT_PER_PRIMITIVE,
    totalLimit: input.constraints?.totalLimit ?? TAP_MATCH_DEFAULT_TOTAL_LIMIT,
    runtimeRoot: input.constraints?.runtimeRoot
  };
}

export function validateTapMatchInput(input: TapMatchInput): TapMatchIssue[] {
  const options = normalizeTapMatchInput(input);
  const issues: TapMatchIssue[] = [];
  if (!input.text || !input.text.trim()) issues.push({ code: 'EMPTY_INPUT_TEXT', message: 'Input text must not be empty.' });
  if (!Number.isInteger(options.limitPerPrimitive) || options.limitPerPrimitive <= 0) issues.push({ code: 'INVALID_LIMIT', message: 'constraints.limitPerPrimitive must be a positive integer.', key: 'limitPerPrimitive' });
  if (!Number.isInteger(options.totalLimit) || options.totalLimit <= 0) issues.push({ code: 'INVALID_LIMIT', message: 'constraints.totalLimit must be a positive integer.', key: 'totalLimit' });
  const knownPrimitiveIds = new Set(TAP_PRIMITIVES.map((primitive) => primitive.primitiveId));
  for (const primitiveId of input.constraints?.primitiveIds ?? []) {
    if (!knownPrimitiveIds.has(primitiveId)) issues.push({ code: 'UNKNOWN_PRIMITIVE_ID', message: `Unknown primitive ID: ${primitiveId}.`, key: primitiveId });
  }
  return issues;
}
