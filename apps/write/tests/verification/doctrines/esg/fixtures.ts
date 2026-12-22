import type { EsgAlgorithmInputs } from '../../../../src/verification/doctrines/esg/contracts/inputs';

/** High emotional precision — situation-linked, reader-mirrored, non-synthetic */
export const sampleHighPrecision = (): EsgAlgorithmInputs => ({
  EP: { situationLinkedEmotionPresence: 0.85, stateSpecificNounPresence: 0.80, nonAbstractEmotionPresence: 0.75, contextualEmbeddingPresence: 0.80, vagueEmotionPenalty: 0.05, abstractPositivityPenalty: 0.05 },
  SF: { toneToMessageTypeAlignment: 0.80, stakesAlignment: 0.85, timingAlignment: 0.75, emotionalAppropriateness: 0.80, excitementInNegativeContextPenalty: 0.05, neutralityInHighStakesPenalty: 0.05 },
  RMA: { readerConcernReflectionPresence: 0.80, likelyStateMirroringPresence: 0.75, pressureRecognitionPresence: 0.70, internalConditionRecognitionPresence: 0.70, readerMissPenalty: 0.05, wrongStateProjectionPenalty: 0.05 },
  NST: { uniquenessOfAffectLanguage: 0.75, phraseOriginality: 0.80, nonTemplatedExpressionPresence: 0.80, groundedTonePresence: 0.75, templatedPhrasePenalty: 0.05, syntheticWarmthPenalty: 0.05 },
  GE: { genericPhraseDensity: 0.05, reusableAffectDensity: 0.05, broadPositivityDensity: 0.05, contextFreeAppreciationDensity: 0.05 },
  EM: { toneContextMismatch: 0.05, stakesMismatch: 0.05, emotionalTemperatureMismatch: 0.05, affectiveDisplacementPenalty: 0.05 },
  EI: { overEnthusiasmDensity: 0.05, exaggeratedSignificanceDensity: 0.05, inflatedUrgencyAffect: 0.05, overstatementPenalty: 0.05 },
  purpose: 'PROPOSAL',
  relationship: 'ACTIVE',
  temperature: 'WARM',
});

/** Generic emotional language — templated, vague, inflated */
export const sampleGenericEmotion = (): EsgAlgorithmInputs => ({
  EP: { situationLinkedEmotionPresence: 0.05, stateSpecificNounPresence: 0.05, nonAbstractEmotionPresence: 0.10, contextualEmbeddingPresence: 0.05, vagueEmotionPenalty: 0.80, abstractPositivityPenalty: 0.75 },
  SF: { toneToMessageTypeAlignment: 0.10, stakesAlignment: 0.10, timingAlignment: 0.10, emotionalAppropriateness: 0.10, excitementInNegativeContextPenalty: 0.60, neutralityInHighStakesPenalty: 0.50 },
  RMA: { readerConcernReflectionPresence: 0.05, likelyStateMirroringPresence: 0.05, pressureRecognitionPresence: 0.05, internalConditionRecognitionPresence: 0.05, readerMissPenalty: 0.70, wrongStateProjectionPenalty: 0.60 },
  NST: { uniquenessOfAffectLanguage: 0.05, phraseOriginality: 0.05, nonTemplatedExpressionPresence: 0.10, groundedTonePresence: 0.05, templatedPhrasePenalty: 0.80, syntheticWarmthPenalty: 0.70 },
  GE: { genericPhraseDensity: 0.85, reusableAffectDensity: 0.80, broadPositivityDensity: 0.70, contextFreeAppreciationDensity: 0.75 },
  EM: { toneContextMismatch: 0.60, stakesMismatch: 0.55, emotionalTemperatureMismatch: 0.50, affectiveDisplacementPenalty: 0.45 },
  EI: { overEnthusiasmDensity: 0.70, exaggeratedSignificanceDensity: 0.65, inflatedUrgencyAffect: 0.55, overstatementPenalty: 0.60 },
  purpose: 'NUDGE',
  relationship: 'COLD',
  temperature: 'COOL',
});
