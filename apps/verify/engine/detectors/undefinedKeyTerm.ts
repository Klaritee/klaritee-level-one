import type { DetectorFunction, CalibrationRawFlag, CalibrationDocumentContext } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { bssToSeverity } from '../config/severityBands';

const DEFINITION_PATTERNS = [
  /defined as/gi,
  /\bmeans\b/gi,
  /\brefers to\b/gi,
  /\bi\.e\.\b/gi,
  /\bwhich is\b/gi,
  /\bknown as\b/gi,
  /\bdescribed as\b/gi,
  /\bwe define\b/gi,
  /\bherein\b/gi,
  /\bfor purposes of\b/gi,
  /\bas used herein\b/gi,
  /\bdenotes\b/gi,
  /\brepresents\b/gi,
];

// Common stop words to exclude from key term detection
const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
  'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
  'could', 'should', 'may', 'might', 'shall', 'can', 'need', 'must',
  'that', 'this', 'these', 'those', 'it', 'its', 'they', 'them', 'their',
  'we', 'our', 'us', 'you', 'your', 'he', 'she', 'his', 'her', 'not',
  'no', 'nor', 'if', 'then', 'than', 'so', 'as', 'up', 'out', 'about',
  'into', 'over', 'after', 'before', 'between', 'under', 'above',
  'also', 'just', 'more', 'most', 'other', 'some', 'such', 'only',
  'same', 'very', 'each', 'every', 'all', 'both', 'few', 'many',
  'much', 'any', 'own', 'well', 'back', 'even', 'still', 'new',
  'first', 'last', 'long', 'great', 'little', 'right', 'old', 'big',
  'high', 'low', 'small', 'large', 'next', 'early', 'young', 'important',
  'however', 'while', 'since', 'because', 'when', 'where', 'how', 'what',
  'which', 'who', 'whom', 'why', 'here', 'there', 'now', 'year', 'years',
  'time', 'way', 'day', 'days', 'part', 'number', 'percent', 'company',
]);

export const detectUndefinedKeyTerm: DetectorFunction = (
  sentences: string[],
  context: CalibrationDocumentContext
): CalibrationRawFlag[] => {
  const flags: CalibrationRawFlag[] = [];
  const text = context.fullText;
  const lower = text.toLowerCase();

  // Extract candidate noun-like words (capitalized or repeated terms)
  const wordCounts = new Map<string, number>();
  const wordRegex = /\b[a-zA-Z][a-zA-Z-]{2,}\b/g;
  let match;
  while ((match = wordRegex.exec(lower)) !== null) {
    const word = match[0];
    if (!STOP_WORDS.has(word)) {
      wordCounts.set(word, (wordCounts.get(word) || 0) + 1);
    }
  }

  // Key terms: words appearing 3+ times (likely domain-specific or important)
  const keyTerms = [...wordCounts.entries()]
    .filter(([, count]) => count >= 3)
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word);

  // Check which key terms have definitions nearby
  const undefinedTerms: string[] = [];
  for (const term of keyTerms) {
    let isDefined = false;

    // Check if any definition pattern appears near this term
    for (const pattern of DEFINITION_PATTERNS) {
      const regex = new RegExp(pattern.source, pattern.flags);
      let defMatch;
      while ((defMatch = regex.exec(lower)) !== null) {
        // Check if the term appears within 100 chars of the definition phrase
        const windowStart = Math.max(0, defMatch.index - 100);
        const windowEnd = Math.min(lower.length, defMatch.index + defMatch[0].length + 100);
        const window = lower.slice(windowStart, windowEnd);
        if (window.includes(term)) {
          isDefined = true;
          break;
        }
      }
      if (isDefined) break;
    }

    if (!isDefined) {
      undefinedTerms.push(term);
    }
  }

  if (undefinedTerms.length === 0) return flags;

  // BSS based on count of undefined key terms
  let bss = 0.2;
  if (undefinedTerms.length >= 3) bss = 0.35;
  if (undefinedTerms.length >= 5) bss = 0.5;
  if (undefinedTerms.length >= 8) bss = 0.65;
  if (undefinedTerms.length >= 12) bss = 0.8;

  bss = Math.min(1, Math.max(0, bss));

  // Build evidence spans showing the undefined terms in context
  const evidenceSpans: string[] = [];
  for (const term of undefinedTerms.slice(0, 4)) {
    const termPos = lower.indexOf(term);
    if (termPos >= 0) {
      const start = Math.max(0, termPos - 40);
      const end = Math.min(text.length, termPos + term.length + 40);
      evidenceSpans.push(text.slice(start, end));
    }
  }

  // Find sentence index containing the first undefined term
  let sentenceIndex = 0;
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].toLowerCase().includes(undefinedTerms[0])) {
      sentenceIndex = i;
      break;
    }
  }

  flags.push({
    code: 'EXEC_DEFINITIONAL_AMBIGUITY',
    sentenceIndex,
    evidenceSpans,
    rawSeverity: bssToSeverity(bss),
    baseSeverityScore: bss,
    discourseRole: context.discourseRoles[sentenceIndex] || 'FACT_CLAIM',
    triggerTokens: undefinedTerms.slice(0, 6),
    confidence: Math.min(1, bss + 0.1),
  });

  return flags;
};
