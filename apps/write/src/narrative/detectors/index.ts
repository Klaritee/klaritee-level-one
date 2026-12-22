/**
 * Deterministic orchestration of the sentence-level detectors. Order matters:
 * DOMINANT is evaluated before DENSITY inside selfFocusDetector (and DENSITY
 * suppresses when DOMINANT fires for the same sentence). Each detector is
 * a pure function of (sourceInput, segments).
 */
import { attachSentenceWitnessesToChain, runSentenceDetectors, type SentenceDetector, type SentenceWitness } from './sentenceWitness';
import { selfFocusDetector } from './selfFocusDetector';
import { categorySpecificityFraudDetector } from './categorySpecificityFraudDetector';
import { vagueDifferentiationDetector } from './vagueDifferentiationDetector';
import { actionMomentumWeakDetector } from './actionMomentumWeakDetector';
import type { RelayHop } from '../../verification/runtime/relay/contracts';
import { segmentSentences } from '../segmentation/segmentSentences';

export const DEFAULT_SENTENCE_DETECTORS: readonly SentenceDetector[] = Object.freeze([
  selfFocusDetector,
  categorySpecificityFraudDetector,
  vagueDifferentiationDetector,
  actionMomentumWeakDetector,
]);

export function applySentenceDetectorsToChain(params: {
  chain: RelayHop[];
  sourceInput: string;
  detectors?: readonly SentenceDetector[];
}): { witnesses: SentenceWitness[] } {
  const { chain, sourceInput } = params;
  const detectors = params.detectors ?? DEFAULT_SENTENCE_DETECTORS;
  const segmentation = segmentSentences(sourceInput);
  const witnesses = runSentenceDetectors({
    sourceInput,
    segments: segmentation.segments,
    detectors,
  });
  attachSentenceWitnessesToChain(chain, witnesses);
  return { witnesses };
}

export { selfFocusDetector } from './selfFocusDetector';
export { categorySpecificityFraudDetector } from './categorySpecificityFraudDetector';
export { vagueDifferentiationDetector } from './vagueDifferentiationDetector';
export { actionMomentumWeakDetector } from './actionMomentumWeakDetector';
export type { SentenceDetector, SentenceWitness } from './sentenceWitness';
