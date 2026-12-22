/**
 * Shared post-chain processing step that attaches findingFamilyAttributions
 * to each hop.result. Called from both runFullDoctrineRelay (original pass)
 * and runForwardReplay so the two canonical chain shapes remain byte-identical
 * under assertReplayEquivalence.
 *
 * Deterministic: same sourceInput + same chain → same attributions.
 */
import type {
  RelayHop,
  FindingFamilyAttribution,
} from './contracts';
import { segmentSentences, type SegmentationResult } from '../../../narrative/segmentation/segmentSentences';
import {
  attributeReasonCodeSpans,
  type ReasonCodeSpan,
} from './attributeReasonCodeSpans';
import {
  lookupFindingFamily,
} from '../../../narrative/findings/findingFamilyRegistry';
import {
  computeSeverityTier,
  bandFVRRatio,
  type EvidenceState,
  type DoctrineTruthState,
} from './computeSeverityTier';
import {
  getFindingFamilySentence,
  FINDING_FAMILY_LIBRARY_VERSION,
} from '../../../narrative/sentences/findingFamilyLibrary';

const LEGAL_EVIDENCE_STATES = new Set<EvidenceState>([
  'PRESENT',
  'ABSENT_EXPECTED',
  'ABSENT_ACCEPTABLE',
  'MISALIGNED',
  'SUPPRESSED',
  'FRAGMENTED',
  'CONFLICTING',
  'INSUFFICIENT_SCOPE',
]);

function coerceEvidenceState(raw: string): EvidenceState {
  return LEGAL_EVIDENCE_STATES.has(raw as EvidenceState)
    ? (raw as EvidenceState)
    : 'INSUFFICIENT_SCOPE';
}

function coerceTruthState(raw: string): DoctrineTruthState {
  if (raw === 'TRUE' || raw === 'FALSE' || raw === 'BLOCKED') return raw;
  return 'BLOCKED';
}

type DominantVariableRecord = {
  key: string;
  score: number;
  evidenceState: string;
  truthState: string;
};

function findDominantVariableForReasonCode(
  hop: RelayHop,
  reasonCode: string,
): DominantVariableRecord | null {
  let dominant: DominantVariableRecord | null = null;
  for (const [key, v] of Object.entries(hop.result.variables ?? {})) {
    if (!Array.isArray(v.reasonCodes) || !v.reasonCodes.includes(reasonCode)) continue;
    const candidate: DominantVariableRecord = {
      key,
      score: v.score,
      evidenceState: v.evidenceState,
      truthState: v.truthState,
    };
    if (!dominant) { dominant = candidate; continue; }
    if (candidate.score > dominant.score) dominant = candidate;
    else if (candidate.score === dominant.score && candidate.key < dominant.key) dominant = candidate;
  }
  return dominant;
}

export type FindingFamilyAttributionSummary = {
  segmentation: SegmentationResult;
  attributedReasonCodeCount: number;
};

export function applyFindingFamilyAttributions(
  chain: RelayHop[],
  sourceInput: string,
): FindingFamilyAttributionSummary {
  const segmentation = segmentSentences(sourceInput);

  const allSpans: ReasonCodeSpan[] = attributeReasonCodeSpans({
    sourceInput,
    segments: segmentation.segments,
    chain,
  });

  // Index spans by doctrineId + reasonCode. A single reason code may have
  // multiple spans when per-sentence witnesses fire — preserve them all.
  const spanIndex = new Map<string, ReasonCodeSpan[]>();
  for (const s of allSpans) {
    const key = `${s.doctrineId}::${s.reasonCode}`;
    const list = spanIndex.get(key) ?? [];
    list.push(s);
    spanIndex.set(key, list);
  }

  let total = 0;

  for (const hop of chain) {
    const firedReasonCodes = new Set<string>();
    for (const rc of hop.result.doctrineReasonCodes ?? []) firedReasonCodes.add(rc);
    for (const v of Object.values(hop.result.variables ?? {})) {
      for (const rc of v.reasonCodes ?? []) firedReasonCodes.add(rc);
    }

    const attributions: FindingFamilyAttribution[] = [];

    for (const reasonCode of firedReasonCodes) {
      const dominant = findDominantVariableForReasonCode(hop, reasonCode);
      const dominantVariableKey = dominant ? dominant.key : null;

      const entry = lookupFindingFamily({
        reasonCode,
        doctrineId: hop.doctrineId,
        dominantVariableKey,
      });
      if (!entry) continue;

      const spans = spanIndex.get(`${hop.doctrineId}::${reasonCode}`);
      if (!spans || spans.length === 0) continue;

      // FVR_INEFFICIENT exposes a ratio; band it into 0..1 before tier compute.
      // Per computeSeverityTier docblock: bandedScore = min(1, max(0, (ratio-1)*2)).
      let rawVariableScore: number;
      let evidenceStateRaw: string;
      let truthStateRaw: string;

      if (dominant) {
        rawVariableScore = dominant.score;
        evidenceStateRaw = dominant.evidenceState;
        truthStateRaw = dominant.truthState;
      } else {
        // FVR_INEFFICIENT emits at doctrine level; use doctrine final score
        // (FVR ratio) and doctrine-level truth/evidence.
        rawVariableScore = hop.result.scores.final;
        evidenceStateRaw = 'PRESENT';
        truthStateRaw = hop.result.doctrineTruthState;
      }

      const family = entry.family;
      const isFvrInefficient =
        hop.doctrineId === 'FVR' && reasonCode === 'FVR_INEFFICIENT';
      const tierVariableScore = isFvrInefficient
        ? bandFVRRatio(rawVariableScore)
        : rawVariableScore;

      const evidenceState = coerceEvidenceState(evidenceStateRaw);
      const truthState = coerceTruthState(truthStateRaw);

      const tier = computeSeverityTier({
        variableScore: tierVariableScore,
        evidenceState,
        truthState,
        findingFamily: family,
      });

      const libEntry = getFindingFamilySentence({ family, tier });

      for (const span of spans) {
        attributions.push({
          reasonCode,
          findingFamily: family,
          findingFamilySubtype: entry.subtype,
          severityTier: tier,
          severityTierReason: {
            variableScore: tierVariableScore,
            evidenceState,
            truthState,
          },
          span: {
            sentenceId: span.sentenceId,
            charStart: span.charStart,
            charEnd: span.charEnd,
            excerpt: span.excerpt,
            attributionMethod: span.attributionMethod,
          },
          sentenceTemplate: {
            family: libEntry.family,
            tier: libEntry.tier,
            sentence: libEntry.sentence,
            sentenceHash: libEntry.sentenceHash,
            libraryVersion: FINDING_FAMILY_LIBRARY_VERSION,
          },
        });
      }
    }

    if (attributions.length > 0) {
      attributions.sort((a, b) => {
        if (a.span.charStart !== b.span.charStart) return a.span.charStart - b.span.charStart;
        if (a.reasonCode < b.reasonCode) return -1;
        if (a.reasonCode > b.reasonCode) return 1;
        return 0;
      });
      hop.result.findingFamilyAttributions = attributions;
      total += attributions.length;
    }
  }

  return { segmentation, attributedReasonCodeCount: total };
}
