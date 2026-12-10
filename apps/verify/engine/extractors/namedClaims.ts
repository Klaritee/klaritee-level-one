// engine/extractors/namedClaims.ts
// Extract and classify every specific, verifiable claim
// Returns structured array for verification checklist

import { DocumentSection, sectionForOffset } from "../utils/segmenter";

export type VerificationClass =
  | "EXTERNAL_VERIFIABLE"
  | "INTERNAL_ONLY"
  | "UNATTRIBUTED";

export type ClaimType =
  | "MONEY"
  | "PERCENTAGE"
  | "DATE"
  | "AUTHORITY"
  | "ENTITY";

export type NamedClaim = {
  text: string;
  type: ClaimType;
  verificationClass: VerificationClass;
  sectionId: number;
  sourceSignal: string | null;
  context: string; // surrounding text for display
};

// ============================================
// EXTRACTION PATTERNS
// ============================================

const MONEY_PATTERN =
  /\$[\d,]+(?:\.\d{1,2})?(?:\s*(?:million|billion|trillion|M|B|K|k))?/gi;

const PERCENTAGE_PATTERN = /\d+(?:\.\d+)?%/g;

const DATE_PATTERNS = [
  // Month DD, YYYY
  /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4}\b/gi,
  // Abbreviated month
  /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4}\b/gi,
  // Q1 2024 etc
  /\bQ[1-4]\s+\d{4}\b/gi,
  // FY references
  /\bFY\s*\d{2,4}\b/gi,
];

const AUTHORITY_PATTERNS = [
  // Legal authorities
  /\b(?:ABA|American Bar Association)\s+(?:Formal\s+)?Opinion\s+\d+/gi,
  /\b(?:Rule|Regulation|Directive|Order|Act|Statute)\s+\d+(?:\.\d+)?(?:\([a-z]\))?/gi,
  /\b§\s*\d+(?:\.\d+)?/g,
  // Court cases (simplified: Capitalized v. Capitalized)
  /\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\s+v\.\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*/g,
  // Specific legal/regulatory references
  /\b(?:Executive Order|Public Law|Fed\.\s*R\.)\s*(?:Civ\.\s*P\.\s*)?\d+/gi,
  // SOC 2, ISO 27001, etc.
  /\b(?:SOC\s*[12]|ISO\s*\d{4,5}|GDPR|HIPAA|CCPA|SOX|FCPA)\b/g,
];

const ENTITY_PATTERN =
  /\b(?:[A-Z][a-z]+(?:\s+(?:&\s+)?[A-Z][a-z]+)+)\b/g;

// ============================================
// SOURCE SIGNAL DETECTION
// ============================================

const EXTERNAL_SOURCE_SIGNALS = [
  "according to",
  "per the",
  "as reported by",
  "published in",
  "pursuant to",
  "under rule",
  "under regulation",
  "§",
  "court held",
  "court ruled",
  "statute",
  "regulation",
  "act of",
  "public law",
  "executive order",
  "aba formal opinion",
  "bar association",
  "federal register",
];

const INTERNAL_SOURCE_SIGNALS = [
  "internal",
  "our review",
  "our analysis",
  "our data",
  "our survey",
  "pilot",
  "internal review",
  "firm data",
  "firm's data",
  "we analyzed",
  "we found",
  "we determined",
  "we observed",
  "we surveyed",
  "our team",
  "in-house",
  "proprietary",
  "internal study",
  "internal assessment",
];

const APPENDIX_SIGNALS = [
  "appendix",
  "exhibit",
  "attachment",
  "see annex",
  "see table",
  "see figure",
  "see chart",
];

function findSourceSignal(
  text: string,
  matchIndex: number,
  range = 300
): { signal: string | null; class: VerificationClass } {
  const start = Math.max(0, matchIndex - range);
  const end = Math.min(text.length, matchIndex + range);
  const context = text.slice(start, end).toLowerCase();

  // Check external first (stronger signal)
  for (const signal of EXTERNAL_SOURCE_SIGNALS) {
    if (context.includes(signal)) {
      return { signal, class: "EXTERNAL_VERIFIABLE" };
    }
  }

  // Check appendix references
  for (const signal of APPENDIX_SIGNALS) {
    if (context.includes(signal)) {
      return { signal, class: "EXTERNAL_VERIFIABLE" };
    }
  }

  // Check internal sources
  for (const signal of INTERNAL_SOURCE_SIGNALS) {
    if (context.includes(signal)) {
      return { signal, class: "INTERNAL_ONLY" };
    }
  }

  return { signal: null, class: "UNATTRIBUTED" };
}

// ============================================
// MAIN EXTRACTOR
// ============================================

export function extractNamedClaims(
  text: string,
  sections: DocumentSection[]
): NamedClaim[] {
  const claims: NamedClaim[] = [];
  const contextChars = 60;
  const seen = new Set<string>(); // deduplicate

  function addClaim(
    match: RegExpExecArray,
    type: ClaimType,
    sourceText: string
  ) {
    const key = `${type}:${match[0]}:${match.index}`;
    if (seen.has(key)) return;
    seen.add(key);

    const { signal, class: verClass } = findSourceSignal(
      sourceText,
      match.index
    );
    const start = Math.max(0, match.index - contextChars);
    const end = Math.min(
      sourceText.length,
      match.index + match[0].length + contextChars
    );

    claims.push({
      text: match[0].trim(),
      type,
      verificationClass: verClass,
      sectionId: sectionForOffset(sections, match.index),
      sourceSignal: signal,
      context: sourceText.slice(start, end).trim(),
    });
  }

  // Extract money
  const moneyRegex = new RegExp(MONEY_PATTERN.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = moneyRegex.exec(text)) !== null) {
    addClaim(m, "MONEY", text);
  }

  // Extract percentages
  const pctRegex = new RegExp(PERCENTAGE_PATTERN.source, "g");
  while ((m = pctRegex.exec(text)) !== null) {
    addClaim(m, "PERCENTAGE", text);
  }

  // Extract dates
  for (const pattern of DATE_PATTERNS) {
    const dateRegex = new RegExp(pattern.source, pattern.flags);
    while ((m = dateRegex.exec(text)) !== null) {
      addClaim(m, "DATE", text);
    }
  }

  // Extract authorities
  for (const pattern of AUTHORITY_PATTERNS) {
    const authRegex = new RegExp(pattern.source, pattern.flags);
    while ((m = authRegex.exec(text)) !== null) {
      addClaim(m, "AUTHORITY", text);
    }
  }

  // Extract entities (proper nouns, 2+ capitalized words)
  // Filter out common false positives
  const entityExclusions = new Set([
    "the", "and", "for", "with", "from", "this", "that", "will",
    "have", "been", "are", "was", "were", "not", "but", "can",
    "all", "any", "its", "our", "has", "had", "may", "also",
  ]);

  const entityRegex = new RegExp(ENTITY_PATTERN.source, "g");
  while ((m = entityRegex.exec(text)) !== null) {
    const words = m[0].split(/\s+/);
    // Must be 2+ words, first word not a common word
    if (words.length >= 2 && !entityExclusions.has(words[0].toLowerCase())) {
      // Skip if it looks like a sentence start (preceded by ". ")
      const preceding = text.slice(Math.max(0, m.index - 3), m.index);
      if (/\.\s+$/.test(preceding) && words.length === 2) continue;

      addClaim(m, "ENTITY", text);
    }
  }

  // Sort by position in document
  claims.sort((a, b) => {
    const posA = text.indexOf(a.text);
    const posB = text.indexOf(b.text);
    return posA - posB;
  });

  return claims;
}