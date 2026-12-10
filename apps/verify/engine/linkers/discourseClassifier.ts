// engine/linkers/discourseClassifier.ts
// ============================================================
// KLARITEE VERIFY — DISCOURSE ROLE CLASSIFIER
// Light heuristic layer that classifies each sentence's role.
// Used by the interlock engine to suppress/downgrade detectors
// based on what kind of statement a flagged span is.
//
// Intentionally simple — pattern matching, not NLP.
// Goal is 80% accuracy at near-zero latency.
// ============================================================

import type { CalibrationDiscourseRole } from '../config/types';

// --- Token Patterns ---

const FORECAST_TOKENS = [
  'will ', 'expect', 'anticipat', 'project', 'forecast', 'outlook',
  'looking ahead', 'going forward', 'in the future', 'plan to',
  'intend to', 'aim to', 'target', 'guidance', 'on track to',
];

const OPINION_TOKENS = [
  'we believe', 'in our view', 'we think', 'i believe', 'in my opinion',
  'arguably', 'it seems', 'appears to', 'likely', 'probably',
];

const ANECDOTE_TOKENS = [
  'for example', 'for instance', 'one customer', 'i remember',
  'a client told', 'in one case', 'story of', 'anecdote',
  'when i was', 'a colleague', 'reminds me of',
];

const QUOTE_PATTERNS = [
  /^["'\u201C\u201D].*["'\u201C\u201D]$/,
  /said\s*[,:]\s*["'\u201C]/,
  /according to .* ["'\u201C]/,
  /^\s*[-\u2013\u2014]\s*["'\u201C]/,
];

const LOGISTICS_TOKENS = [
  'schedule', 'agenda', 'location:', 'time:', 'date:', 'room ',
  'dial-in', 'conference', 'attachment', 'enclosed', 'please find',
  'rsvp', 'deadline:', 'due date',
];

const HUMOR_TOKENS = [
  'joke', 'kidding', 'tongue-in-cheek', 'laugh', 'haha', 'lol',
  'humor', 'satire', 'ironic', 'sarcast',
];

const TABLE_PATTERN = /^[\s]*[\|\t].*[\|\t]/;
const NUMBER_DENSE_PATTERN = /\d+.*\d+.*\d+.*\d+/;

// Phase 1: financial performance detection
const FINANCIAL_PERF_TOKENS = [
  'roi', 'return on investment', 'revenue impact', 'cost savings',
  'margin improvement', 'profit', 'earnings per share', 'ebitda',
  'free cash flow', '% return', 'payback period', 'irr',
  'net present value', 'npv', 'total shareholder return', 'tsr',
  'cost reduction', 'revenue growth',
];

const PRODUCT_CAPABILITY_TOKENS = [
  'uptime', 'latency', 'throughput', 'data points per',
  'transactions per', 'response time', 'availability',
  'sla', 'processing speed', 'bandwidth', 'requests per',
];

/**
 * Classify a sentence into a discourse role.
 * Priority: TABLE > QUOTE > LOGISTICS > HUMOR > FINANCIAL_PERF > PRODUCT_CAP > FORECAST > OPINION > ANECDOTE > FACT_CLAIM
 */
export function classifyDiscourseRole(sentence: string): CalibrationDiscourseRole {
  const lower = sentence.toLowerCase().trim();

  if (TABLE_PATTERN.test(sentence) || (NUMBER_DENSE_PATTERN.test(sentence) && sentence.includes('\t'))) {
    return 'TABLE_DATA';
  }

  for (const pattern of QUOTE_PATTERNS) {
    if (pattern.test(sentence.trim())) return 'QUOTE';
  }

  if (LOGISTICS_TOKENS.some(t => lower.includes(t))) return 'LOGISTICS';
  if (HUMOR_TOKENS.some(t => lower.includes(t))) return 'HUMOR_FIGURATIVE';
  if (FINANCIAL_PERF_TOKENS.some(t => lower.includes(t))) return 'FINANCIAL_PERFORMANCE';
  if (PRODUCT_CAPABILITY_TOKENS.some(t => lower.includes(t))) return 'PRODUCT_CAPABILITY';
  if (FORECAST_TOKENS.some(t => lower.includes(t))) return 'FORECAST';
  if (OPINION_TOKENS.some(t => lower.includes(t))) return 'OPINION';
  if (ANECDOTE_TOKENS.some(t => lower.includes(t))) return 'ANECDOTE';

  return 'FACT_CLAIM';
}

/**
 * Classify all sentences in a document.
 */
export function classifyDocument(sentences: string[]): CalibrationDiscourseRole[] {
  return sentences.map(classifyDiscourseRole);
}
