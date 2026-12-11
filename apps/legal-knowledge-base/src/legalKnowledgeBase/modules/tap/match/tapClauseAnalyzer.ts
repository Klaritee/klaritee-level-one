import { canonicalJson } from '../../../core/canonicalize.js';
import { sha256Hex } from '../../../core/hash.js';
import { TAP_PRIMITIVES } from '../primitiveRegistry.js';
import type { TapClauseAnalysis, TapClauseFingerprint } from './tapMatchTypes.js';

const TERM_SETS = {
  modalTerms: ['shall', 'must', 'may', 'will', 'should', 'can'],
  negationTerms: ['no', 'not', 'never', 'none', 'without', 'excluding', 'except'],
  monetaryTerms: ['$', 'dollar', 'dollars', 'fee', 'fees', 'amount', 'payment', 'paid', 'cap', 'maximum', 'aggregate'],
  timeTerms: ['day', 'days', 'month', 'months', 'year', 'years', 'term', 'expiration', 'termination', 'notice'],
  obligationTerms: ['obligation', 'obligations', 'liable', 'liability', 'responsible', 'indemnify', 'defend', 'comply'],
  exceptionTerms: ['except', 'excluding', 'excluded', 'carve-out', 'carveout', 'notwithstanding', 'unless'],
  partyReferenceTerms: ['party', 'parties', 'customer', 'supplier', 'company', 'licensee', 'licensor', 'affiliate']
} as const;

export function normalizeTapMatchText(text: string): string {
  return text.toLowerCase().replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^a-z0-9$%.'-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function tokens(normalizedText: string): string[] {
  return normalizedText ? normalizedText.split(' ').filter(Boolean) : [];
}

function containsTerm(normalizedText: string, term: string): boolean {
  const normalizedTerm = normalizeTapMatchText(term);
  if (!normalizedTerm) return false;
  if (normalizedTerm.length <= 2 || normalizedTerm.includes(' ')) return normalizedText.includes(normalizedTerm);
  return new RegExp(`(^|[^a-z0-9])${normalizedTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(normalizedText);
}

export function findTerms(normalizedText: string, terms: readonly string[]): string[] {
  return [...new Set(terms.filter((term) => containsTerm(normalizedText, term)).map(normalizeTapMatchText))].sort();
}

export function analyzeTapClause(text: string): TapClauseAnalysis {
  const normalizedText = normalizeTapMatchText(text);
  const tokenList = tokens(normalizedText);
  const uniqueTokens = [...new Set(tokenList)].sort();
  const allPrimitiveAnchors = TAP_PRIMITIVES.flatMap((primitive) => [...primitive.requiredAnchors, ...primitive.optionalAnchors, ...primitive.exclusionAnchors]);
  const fingerprint: TapClauseFingerprint = {
    hash: sha256Hex(canonicalJson({ normalizedText })),
    tokenCount: tokenList.length,
    sentenceCount: Math.max(0, text.split(/[.!?]+/).map((part) => part.trim()).filter(Boolean).length),
    tokens: tokenList,
    uniqueTokens,
    modalTerms: findTerms(normalizedText, TERM_SETS.modalTerms),
    negationTerms: findTerms(normalizedText, TERM_SETS.negationTerms),
    monetaryTerms: findTerms(normalizedText, TERM_SETS.monetaryTerms),
    timeTerms: findTerms(normalizedText, TERM_SETS.timeTerms),
    obligationTerms: findTerms(normalizedText, TERM_SETS.obligationTerms),
    exceptionTerms: findTerms(normalizedText, TERM_SETS.exceptionTerms),
    partyReferenceTerms: findTerms(normalizedText, TERM_SETS.partyReferenceTerms),
    hasMonetaryTerm: false,
    hasTimeTerm: false,
    hasExceptionTerm: false
  };
  fingerprint.hasMonetaryTerm = fingerprint.monetaryTerms.length > 0;
  fingerprint.hasTimeTerm = fingerprint.timeTerms.length > 0;
  fingerprint.hasExceptionTerm = fingerprint.exceptionTerms.length > 0;
  return {
    normalizedText,
    inputHash: sha256Hex(text),
    normalizedInputHash: sha256Hex(normalizedText),
    fingerprint,
    anchorTerms: findTerms(normalizedText, allPrimitiveAnchors),
    modalTerms: fingerprint.modalTerms,
    negationTerms: fingerprint.negationTerms,
    monetaryTerms: fingerprint.monetaryTerms,
    timeTerms: fingerprint.timeTerms,
    obligationTerms: fingerprint.obligationTerms,
    exceptionTerms: fingerprint.exceptionTerms,
    partyReferenceTerms: fingerprint.partyReferenceTerms
  };
}

export const tapMatchContainsTerm = containsTerm;
