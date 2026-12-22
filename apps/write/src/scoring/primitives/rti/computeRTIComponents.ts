/**
 * RTI-2026 — Reciprocity Tension Index
 * Core subcomponent formulas: VBA, RR, AP, LFM, AR, AD, EP, OF, PV
 */

export const EPSILON = 0.001;

export function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

export function safeDiv(numerator: number, denominator: number, epsilon = EPSILON): number {
  return numerator / (denominator + epsilon);
}

/**
 * VBA — Value Before Ask (positive-facing)
 */
export function computeRTI_VBA(params: {
  valueBeforeAskCoverage: number;
  valueReaderFit: number;
  valueOutcomeLinkage: number;
  valueAdjacencyToAskSupport: number;
  genericValuePenalty: number;
  borrowedValuePenalty: number;
  lateValuePenalty: number;
  promotionalValuePenalty: number;
}): number {
  const raw =
    0.35 * params.valueBeforeAskCoverage +
    0.20 * params.valueReaderFit +
    0.15 * params.valueOutcomeLinkage +
    0.10 * params.valueAdjacencyToAskSupport -
    0.20 * params.genericValuePenalty -
    0.20 * params.borrowedValuePenalty -
    0.15 * params.lateValuePenalty -
    0.10 * params.promotionalValuePenalty;

  return clamp01(raw);
}

/**
 * RR — Reader Recognition (positive-facing)
 */
export function computeRTI_RR(params: {
  readerSpecificRecognition: number;
  roleAccuracy: number;
  situationalRecognition: number;
  continuitySupportedRecognition: number;
  categoryRecognitionPenalty: number;
  flatteningPenalty: number;
  performedPersonalizationPenalty: number;
  absenceOfRecognitionPenalty?: number;
}): number {
  const raw =
    0.30 * params.readerSpecificRecognition +
    0.20 * params.roleAccuracy +
    0.20 * params.situationalRecognition +
    0.10 * params.continuitySupportedRecognition -
    0.15 * params.categoryRecognitionPenalty -
    0.15 * params.flatteningPenalty -
    0.10 * params.performedPersonalizationPenalty -
    // RTI_AOR: weight -0.15 matches categoryRecognitionPenalty/flatteningPenalty — recognition-deficit penalty class
    0.15 * (params.absenceOfRecognitionPenalty ?? 0);

  return clamp01(raw);
}

/**
 * AP — Agency Preservation (positive-facing)
 */
export function computeRTI_AP(params: {
  realOptionality: number;
  softDirection: number;
  readerControlPreserved: number;
  falseOptionalityPenalty: number;
  coercionPenalty: number;
  assumedClosePenalty: number;
  relationalPressurePenalty: number;
}): number {
  const raw =
    0.30 * params.realOptionality +
    0.20 * params.softDirection +
    0.20 * params.readerControlPreserved -
    0.15 * params.falseOptionalityPenalty -
    0.15 * params.coercionPenalty -
    0.10 * params.assumedClosePenalty -
    0.10 * params.relationalPressurePenalty;

  return clamp01(raw);
}

/**
 * LFM — Low-Friction Movement (positive-facing)
 */
export function computeRTI_LFM(params: {
  lowFrictionPath: number;
  boundedCommitment: number;
  responseSimplicity: number;
  highEffortPenalty: number;
  branchingPenalty: number;
  reviewBurdenPenalty: number;
  orphanedAskPenalty: number;
}): number {
  const raw =
    0.30 * params.lowFrictionPath +
    0.20 * params.boundedCommitment +
    0.20 * params.responseSimplicity -
    0.15 * params.highEffortPenalty -
    0.10 * params.branchingPenalty -
    0.10 * params.reviewBurdenPenalty -
    0.10 * params.orphanedAskPenalty;

  return clamp01(raw);
}

/**
 * AR — Ask Relevance (positive-facing)
 */
export function computeRTI_AR(params: {
  askJustificationSupport: number;
  proportionalitySupport: number;
  sequenceSupport: number;
  continuitySupport: number;
  unsupportedAskPenalty: number;
  supportMisfitPenalty: number;
  sequenceInvalidationPenalty: number;
}): number {
  const raw =
    0.30 * params.askJustificationSupport +
    0.20 * params.proportionalitySupport +
    0.20 * params.sequenceSupport +
    0.10 * params.continuitySupport -
    0.15 * params.unsupportedAskPenalty -
    0.15 * params.supportMisfitPenalty -
    0.10 * params.sequenceInvalidationPenalty;

  return clamp01(raw);
}

/**
 * AD — Ask Density (risk-facing)
 */
export function computeRTI_AD(params: {
  requestCount: number;
  valueBearingSentenceCount: number;
  totalSentenceCount: number;
  requestConcentration: number;
}): number {
  const baseDensity = safeDiv(params.requestCount, Math.max(1, params.totalSentenceCount));
  const valueCompensatedDensity = safeDiv(params.requestCount, Math.max(1, params.valueBearingSentenceCount));
  const raw =
    0.45 * clamp01(baseDensity) +
    0.35 * clamp01(valueCompensatedDensity / 2) +
    0.20 * clamp01(params.requestConcentration);

  return clamp01(raw);
}

/**
 * EP — Extraction Pressure (risk-facing)
 */
export function computeRTI_EP(params: {
  askBurdenScore: number;
  timeDemand: number;
  attentionDemand: number;
  commitmentDemand: number;
  valueSupportScore: number;
  pressureSignals: number;
  urgencyPressure: number;
  relationalPressure: number;
}): number {
  const demand =
    0.30 * params.askBurdenScore +
    0.20 * params.timeDemand +
    0.15 * params.attentionDemand +
    0.15 * params.commitmentDemand +
    0.10 * params.pressureSignals +
    0.05 * params.urgencyPressure +
    0.05 * params.relationalPressure;

  const raw = clamp01(demand - 0.40 * params.valueSupportScore);
  return clamp01(raw);
}

/**
 * OF — Offer Framing (positive-facing)
 */
export function computeRTI_OF(params: {
  readerUsefulFraming: number;
  senderPromotionalPenalty: number;
  mixedOfferPenalty: number;
}): number {
  const raw =
    0.70 * params.readerUsefulFraming -
    0.20 * params.senderPromotionalPenalty -
    0.10 * params.mixedOfferPenalty;

  return clamp01(raw);
}

/**
 * PV — Perceived Value (positive-facing)
 */
export function computeRTI_PV(params: {
  usefulValueVisibility: number;
  readerFit: number;
  immediateUsability: number;
  borrowedValuePenalty: number;
  genericValuePenalty: number;
  pressureSuppressionPenalty: number;
}): number {
  const raw =
    0.35 * params.usefulValueVisibility +
    0.25 * params.readerFit +
    0.20 * params.immediateUsability -
    0.10 * params.borrowedValuePenalty -
    0.10 * params.genericValuePenalty -
    0.10 * params.pressureSuppressionPenalty;

  return clamp01(raw);
}
