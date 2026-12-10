// engine/detectors/_helpers.ts
// Shared helper functions for modular detectors.
// Extracted from evaluateExecutive.ts.

import { findPhraseAnchors, findRegexAnchors } from '@/engine/utils/anchor';

export { findPhraseAnchors, findRegexAnchors };

export function findPhraseMatches(text: string, phrases: string[], contextChars = 80): string[] {
  const lowerText = text.toLowerCase();
  const matches: string[] = [];

  for (const phrase of phrases) {
    const lowerPhrase = phrase.toLowerCase();
    let pos = 0;
    while ((pos = lowerText.indexOf(lowerPhrase, pos)) !== -1) {
      const start = Math.max(0, pos - contextChars);
      const end = Math.min(text.length, pos + phrase.length + contextChars);
      matches.push(text.slice(start, end));
      pos += phrase.length;
    }
  }

  return matches;
}

export function findRegexMatches(text: string, patterns: RegExp[], contextChars = 80): string[] {
  const matches: string[] = [];

  for (const pattern of patterns) {
    const regex = new RegExp(pattern.source, pattern.flags);
    let match;
    while ((match = regex.exec(text)) !== null) {
      const start = Math.max(0, match.index - contextChars);
      const end = Math.min(text.length, match.index + match[0].length + contextChars);
      matches.push(text.slice(start, end));
    }
  }

  return matches;
}

export function countPhrases(text: string, phrases: string[]): number {
  const lowerText = text.toLowerCase();
  let count = 0;
  for (const phrase of phrases) {
    const escaped = phrase.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    const matches = lowerText.match(regex);
    if (matches) count += matches.length;
  }
  return count;
}

export function hasNearbyCitation(text: string, matchIndex: number, range = 200): boolean {
  const citationSignals = [
    /\(\d{4}\)/,
    /\[\d+\]/,
    /et\s+al\./i,
    /doi:/i,
    /https?:\/\//,
    /according to [A-Z][a-z]+ [A-Z][a-z]+/,
    /Dr\.\s+[A-Z]/,
    /Prof\.\s+[A-Z]/,
    /Professor\s+[A-Z]/,
  ];

  const start = Math.max(0, matchIndex - range);
  const end = Math.min(text.length, matchIndex + range);
  const context = text.slice(start, end);

  return citationSignals.some((signal) => signal.test(context));
}

export function hasFinancialDecisionContext(text: string): boolean {
  return /\$[\d,]+|budget|vendor|contract|license|procurement|rfp|proposal|bid/i.test(text);
}

export function countNumericValues(sentence: string): number {
  const patterns = [
    /\$[\d,]+(?:\.\d{1,2})?(?:\s*(?:million|billion|M|B|K|k))?/gi,
    /\d+(?:\.\d+)?%/g,
    /\b\d{2,}(?:\.\d+)?\b/g,
  ];
  let count = 0;
  for (const pattern of patterns) {
    const regex = new RegExp(pattern.source, pattern.flags);
    const matches = sentence.match(regex);
    if (matches) count += matches.length;
  }
  return count;
}

export function hasNearbyCitationOrAppendix(text: string, matchIndex: number, range = 200): boolean {
  if (hasNearbyCitation(text, matchIndex, range)) return true;

  const start = Math.max(0, matchIndex - range);
  const end = Math.min(text.length, matchIndex + range);
  const context = text.slice(start, end).toLowerCase();

  return /appendix|exhibit|attachment|see table|see figure|footnote/.test(context);
}

/**
 * Legacy result type — matches the return shape of evaluateExecutive.ts detectors.
 */
export type LegacyDetectorResult = {
  detected: boolean;
  severity: number;
  evidence: string[];
  why: string;
  anchors?: Array<{
    phrase: string;
    sentenceText: string;
    charStart: number;
    charEnd: number;
  }>;
};
