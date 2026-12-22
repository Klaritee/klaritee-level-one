/**
 * Per-fired-reason-code span attribution for the five v1 finding families.
 *
 * Attribution priority (first method that yields a span wins):
 *   1. DIRECT_EVIDENCE  — doctrine output contains evidenceSpan
 *                         { start, end }; map to containing sentence.
 *   2. PHRASE_MATCH     — doctrine output contains evidencePhrase; locate
 *                         via indexOf in sourceInput; map to sentence.
 *   3. DOCTRINE_ANCHOR  — family-specific deterministic anchor rule.
 *   4. MESSAGE_LEVEL    — fallback when no sentences exist (empty input).
 *
 * Output is sorted by span.charStart ascending, ties by reasonCode
 * lexicographic. Fully deterministic given identical inputs.
 */
import type { RelayHop, FindingFamilyAttributionMethod } from './contracts';
import type { SentenceSegment } from '../../../narrative/segmentation/segmentSentences';
import {
  lookupFindingFamily,
  type FindingFamilyEntry,
  type FindingFamily,
} from '../../../narrative/findings/findingFamilyRegistry';
import { countGenericPhraseHits } from '../../../narrative/segmentation/genericPhraseList';

export type ReasonCodeSpan = {
  reasonCode: string;
  doctrineId: string;
  sentenceId: string;
  charStart: number;
  charEnd: number;
  excerpt: string;
  attributionMethod: FindingFamilyAttributionMethod;
};

type VariableRecord = {
  key: string;
  score: number;
  reasonCodes: string[];
  evidenceState: string;
  truthState: string;
};

function findVariablesForReasonCode(hop: RelayHop, reasonCode: string): VariableRecord[] {
  const out: VariableRecord[] = [];
  for (const [key, v] of Object.entries(hop.result.variables ?? {})) {
    if (Array.isArray(v.reasonCodes) && v.reasonCodes.includes(reasonCode)) {
      out.push({
        key,
        score: v.score,
        reasonCodes: v.reasonCodes,
        evidenceState: v.evidenceState,
        truthState: v.truthState,
      });
    }
  }
  return out;
}

function sentenceContaining(
  segments: SentenceSegment[],
  offset: number,
): SentenceSegment | null {
  if (segments.length === 0) return null;
  for (const s of segments) {
    if (offset >= s.start && offset < s.end) return s;
  }
  // Fallback: offset past end-of-last-sentence → attribute to last sentence
  return segments[segments.length - 1];
}

function pickDirectEvidenceSpan(
  hop: RelayHop,
  reasonCode: string,
): { start: number; end: number } | null {
  // Search variables payload for a canonical evidenceSpan shape.
  for (const [, v] of Object.entries(hop.result.variables ?? {})) {
    const raw = v as unknown as Record<string, unknown>;
    const vrc = raw.reasonCodes;
    const includes = Array.isArray(vrc) && (vrc as string[]).includes(reasonCode);
    if (!includes) continue;
    const span = raw.evidenceSpan;
    if (span && typeof span === 'object') {
      const s = span as { start?: unknown; end?: unknown };
      if (typeof s.start === 'number' && typeof s.end === 'number') {
        return { start: s.start, end: s.end };
      }
    }
  }
  // Also check top-level audit for evidenceSpan per reasonCode
  const audit = hop.result.audit as Record<string, unknown> | null;
  if (audit && typeof audit === 'object') {
    const map = audit.evidenceSpansByReasonCode as Record<string, unknown> | undefined;
    if (map && typeof map === 'object') {
      const entry = map[reasonCode];
      if (entry && typeof entry === 'object') {
        const s = entry as { start?: unknown; end?: unknown };
        if (typeof s.start === 'number' && typeof s.end === 'number') {
          return { start: s.start, end: s.end };
        }
      }
    }
  }
  return null;
}

/**
 * Returns any sentence-level witnesses declared in audit under
 * sentenceWitnessesByReasonCode. When present, emits one span per witness
 * (multi-sentence support) instead of the single-span DOCTRINE_ANCHOR path.
 */
function pickSentenceWitnesses(
  hop: RelayHop,
  reasonCode: string,
): Array<{ start: number; end: number }> {
  const audit = hop.result.audit as Record<string, unknown> | null;
  if (!audit || typeof audit !== 'object') return [];
  const map = audit.sentenceWitnessesByReasonCode as
    | Record<string, Array<{ start: number; end: number }>>
    | undefined;
  if (!map || typeof map !== 'object') return [];
  const list = map[reasonCode];
  if (!Array.isArray(list)) return [];
  const out: Array<{ start: number; end: number }> = [];
  for (const entry of list) {
    if (entry && typeof entry.start === 'number' && typeof entry.end === 'number') {
      out.push({ start: entry.start, end: entry.end });
    }
  }
  return out;
}

function pickEvidencePhrase(hop: RelayHop, reasonCode: string): string | null {
  for (const [, v] of Object.entries(hop.result.variables ?? {})) {
    const raw = v as unknown as Record<string, unknown>;
    const vrc = raw.reasonCodes;
    const includes = Array.isArray(vrc) && (vrc as string[]).includes(reasonCode);
    if (!includes) continue;
    const phrase = raw.evidencePhrase;
    if (typeof phrase === 'string' && phrase.length > 0) return phrase;
  }
  const audit = hop.result.audit as Record<string, unknown> | null;
  if (audit && typeof audit === 'object') {
    const map = audit.evidencePhrasesByReasonCode as Record<string, unknown> | undefined;
    if (map && typeof map === 'object') {
      const entry = map[reasonCode];
      if (typeof entry === 'string' && entry.length > 0) return entry;
    }
  }
  return null;
}

const FIRST_PERSON = /\b(?:i|me|my|we|our|us|mine|ours)\b/gi;

function selfFocusAnchor(segments: SentenceSegment[]): SentenceSegment | null {
  if (segments.length === 0) return null;
  let best = segments[0];
  let bestDensity = -1;
  let bestIndex = segments[0].sentenceIndex;
  for (const s of segments) {
    const words = s.text.split(/\s+/).filter(t => t.length > 0).length || 1;
    const hits = (s.text.match(FIRST_PERSON) ?? []).length;
    const density = hits / words;
    if (density > bestDensity || (density === bestDensity && s.sentenceIndex < bestIndex)) {
      best = s;
      bestDensity = density;
      bestIndex = s.sentenceIndex;
    }
  }
  return best;
}

const ASK_MARKERS = [
  'please',
  'could you',
  'would you',
  'can you',
  'let me know',
  'looking forward',
  'awaiting',
];

function askWithoutValueAnchor(segments: SentenceSegment[]): SentenceSegment | null {
  if (segments.length === 0) return null;
  for (const s of segments) {
    const lower = s.text.toLowerCase();
    if (s.text.includes('?')) return s;
    for (const m of ASK_MARKERS) {
      if (lower.includes(m)) return s;
    }
  }
  return segments[0];
}

function genericPhrasingAnchor(segments: SentenceSegment[]): SentenceSegment | null {
  if (segments.length === 0) return null;
  let best = segments[0];
  let bestRatio = -1;
  let bestIndex = segments[0].sentenceIndex;
  for (const s of segments) {
    const words = s.text.split(/\s+/).filter(t => t.length > 0).length || 1;
    const hits = countGenericPhraseHits(s.text);
    const ratio = hits / words;
    if (ratio > bestRatio || (ratio === bestRatio && s.sentenceIndex < bestIndex)) {
      best = s;
      bestRatio = ratio;
      bestIndex = s.sentenceIndex;
    }
  }
  return best;
}

function finalSentenceAnchor(segments: SentenceSegment[]): SentenceSegment | null {
  if (segments.length === 0) return null;
  return segments[segments.length - 1];
}

function doctrineAnchorSentence(
  family: FindingFamily,
  segments: SentenceSegment[],
): SentenceSegment | null {
  switch (family) {
    case 'SELF_FOCUS':        return selfFocusAnchor(segments);
    case 'ASK_WITHOUT_VALUE': return askWithoutValueAnchor(segments);
    case 'GENERIC_PHRASING':  return genericPhrasingAnchor(segments);
    case 'MISSING_NEXT_STEP': return finalSentenceAnchor(segments);
    case 'HARD_TO_SAY_YES':   return finalSentenceAnchor(segments);
  }
}

export type FindingFamilyRegistryLike = {
  lookup: typeof lookupFindingFamily;
};

export const DEFAULT_FAMILY_REGISTRY: FindingFamilyRegistryLike = {
  lookup: lookupFindingFamily,
};

export function attributeReasonCodeSpans(params: {
  sourceInput: string;
  segments: SentenceSegment[];
  chain: RelayHop[];
  familyRegistry?: FindingFamilyRegistryLike;
}): ReasonCodeSpan[] {
  const { sourceInput, segments, chain } = params;
  const registry = params.familyRegistry ?? DEFAULT_FAMILY_REGISTRY;

  // Canonicalize to LF once for phrase-match indexOf consistency with segmentation.
  const canonicalInput = sourceInput.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const spans: ReasonCodeSpan[] = [];
  const emittedKeys = new Set<string>();

  for (const hop of chain) {
    const firedReasonCodes = new Set<string>();
    for (const rc of hop.result.doctrineReasonCodes ?? []) firedReasonCodes.add(rc);
    for (const v of Object.values(hop.result.variables ?? {})) {
      for (const rc of v.reasonCodes ?? []) firedReasonCodes.add(rc);
    }

    for (const reasonCode of firedReasonCodes) {
      const vars = findVariablesForReasonCode(hop, reasonCode);
      // Choose the dominant variable: highest score; ties broken by lexicographic key.
      let dominant: VariableRecord | null = null;
      for (const v of vars) {
        if (!dominant) { dominant = v; continue; }
        if (v.score > dominant.score) dominant = v;
        else if (v.score === dominant.score && v.key < dominant.key) dominant = v;
      }
      const dominantVariableKey = dominant ? dominant.key : null;

      const entry: FindingFamilyEntry | null = registry.lookup({
        reasonCode,
        doctrineId: hop.doctrineId,
        dominantVariableKey,
      });
      if (!entry) continue;

      const dedupeKey = `${hop.doctrineId}::${reasonCode}`;

      // Priority 0 — SENTENCE_WITNESSES (multi-sentence attribution path)
      const sentenceWitnesses = pickSentenceWitnesses(hop, reasonCode);
      if (sentenceWitnesses.length > 0 && segments.length > 0) {
        const seenPerSentence = new Set<string>();
        for (const w of sentenceWitnesses) {
          const s = sentenceContaining(segments, w.start);
          if (!s) continue;
          const key = `${dedupeKey}::${s.sentenceId}`;
          if (seenPerSentence.has(key)) continue;
          seenPerSentence.add(key);
          emittedKeys.add(key);
          spans.push({
            reasonCode,
            doctrineId: hop.doctrineId,
            sentenceId: s.sentenceId,
            charStart: s.start,
            charEnd: s.end,
            excerpt: s.text,
            attributionMethod: 'DIRECT_EVIDENCE',
          });
        }
        // When sentence witnesses exist we skip the single-span fallbacks.
        continue;
      }

      if (emittedKeys.has(dedupeKey)) continue;
      emittedKeys.add(dedupeKey);

      let method: FindingFamilyAttributionMethod | null = null;
      let chosen: SentenceSegment | null = null;

      // Priority 1 — DIRECT_EVIDENCE
      const direct = pickDirectEvidenceSpan(hop, reasonCode);
      if (direct && segments.length > 0) {
        const s = sentenceContaining(segments, direct.start);
        if (s) { chosen = s; method = 'DIRECT_EVIDENCE'; }
      }

      // Priority 2 — PHRASE_MATCH
      if (!chosen) {
        const phrase = pickEvidencePhrase(hop, reasonCode);
        if (phrase && segments.length > 0) {
          const idx = canonicalInput.indexOf(phrase);
          if (idx >= 0) {
            const s = sentenceContaining(segments, idx);
            if (s) { chosen = s; method = 'PHRASE_MATCH'; }
          }
        }
      }

      // Priority 3 — DOCTRINE_ANCHOR
      if (!chosen && segments.length > 0) {
        const s = doctrineAnchorSentence(entry.family, segments);
        if (s) { chosen = s; method = 'DOCTRINE_ANCHOR'; }
      }

      // Priority 4 — MESSAGE_LEVEL (no sentences available)
      if (!chosen) {
        spans.push({
          reasonCode,
          doctrineId: hop.doctrineId,
          sentenceId: 's_000',
          charStart: 0,
          charEnd: canonicalInput.length,
          excerpt: canonicalInput,
          attributionMethod: 'MESSAGE_LEVEL',
        });
        continue;
      }

      spans.push({
        reasonCode,
        doctrineId: hop.doctrineId,
        sentenceId: chosen.sentenceId,
        charStart: chosen.start,
        charEnd: chosen.end,
        excerpt: chosen.text,
        attributionMethod: method!,
      });
    }
  }

  spans.sort((a, b) => {
    if (a.charStart !== b.charStart) return a.charStart - b.charStart;
    if (a.reasonCode < b.reasonCode) return -1;
    if (a.reasonCode > b.reasonCode) return 1;
    return 0;
  });

  return spans;
}
