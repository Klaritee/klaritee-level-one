import { DOCTRINE_LABELS, BAND_TO_VISUAL_SEVERITY } from "./constants";
import { normalizeBand, mapBandToVisualSeverity } from "./canonicalize";
import { getBackwardTraceByDoctrineId, sortRelayChainCanonically } from "./derive/relay";
import { joinAtAGlanceRowsWithChain, type AtAGlanceJoinedRow } from "./derive/atAGlance";
import {
  getDeterminismRollup,
  getDoctrineBandCounts,
  getDoctrineTruthCounts,
} from "./derive/integrity";
import { getWorstBandFromChain } from "./derive/severity";
import {
  type BackwardTrace,
  type BatonConsumption,
  type ClaimabilityMetrics,
  type ClaimabilityReasonCode,
  type ClaimabilityReceipt,
  type DoctrineId,
  type DoctrineTruthState,
  type EvidenceState,
  type NormalizedBaton,
  type RelayAuditPacket,
  type RelayReceipt,
  type SentenceField,
  type SentenceReceipt,
  type SpanAttribution,
  type VisualSeverity,
  type WriteAnalyzeClaimableResponse,
  type WriteAnalyzeErrorResponse,
  type WriteAnalyzeNonClaimableResponse,
  type WriteAnalyzeResponse,
} from "./types";
import {
  isWriteAnalyzeErrorResponse,
  isWriteAnalyzeNonClaimableResponse,
} from "./guards";

export type DoctrineVariableViewModel = {
  key: string;
  score: number;
  evidenceState: EvidenceState;
  truthState: DoctrineTruthState;
  reasonCodes: string[];
  explanation: string;
};

export type DoctrineDetailViewModel = {
  doctrineId: DoctrineId;
  doctrineLabel: string;
  intro: string | null;
  relayIndex: number;
  baseScore: number;
  finalScore: number;
  band: string;
  bandSeverity: ReturnType<typeof normalizeBand>;
  visualSeverity: VisualSeverity;
  doctrineTruthState: DoctrineTruthState;
  resolutionClass: string;
  doctrineReasonCodes: string[];
  explanation: string;
  batonConsumption: BatonConsumption;
  variables: DoctrineVariableViewModel[];
  baton: NormalizedBaton;
  priorBaton: NormalizedBaton | null;
  rawBaton: Record<string, unknown>;
  audit: Record<string, unknown> | null;
  backwardTrace: ReturnType<typeof getBackwardTraceByDoctrineId>;
};

export const buildDoctrineDetailViewModels = (
  response: WriteAnalyzeClaimableResponse,
): DoctrineDetailViewModel[] => {
  const canonicalChain = sortRelayChainCanonically(response.data.chain);

  return canonicalChain.map((hop, relayIndex) => ({
    doctrineId: hop.doctrineId,
    doctrineLabel: DOCTRINE_LABELS[hop.doctrineId],
    intro: response.sentences.zoom.doctrineIntros[hop.doctrineId] ?? null,
    relayIndex,
    baseScore: hop.result.scores.base,
    finalScore: hop.result.scores.final,
    band: hop.result.band,
    bandSeverity: normalizeBand(hop.result.band),
    visualSeverity: mapBandToVisualSeverity(hop.result.band),
    doctrineTruthState: hop.result.doctrineTruthState,
    resolutionClass: hop.result.resolutionClass,
    doctrineReasonCodes: hop.result.doctrineReasonCodes,
    explanation: hop.result.explanation,
    batonConsumption: hop.result.batonConsumption,
    variables: Object.entries(hop.result.variables).map(([key, variable]) => ({
      key,
      score: variable.score,
      evidenceState: variable.evidenceState,
      truthState: variable.truthState,
      reasonCodes: variable.reasonCodes,
      explanation: variable.explanation,
    })),
    baton: hop.baton,
    priorBaton: hop.priorBaton,
    rawBaton: hop.result.baton,
    audit: hop.result.audit,
    backwardTrace: getBackwardTraceByDoctrineId(response.data.backwardTrace, hop.doctrineId),
  }));
};

export type ErrorViewModel = {
  kind: "error";
  error: string;
};

export type NonClaimableViewModel = {
  kind: "non-claimable";
  engineVersion: string;
  contractVersion: string;
  state: "CLAIMABLE" | "NON_CLAIMABLE";
  explanation: string;
  reasonCodes: ClaimabilityReasonCode[];
  metrics: ClaimabilityMetrics;
  classifierVersion: string;
  spanAttribution: SpanAttribution;
  receipt: ClaimabilityReceipt;
};

export type ClaimableViewModel = {
  kind: "claimable";
  engineVersion: string;
  contractVersion: string;
  hero: {
    sentence: string;
    poolKey: string;
    index: number;
    seed: string;
    worstBand: ReturnType<typeof getWorstBandFromChain>;
    visualSeverity: VisualSeverity;
  };
  supporting: {
    spotOn: SentenceField;
    effortCheck: SentenceField;
    worthAdjusting: SentenceField;
  };
  atAGlance: {
    opener: SentenceField;
    rows: AtAGlanceJoinedRow[];
  };
  zoom: {
    opener: SentenceField;
    doctrines: DoctrineDetailViewModel[];
  };
  attribution: SpanAttribution;
  integrity: ReturnType<typeof getDeterminismRollup> & {
    doctrineBandCounts: ReturnType<typeof getDoctrineBandCounts>;
    doctrineTruthCounts: ReturnType<typeof getDoctrineTruthCounts>;
  };
  audit: RelayAuditPacket;
  receipt: RelayReceipt;
  sentenceReceipt: SentenceReceipt;
  backwardTrace: BackwardTrace;
  batonLineage: NormalizedBaton[];
};

export type WriteAnalyzeViewModel =
  | ErrorViewModel
  | NonClaimableViewModel
  | ClaimableViewModel;

export const buildErrorViewModel = (
  response: WriteAnalyzeErrorResponse,
): ErrorViewModel => ({
  kind: "error",
  error: response.error,
});

export const buildNonClaimableViewModel = (
  response: WriteAnalyzeNonClaimableResponse,
): NonClaimableViewModel => ({
  kind: "non-claimable",
  engineVersion: response.engineVersion,
  contractVersion: response.contractVersion,
  state: response.claimabilityDecision.state,
  explanation: response.claimabilityDecision.explanation,
  reasonCodes: response.claimabilityDecision.reasonCodes,
  metrics: response.claimabilityDecision.metrics,
  classifierVersion: response.claimabilityDecision.classifierVersion,
  spanAttribution: response.spanAttribution,
  receipt: response.claimabilityReceipt,
});

export const buildClaimableViewModel = (
  response: WriteAnalyzeClaimableResponse,
): ClaimableViewModel => {
  const worstBand = getWorstBandFromChain(response.data.chain);

  return {
    kind: "claimable",
    engineVersion: response.engineVersion,
    contractVersion: response.contractVersion,
    hero: {
      sentence: response.sentences.heroVerdict.sentence,
      poolKey: response.sentences.heroVerdict.poolKey,
      index: response.sentences.heroVerdict.index,
      seed: response.sentences.heroVerdict.seed,
      worstBand,
      visualSeverity: BAND_TO_VISUAL_SEVERITY[worstBand],
    },
    supporting: {
      spotOn: response.sentences.spotOn,
      effortCheck: response.sentences.effortCheck,
      worthAdjusting: response.sentences.worthAdjusting,
    },
    atAGlance: {
      opener: response.sentences.atAGlance.opener,
      rows: joinAtAGlanceRowsWithChain(
        response.sentences.atAGlance.rows,
        response.data.chain,
      ),
    },
    zoom: {
      opener: response.sentences.zoom.opener,
      doctrines: buildDoctrineDetailViewModels(response),
    },
    attribution: response.spanAttribution,
    integrity: {
      ...getDeterminismRollup(response.data),
      doctrineBandCounts: getDoctrineBandCounts(response.data.chain),
      doctrineTruthCounts: getDoctrineTruthCounts(response.data.chain),
    },
    audit: response.data.audit,
    receipt: response.data.receipt,
    sentenceReceipt: response.sentenceReceipt,
    backwardTrace: response.data.backwardTrace,
    batonLineage: response.data.batonLineage,
  };
};

export const buildWriteAnalyzeViewModel = (
  response: WriteAnalyzeResponse,
): WriteAnalyzeViewModel => {
  if (isWriteAnalyzeErrorResponse(response)) {
    return buildErrorViewModel(response);
  }

  if (isWriteAnalyzeNonClaimableResponse(response)) {
    return buildNonClaimableViewModel(response);
  }

  return buildClaimableViewModel(response);
};
