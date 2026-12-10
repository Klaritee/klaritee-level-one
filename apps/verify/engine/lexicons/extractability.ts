// engine/lexicons/extractability.ts
// Lexicon for per-sentence extractability / quotability risk scoring
// Determines how dangerous a sentence is if pulled out of context

// =============================================================================
// CERTAINTY BOOSTERS — raise extractability
// =============================================================================

/**
 * Words/phrases that make a sentence sound definitive and quotable.
 * These increase standalone impact when isolated.
 */
export const CERTAINTY_WORDS = [
  "will",
  "must",
  "always",
  "never",
  "every",
  "all",
  "none",
  "no one",
  "everyone",
  "absolutely",
  "certainly",
  "undoubtedly",
  "unquestionably",
  "clearly",
  "obviously",
  "without question",
  "without doubt",
  "guaranteed",
  "guarantee",
  "ensures",
  "ensure",
  "proves",
  "proven",
  "definitively",
  "inevitably",
  "impossible",
  "undeniable",
  "irrefutable",
  "indisputable",
  "conclusively",
  "permanently",
  "eliminates",
  "eliminate",
  "eradicate",
  "is over",
  "has ended",
  "no longer",
  "the fact is",
  "the reality is",
  "the truth is",
  "make no mistake",
  "there is no",
  "beyond dispute",
  "beyond question",
] as const;

// =============================================================================
// SUPERLATIVE / EXTREME LANGUAGE — raise extractability
// =============================================================================

export const SUPERLATIVE_WORDS = [
  "best",
  "worst",
  "largest",
  "smallest",
  "fastest",
  "greatest",
  "leading",
  "dominant",
  "unprecedented",
  "revolutionary",
  "transformative",
  "game-changing",
  "first-ever",
  "only",
  "unique",
  "unmatched",
  "unparalleled",
  "superior",
  "inferior",
  "catastrophic",
  "devastating",
  "massive",
  "enormous",
  "trivial",
  "negligible",
  "critical",
  "existential",
] as const;

// =============================================================================
// HEDGE WORDS — reduce extractability
// =============================================================================

/**
 * Qualifiers that soften a claim's standalone impact.
 * Sentences with hedges are less dangerous when extracted.
 */
export const HEDGE_WORDS = [
  "may",
  "might",
  "could",
  "possibly",
  "potentially",
  "perhaps",
  "likely",
  "unlikely",
  "probably",
  "approximately",
  "roughly",
  "about",
  "around",
  "estimated",
  "suggests",
  "indicates",
  "appears",
  "seems",
  "tends",
  "generally",
  "typically",
  "often",
  "sometimes",
  "occasionally",
  "in some cases",
  "under certain conditions",
  "depending on",
  "to some extent",
  "partially",
  "somewhat",
  "relatively",
  "largely",
  "mostly",
  "arguably",
  "conceivably",
  "we believe",
  "we expect",
  "we anticipate",
  "in our view",
  "in our assessment",
  "preliminary",
  "initial",
  "early",
] as const;

// =============================================================================
// CONDITIONAL LANGUAGE — reduce extractability
// =============================================================================

export const CONDITIONAL_PHRASES = [
  "if ",
  "assuming",
  "provided that",
  "subject to",
  "contingent on",
  "contingent upon",
  "in the event that",
  "in the event of",
  "should ",
  "unless",
  "except when",
  "except where",
  "when and if",
  "to the extent that",
  "insofar as",
  "barring",
  "absent",
  "pending",
  "conditional on",
  "conditional upon",
  "dependent on",
  "dependent upon",
] as const;

// =============================================================================
// CONTEXT-DEPENDENCY MARKERS — reduce extractability
// =============================================================================

/**
 * Phrases that signal a sentence depends on surrounding context.
 * These make a sentence less dangerous when isolated because
 * the reader recognizes it's part of a larger argument.
 */
export const CONTEXT_DEPENDENCY_PHRASES = [
  "as noted above",
  "as mentioned",
  "as discussed",
  "as described",
  "as outlined",
  "as shown",
  "as indicated",
  "see above",
  "see below",
  "per the",
  "per our",
  "building on",
  "this builds on",
  "following from",
  "in light of the above",
  "in this context",
  "in that context",
  "given the above",
  "given these",
  "with this in mind",
  "with that said",
  "accordingly",
  "consequently",
  "as a result",
  "for this reason",
  "for these reasons",
  "the former",
  "the latter",
  "respectively",
  "this approach",
  "this analysis",
  "this finding",
  "these findings",
  "this section",
  "the previous",
  "the following",
  "the aforementioned",
] as const;

// =============================================================================
// ATTRIBUTION MARKERS — slight reduction
// =============================================================================

/**
 * Sentences with clear attribution are slightly less extractable
 * because the source is visible when quoted.
 */
export const ATTRIBUTION_PHRASES = [
  "according to",
  "based on",
  "citing",
  "as reported by",
  "per ",
  "sourced from",
  "data from",
  "analysis by",
  "research by",
  "study by",
  "findings from",
  "published by",
  "released by",
] as const;