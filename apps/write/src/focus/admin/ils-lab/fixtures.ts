import { ILSInputContract } from '../../../verification/doctrines/ils/contracts/inputs';

export interface ILSLabFixture {
  id: string;
  title: string;
  text: string;
  expectedPattern: string;
}

export const ILS_TEXT_FIXTURES: ILSLabFixture[] = [
  { id: 'strong-relevance-low-burden', title: 'Strong relevance + low burden', expectedPattern: 'low burden', text: 'Following up on your Q2 launch blocker: we can ship the integration patch by Thursday. If this timing works, reply "approve" and I will lock implementation and send the exact rollout checklist.' },
  { id: 'generic-opener-high-rg', title: 'Generic opener + high relevance gap', expectedPattern: 'high RG', text: 'Hope you are doing well. Just wanted to connect and share a thought. Let me know if you would like to chat sometime.' },
  { id: 'context-omission-follow-up', title: 'Context omission follow-up', expectedPattern: 'high CO', text: 'Checking in again. Can you do this? Need answer soon.' },
  { id: 'ambiguous-ask', title: 'Ambiguous ask', expectedPattern: 'high AA', text: 'Could you maybe review, edit, approve, or suggest next steps when you have time?' },
  { id: 'borrowed-metric-no-translation', title: 'Borrowed metric without translation', expectedPattern: 'high VTF', text: 'We increased CTR by 47% across enterprise campaigns. This is world-class. Interested?' },
  { id: 'structural-ghost', title: 'Structural ghost', expectedPattern: 'structural ghost', text: 'Our architecture is robust and scalable with a modern framework and strategic leverage. It is what it is.' },
  { id: 'no-timing-signal', title: 'No timing signal', expectedPattern: 'high TO', text: 'We should discuss this eventually. It could be useful at some point.' },
  { id: 'category-specificity-fraud', title: 'Category specificity fraud', expectedPattern: 'high GC', text: 'As a business leader in your industry at this stage, this solution provides value across strategic priorities.' },
  { id: 'role-flattened-targeting', title: 'Role-flattened targeting', expectedPattern: 'role flattening', text: 'For your role, this should matter. People in your category usually like this.' },
  { id: 'self-focused-pitch', title: 'Self-focused pitch', expectedPattern: 'high SD', text: 'I built this. I designed this approach. My team can help. I want to show how I think.' },
];

export const ADMIN_FIXTURE_INPUTS: Record<string, ILSInputContract> = {
  'strong-relevance-low-burden': {
    rg: { readerSpecificAnchorPresence: 0.95, situationalAnchorPresence: 0.95, priorContextCarryoverPresence: 0.95, openerRelevanceTimingScore: 0.95, genericOpenerPenalty: 0.05, roleOnlyTargetingPenalty: 0.05, categoryOnlyTargetingPenalty: 0.05, selfPositioningBeforeRelevancePenalty: 0.05, lateRelevancePenalty: 0.05 },
    co: { whyMessageExistsPresence: 0.95, situationalBridgePresence: 0.95, followUpCarryoverPresence: 0.95, compressedContextQuality: 0.9, contextDisplacementPenalty: 0.05, missingPriorEventLinkPenalty: 0.05 },
    aa: { explicitActionVerbPresence: 0.95, ctaSpecificity: 0.95, ctaUsability: 0.9, vagueAskPenalty: 0.05, multiAskPenalty: 0.05, conflictingAskPenalty: 0.05, latentAskPenalty: 0.05, optionalityTheaterPenalty: 0.05, orphanedAskPenalty: 0.05 },
    vtf: { featureToOutcomeTranslationPresence: 0.95, proofToReaderFitTranslationPresence: 0.95, outcomeVisibility: 0.9, sellerSideOnlyPenalty: 0.05, borrowedMetricPenalty: 0.05, valueShellPenalty: 0.05, structuralGhostPenalty: 0.05, whatItIsVsWhatItDoesImbalance: 0.05 },
    to: { timingMarkerPresence: 0.95, whyNowRationalePresence: 0.9, presentTenseRelevancePresence: 0.95, urgencyLegitimacy: 0.9, vagueUrgencyPenalty: 0.05, falseUrgencyPenalty: 0.05, temporalDisplacementPenalty: 0.05 },
    sd: { senderPronounWeight: 0.25, senderNounWeight: 0.2, earlyZoneSelfFocusWeight: 0.2, readerPronounOffset: 0.75, readerAnchorOffset: 0.7 },
    gc: { templatePhraseDensity: 0.1, reusableLanguageDensity: 0.1, roleAbstractionDensity: 0.1, stageAbstractionDensity: 0.1, industryAbstractionDensity: 0.1, genericOpenerPenalty: 0.1, genericClosePenalty: 0.1, bodyGenericityDilution: 0.1 },
    cr: { openerRestartSignal: 0.05, failureToContinueKnownContext: 0.05, genericReentryPattern: 0.05, restartBeforeCarryoverPenalty: 0.05 },
  },
};
