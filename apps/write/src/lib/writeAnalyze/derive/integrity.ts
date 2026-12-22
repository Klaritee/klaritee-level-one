import { CANONICAL_DOCTRINE_ORDER, type DoctrineTruthState, type RelayHop, type WriteAnalyzeClaimableResponse } from "../types";
import { BAND_SEVERITY_RANK } from "../constants";
import { normalizeBand } from "../canonicalize";
import { getWorstBandFromChain } from "./severity";

export const getDeterminismRollup = (data: WriteAnalyzeClaimableResponse["data"]) => {
  const replayPassed = data.replayVerification.passed;
  const deterministic = data.deterministic;
  const allPassed = data.audit.allPassed;

  const score =
    Number(replayPassed) +
    Number(deterministic) +
    Number(allPassed);

  return {
    replayPassed,
    deterministic,
    allPassed,
    score,
    status:
      score === 3
        ? "FULLY_DETERMINISTIC"
        : score === 2
          ? "PARTIALLY_DETERMINISTIC"
          : "DETERMINISM_DEGRADED",
  } as const;
};

export const getDoctrineBandCounts = (chain: RelayHop[]) => {
  const counts = {
    UNKNOWN: 0,
    CLEAN: 0,
    MINIMAL: 0,
    LOW: 0,
    MODERATE: 0,
    HIGH: 0,
    CRITICAL: 0,
  };

  for (const hop of chain) {
    counts[normalizeBand(hop.result.band)] += 1;
  }

  return counts;
};

export const getDoctrineTruthCounts = (chain: RelayHop[]) => {
  const counts: Record<DoctrineTruthState, number> = {
    TRUE: 0,
    FALSE: 0,
    BLOCKED: 0,
  };

  for (const hop of chain) {
    counts[hop.result.doctrineTruthState] += 1;
  }

  return counts;
};

export type IGIIntegrityVector = {
  replayAxis: number;
  determinismAxis: number;
  auditAxis: number;
  receiptAxis: number;
  sentenceAxis: number;
  chainAxis: number;
};

export const buildIGIIntegrityVector = (
  response: WriteAnalyzeClaimableResponse,
): IGIIntegrityVector => {
  const replayAxis = Number(response.data.replayVerification.passed);
  const determinismAxis = Number(response.data.deterministic);
  const auditAxis = Number(response.data.audit.allPassed);
  const receiptAxis = Number(response.data.receipt.deterministic);
  const sentenceAxis = Number(response.sentenceReceipt.sections.length > 0);
  const chainAxis = Number(response.data.chain.length === CANONICAL_DOCTRINE_ORDER.length);

  return {
    replayAxis,
    determinismAxis,
    auditAxis,
    receiptAxis,
    sentenceAxis,
    chainAxis,
  };
};

export const computeIGIIntegrityMagnitude = (
  vector: IGIIntegrityVector,
): number => {
  const values = Object.values(vector);
  const sumSquares = values.reduce((sum, value) => sum + value * value, 0);
  return Math.sqrt(sumSquares);
};

export const computeIGIIntegrityNormalized = (
  vector: IGIIntegrityVector,
): number => {
  const magnitude = computeIGIIntegrityMagnitude(vector);
  const maxMagnitude = Math.sqrt(6);
  return Number((magnitude / maxMagnitude).toFixed(6));
};

export const computeIGISeverityCurvature = (chain: RelayHop[]): number => {
  const ranks = chain.map((hop) => BAND_SEVERITY_RANK[normalizeBand(hop.result.band)]);
  if (ranks.length === 0) return 0;

  let curvature = 0;
  for (let i = 0; i < ranks.length; i += 1) {
    const current = ranks[i];
    const previous = i === 0 ? ranks[i] : ranks[i - 1];
    curvature += Math.abs(current - previous);
  }

  return curvature;
};

export const computeIGITruthFriction = (chain: RelayHop[]): number => {
  let falseCount = 0;
  let blockedCount = 0;

  for (const hop of chain) {
    if (hop.result.doctrineTruthState === "FALSE") falseCount += 1;
    if (hop.result.doctrineTruthState === "BLOCKED") blockedCount += 1;
  }

  return Number((falseCount + blockedCount * 0.5).toFixed(6));
};

export const computeIGIChainStability = (chain: RelayHop[]): number => {
  if (chain.length === 0) return 0;

  const curvature = computeIGISeverityCurvature(chain);
  const maxCurvature = Math.max(1, (chain.length - 1) * BAND_SEVERITY_RANK.CRITICAL);
  const stability = 1 - curvature / maxCurvature;

  return Number(Math.max(0, Math.min(1, stability)).toFixed(6));
};

export const computeIGIClarityYield = (
  response: WriteAnalyzeClaimableResponse,
): number => {
  const worstBandRank =
    BAND_SEVERITY_RANK[getWorstBandFromChain(response.data.chain)];
  const determinism = Number(response.data.deterministic);
  const replay = Number(response.data.replayVerification.passed);
  const audit = Number(response.data.audit.allPassed);
  const chainStability = computeIGIChainStability(response.data.chain);

  const numerator = determinism + replay + audit + chainStability;
  const denominator = Math.max(1, worstBandRank);

  return Number((numerator / denominator).toFixed(6));
};

export const computeIGIAuditThroughput = (
  response: WriteAnalyzeClaimableResponse,
): number => {
  const doctrineCoverage =
    response.data.audit.doctrineCount / CANONICAL_DOCTRINE_ORDER.length;
  const batonCoverage =
    response.data.audit.batonHopCount / CANONICAL_DOCTRINE_ORDER.length;
  const traceCoverage =
    response.data.audit.backwardTraceLength / CANONICAL_DOCTRINE_ORDER.length;
  const replay = Number(response.data.replayVerification.passed);

  return Number(
    ((doctrineCoverage + batonCoverage + traceCoverage + replay) / 4).toFixed(6),
  );
};

export const buildIGIDiagnostics = (response: WriteAnalyzeClaimableResponse) => {
  const vector = buildIGIIntegrityVector(response);

  return {
    integrityVector: vector,
    integrityMagnitude: computeIGIIntegrityMagnitude(vector),
    integrityNormalized: computeIGIIntegrityNormalized(vector),
    severityCurvature: computeIGISeverityCurvature(response.data.chain),
    truthFriction: computeIGITruthFriction(response.data.chain),
    chainStability: computeIGIChainStability(response.data.chain),
    clarityYield: computeIGIClarityYield(response),
    auditThroughput: computeIGIAuditThroughput(response),
  };
};

export const assertCanonicalChain = (chain: RelayHop[]): boolean => {
  if (chain.length !== CANONICAL_DOCTRINE_ORDER.length) return false;

  for (let i = 0; i < CANONICAL_DOCTRINE_ORDER.length; i += 1) {
    if (chain[i]?.doctrineId !== CANONICAL_DOCTRINE_ORDER[i]) {
      return false;
    }
  }

  return true;
};

export const assertAtAGlanceCoverage = (
  response: WriteAnalyzeClaimableResponse,
): boolean => {
  const rowIds = new Set(response.sentences.atAGlance.rows.map((row) => row.doctrineId));
  for (const doctrineId of CANONICAL_DOCTRINE_ORDER) {
    if (!rowIds.has(doctrineId)) return false;
  }
  return true;
};

export const assertSentenceCoverage = (
  response: WriteAnalyzeClaimableResponse,
): boolean => {
  return Boolean(
    response.sentences.heroVerdict?.sentence &&
      response.sentences.spotOn?.sentence &&
      response.sentences.effortCheck?.sentence &&
      response.sentences.worthAdjusting?.sentence &&
      response.sentences.atAGlance?.opener?.sentence &&
      response.sentences.zoom?.opener?.sentence,
  );
};

export const assertReceiptCoverage = (
  response: WriteAnalyzeClaimableResponse,
): boolean => {
  return Boolean(
    response.data.receipt?.sourceInputHash &&
      response.data.receipt?.canonicalChainHash &&
      response.data.receipt?.canonicalBatonLineageHash &&
      response.sentenceReceipt?.sentenceReceiptHash,
  );
};

export const assertIGIDeterministicIntegrity = (
  response: WriteAnalyzeClaimableResponse,
): boolean => {
  return (
    assertCanonicalChain(response.data.chain) &&
    assertAtAGlanceCoverage(response) &&
    assertSentenceCoverage(response) &&
    assertReceiptCoverage(response) &&
    response.data.replayVerification.passed &&
    response.data.deterministic &&
    response.data.audit.allPassed
  );
};
