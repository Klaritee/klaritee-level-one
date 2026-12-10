// app/lib/verify/lenses/contract/intent/matchIntent.ts
// Deterministic intent matching — keyword overlap + semantic alignment, no LLM.

import type {
  IntentModel,
  IntentMatchResult,
  IntentStatement,
  ContractModel,
  ContractFinding,
} from "../types";

// ─── Conflict mappings ──────────────────────────────────────
// Maps intent keywords to finding codes that contradict them.
const CONFLICT_MAP: Array<{ keywords: RegExp; codes: string[] }> = [
  {
    keywords: /\b(pay(?:ment)?\s+after\s+delivery|pay\s+on\s+(?:delivery|completion|acceptance))\b/i,
    codes: [
      "CONTRACT_DELIVERABLE_PAYMENT_MISMATCH",
      "CONTRACT_PAYMENT_FRONTLOAD_RISK",
      "CONTRACT_EVENT_SEQUENCE_FAILURE",
    ],
  },
  {
    keywords: /\b(vendor\s+(?:liable|responsible)\s+(?:for\s+)?(?:defect|data|breach|loss))\b/i,
    codes: [
      "CONTRACT_DATA_LIABILITY_VOID",
      "CONTRACT_UNLIMITED_LIABILITY",
      "CONTRACT_LIABILITY_CAP_EVASION",
    ],
  },
  {
    keywords: /\b(mutual|equal|fair|balanced|reciprocal)\b/i,
    codes: [
      "CONTRACT_OBLIGATION_ASYMMETRY",
      "CONTRACT_INDEMNITY_ASYMMETRY",
      "CONTRACT_MUTUALITY_FAILURE",
      "CONTRACT_CONFIDENTIALITY_ASYMMETRY",
      "CONTRACT_FINANCIAL_PENALTY_IMBALANCE",
    ],
  },
  {
    keywords: /\b(terminat|exit|cancel|end\s+(?:the\s+)?(?:contract|agreement))\b/i,
    codes: [
      "CONTRACT_UNILATERAL_TERMINATION_POWER",
      "CONTRACT_TERMINATION_TRAP",
    ],
  },
  {
    keywords: /\b(scope\s+(?:is\s+)?(?:fixed|defined|limited|clear))\b/i,
    codes: [
      "CONTRACT_SCOPE_DRIFT",
      "CONTRACT_SCOPE_EXPANSION_LOOP",
      "CONTRACT_COMPENSATION_SCOPE_DRIFT",
    ],
  },
  {
    keywords: /\b(sla|performance\s+(?:metric|standard|guarantee)|uptime)\b/i,
    codes: ["CONTRACT_PERFORMANCE_METRIC_VOID"],
  },
  {
    keywords: /\b(cap(?:ped)?\s+(?:liability|indemnity)|limit(?:ed)?\s+liability)\b/i,
    codes: [
      "CONTRACT_UNLIMITED_LIABILITY",
      "CONTRACT_LIABILITY_CAP_IMBALANCE",
      "CONTRACT_INDEMNITY_EXPLOSION",
      "CONTRACT_LIABILITY_CAP_EVASION",
    ],
  },
  {
    keywords: /\b(auto.?renew|renewal\s+(?:notice|opt.?out))\b/i,
    codes: [
      "CONTRACT_AUTO_RENEWAL_AMBIGUITY",
      "CONTRACT_PERPETUAL_RENEWAL_TRAP",
    ],
  },
  {
    keywords: /\b(confidential|nda|non.?disclosure)\b/i,
    codes: ["CONTRACT_CONFIDENTIALITY_ASYMMETRY"],
  },
  {
    keywords: /\b(force\s+majeure|act\s+of\s+god)\b/i,
    codes: ["CONTRACT_FORCE_MAJEURE_OVERREACH"],
  },
];

// ─── Keyword extraction ─────────────────────────────────────
const STOP_WORDS = new Set([
  "i", "we", "the", "a", "an", "is", "are", "was", "were", "be",
  "been", "being", "have", "has", "had", "do", "does", "did",
  "will", "shall", "should", "would", "could", "may", "might",
  "must", "can", "to", "of", "in", "for", "on", "with", "at",
  "by", "from", "as", "into", "through", "during", "before",
  "after", "above", "below", "between", "out", "off", "up",
  "down", "that", "this", "these", "those", "it", "its", "my",
  "our", "your", "their", "all", "each", "every", "both",
  "few", "more", "most", "other", "some", "such", "no", "nor",
  "not", "only", "own", "same", "so", "than", "too", "very",
  "just", "also", "about", "and", "or", "but", "if", "when",
  "want", "need", "ensure", "make", "sure", "get",
]);

function extractKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function keywordOverlap(keywords: string[], text: string): number {
  const lower = text.toLowerCase();
  let hits = 0;
  for (const kw of keywords) {
    if (lower.includes(kw)) hits++;
  }
  return keywords.length > 0 ? hits / keywords.length : 0;
}

// ─── Semantic alignment checks ──────────────────────────────

// Temporal condition groups — conditions within a group are compatible,
// conditions across groups conflict.
const TEMPORAL_POST_DELIVERY: RegExp[] = [
  /\bafter\s+(?:delivery|completion|acceptance|receipt|fulfillment|performance)\b/i,
  /\bpost[- ]?delivery\b/i,
  /\bupon\s+(?:delivery|completion|acceptance|receipt|fulfillment)\b/i,
  /\bonce\s+(?:delivered|completed|accepted|fulfilled)\b/i,
  /\bfollowing\s+(?:delivery|completion|acceptance)\b/i,
  /\bonly\s+(?:after|upon)\s+(?:delivery|completion|acceptance)\b/i,
];

const TEMPORAL_PRE_DELIVERY: RegExp[] = [
  /\b(?:upon|at)\s+(?:execution|signing|commencement)\b/i,
  /\b(?:upfront|up[- ]?front|in\s+advance)\b/i,
  /\bbefore\s+(?:delivery|completion|performance|work)\b/i,
  /\bprior\s+to\s+(?:delivery|completion|performance|work)\b/i,
  /\bat\s+(?:the\s+)?(?:start|beginning|outset)\b/i,
];

const TEMPORAL_NOTICE: RegExp[] = [
  /\bwith\s+(\d+)\s+days?\s+(?:prior\s+)?(?:written\s+)?notice\b/i,
  /\b(\d+)\s+days?\s+(?:prior\s+)?(?:written\s+)?notice\b/i,
];

function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((p) => p.test(text));
}

/**
 * Detect temporal conflict between intent and clause.
 * Returns a conflict reason string if found, or null if no conflict.
 */
function detectTemporalConflict(intent: string, clause: string): string | null {
  const intentPostDelivery = matchesAny(intent, TEMPORAL_POST_DELIVERY);
  const intentPreDelivery = matchesAny(intent, TEMPORAL_PRE_DELIVERY);

  // No temporal language in intent — skip check
  if (!intentPostDelivery && !intentPreDelivery) return null;

  const clausePostDelivery = matchesAny(clause, TEMPORAL_POST_DELIVERY);
  const clausePreDelivery = matchesAny(clause, TEMPORAL_PRE_DELIVERY);

  // Intent says "after delivery" but clause says "upon execution/upfront"
  if (intentPostDelivery && clausePreDelivery) {
    return "Intent requires payment after delivery/completion, but the contract requires payment upon execution/signing";
  }

  // Intent says "upon execution" but clause says "after delivery"
  if (intentPreDelivery && clausePostDelivery) {
    return "Intent requires payment before/upon execution, but the contract defers payment until after delivery/completion";
  }

  return null;
}

// Asymmetry detection patterns
const MUTUALITY_KEYWORDS = /\b(mutual(?:ly)?|equal(?:ly)?|both\s+parties|reciprocal|shared)\b/i;

const PARTY_A_INDICATORS = [
  /\b(vendor|supplier|provider|contractor|licensor|seller|company)\b/i,
];
const PARTY_B_INDICATORS = [
  /\b(customer|client|buyer|purchaser|licensee|recipient)\b/i,
];

// Bilateral language patterns — if present, clause IS mutual
const BILATERAL_PATTERNS = [
  /\bboth\s+parties\b/i,
  /\beach\s+party\b/i,
  /\bmutual(?:ly)?\b/i,
  /\breciprocal(?:ly)?\b/i,
  /\bneither\s+party\b/i,
];

/**
 * Detect asymmetry conflict when intent demands mutuality but clause is one-sided.
 * Returns a conflict reason string if found, or null if no conflict.
 */
function detectAsymmetryConflict(intent: string, clause: string): string | null {
  if (!MUTUALITY_KEYWORDS.test(intent)) return null;

  const lower = clause.toLowerCase();

  // If clause explicitly uses bilateral language, it's mutual → no conflict
  if (BILATERAL_PATTERNS.some((p) => p.test(lower))) return null;

  // Check if clause applies to only one party as the actor/obligor
  // Pattern: "<Party> shall/must/will/may <verb>" — the party is the one with the obligation
  const hasPartyAAsActor = /\b(?:vendor|supplier|provider|contractor|licensor|seller|company)\s+(?:shall|must|will|may|agrees?\s+to)\b/i.test(lower);
  const hasPartyBAsActor = /\b(?:customer|client|buyer|purchaser|licensee|recipient)\s+(?:shall|must|will|may|agrees?\s+to)\b/i.test(lower);

  // One-sided: only one party type acts as the obligor
  if ((hasPartyAAsActor && !hasPartyBAsActor) || (hasPartyBAsActor && !hasPartyAAsActor)) {
    const namedParty = hasPartyAAsActor ? "one party (vendor/provider)" : "one party (customer/client)";
    return `Intent requires mutual/equal application, but the clause applies only to ${namedParty}`;
  }

  // Even without explicit actor patterns, check for "only" + party
  if (/\bonly\s+(?:the\s+)?(?:vendor|supplier|provider|customer|client|buyer)\b/i.test(lower)) {
    return "Intent requires mutual/equal application, but the clause explicitly limits to one party";
  }

  // Check for "applies to vendor" or "cap applies to vendor only" patterns
  if (/\bapplies\s+(?:only\s+)?to\s+(?:the\s+)?(?:vendor|supplier|provider|customer|client|buyer)\b/i.test(lower)) {
    return "Intent requires mutual/equal application, but the clause applies to only one party";
  }

  return null;
}

/**
 * Detect negation conflicts between intent and clause.
 * Returns a conflict reason string if found, or null if no conflict.
 */
function detectNegationConflict(intent: string, clause: string): string | null {
  const intentLower = intent.toLowerCase();
  const clauseLower = clause.toLowerCase();

  // "only after X" in intent is really a temporal constraint — handled by temporal check
  // "only if / only when" in intent means conditional requirement
  const onlyIf = intentLower.match(/\bonly\s+(?:if|when)\s+(.{5,40})\b/);
  if (onlyIf) {
    const condition = onlyIf[1];
    // If the clause doesn't mention the condition at all, that's a conflict
    const conditionKeywords = extractKeywords(condition);
    const overlap = keywordOverlap(conditionKeywords, clauseLower);
    if (overlap < 0.3) {
      return `Intent requires a condition ("only ${onlyIf[0].trim()}") that is not reflected in the matched clause`;
    }
  }

  // Intent says "should not / must not / cannot" — check clause doesn't permit it
  const intentNegation = intentLower.match(/\b(?:should\s+not|must\s+not|cannot|can\s*not|shall\s+not|no\s+)\s*(\w+(?:\s+\w+){0,3})/);
  if (intentNegation) {
    const negatedThing = intentNegation[1].trim();
    const negatedKeywords = negatedThing.split(/\s+/).filter((w) => w.length > 2);
    // Check if any negated keyword appears in the clause
    const clauseContainsNegated = negatedKeywords.some((kw) => clauseLower.includes(kw));
    // If clause positively permits/requires the negated thing without its own negation
    const clauseHasNegation = /\b(?:shall\s+not|must\s+not|cannot|may\s+not|not\s+(?:be\s+)?(?:liable|required|obligated|permitted)|no\s+obligation|waives?|exempt|prohibited)\b/i.test(clauseLower);
    if (!clauseHasNegation && clauseContainsNegated) {
      return `Intent prohibits "${negatedThing}" but the clause permits or requires it`;
    }
  }

  return null;
}

/**
 * Run semantic alignment checks on intent vs matched clause text.
 * Returns { status, reason } — status overrides keyword match if conflict found.
 */
export function evaluateSemanticAlignment(
  intent: string,
  clause: string,
): { status: "match" | "conflict" | null; reason: string | null } {
  // 1. Temporal check — highest priority
  const temporalConflict = detectTemporalConflict(intent, clause);
  if (temporalConflict) {
    return { status: "conflict", reason: temporalConflict };
  }

  // 2. Asymmetry check
  const asymmetryConflict = detectAsymmetryConflict(intent, clause);
  if (asymmetryConflict) {
    return { status: "conflict", reason: asymmetryConflict };
  }

  // 3. Negation check
  const negationConflict = detectNegationConflict(intent, clause);
  if (negationConflict) {
    return { status: "conflict", reason: negationConflict };
  }

  // No structural conflict found — let keyword score decide
  return { status: null, reason: null };
}

// ─── Main engine ────────────────────────────────────────────

export function matchIntent(
  intent: IntentModel,
  model: ContractModel,
  findings: ContractFinding[]
): IntentMatchResult[] {
  const results: IntentMatchResult[] = [];

  for (const stmt of intent.statements) {
    const result = matchSingle(stmt, model, findings);
    results.push(result);
  }

  return results;
}

function matchSingle(
  stmt: IntentStatement,
  model: ContractModel,
  findings: ContractFinding[]
): IntentMatchResult {
  // 1. Check for CONFLICT first via finding-code mappings (highest priority)
  for (const mapping of CONFLICT_MAP) {
    if (mapping.keywords.test(stmt.text)) {
      const conflicting = findings.find((f) =>
        mapping.codes.includes(f.code)
      );
      if (conflicting) {
        return {
          statement: stmt,
          status: "conflict",
          evidence: conflicting.evidence[0]?.slice(0, 200) || conflicting.why,
          sourceSpan:
            conflicting.occurrences.length > 0
              ? {
                  start: conflicting.occurrences[0].start,
                  end: conflicting.occurrences[0].end,
                  text: conflicting.occurrences[0].text,
                }
              : null,
          explanation: `Finding ${conflicting.code} (${conflicting.severity}) directly contradicts this intent: ${conflicting.why.slice(0, 150)}`,
        };
      }
    }
  }

  // 2. Check for MATCH in obligations and economic terms — with semantic alignment
  const keywords = extractKeywords(stmt.text);

  // Search obligations
  let bestMatch: { score: number; obl: (typeof model.obligations)[0] } | null =
    null;
  for (const obl of model.obligations) {
    const text = `${obl.action} ${obl.object} ${obl.description}`;
    const score = keywordOverlap(keywords, text);
    if (score > 0.3 && (!bestMatch || score > bestMatch.score)) {
      bestMatch = { score, obl };
    }
  }

  if (bestMatch) {
    const clauseText = `${bestMatch.obl.action} ${bestMatch.obl.object} ${bestMatch.obl.description}`;
    const alignment = evaluateSemanticAlignment(stmt.text, clauseText);
    if (alignment.status === "conflict") {
      return {
        statement: stmt,
        status: "conflict",
        evidence: bestMatch.obl.description.slice(0, 200),
        sourceSpan: bestMatch.obl.sourceSpan,
        explanation: alignment.reason!,
      };
    }
    return {
      statement: stmt,
      status: "match",
      evidence: bestMatch.obl.description.slice(0, 200),
      sourceSpan: bestMatch.obl.sourceSpan,
      explanation: `Obligation for "${bestMatch.obl.obligor}" covers this intent: "${bestMatch.obl.action} ${bestMatch.obl.object}" (${Math.round(bestMatch.score * 100)}% keyword match).`,
    };
  }

  // Search economic terms
  for (const econ of model.economics) {
    const text = `${econ.type} ${econ.amount || ""} ${econ.schedule || ""} ${econ.sourceSpan.text}`;
    const score = keywordOverlap(keywords, text);
    if (score > 0.3) {
      const alignment = evaluateSemanticAlignment(stmt.text, text);
      if (alignment.status === "conflict") {
        return {
          statement: stmt,
          status: "conflict",
          evidence: econ.sourceSpan.text.slice(0, 200),
          sourceSpan: econ.sourceSpan,
          explanation: alignment.reason!,
        };
      }
      return {
        statement: stmt,
        status: "match",
        evidence: econ.sourceSpan.text.slice(0, 200),
        sourceSpan: econ.sourceSpan,
        explanation: `Economic term (${econ.type}) addresses this intent with ${Math.round(score * 100)}% keyword coverage.`,
      };
    }
  }

  // Search rights
  for (const right of model.rights) {
    const score = keywordOverlap(keywords, right.description);
    if (score > 0.3) {
      const alignment = evaluateSemanticAlignment(stmt.text, right.description);
      if (alignment.status === "conflict") {
        return {
          statement: stmt,
          status: "conflict",
          evidence: right.description.slice(0, 200),
          sourceSpan: right.sourceSpan,
          explanation: alignment.reason!,
        };
      }
      return {
        statement: stmt,
        status: "match",
        evidence: right.description.slice(0, 200),
        sourceSpan: right.sourceSpan,
        explanation: `Right for "${right.holder}" addresses this intent with ${Math.round(score * 100)}% keyword coverage.`,
      };
    }
  }

  // Search section body text as last resort
  for (const section of model.sections) {
    const score = keywordOverlap(keywords, section.bodyText);
    if (score > 0.5) {
      const alignment = evaluateSemanticAlignment(stmt.text, section.bodyText);
      if (alignment.status === "conflict") {
        return {
          statement: stmt,
          status: "conflict",
          evidence: section.bodyText.slice(0, 200),
          sourceSpan: section.sourceSpan,
          explanation: alignment.reason!,
        };
      }
      return {
        statement: stmt,
        status: "match",
        evidence: section.bodyText.slice(0, 200),
        sourceSpan: section.sourceSpan,
        explanation: `Section "${section.title}" contains language addressing this intent (${Math.round(score * 100)}% keyword coverage).`,
      };
    }
  }

  // 3. MISSING — nothing covers it
  return {
    statement: stmt,
    status: "missing",
    evidence: "",
    sourceSpan: null,
    explanation: `No obligation, right, or economic term in the contract addresses this intent. This goal is not covered.`,
  };
}
