/**
 * Write-analyze input claimability classifier.
 * Determines whether an input has enough structural material to support
 * lawful analytical claims before the relay is invoked.
 *
 * Multi-signal, deterministic, auditable, engine-owned.
 * This is the authority layer — not a word-count hack.
 */
import { createHash } from 'crypto';

export const CLAIMABILITY_CLASSIFIER_VERSION = '1.0.0';

// ---------------------------------------------------------------------------
// Claimability state
// ---------------------------------------------------------------------------
export type ClaimabilityState = 'CLAIMABLE' | 'NON_CLAIMABLE';

// ---------------------------------------------------------------------------
// Reason codes — stable, auditable vocabulary
// ---------------------------------------------------------------------------
export type ClaimabilityReasonCode =
  | 'INPUT_TOO_SHORT'
  | 'INSUFFICIENT_LEXICAL_MATERIAL'
  | 'FRAGMENT_ONLY_NO_CLAUSE'
  | 'INSUFFICIENT_STRUCTURAL_COMPLEXITY'
  | 'INSUFFICIENT_WITNESSABLE_CONTENT'
  | 'ACKNOWLEDGMENT_ONLY';

// ---------------------------------------------------------------------------
// Metrics — explicit, testable basis for the decision
// ---------------------------------------------------------------------------
export type ClaimabilityMetrics = {
  normalizedLength: number;
  tokenCount: number;
  alphaTokenCount: number;
  uniqueAlphaTokenCount: number;
  clauseCount: number;
  meaningfulCharacterCount: number;
  hasTerminalPunctuation: boolean;
  hasSubjectActionStructure: boolean;
  isAcknowledgmentOnly: boolean;
  isFragmentOnly: boolean;
};

// ---------------------------------------------------------------------------
// Decision object
// ---------------------------------------------------------------------------
export type ClaimabilityDecision = {
  state: ClaimabilityState;
  reasonCodes: ClaimabilityReasonCode[];
  explanation: string;
  metrics: ClaimabilityMetrics;
  classifierVersion: string;
};

// ---------------------------------------------------------------------------
// Receipt — governed proof of the claimability decision
// ---------------------------------------------------------------------------
export type ClaimabilityReceipt = {
  sourceInputHash: string;
  claimabilityReceiptHash: string;
  state: ClaimabilityState;
  reasonCodes: ClaimabilityReasonCode[];
  metrics: ClaimabilityMetrics;
  classifierVersion: string;
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const ACKNOWLEDGMENT_TOKENS = new Set([
  'ok', 'okay', 'yes', 'no', 'yeah', 'yep', 'nope', 'sure', 'thanks',
  'thank', 'hi', 'hey', 'hello', 'bye', 'k', 'kk', 'yea', 'nah',
  'cool', 'great', 'fine', 'good', 'right', 'got', 'it', 'lol',
  'haha', 'hmm', 'hm', 'oh', 'ah', 'uh', 'um', 'wow', 'nice',
]);

const ACTION_VERBS = [
  'send', 'reply', 'approve', 'confirm', 'schedule', 'review', 'decide',
  'submit', 'follow', 'update', 'share', 'discuss', 'connect', 'meet',
  'call', 'talk', 'check', 'look', 'let', 'know', 'want', 'need',
  'think', 'hope', 'plan', 'try', 'help', 'ask', 'tell', 'show',
];

// ---------------------------------------------------------------------------
// Classifier implementation
// ---------------------------------------------------------------------------
function normalize(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

function tokenize(text: string): string[] {
  return text.split(/\s+/).filter(t => t.length > 0);
}

function alphaTokens(tokens: string[]): string[] {
  return tokens.filter(t => /[a-zA-Z]/.test(t));
}

function countClauses(text: string): number {
  // Split on sentence-ending punctuation and clause separators
  const segments = text.split(/[.!?;]+/).map(s => s.trim()).filter(s => s.length > 0);
  return segments.length;
}

function hasTerminalPunctuation(text: string): boolean {
  return /[.!?]$/.test(text.trim());
}

function hasSubjectActionStructure(tokens: string[]): boolean {
  // Check if the token set contains at least one pronoun/noun-like + one action verb
  const pronouns = new Set(['i', 'you', 'we', 'he', 'she', 'they', 'it', 'my', 'your', 'our']);
  const hasPronoun = tokens.some(t => pronouns.has(t.toLowerCase()));
  const hasAction = tokens.some(t => ACTION_VERBS.includes(t.toLowerCase()));
  return hasPronoun && hasAction;
}

function isAcknowledgmentOnly(tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  if (tokens.length > 4) return false;
  return tokens.every(t => ACKNOWLEDGMENT_TOKENS.has(t.toLowerCase().replace(/[^a-z]/g, '')));
}

function meaningfulCharCount(text: string): number {
  return text.replace(/[^a-zA-Z0-9]/g, '').length;
}

function computeMetrics(text: string): ClaimabilityMetrics {
  const normalized = normalize(text);
  const tokens = tokenize(normalized);
  const alpha = alphaTokens(tokens);
  const unique = [...new Set(alpha.map(t => t.toLowerCase()))];

  return {
    normalizedLength: normalized.length,
    tokenCount: tokens.length,
    alphaTokenCount: alpha.length,
    uniqueAlphaTokenCount: unique.length,
    clauseCount: countClauses(normalized),
    meaningfulCharacterCount: meaningfulCharCount(normalized),
    hasTerminalPunctuation: hasTerminalPunctuation(text),
    hasSubjectActionStructure: hasSubjectActionStructure(alpha),
    isAcknowledgmentOnly: isAcknowledgmentOnly(alpha),
    isFragmentOnly: alpha.length > 0 && alpha.length < 4 && !hasTerminalPunctuation(text) && !hasSubjectActionStructure(alpha),
  };
}

function classify(metrics: ClaimabilityMetrics): { state: ClaimabilityState; reasonCodes: ClaimabilityReasonCode[] } {
  const reasons: ClaimabilityReasonCode[] = [];

  // Signal 1: Acknowledgment-only detection (ok, yes, hi, etc.)
  if (metrics.isAcknowledgmentOnly) {
    reasons.push('ACKNOWLEDGMENT_ONLY');
  }

  // Signal 2: Raw length check — extremely short inputs cannot be messages
  if (metrics.normalizedLength < 10) {
    reasons.push('INPUT_TOO_SHORT');
  }

  // Signal 3: Lexical material — need at least 3 unique alphabetic tokens
  if (metrics.uniqueAlphaTokenCount < 3) {
    reasons.push('INSUFFICIENT_LEXICAL_MATERIAL');
  }

  // Signal 4: Clause structure — need at least 1 real clause
  if (metrics.clauseCount < 1 || (metrics.alphaTokenCount < 4 && !metrics.hasTerminalPunctuation)) {
    reasons.push('FRAGMENT_ONLY_NO_CLAUSE');
  }

  // Signal 5: Structural complexity — need enough tokens to form a message
  if (metrics.alphaTokenCount < 4) {
    reasons.push('INSUFFICIENT_STRUCTURAL_COMPLEXITY');
  }

  // Signal 6: Witnessable content — need subject-action structure OR sufficient length
  if (!metrics.hasSubjectActionStructure && metrics.alphaTokenCount < 6) {
    reasons.push('INSUFFICIENT_WITNESSABLE_CONTENT');
  }

  // Decision: NON_CLAIMABLE if 2+ independent signals fire, or if acknowledgment-only
  if (metrics.isAcknowledgmentOnly || reasons.length >= 2) {
    return { state: 'NON_CLAIMABLE', reasonCodes: reasons };
  }

  return { state: 'CLAIMABLE', reasonCodes: [] };
}

function buildExplanation(state: ClaimabilityState, reasons: ClaimabilityReasonCode[], metrics: ClaimabilityMetrics): string {
  if (state === 'CLAIMABLE') {
    return 'Input meets structural sufficiency threshold for lawful analysis.';
  }

  const parts: string[] = [
    'Input does not contain enough structural material to support lawful analytical claims.',
  ];

  if (reasons.includes('ACKNOWLEDGMENT_ONLY')) {
    parts.push('The input appears to be a simple acknowledgment or greeting, not an analyzable message.');
  }
  if (reasons.includes('INPUT_TOO_SHORT')) {
    parts.push(`Input is ${metrics.normalizedLength} characters, below the minimum structural threshold.`);
  }
  if (reasons.includes('INSUFFICIENT_LEXICAL_MATERIAL')) {
    parts.push(`Only ${metrics.uniqueAlphaTokenCount} unique word(s) detected; at least 3 are needed for analysis.`);
  }
  if (reasons.includes('FRAGMENT_ONLY_NO_CLAUSE')) {
    parts.push('No complete clause or sentence structure detected.');
  }
  if (reasons.includes('INSUFFICIENT_STRUCTURAL_COMPLEXITY')) {
    parts.push(`Only ${metrics.alphaTokenCount} word(s) of analyzable content found.`);
  }
  if (reasons.includes('INSUFFICIENT_WITNESSABLE_CONTENT')) {
    parts.push('No subject-action structure detected and insufficient length for structural analysis.');
  }

  return parts.join(' ');
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------
export function classifyWriteAnalyzeClaimability(text: string): ClaimabilityDecision {
  const metrics = computeMetrics(text);
  const { state, reasonCodes } = classify(metrics);
  const explanation = buildExplanation(state, reasonCodes, metrics);

  return {
    state,
    reasonCodes,
    explanation,
    metrics,
    classifierVersion: CLAIMABILITY_CLASSIFIER_VERSION,
  };
}

export function buildClaimabilityReceipt(
  sourceInputHash: string,
  decision: ClaimabilityDecision,
): ClaimabilityReceipt {
  const canonical = JSON.stringify({
    state: decision.state,
    reasonCodes: decision.reasonCodes,
    metrics: decision.metrics,
    classifierVersion: decision.classifierVersion,
  });
  const claimabilityReceiptHash = createHash('sha256').update(canonical).digest('hex');

  return {
    sourceInputHash,
    claimabilityReceiptHash,
    state: decision.state,
    reasonCodes: decision.reasonCodes,
    metrics: decision.metrics,
    classifierVersion: decision.classifierVersion,
  };
}
