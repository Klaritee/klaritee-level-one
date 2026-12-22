import type { RpiAlgorithmInputs } from '../../../../src/verification/doctrines/rpi/contracts/inputs';

export const samplePrecisionPositioning = (): RpiAlgorithmInputs => ({
  RA: { roleSpecificLanguagePresence: 0.85, actorLevelAddressingPresence: 0.80, decisionParticipantRecognition: 0.80, antiSegmentationSpecificity: 0.75, genericLeadPenalty: 0.05, wrongRoleAssumptionPenalty: 0.05 },
  CA: { operationalRealityAlignment: 0.80, situationalConstraintRecognition: 0.75, domainContextSpecificity: 0.80, contextPrecisionPresence: 0.75, genericCategoryPenalty: 0.05, contextFlatteningPenalty: 0.05 },
  PR: { authorityAcknowledgment: 0.80, constraintAcknowledgment: 0.75, responsibilityRecognition: 0.80, decisionRespectPresence: 0.75, authorityMismatchPenalty: 0.05, senderOverpositionPenalty: 0.05 },
  NP: { nonAssumptiveLanguagePresence: 0.85, appropriateDetailLevel: 0.80, dignifiedTonePresence: 0.80, antiPatronizingSpecificity: 0.75, condescensionPenalty: 0.05, overExplainingPenalty: 0.05 },
  TS: { antiTargetLanguagePresence: 0.80, actorTreatmentPresence: 0.75, nonFunnelFramingPresence: 0.80, nonProspectAddressingPresence: 0.75, targetLanguagePenalty: 0.05, segmentLikeTreatmentPenalty: 0.05 },
  SF: { senderCenteringDensity: 0.10, selfPromotionalWeight: 0.05, senderNarrativeDominance: 0.10, readerMarginalizationPenalty: 0.05 },
  FL: { genericAudienceFraming: 0.05, situationalOversimplification: 0.10, categoryFlatteningDensity: 0.05, roleReductionPenalty: 0.05 },
  MI: { roleMismatch: 0.05, authorityMisread: 0.05, contextMisread: 0.05, readerPositionMismatchPenalty: 0.05 },
  relationship: 'ACTIVE',
  purpose: 'PROPOSAL',
});

export const sampleMispositioned = (): RpiAlgorithmInputs => ({
  RA: { roleSpecificLanguagePresence: 0.05, actorLevelAddressingPresence: 0.05, decisionParticipantRecognition: 0.05, antiSegmentationSpecificity: 0.05, genericLeadPenalty: 0.80, wrongRoleAssumptionPenalty: 0.70 },
  CA: { operationalRealityAlignment: 0.05, situationalConstraintRecognition: 0.05, domainContextSpecificity: 0.05, contextPrecisionPresence: 0.05, genericCategoryPenalty: 0.80, contextFlatteningPenalty: 0.70 },
  PR: { authorityAcknowledgment: 0.05, constraintAcknowledgment: 0.05, responsibilityRecognition: 0.05, decisionRespectPresence: 0.05, authorityMismatchPenalty: 0.80, senderOverpositionPenalty: 0.70 },
  NP: { nonAssumptiveLanguagePresence: 0.05, appropriateDetailLevel: 0.05, dignifiedTonePresence: 0.05, antiPatronizingSpecificity: 0.05, condescensionPenalty: 0.80, overExplainingPenalty: 0.70 },
  TS: { antiTargetLanguagePresence: 0.05, actorTreatmentPresence: 0.05, nonFunnelFramingPresence: 0.05, nonProspectAddressingPresence: 0.05, targetLanguagePenalty: 0.80, segmentLikeTreatmentPenalty: 0.70 },
  SF: { senderCenteringDensity: 0.80, selfPromotionalWeight: 0.70, senderNarrativeDominance: 0.75, readerMarginalizationPenalty: 0.80 },
  FL: { genericAudienceFraming: 0.80, situationalOversimplification: 0.70, categoryFlatteningDensity: 0.75, roleReductionPenalty: 0.80 },
  MI: { roleMismatch: 0.80, authorityMisread: 0.70, contextMisread: 0.75, readerPositionMismatchPenalty: 0.80 },
  relationship: 'COLD',
  purpose: 'NUDGE',
});
