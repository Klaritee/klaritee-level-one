// engine/detectors/extractability.ts
// Per-sentence extractability / quotability risk detector
// Measures how dangerous each sentence is if pulled out of context
// Deterministic — no LLM calls

import {
  CERTAINTY_WORDS,
  SUPERLATIVE_WORDS,
  HEDGE_WORDS,
  CONDITIONAL_PHRASES,
  CONTEXT_DEPENDENCY_PHRASES,
  ATTRIBUTION_PHRASES,
} from "@/engine/lexicons/extractability";

// =============================================================================
// TYPES
// =============================================================================

export type ExtractableSentence = {
  text: string;
  score: number; // 0–1
  charOffset: number;
  sentenceIndex: number;
  factors: {
    certainty: number;
    superlative: number;
    specificity: number;
    brevity: number;
    hedge: number;
    conditional: number;
    contextDependency: number;
    attribution: number;
  };
  /** Human-readable reason this sentence is extractable */
  reason: string;
};

export type ExtractabilityResult = {
  detected: boolean;
  severity: number;
  why: string;
  evidence: string[];
  /** Anchored matches for occurrence highlighting */
  anchors?: Array<{
    phrase: string;
    sentenceText: string;
    charStart: number;
    charEnd: number;
  }>;
  /** Top extractable sentences, sorted by score descending */
  sentences: ExtractableSentence[];
  /** Aggregate stats */
  stats: {
    totalSentences: number;
    highRiskCount: number; // score >= 0.7
    medRiskCount: number;  // score >= 0.5
    avgScore: number;
  };
};

// =============================================================================
// HELPERS
// =============================================================================

function splitSentences(text: string): Array<{ text: string; offset: number }> {
  const results: Array<{ text: string; offset: number }> = [];
  // Split on sentence boundaries but preserve offsets.
  // Negative lookbehind: don't treat a period as a sentence end when it sits
  // between two digits (e.g. "2.1", "$4.82", "13.5%") — those are decimals.
  const regex = /[^.!?]*(?:(?<=\d)\.\d[^.!?]*)*[.!?]+[\s]*/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const trimmed = match[0].trim();
    if (trimmed.length > 15) {
      // Skip very short fragments
      results.push({ text: trimmed, offset: match.index });
    }
  }
  // Catch trailing text without terminal punctuation
  const lastEnd = results.length > 0 ? results[results.length - 1].offset + results[results.length - 1].text.length : 0;
  const remainder = text.slice(lastEnd).trim();
  if (remainder.length > 15) {
    results.push({ text: remainder, offset: lastEnd });
  }
  return results;
}

function countWordMatches(sentenceLower: string, words: readonly string[]): number {
  let count = 0;
  for (const word of words) {
    const wLower = word.toLowerCase();
    // Use word boundary for short words, includes for phrases
    if (wLower.includes(" ")) {
      if (sentenceLower.includes(wLower)) count++;
    } else {
      const regex = new RegExp(`\\b${wLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      if (regex.test(sentenceLower)) count++;
    }
  }
  return count;
}

function countPhraseMatches(sentenceLower: string, phrases: readonly string[]): number {
  let count = 0;
  for (const phrase of phrases) {
    if (sentenceLower.includes(phrase.toLowerCase())) count++;
  }
  return count;
}

function countNumbers(sentence: string): number {
  const matches = sentence.match(/\b\d[\d,.]*%?\b/g);
  return matches ? matches.length : 0;
}

function buildReason(factors: ExtractableSentence["factors"]): string {
  const parts: string[] = [];
  if (factors.certainty > 0) parts.push("certainty language detected");
  if (factors.superlative > 0) parts.push("superlative or absolute framing");
  if (factors.specificity > 0) parts.push("specific figures increase quotability");
  if (factors.brevity > 0) parts.push("concise enough to quote directly");
  if (factors.hedge < 0) parts.push("hedge language reduces risk");
  if (factors.conditional < 0) parts.push("conditional framing limits standalone meaning");
  if (factors.contextDependency < 0) parts.push("depends on surrounding context");
  if (factors.attribution < 0) parts.push("source attribution visible");
  return parts.length > 0 ? parts.join("; ") : "moderate standalone meaning";
}

// =============================================================================
// MAIN DETECTOR
// =============================================================================

/**
 * scoreSentenceExtractability
 *
 * Scores a single sentence for how dangerous it is if quoted out of context.
 * Returns 0–1 where higher = more extractable / quotable.
 */
function scoreSentence(sentenceText: string): ExtractableSentence["factors"] & { total: number } {
  const lower = sentenceText.toLowerCase();

  // ── Boosters (increase extractability) ──
  const certaintyHits = countWordMatches(lower, CERTAINTY_WORDS);
  const certaintyBoost = Math.min(certaintyHits * 0.10, 0.30);

  const superlativeHits = countWordMatches(lower, SUPERLATIVE_WORDS);
  const superlativeBoost = Math.min(superlativeHits * 0.08, 0.20);

  const numberCount = countNumbers(sentenceText);
  const specificityBoost = Math.min(numberCount * 0.05, 0.15);

  // Brevity: shorter sentences are more quotable
  const charLen = sentenceText.length;
  const brevityBoost = charLen < 60 ? 0.15 : charLen < 100 ? 0.10 : charLen < 150 ? 0.05 : 0;

  // ── Discounts (reduce extractability) ──
  const hedgeHits = countWordMatches(lower, HEDGE_WORDS);
  const hedgeDiscount = -Math.min(hedgeHits * 0.08, 0.30);

  const conditionalHits = countPhraseMatches(lower, CONDITIONAL_PHRASES);
  const conditionalDiscount = -Math.min(conditionalHits * 0.12, 0.25);

  const contextHits = countPhraseMatches(lower, CONTEXT_DEPENDENCY_PHRASES);
  const contextDiscount = -Math.min(contextHits * 0.15, 0.30);

  const attributionHits = countPhraseMatches(lower, ATTRIBUTION_PHRASES);
  const attributionDiscount = -Math.min(attributionHits * 0.06, 0.15);

  // ── Aggregate ──
  const BASE = 0.30;
  const raw = BASE + certaintyBoost + superlativeBoost + specificityBoost + brevityBoost
    + hedgeDiscount + conditionalDiscount + contextDiscount + attributionDiscount;

  const total = Math.max(0, Math.min(1, raw));

  return {
    certainty: certaintyBoost,
    superlative: superlativeBoost,
    specificity: specificityBoost,
    brevity: brevityBoost,
    hedge: hedgeDiscount,
    conditional: conditionalDiscount,
    contextDependency: contextDiscount,
    attribution: attributionDiscount,
    total,
  };
}

/**
 * detectExtractability
 *
 * Main entry point. Splits text into sentences, scores each, returns
 * top extractable sentences and aggregate severity.
 */
export function detectExtractability(text: string): ExtractabilityResult {
  const sentences = splitSentences(text);

  if (sentences.length === 0) {
    return {
      detected: false,
      severity: 0,
      why: "No sentences to evaluate.",
      evidence: [],
      sentences: [],
      stats: { totalSentences: 0, highRiskCount: 0, medRiskCount: 0, avgScore: 0 },
    };
  }

  const scored: ExtractableSentence[] = sentences.map((s, idx) => {
    const factors = scoreSentence(s.text);
    return {
      text: s.text,
      score: factors.total,
      charOffset: s.offset,
      sentenceIndex: idx,
      factors: {
        certainty: factors.certainty,
        superlative: factors.superlative,
        specificity: factors.specificity,
        brevity: factors.brevity,
        hedge: factors.hedge,
        conditional: factors.conditional,
        contextDependency: factors.contextDependency,
        attribution: factors.attribution,
      },
      reason: buildReason(factors),
    };
  });

  // Sort by score descending
  scored.sort((a, b) => b.score - a.score);

  // Stats
  const highRiskCount = scored.filter(s => s.score >= 0.65).length;
  const medRiskCount = scored.filter(s => s.score >= 0.45 && s.score < 0.65).length;
  const avgScore = scored.reduce((sum, s) => sum + s.score, 0) / scored.length;

  // Severity scaling based on high-risk sentence concentration
  const highRatio = highRiskCount / scored.length;
  let severity = 0;

  if (highRiskCount >= 5 || highRatio >= 0.25) {
    severity = 0.85; // CRITICAL — quarter+ of sentences are highly extractable
  } else if (highRiskCount >= 3 || highRatio >= 0.15) {
    severity = 0.65; // HIGH
  } else if (highRiskCount >= 1) {
    severity = 0.40; // MED
  } else if (medRiskCount >= 3) {
    severity = 0.30; // MED-LOW
  } else {
    severity = 0.10; // LOW
  }

  // Amplifier: if the top sentence is extremely extractable (>0.75)
  if (scored.length > 0 && scored[0].score >= 0.75) {
    severity = Math.min(1, severity + 0.10);
  }

  const topSentences = scored.slice(0, 8);
  const detected = severity >= 0.20;

  // Build evidence from top extractable sentences
  const evidence = topSentences
    .filter(s => s.score >= 0.45)
    .slice(0, 5)
    .map(s => s.text);

  // Build why
  const subjects = highRiskCount > 0
    ? `${highRiskCount} sentence${highRiskCount > 1 ? "s" : ""} with high standalone quotability risk`
    : `${medRiskCount} sentence${medRiskCount > 1 ? "s" : ""} with moderate extractability`;

  const why = detected
    ? `${subjects}. These statements retain strong meaning when isolated from context, increasing headline distortion and selective citation risk.`
    : "No sentences with significant extractability risk detected.";

  const anchors = topSentences
    .filter(s => s.score >= 0.45)
    .slice(0, 4)
    .map(s => ({
      phrase: s.text.slice(0, 40),
      sentenceText: s.text,
      charStart: s.charOffset,
      charEnd: s.charOffset + s.text.length,
    }));

  return {
    detected,
    severity,
    why,
    evidence,
    anchors,
    sentences: topSentences,
    stats: {
      totalSentences: scored.length,
      highRiskCount,
      medRiskCount,
      avgScore: Math.round(avgScore * 100) / 100,
    },
  };
}