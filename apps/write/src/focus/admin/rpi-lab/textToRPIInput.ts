/**
 * RPI Text-to-Signal Extraction
 *
 * Deterministic extraction bridge from raw text to RpiAlgorithmInputs.
 * Detects role accuracy, context alignment, power respect, non-patronizing tone,
 * target suppression, self-framing bias, flattening level, and misidentification.
 * Also infers relationship, purpose, and edge type from text signals.
 */
import type { RpiAlgorithmInputs } from '../../../verification/doctrines/rpi/contracts/inputs';
import type { RpiRelationship, RpiPurpose, RpiEdgeType } from '../../../verification/doctrines/rpi/core/edgeTypes';

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const hasWordChar = (term: string) => /\w/.test(term);
const count = (text: string, terms: string[]) => terms.reduce((acc, term) => {
  const pattern = hasWordChar(term) ? new RegExp(`\\b${term}\\b`, 'gi') : new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  return acc + (text.match(pattern)?.length ?? 0);
}, 0);
const presence = (text: string, terms: string[]) => (count(text, terms) > 0 ? 1 : 0);

// ==== Phrase families ====

// RA: Role Accuracy
const ROLE_SPECIFIC_PHRASES = [
  'your role as', 'in your position', 'as the decision-maker', 'as the lead',
  'given your responsibility', 'your team leads', 'your department',
  'your function', 'your mandate', 'in your capacity', 'your remit',
  'your oversight of', 'you oversee', 'you manage', 'you direct',
];
const ACTOR_LEVEL_PHRASES = [
  'your team', 'your org', 'your group', 'your department',
  'your division', 'you and your team', 'your direct reports',
  'your staff', 'your engineers', 'your developers', 'your analysts',
];
const DECISION_PARTICIPANT_PHRASES = [
  'your decision', 'your approval', 'your sign-off', 'your call',
  'you decide', 'you choose', 'your judgment', 'your authority',
  'your endorsement', 'your green light', 'up to you',
];
const GENERIC_LEAD_PHRASES = [
  'companies like yours', 'leaders like you', 'teams like yours',
  'professionals like you', 'organizations like yours', 'businesses like yours',
  'people in your position', 'someone in your role', 'folks like you',
  'decision-makers like you', 'executives like you',
];
const WRONG_ROLE_PHRASES = [
  'as a prospect', 'as a lead', 'as a buyer', 'as a customer',
  'as an opportunity', 'in our pipeline', 'in our funnel',
  'your account', 'your deal', 'your opportunity score',
];
const ANTI_SEGMENTATION_PHRASES = [
  'your specific situation', 'your particular challenge', 'your exact need',
  'your unique context', 'what you described', 'the problem you raised',
  'the issue you mentioned', 'your actual workflow',
];

// CA: Context Alignment
const OPERATIONAL_REALITY_PHRASES = [
  'your current process', 'your workflow', 'your deployment', 'your pipeline',
  'your infrastructure', 'your stack', 'your architecture', 'your roadmap',
  'your sprint', 'your backlog', 'your release cycle', 'your staging',
  'your production', 'your environment', 'your configuration',
];
const SITUATIONAL_CONSTRAINT_PHRASES = [
  'given your timeline', 'given your budget', 'given your headcount',
  'your constraint', 'your limitation', 'your blocker', 'your bottleneck',
  'your deadline', 'your capacity', 'your bandwidth', 'your resources',
];
const DOMAIN_CONTEXT_PHRASES = [
  'in your industry', 'in your market', 'in your sector', 'in your space',
  'for your vertical', 'your compliance requirements', 'your regulatory',
  'your security posture', 'your SLA', 'your uptime requirements',
];
const CONTEXT_FLATTENING_PHRASES = [
  'many companies', 'most teams', 'typically', 'generally speaking',
  'across the board', 'industry-wide', 'best practice for everyone',
  'all organizations', 'every company', 'standard approach',
  'one-size-fits-all', 'universal solution',
];
const GENERIC_CATEGORY_PHRASES = [
  'companies in your space', 'others in your industry', 'peers in your market',
  'similar organizations', 'comparable teams', 'other leaders',
  'your segment', 'your tier', 'your cohort', 'your category',
];

// PR: Power Respect
const AUTHORITY_ACKNOWLEDGMENT_PHRASES = [
  'you have authority', 'your authority', 'your decision-making power',
  'your autonomy', 'your jurisdiction', 'your ownership', 'you own this',
  'it is your call', 'your prerogative', 'at your discretion',
];
const CONSTRAINT_ACKNOWLEDGMENT_PHRASES = [
  'i understand your constraints', 'i know your bandwidth',
  'given your timeline', 'respecting your process',
  'acknowledging your priorities', 'within your parameters',
  'given what you are dealing with', 'considering your workload',
];
const AUTHORITY_MISMATCH_PHRASES = [
  'you should', 'you need to', 'you must', 'you have to',
  'it is critical that you', 'i recommend you', 'my advice is',
  'let me explain', 'allow me to teach', 'i will show you how',
  'what you need to understand', 'the thing to realize is',
];
const SENDER_OVERPOSITION_PHRASES = [
  'i am the expert', 'my experience shows', 'i have seen this before',
  'trust me on this', 'i know better', 'from my perspective',
  'i am here to help you understand', 'let me walk you through',
  'i will guide you', 'i will show you',
];
const RESPONSIBILITY_RECOGNITION_PHRASES = [
  'your responsibility', 'your accountability', 'what you are responsible for',
  'your commitments', 'your obligations', 'what falls under you',
  'your deliverables', 'your outcomes',
];

// NP: Non-Patronizing
const NON_ASSUMPTIVE_PHRASES = [
  'you likely already know', 'as you are aware', 'given your experience',
  'you have probably considered', 'building on your expertise',
  'consistent with your approach', 'as you have seen',
];
const APPROPRIATE_DETAIL_PHRASES = [
  'the key delta is', 'the specific change is', 'the net effect',
  'the bottom line', 'in summary', 'the upshot', 'the core difference',
];
const DIGNIFIED_TONE_PHRASES = [
  'for your consideration', 'for your review', 'at your convenience',
  'when it makes sense for you', 'your thoughts on this',
  'your perspective on', 'your take on',
];
const CONDESCENSION_PHRASES = [
  'let me explain how', 'you may not realize', 'you might not know',
  'just so you know', 'in case you were not aware', 'for your information',
  'a little background', 'a brief primer', 'let me break this down',
  'simply put', 'to put it simply', 'in layman terms',
  'as i am sure you will agree', 'obviously', 'clearly you need',
  // Subtle structural condescension
  'let me walk you through', 'allow me to explain', 'i will show you how',
  'you will want to know', 'you will need to understand',
  'the thing to realize', 'what you need to see', 'i think what you are missing',
  'if i may', 'with all due respect', 'i am sure you are busy but',
  'it is quite straightforward', 'it is actually simple',
];
const OVEREXPLAINING_PHRASES = [
  'what this means is', 'in other words', 'to clarify',
  'to be more specific', 'let me elaborate', 'to explain further',
  'the reason is', 'this is important because', 'the way it works is',
  'essentially', 'basically', 'fundamentally',
  // Structural overexplaining
  'to put that in context', 'for some background', 'a quick overview',
  'here is why that matters', 'the bottom line is', 'the short version is',
  'think of it this way', 'imagine if', 'picture this',
];

// TS: Target Suppression
const TARGET_LANGUAGE_PHRASES = [
  'prospect', 'lead', 'opportunity', 'pipeline', 'funnel', 'conversion',
  'qualified', 'mql', 'sql', 'icp', 'ideal customer', 'target account',
  'target market', 'persona', 'buyer journey', 'sales cycle',
  'nurture', 'drip', 'sequence', 'cadence', 'touchpoint',
];
const ACTOR_TREATMENT_PHRASES = [
  'your judgment', 'your decision', 'your expertise', 'your domain knowledge',
  'your professional experience', 'your operational knowledge',
  'what you know about', 'given what you have built',
];
const NON_FUNNEL_PHRASES = [
  'independent of any', 'regardless of', 'no strings attached',
  'no obligation', 'no commitment required', 'purely informational',
  'for your awareness', 'for your reference',
];
const SEGMENT_TREATMENT_PHRASES = [
  'in your segment', 'for your tier', 'your cohort', 'your category',
  'your account tier', 'your spend level', 'your revenue band',
  'based on your company size', 'for companies your size',
];

// SF: Self-Framing Bias
const SENDER_CENTERING_PHRASES = [
  'we are the leading', 'we are the best', 'our platform', 'our solution',
  'our technology', 'our product', 'our approach', 'our methodology',
  'our clients', 'our customers', 'our team of experts', 'we have helped',
  'we work with', 'we specialize in', 'we are proud to',
];
const SELF_PROMOTIONAL_PHRASES = [
  'award-winning', 'market-leading', 'industry-leading', 'best-in-class',
  'world-class', 'cutting-edge', 'state-of-the-art', 'revolutionary',
  'game-changing', 'groundbreaking', 'innovative', 'disruptive',
  'trusted by thousands', 'used by fortune 500', 'backed by',
];
const SENDER_NARRATIVE_PHRASES = [
  'we believe', 'our vision', 'our mission', 'our story',
  'our journey', 'we started because', 'our founder',
  'our core values', 'we are passionate about',
];

// FL: Flattening
const GENERIC_AUDIENCE_PHRASES = [
  'for teams like yours', 'for leaders like you', 'for organizations like yours',
  'designed for everyone', 'built for all', 'works for any',
  'regardless of your specific', 'no matter your',
];
const SITUATIONAL_OVERSIMPLIFICATION_PHRASES = [
  'just need to', 'simply', 'all you have to do', 'it is easy',
  'straightforward process', 'quick and simple', 'no complexity',
  'plug and play', 'out of the box', 'turnkey', 'seamless',
];
const CATEGORY_FLATTENING_PHRASES = [
  'companies in your industry', 'others in your space', 'your peers',
  'similar companies', 'comparable organizations', 'the market',
  'everyone in your position', 'people in your shoes',
];
const ROLE_REDUCTION_PHRASES = [
  'as a user', 'as an end user', 'as a stakeholder', 'as a team member',
  'as a manager', 'as a director', 'as a vp', 'as an executive',
  'as a c-suite', 'as a cto', 'as a ceo',
];

// MI: Misidentification
const ROLE_MISMATCH_PHRASES = [
  'you are the', 'you must be the', 'since you are responsible for',
  'as the person who', 'given that you handle', 'i assume you',
  'you are probably the one who', 'i understand you are the',
];
const AUTHORITY_MISREAD_PHRASES = [
  'you can approve', 'you have budget authority', 'you can sign off',
  'you control', 'you run', 'you own the budget',
  'you make the final call', 'the decision is yours alone',
];
const CONTEXT_MISREAD_PHRASES = [
  'you are currently dealing with', 'i know you are facing',
  'your biggest challenge right now', 'your top priority must be',
  'you are probably struggling with', 'i can tell that',
  'it is clear that you', 'based on what i have heard',
];

// ---- Normalization ----

export interface TextNormalizationResult {
  rawInput: string; canonicalInput: string; normalizedInput: string; charCount: number; wordCount: number;
}

export interface RPIExtractionTrace {
  normalization: TextNormalizationResult;
  subcomponents: Record<string, Record<string, number>>;
}

const normalizeText = (input: string): TextNormalizationResult => {
  const canonicalInput = input.replace(/\r\n/g, '\n').trim();
  const normalizedInput = canonicalInput.toLowerCase().replace(/\s+/g, ' ').trim();
  return { rawInput: input, canonicalInput, normalizedInput, charCount: canonicalInput.length, wordCount: canonicalInput ? canonicalInput.split(/\s+/).length : 0 };
};

// ---- Context inference ----

function inferRelationship(t: string): RpiRelationship {
  if (presence(t, ['as discussed', 'per our', 'our ongoing', 'our partnership', 'we have been working'])) return 'ESTABLISHED';
  if (presence(t, ['following up', 'per our call', 'after our', 'since our meeting', 'your feedback'])) return 'ACTIVE';
  if (presence(t, ['we met at', 'we spoke at', 'someone mentioned', 'referred by', 'you might remember'])) return 'WARM';
  return 'COLD';
}

function inferPurpose(t: string): RpiPurpose {
  if (presence(t, ['pricing', 'cost', 'quote', 'investment', 'budget', 'rate', 'fee'])) return 'PRICING';
  if (presence(t, ['proposal', 'recommend', 'suggest we', 'i propose', 'our recommendation'])) return 'PROPOSAL';
  if (presence(t, ['following up', 'as discussed', 'per our', 'checking in on', 'circling back'])) return 'FOLLOW_UP';
  if (presence(t, ['introducing', 'reaching out', 'first time', 'wanted to connect', 'initial'])) return 'INTRO';
  return 'NUDGE';
}

function inferEdgeType(t: string): RpiEdgeType {
  if (presence(t, ['internal', 'our team', 'our department', 'fellow', 'colleagues'])) return 'INSIDER_COMMUNICATION';
  if (presence(t, ['please report', 'directive', 'mandated', 'required by management'])) return 'HIERARCHICAL_MESSAGING';
  if (presence(t, ['api', 'sdk', 'deployment', 'architecture', 'stack', 'infrastructure', 'codebase'])) return 'TECHNICAL_MESSAGE';
  if (presence(t, ['board', 'executive summary', 'strategic', 'quarterly review', 'c-suite'])) return 'EXECUTIVE_BRIEF';
  return 'NONE';
}

// ---- Main extraction ----

export const extractRPIInputFromText = (input: string): { contract: RpiAlgorithmInputs; trace: RPIExtractionTrace } => {
  const normalization = normalizeText(input);
  const t = normalization.normalizedInput;
  const sentences = t.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const sentenceCount = Math.max(1, sentences.length);

  // Signal counts
  const roleSpecificHits = count(t, ROLE_SPECIFIC_PHRASES);
  const actorLevelHits = count(t, ACTOR_LEVEL_PHRASES);
  const decisionParticipantHits = count(t, DECISION_PARTICIPANT_PHRASES);
  const antiSegmentationHits = count(t, ANTI_SEGMENTATION_PHRASES);
  const genericLeadHits = count(t, GENERIC_LEAD_PHRASES);
  const wrongRoleHits = count(t, WRONG_ROLE_PHRASES);

  const operationalHits = count(t, OPERATIONAL_REALITY_PHRASES);
  const constraintHits = count(t, SITUATIONAL_CONSTRAINT_PHRASES);
  const domainHits = count(t, DOMAIN_CONTEXT_PHRASES);
  const contextFlatteningHits = count(t, CONTEXT_FLATTENING_PHRASES);
  const genericCategoryHits = count(t, GENERIC_CATEGORY_PHRASES);
  const contextPrecisionHits = count(t, ANTI_SEGMENTATION_PHRASES);

  const authorityAckHits = count(t, AUTHORITY_ACKNOWLEDGMENT_PHRASES);
  const constraintAckHits = count(t, CONSTRAINT_ACKNOWLEDGMENT_PHRASES);
  const responsibilityHits = count(t, RESPONSIBILITY_RECOGNITION_PHRASES);
  const decisionRespectHits = count(t, DECISION_PARTICIPANT_PHRASES);
  const authorityMismatchHits = count(t, AUTHORITY_MISMATCH_PHRASES);
  const senderOverpositionHits = count(t, SENDER_OVERPOSITION_PHRASES);

  const nonAssumptiveHits = count(t, NON_ASSUMPTIVE_PHRASES);
  const appropriateDetailHits = count(t, APPROPRIATE_DETAIL_PHRASES);
  const dignifiedToneHits = count(t, DIGNIFIED_TONE_PHRASES);
  const condescensionHits = count(t, CONDESCENSION_PHRASES);
  const overexplainingHits = count(t, OVEREXPLAINING_PHRASES);

  const targetLanguageHits = count(t, TARGET_LANGUAGE_PHRASES);
  const actorTreatmentHits = count(t, ACTOR_TREATMENT_PHRASES);
  const nonFunnelHits = count(t, NON_FUNNEL_PHRASES);
  const segmentTreatmentHits = count(t, SEGMENT_TREATMENT_PHRASES);

  const senderCenteringHits = count(t, SENDER_CENTERING_PHRASES);
  const selfPromotionalHits = count(t, SELF_PROMOTIONAL_PHRASES);
  const senderNarrativeHits = count(t, SENDER_NARRATIVE_PHRASES);
  const readerHits = count(t, ['you', 'your']);
  const senderHits = count(t, ['i', 'we', 'my', 'our']);

  const genericAudienceHits = count(t, GENERIC_AUDIENCE_PHRASES);
  const oversimplificationHits = count(t, SITUATIONAL_OVERSIMPLIFICATION_PHRASES);
  const categoryFlatteningHits = count(t, CATEGORY_FLATTENING_PHRASES);
  const roleReductionHits = count(t, ROLE_REDUCTION_PHRASES);

  const roleMismatchHits = count(t, ROLE_MISMATCH_PHRASES);
  const authorityMisreadHits = count(t, AUTHORITY_MISREAD_PHRASES);
  const contextMisreadHits = count(t, CONTEXT_MISREAD_PHRASES);

  // ---- RA: Role Accuracy ----
  const RA = {
    roleSpecificLanguagePresence: clamp01(roleSpecificHits / Math.max(1, sentenceCount)),
    actorLevelAddressingPresence: clamp01(actorLevelHits / Math.max(1, sentenceCount)),
    decisionParticipantRecognition: clamp01(decisionParticipantHits / 2),
    antiSegmentationSpecificity: clamp01(antiSegmentationHits / 2),
    genericLeadPenalty: clamp01(genericLeadHits / Math.max(1, sentenceCount)),
    wrongRoleAssumptionPenalty: clamp01(wrongRoleHits / Math.max(1, sentenceCount)),
  };

  // ---- CA: Context Alignment ----
  const CA = {
    operationalRealityAlignment: clamp01(operationalHits / Math.max(1, sentenceCount)),
    situationalConstraintRecognition: clamp01(constraintHits / 2),
    domainContextSpecificity: clamp01(domainHits / 2),
    contextPrecisionPresence: clamp01(contextPrecisionHits / 2),
    genericCategoryPenalty: clamp01((genericCategoryHits + contextFlatteningHits) / Math.max(1, sentenceCount)),
    contextFlatteningPenalty: clamp01(contextFlatteningHits / Math.max(1, sentenceCount)),
  };

  // ---- PR: Power Respect ----
  const PR = {
    authorityAcknowledgment: clamp01(authorityAckHits / 2),
    constraintAcknowledgment: clamp01(constraintAckHits / 2),
    responsibilityRecognition: clamp01(responsibilityHits / 2),
    decisionRespectPresence: clamp01(decisionRespectHits / 2),
    authorityMismatchPenalty: clamp01(authorityMismatchHits / Math.max(1, sentenceCount)),
    senderOverpositionPenalty: clamp01(senderOverpositionHits / Math.max(1, sentenceCount)),
  };

  // ---- NP: Non-Patronizing Tone ----
  const NP = {
    nonAssumptiveLanguagePresence: clamp01(nonAssumptiveHits > 0 ? 0.7 : (condescensionHits === 0 ? 0.5 : 0.08)),
    appropriateDetailLevel: clamp01(appropriateDetailHits > 0 ? 0.7 : (overexplainingHits === 0 ? 0.5 : 0.15)),
    dignifiedTonePresence: clamp01(dignifiedToneHits > 0 ? 0.7 : (condescensionHits === 0 && overexplainingHits === 0 ? 0.5 : 0.08)),
    antiPatronizingSpecificity: clamp01(nonAssumptiveHits > 0 && condescensionHits === 0 ? 0.7 : (condescensionHits === 0 ? 0.4 : 0.08)),
    condescensionPenalty: clamp01(condescensionHits / Math.max(1, Math.ceil(sentenceCount / 2))),
    overExplainingPenalty: clamp01(overexplainingHits / Math.max(1, Math.ceil(sentenceCount / 2))),
  };

  // SRSD: Sequential Register-Shift Detector for RPI
  // Detect authority inversion / condescension shift across sentences
  const rpiSentences = t.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 3);
  const respectSignals = /your (decision|authority|call|expertise|judgment|autonomy)/i;
  const condescendSignals = /let me (explain|walk|show|guide|teach)|you (should|need to|must|have to)|the (way|thing) (to|you need)/i;
  let authorityShiftCount = 0;
  for (let i = 1; i < rpiSentences.length; i++) {
    const prev = rpiSentences[i - 1]; const curr = rpiSentences[i];
    if ((respectSignals.test(prev) && condescendSignals.test(curr)) || (!condescendSignals.test(prev) && condescendSignals.test(curr) && rpiSentences.length >= 3)) authorityShiftCount++;
  }
  const authorityInversionBoost = clamp01(authorityShiftCount * 0.25);
  if (authorityInversionBoost > 0.10) {
    NP.condescensionPenalty = clamp01(Math.max(NP.condescensionPenalty, authorityInversionBoost));
    NP.antiPatronizingSpecificity = clamp01(Math.min(NP.antiPatronizingSpecificity, 1 - authorityInversionBoost));
  }

  // ---- TS: Target Suppression ----
  const TS = {
    antiTargetLanguagePresence: clamp01(targetLanguageHits === 0 ? 0.7 : Math.max(0, 0.7 - targetLanguageHits * 0.15)),
    actorTreatmentPresence: clamp01(actorTreatmentHits / 2),
    nonFunnelFramingPresence: clamp01(targetLanguageHits === 0 ? 0.7 : (nonFunnelHits > 0 ? 0.4 : 0.1)),
    nonProspectAddressingPresence: clamp01(wrongRoleHits === 0 && targetLanguageHits === 0 ? 0.7 : 0.1),
    targetLanguagePenalty: clamp01(targetLanguageHits / Math.max(1, sentenceCount)),
    segmentLikeTreatmentPenalty: clamp01(segmentTreatmentHits / Math.max(1, sentenceCount)),
  };

  // ---- SF: Self-Framing Bias ----
  const readerRatio = readerHits / Math.max(1, readerHits + senderHits);
  const SF = {
    senderCenteringDensity: clamp01(senderCenteringHits / Math.max(1, sentenceCount)),
    selfPromotionalWeight: clamp01(selfPromotionalHits / Math.max(1, sentenceCount)),
    senderNarrativeDominance: clamp01(senderNarrativeHits / Math.max(1, sentenceCount)),
    readerMarginalizationPenalty: clamp01(readerRatio < 0.3 && senderHits > 2 ? 0.6 : (readerRatio < 0.4 ? 0.3 : 0.05)),
  };

  // ---- FL: Flattening Level ----
  const FL = {
    genericAudienceFraming: clamp01(genericAudienceHits / Math.max(1, sentenceCount)),
    situationalOversimplification: clamp01(oversimplificationHits / Math.max(1, sentenceCount)),
    categoryFlatteningDensity: clamp01(categoryFlatteningHits / Math.max(1, sentenceCount)),
    roleReductionPenalty: clamp01(roleReductionHits / Math.max(1, sentenceCount)),
  };

  // ---- MI: Misidentification ----
  const MI = {
    roleMismatch: clamp01(roleMismatchHits / Math.max(1, sentenceCount)),
    authorityMisread: clamp01(authorityMisreadHits / Math.max(1, sentenceCount)),
    contextMisread: clamp01(contextMisreadHits / Math.max(1, sentenceCount)),
    readerPositionMismatchPenalty: clamp01(
      (roleMismatchHits + authorityMisreadHits + contextMisreadHits) > 0 && antiSegmentationHits === 0
        ? 0.5 : 0.05
    ),
  };

  const relationship = inferRelationship(t);
  const purpose = inferPurpose(t);
  const edgeType = inferEdgeType(t);

  return {
    contract: { RA, CA, PR, NP, TS, SF, FL, MI, relationship, purpose, edgeType },
    trace: {
      normalization,
      subcomponents: { RA, CA, PR, NP, TS, SF, FL, MI } as unknown as Record<string, Record<string, number>>,
    },
  };
};
