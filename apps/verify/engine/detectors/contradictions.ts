// engine/detectors/contradictions.ts
// Deterministic intra-document contradiction detector
// Finds same-subject claims with opposing directions (increase vs decrease)
// without reconciliation language between them.

import {
  UP_DIRECTION_WORDS,
  DOWN_DIRECTION_WORDS,
  METRIC_SUBJECT_WORDS,
  RECONCILIATION_PHRASES,
} from "@/engine/lexicons/contradictions";
import type { DocumentSection } from "@/engine/utils/segmenter";

// =============================================================================
// TYPES
// =============================================================================

type Direction = "UP" | "DOWN";

type DirectionalClaim = {
  subject: string;           // normalized subject (lowercase, trimmed)
  direction: Direction;
  sentenceText: string;      // the raw sentence
  sentenceIndex: number;     // position in sentences array
  charOffset: number;        // char offset in original text
  directionWord: string;     // the trigger word that set the direction
  sectionId: number;         // which document section this falls in
};

export type Contradiction = {
  subject: string;
  claimA: { sentence: string; direction: Direction; directionWord: string };
  claimB: { sentence: string; direction: Direction; directionWord: string };
  distance: number;          // sentence gap between the two claims
  reconciled: boolean;       // true if reconciliation language found between
};

export type ContradictionResult = {
  detected: boolean;
  severity: number;
  evidence: string[];
  why: string;
  contradictions: Contradiction[];
  anchors?: Array<{
    phrase: string;
    sentenceText: string;
    charStart: number;
    charEnd: number;
    role: string;
  }>;
};

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Split text into sentences. Simple but effective for business documents.
 */
function splitSentences(text: string): Array<{ text: string; offset: number }> {
  const sentences: Array<{ text: string; offset: number }> = [];
  const regex = /[^.!?]*[.!?]+(?:\s|$)|[^.!?]+$/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const trimmed = match[0].trim();
    if (trimmed.length >= 15) { // skip very short fragments
      sentences.push({ text: trimmed, offset: match.index });
    }
  }

  return sentences;
}

/**
 * Find which section a character offset falls in.
 */
function findSection(sections: DocumentSection[], offset: number): number {
  for (const section of sections) {
    if (offset >= section.startOffset && offset < section.endOffset) {
      return section.id;
    }
  }
  return sections.length > 0 ? sections[sections.length - 1].id : 0;
}

/**
 * Extract the subject from a sentence near a directional word.
 * Looks for known metric/subject words within a token window of the direction word.
 */
function extractSubject(
  sentenceLower: string,
  directionWord: string
): string | null {
  // Find position of direction word in sentence
  const dirPos = sentenceLower.indexOf(directionWord.toLowerCase());
  if (dirPos === -1) return null;

  // Search for metric subjects in a window around the direction word
  // Window: 120 chars before and 60 chars after the direction word
  const windowStart = Math.max(0, dirPos - 120);
  const windowEnd = Math.min(sentenceLower.length, dirPos + directionWord.length + 60);
  const window = sentenceLower.slice(windowStart, windowEnd);

  let bestMatch: string | null = null;
  let bestDistance = Infinity;

  for (const subject of METRIC_SUBJECT_WORDS) {
    const subjectLower = subject.toLowerCase();
    const subjectPos = window.indexOf(subjectLower);
    if (subjectPos !== -1) {
      // Calculate distance from direction word to subject
      const absDist = Math.abs(subjectPos - (dirPos - windowStart));
      if (absDist < bestDistance) {
        bestDistance = absDist;
        bestMatch = subjectLower;
      }
    }
  }

  return bestMatch;
}

/**
 * Check if reconciliation language exists near the second (later) claim.
 * Only checks 200 chars before the later sentence — not the entire span between claims.
 * Uses word boundaries for short common words to avoid substring false positives.
 */
function hasReconciliation(
  text: string,
  offsetA: number,
  offsetB: number
): boolean {
  // Focus on the 200 chars before the later sentence (where "However, ..." would appear)
  const laterOffset = Math.max(offsetA, offsetB);
  const windowStart = Math.max(0, laterOffset - 200);
  const window = text.slice(windowStart, laterOffset + 100).toLowerCase();

  // Short words need word boundary matching to avoid false positives
  const SHORT_WORDS = ["but", "while", "yet", "though", "despite"];

  for (const phrase of RECONCILIATION_PHRASES) {
    const phraseLower = phrase.toLowerCase();
    if (SHORT_WORDS.includes(phraseLower)) {
      // Word boundary match for short common words
      const regex = new RegExp(`\\b${phraseLower}\\b`);
      if (regex.test(window)) return true;
    } else {
      if (window.includes(phraseLower)) return true;
    }
  }

  return false;
}

// =============================================================================
// MAIN DETECTOR
// =============================================================================

/**
 * detectContradictions
 *
 * Scans document for same-subject claims with opposing directions.
 * Returns unreconciled contradictions as flaggable evidence.
 *
 * Algorithm:
 * 1. Split into sentences
 * 2. For each sentence, check for directional words
 * 3. Extract subject near the directional word
 * 4. Group by subject
 * 5. Find opposite-direction pairs
 * 6. Check for reconciliation language between them
 * 7. Flag unreconciled pairs
 */
export function detectContradictions(
  text: string,
  sections: DocumentSection[]
): ContradictionResult {
  const sentences = splitSentences(text);
  const claims: DirectionalClaim[] = [];

  // Step 1: Extract all directional claims
  for (let i = 0; i < sentences.length; i++) {
    const sent = sentences[i];
    const sentLower = sent.text.toLowerCase();

    // Check UP direction words
    for (const word of UP_DIRECTION_WORDS) {
      const wordLower = word.toLowerCase();
      if (sentLower.includes(wordLower)) {
        // Verify it's a word boundary match (not substring of another word)
        const wordRegex = new RegExp(`\\b${wordLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
        if (!wordRegex.test(sentLower)) continue;

        const subject = extractSubject(sentLower, wordLower);
        if (subject) {
          claims.push({
            subject,
            direction: "UP",
            sentenceText: sent.text,
            sentenceIndex: i,
            charOffset: sent.offset,
            directionWord: word,
            sectionId: findSection(sections, sent.offset),
          });
          break; // one claim per direction per sentence
        }
      }
    }

    // Check DOWN direction words
    for (const word of DOWN_DIRECTION_WORDS) {
      const wordLower = word.toLowerCase();
      if (sentLower.includes(wordLower)) {
        const wordRegex = new RegExp(`\\b${wordLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`);
        if (!wordRegex.test(sentLower)) continue;

        const subject = extractSubject(sentLower, wordLower);
        if (subject) {
          claims.push({
            subject,
            direction: "DOWN",
            sentenceText: sent.text,
            sentenceIndex: i,
            charOffset: sent.offset,
            directionWord: word,
            sectionId: findSection(sections, sent.offset),
          });
          break;
        }
      }
    }
  }

  // Step 1b: Deduplicate same-sentence conflicts
  // When both UP ("growth") and DOWN ("stalled") appear in the same sentence
  // for the same subject, the DOWN word is the actual direction (e.g., "growth has stalled")
  const dedupedClaims: DirectionalClaim[] = [];
  const sentenceSubjectMap = new Map<string, DirectionalClaim[]>();

  for (const claim of claims) {
    const key = `${claim.sentenceIndex}|${claim.subject}`;
    const existing = sentenceSubjectMap.get(key) || [];
    existing.push(claim);
    sentenceSubjectMap.set(key, existing);
  }

  for (const group of sentenceSubjectMap.values()) {
    if (group.length === 1) {
      dedupedClaims.push(group[0]);
    } else {
      // Both directions in same sentence for same subject — keep DOWN
      const downClaim = group.find((c) => c.direction === "DOWN");
      dedupedClaims.push(downClaim || group[0]);
    }
  }

  // Step 2: Group by subject
  const subjectGroups = new Map<string, DirectionalClaim[]>();
  for (const claim of dedupedClaims) {
    const existing = subjectGroups.get(claim.subject) || [];
    existing.push(claim);
    subjectGroups.set(claim.subject, existing);
  }

  // Step 3: Find opposite-direction pairs within each subject group
  const contradictions: Contradiction[] = [];

  for (const [subject, group] of subjectGroups) {
    const ups = group.filter((c) => c.direction === "UP");
    const downs = group.filter((c) => c.direction === "DOWN");

    if (ups.length === 0 || downs.length === 0) continue;

    // Match closest pairs (avoid combinatorial explosion)
    const paired = new Set<number>();

    for (const up of ups) {
      let bestDown: DirectionalClaim | null = null;
      let bestDist = Infinity;

      for (const down of downs) {
        if (paired.has(down.sentenceIndex)) continue;
        const dist = Math.abs(up.sentenceIndex - down.sentenceIndex);
        if (dist < bestDist) {
          bestDist = dist;
          bestDown = down;
        }
      }

      if (bestDown) {
        paired.add(bestDown.sentenceIndex);

        const reconciled = hasReconciliation(
          text,
          up.charOffset,
          bestDown.charOffset
        );

        contradictions.push({
          subject,
          claimA: {
            sentence: up.sentenceText,
            direction: up.direction,
            directionWord: up.directionWord,
          },
          claimB: {
            sentence: bestDown.sentenceText,
            direction: bestDown.direction,
            directionWord: bestDown.directionWord,
          },
          distance: bestDist,
          reconciled,
        });
      }
    }
  }

  // Step 4: Filter to unreconciled contradictions
  const unreconciled = contradictions.filter((c) => !c.reconciled);

  if (unreconciled.length === 0) {
    return {
      detected: false,
      severity: 0,
      evidence: [],
      why: "",
      contradictions: [],
    };
  }

  // Step 5: Build evidence spans, anchors, and severity
  const evidence: string[] = [];
  const anchors: Array<{
    phrase: string;
    sentenceText: string;
    charStart: number;
    charEnd: number;
    role: string;
  }> = [];

  for (const c of unreconciled.slice(0, 4)) {
    // Truncate sentences for evidence display
    const a = c.claimA.sentence.length > 120
      ? c.claimA.sentence.slice(0, 120) + "..."
      : c.claimA.sentence;
    const b = c.claimB.sentence.length > 120
      ? c.claimB.sentence.slice(0, 120) + "..."
      : c.claimB.sentence;
    evidence.push(a);
    evidence.push(b);

    // Build anchors for each side
    const aStart = text.indexOf(c.claimA.sentence.trim().slice(0, 40));
    anchors.push({
      phrase: c.claimA.sentence.trim().slice(0, 40),
      sentenceText: c.claimA.sentence,
      charStart: aStart >= 0 ? aStart : 0,
      charEnd: aStart >= 0 ? aStart + c.claimA.sentence.trim().length : c.claimA.sentence.length,
      role: "A",
    });
    const bStart = text.indexOf(c.claimB.sentence.trim().slice(0, 40));
    anchors.push({
      phrase: c.claimB.sentence.trim().slice(0, 40),
      sentenceText: c.claimB.sentence,
      charStart: bStart >= 0 ? bStart : 0,
      charEnd: bStart >= 0 ? bStart + c.claimB.sentence.trim().length : c.claimB.sentence.length,
      role: "B",
    });
  }

  // Severity based on count and distance
  const count = unreconciled.length;
  // Close contradictions (within 5 sentences) are worse than distant ones
  const hasClose = unreconciled.some((c) => c.distance <= 5);

  let severity = 0.4;
  if (count >= 2) severity = 0.55;
  if (count >= 3) severity = 0.7;
  if (count >= 5) severity = 0.85;
  if (hasClose && count >= 2) severity = Math.min(1, severity + 0.1);

  const subjects = [...new Set(unreconciled.map((c) => c.subject))];
  const subjectList = subjects.slice(0, 3).join(", ");

  return {
    detected: true,
    severity,
    evidence: evidence.slice(0, 6), // up to 3 pairs
    anchors,
    why: count >= 3
      ? `Multiple internal contradictions detected across subjects (${subjectList}). Opposing directional claims without reconciliation undermine document credibility.`
      : `Internal contradiction on "${subjectList}": document makes opposing claims (${unreconciled[0].claimA.directionWord} vs ${unreconciled[0].claimB.directionWord}) without reconciliation.`,
    contradictions: unreconciled,
  };
}