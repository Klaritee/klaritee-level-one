/**
 * Sentence-witness infrastructure.
 *
 * A sentence-level detector returns one witness per sentence that triggers the
 * reason code. Witnesses are written into the doctrine hop's audit packet
 * under `audit.sentenceWitnessesByReasonCode[reasonCode]` so that
 * attributeReasonCodeSpans can emit one FindingFamilyAttribution per sentence.
 *
 * A witness is registered as a (doctrineId, reasonCode, variableKey) triple
 * with a { start, end } offset pair anchored in the canonical sourceInput.
 *
 * Determinism is preserved: detectors take only the segmentation + sourceInput,
 * produce an ordered list of witnesses sorted by sentenceIndex, and write them
 * into the hop audit without mutating any other doctrine state.
 */
import type { RelayHop } from '../../verification/runtime/relay/contracts';
import type { SentenceSegment } from '../segmentation/segmentSentences';

export type SentenceWitness = {
  reasonCode: string;
  doctrineId: RelayHop['doctrineId'];
  variableKey: string;
  start: number;
  end: number;
  sentenceId: string;
  variableScore: number;
  evidenceState:
    | 'PRESENT'
    | 'ABSENT_EXPECTED'
    | 'ABSENT_ACCEPTABLE'
    | 'MISALIGNED'
    | 'SUPPRESSED'
    | 'FRAGMENTED'
    | 'CONFLICTING'
    | 'INSUFFICIENT_SCOPE';
  truthState: 'TRUE' | 'FALSE' | 'BLOCKED';
};

export type SentenceWitnessBundle = {
  witnesses: SentenceWitness[];
};

export interface SentenceDetector {
  readonly doctrineId: RelayHop['doctrineId'];
  readonly reasonCodes: readonly string[];
  run(params: {
    sourceInput: string;
    segments: readonly SentenceSegment[];
  }): SentenceWitness[];
}

/**
 * Writes the per-sentence witnesses into each hop's audit under a canonical
 * key so attributeReasonCodeSpans can consume them. Non-destructive: preserves
 * the existing audit payload and any pre-existing evidence maps.
 */
export function attachSentenceWitnessesToChain(
  chain: RelayHop[],
  witnesses: readonly SentenceWitness[],
): void {
  if (witnesses.length === 0) return;
  const byDoctrine = new Map<string, SentenceWitness[]>();
  for (const w of witnesses) {
    const list = byDoctrine.get(w.doctrineId) ?? [];
    list.push(w);
    byDoctrine.set(w.doctrineId, list);
  }
  for (const hop of chain) {
    const list = byDoctrine.get(hop.doctrineId);
    if (!list || list.length === 0) continue;
    const audit = (hop.result.audit ?? {}) as Record<string, unknown>;
    const map =
      (audit.sentenceWitnessesByReasonCode as
        | Record<string, Array<{ start: number; end: number }>>
        | undefined) ?? {};
    const firedForHop = new Set<string>(
      hop.result.doctrineReasonCodes ?? [],
    );
    for (const v of Object.values(hop.result.variables ?? {})) {
      for (const rc of v.reasonCodes ?? []) firedForHop.add(rc);
    }
    const sorted = [...list].sort((a, b) => a.start - b.start);
    for (const w of sorted) {
      const arr = map[w.reasonCode] ?? [];
      arr.push({ start: w.start, end: w.end });
      map[w.reasonCode] = arr;
      firedForHop.add(w.reasonCode);
      // Also surface at variable level so lookupFindingFamily resolves the
      // dominant variable key without needing a doctrine-level addition.
      const variables = hop.result.variables as Record<
        string,
        { score: number; evidenceState: string; truthState: string; reasonCodes: string[]; explanation: string }
      >;
      const existing = variables[w.variableKey];
      if (existing) {
        const codes = new Set<string>(existing.reasonCodes ?? []);
        codes.add(w.reasonCode);
        existing.reasonCodes = [...codes];
      } else {
        variables[w.variableKey] = {
          score: w.variableScore,
          evidenceState: w.evidenceState,
          truthState: w.truthState,
          reasonCodes: [w.reasonCode],
          explanation: `sentence-witness synthetic variable for ${w.reasonCode}`,
        };
      }
    }
    audit.sentenceWitnessesByReasonCode = map;
    hop.result.audit = audit;
    // Refresh doctrineReasonCodes so the attribution pass sees the additions.
    const merged = new Set<string>(hop.result.doctrineReasonCodes ?? []);
    for (const rc of firedForHop) merged.add(rc);
    hop.result.doctrineReasonCodes = [...merged];
  }
}

export function runSentenceDetectors(params: {
  sourceInput: string;
  segments: readonly SentenceSegment[];
  detectors: readonly SentenceDetector[];
}): SentenceWitness[] {
  const { sourceInput, segments, detectors } = params;
  const out: SentenceWitness[] = [];
  for (const detector of detectors) {
    const witnesses = detector.run({ sourceInput, segments });
    for (const w of witnesses) out.push(w);
  }
  out.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.reasonCode < b.reasonCode) return -1;
    if (a.reasonCode > b.reasonCode) return 1;
    return 0;
  });
  return out;
}
