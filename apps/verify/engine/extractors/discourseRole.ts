// engine/extractors/discourseRole.ts
// Klaritee Verify — Discourse Role Classifier
// Classifies each evidence span into a discourse role.
// Heuristic classifier — pattern matching, no LLM calls.
// Runs ONCE per document, before interlock evaluation.

import { DISCOURSE_ROLE } from "@/engine/config/detectorRegistry";
import type { DiscourseRoleType } from "@/engine/config/detectorRegistry";
import type { RawFlag, EvidenceSpan } from "@/engine/config/types";

// ─── PATTERN LIBRARIES ─────────────────────────────────────────

const LOGISTICS_PATTERNS: RegExp[] = [
  /\b\d{1,2}:\d{2}\s*(a\.?m\.?|p\.?m\.?|AM|PM)\b/i,
  /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
  /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}/i,
  /\b(join|attend|convene|disband|reconvene|open|close|break)\b.*\b(at|from|until|on)\b/i,
  /\b(schedule|agenda|session|registration|doors?\s+open)\b/i,
  /\bwe\s+will\s+(have|meet|take|disband|reconvene|open)\b/i,
  /\b(available\s+for\s+sale|copies\s+available|on\s+sale)\b/i,
  /\bp\.?\s*m\.?\s*\.?\s*(but|and|on|until)/i,
];

const QUOTE_PATTERNS: RegExp[] = [
  /^[""\u201C].+[""\u201D]$/,
  /\b(he|she|they|pete|warren|charlie)\s+(said|replied|added|told|asked)/i,
  /[""\u201C][^"""\u201C\u201D]{10,}[""\u201D]/,
  /:\s*[""\u201C]/,
];

const ANECDOTE_PATTERNS: RegExp[] = [
  /\blet\s+me\s+(tell|share|pause|describe)\b/i,
  /\bI\s+(first\s+heard|met|received|learned|remember|checked)\b/i,
  /\b(the\s+story\s+of|the\s+remarkable\s+story)\b/i,
  /\b(years?\s+ago|back\s+in\s+\d{4}|in\s+my\s+early)\b/i,
  /\b(we\s+went\s+to\s+dinner|picked\s+myself\s+off\s+the\s+floor)\b/i,
  /\b(lived\s+happily\s+ever\s+after|shot\s+the\s+lights\s+out)\b/i,
  /\b(my\s+friend|a\s+man\s+I\s+knew|someone\s+I)\b/i,
];

const TABLE_DATA_PATTERNS: RegExp[] = [
  /\.\s*\.\s*\.\s*\.\s*\./,
  /\$[\d,]+\s+\$[\d,]+/,
  /\d+\.\d+%?\s+\d+\.\d+%?/,
  /^\s*\d{4}\s+\.+/,
  /\(in\s+\$\s*millions?\)/i,
  /\.\s*\.\s*\.\s*\$\s*[\d,]+/,
];

const FORECAST_PATTERNS: RegExp[] = [
  /\b(will\s+likely|is\s+likely\s+to|expect|anticipate|project|forecast)\b/i,
  /\b(going\s+forward|in\s+the\s+future|over\s+time|someday)\b/i,
  /\b(we\s+believe|I\s+expect|I\s+predict|we\s+anticipate)\b/i,
  /\b(inevitable|unstoppable|will\s+continue)\b/i,
  /\b(for\s+(many\s+)?decades?\s+to\s+come)\b/i,
];

const OPINION_PATTERNS: RegExp[] = [
  /\bI('ve|\s+have)\s+observed\b/i,
  /\b(in\s+my\s+(view|opinion|experience|judgment))\b/i,
  /\b(I\s+believe|we\s+think|we\s+believe|I\s+like|we\s+like)\b/i,
  /\b(my\s+bet\s+is|I\s+suspect|I\s+have\s+suspicions)\b/i,
  /\b(it\s+seems?\s+to\s+me|I\s+would\s+say)\b/i,
];

const RISK_DISCLOSURE_PATTERNS: RegExp[] = [
  /\b(risk|danger|exposure|vulnerability|threat|hazard)\b/i,
  /\b(could\s+occur|may\s+happen|no\s+guarantee|cannot\s+ensure)\b/i,
  /\b(staggering.*loss|catastroph|devastating|worst.case)\b/i,
  /\b(we\s+are\s+not\s+deterred|it's\s+our\s+job\s+to)\b.*\b(risk|loss|damage)\b/i,
  /\b(climate\s+change|wildfires?|hurricanes?|tornadoes?)\b/i,
];

const FIDUCIARY_ALIGNMENT_PATTERNS: RegExp[] = [
  /\b(my\s+family'?s?\s+(savings|money|investment|wealth))\b/i,
  /\b(your\s+\(and\s+my\s+family'?s?\))\b/i,
  /\b(if\s+you\s+lose\s+money.*so\s+do\s+we)\b/i,
  /\b(skin\s+in\s+the\s+game|co-invest|alongside\s+shareholders)\b/i,
  /\b(trusting\s+you\s+with\s+our\s+savings)\b/i,
  /\b(we\s+do\s+not\s+use\s+options)\b/i,
  /\b(if\s+our\s+positions\s+were\s+reversed)\b/i,
];

const HUMOR_PATTERNS: RegExp[] = [
  /\b(sob|ha|haha|lol)\b/i,
  /\b(I\s+can't\s+remember\s+why|seems?\s+like\s+a\s+bad\s+dream)\b/i,
  /\b(picked\s+myself\s+off\s+the\s+floor)\b/i,
  /\b(I\s+will\s+be\s+sleeping)\b/i,
  /\b(hitting.*on\s+her|one-ups\s+me)\b/i,
  /\b(good-looking|dazzling\s+result|Scarlett\s+O'Hara)\b/i,
];

// ─── HELPERS ────────────────────────────────────────────────────

function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((p) => p.test(text));
}

function containsFinancialClaim(text: string): boolean {
  return /\$[\d,]+|\d+(\.\d+)?%|\b(billion|million|trillion|earnings|revenue|profit)\b/i.test(text);
}

function containsWarningTone(text: string): boolean {
  return /\b(could|may|might|someday|no\s+guarantee|cannot|staggering|catastroph)\b/i.test(text);
}

function isPastTense(text: string): boolean {
  const pastMarkers = (text.match(/\b(was|were|had|did|made|went|came|took|found|received)\b/gi) || []).length;
  const futureMarkers = (text.match(/\b(will|shall|expect|anticipate|predict|plan|intend)\b/gi) || []).length;
  return pastMarkers > futureMarkers && futureMarkers === 0;
}

// ─── CLASSIFIER ─────────────────────────────────────────────────

export function classifySpan(span: EvidenceSpan): DiscourseRoleType {
  const text = span.text || "";
  const meta = span.metadata || {};

  // Priority 1: Structural metadata
  if (meta.isInTable || meta.isTabular) return DISCOURSE_ROLE.TABLE_DATA;

  // Priority 2: Pattern matching (ordered by specificity)
  if (matchesAny(text, TABLE_DATA_PATTERNS)) return DISCOURSE_ROLE.TABLE_DATA;
  if (matchesAny(text, LOGISTICS_PATTERNS) && !containsFinancialClaim(text)) return DISCOURSE_ROLE.LOGISTICS;
  if (matchesAny(text, QUOTE_PATTERNS)) return DISCOURSE_ROLE.QUOTE;
  if (matchesAny(text, HUMOR_PATTERNS)) return DISCOURSE_ROLE.HUMOR;
  if (matchesAny(text, FIDUCIARY_ALIGNMENT_PATTERNS)) return DISCOURSE_ROLE.FIDUCIARY_ALIGNMENT;
  if (matchesAny(text, RISK_DISCLOSURE_PATTERNS) && containsWarningTone(text)) return DISCOURSE_ROLE.RISK_DISCLOSURE;
  if (matchesAny(text, ANECDOTE_PATTERNS)) return DISCOURSE_ROLE.ANECDOTE;
  if (matchesAny(text, FORECAST_PATTERNS) && !isPastTense(text)) return DISCOURSE_ROLE.FORECAST;
  if (matchesAny(text, OPINION_PATTERNS)) return DISCOURSE_ROLE.OPINION;

  return DISCOURSE_ROLE.FACT_CLAIM;
}

export function classifyAllSpans(flags: RawFlag[]): RawFlag[] {
  for (const flag of flags) {
    if (flag.spans && flag.spans.length > 0) {
      for (const span of flag.spans) {
        span.discourseRole = classifySpan(span);
      }
      // Flag-level role = primary (first) span's role
      (flag as any).discourseRole = flag.spans[0].discourseRole;
    } else {
      (flag as any).discourseRole = DISCOURSE_ROLE.UNKNOWN;
    }
  }
  return flags;
}