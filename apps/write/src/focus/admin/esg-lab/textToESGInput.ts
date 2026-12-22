/**
 * ESG Text-to-Signal Extraction
 *
 * Deterministic extraction bridge from raw text to EsgAlgorithmInputs.
 * Detects emotional precision, situational fit, reader mirroring, tone authenticity,
 * generic emotion density, emotional mismatch, and emotional inflation.
 *
 * Also infers purpose, relationship, temperature, and edge type from text signals.
 */
import type { EsgAlgorithmInputs } from '../../../verification/doctrines/esg/contracts/inputs';
import type { EsgPurpose, EsgRelationship, EsgTemperature, EsgEdgeType } from '../../../verification/doctrines/esg/core/edgeTypes';

// ---- Utility helpers ----

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const hasWordChar = (term: string) => /\w/.test(term);
const count = (text: string, terms: string[]) => terms.reduce((acc, term) => {
  const pattern = hasWordChar(term) ? new RegExp(`\\b${term}\\b`, 'gi') : new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  return acc + (text.match(pattern)?.length ?? 0);
}, 0);
const presence = (text: string, terms: string[]) => (count(text, terms) > 0 ? 1 : 0);

// ---- Phrase families ----

const GENERIC_EMOTION_PHRASES = [
  'hope you are doing well', 'hope all is well', 'hope this finds you', 'hope you are well',
  'excited to connect', 'thrilled', 'grateful', 'appreciate your time', 'looking forward',
  'great to hear', 'wonderful', 'fantastic', 'amazing', 'awesome',
  'thanks so much', 'thank you so much', 'really appreciate',
];

const SYNTHETIC_WARMTH_PHRASES = [
  'just wanted to reach out', 'wanted to touch base', 'checking in',
  'hope you had a great', 'trust you are', 'i hope you',
  'wishing you', 'sending good vibes', 'warm regards',
];

const TEMPLATED_PHRASES = [
  'i wanted to take a moment', 'i just wanted to say', 'i wanted to let you know',
  'please do not hesitate', 'do not hesitate to', 'at your earliest convenience',
  'i would love to', 'it would be great to', 'it means a lot',
];

const INFLATION_PHRASES = [
  'incredibly', 'absolutely', 'extremely', 'tremendously', 'phenomenal',
  'game-changing', 'revolutionary', 'transformative', 'unbelievable',
  'beyond excited', 'could not be more', 'once in a lifetime',
  'unprecedented', 'extraordinary',
];

const MISMATCH_EXCITEMENT_IN_NEGATIVE = [
  'excited about the delay', 'thrilled about the issue', 'happy about the problem',
  'looking forward to the challenge', 'great news about the failure',
];

const SITUATION_EMOTION_TERMS = [
  'concerned about', 'worried about', 'frustrated by', 'relieved that',
  'confident that', 'optimistic about', 'disappointed by', 'encouraged by',
  'surprised by', 'stressed about', 'overwhelmed by', 'uncertain about',
];

const STATE_SPECIFIC_NOUNS = [
  'the deadline', 'the blocker', 'the budget', 'the delay', 'the risk',
  'the opportunity', 'the decision', 'the outcome', 'the feedback',
  'your concern', 'your frustration', 'your timeline', 'your constraint',
  'the pressure', 'the stakes', 'the urgency', 'the complexity',
];

const READER_MIRROR_TERMS = [
  'you must be', 'you are probably', 'i understand your', 'i know you',
  'given your', 'from your perspective', 'your team is facing',
  'the pressure on your', 'your concern about', 'what you are dealing with',
  'you mentioned', 'you asked about', 'your feedback on',
];

const CONTEXT_ANCHOR_TERMS = [
  'following up on', 'as discussed', 'regarding', 'per our', 'based on',
  'since our', 'after our', 'given the', 'in light of', 'because of',
];

const STAKES_TERMS = [
  'deadline', 'budget', 'risk', 'compliance', 'audit', 'legal',
  'revenue', 'customer', 'launch', 'critical', 'urgent', 'high priority',
];

const NEGATIVE_CONTEXT_TERMS = [
  'delay', 'problem', 'issue', 'failure', 'loss', 'missed', 'declined',
  'rejected', 'blocked', 'broken', 'error', 'bug', 'outage', 'incident',
];

const TECHNICAL_TERMS = [
  'api', 'database', 'deployment', 'pipeline', 'infrastructure',
  'codebase', 'repository', 'server', 'configuration', 'architecture',
  'integration', 'migration', 'endpoint', 'latency', 'throughput',
];

const CRISIS_TERMS = [
  'outage', 'incident', 'breach', 'emergency', 'critical failure',
  'data loss', 'security', 'downtime', 'escalation',
];

// ---- Normalization ----

export interface TextNormalizationResult {
  rawInput: string;
  canonicalInput: string;
  normalizedInput: string;
  charCount: number;
  wordCount: number;
}

export interface ESGExtractionTrace {
  normalization: TextNormalizationResult;
  subcomponents: Record<string, Record<string, number>>;
}

const normalizeText = (input: string): TextNormalizationResult => {
  const canonicalInput = input.replace(/\r\n/g, '\n').trim();
  const normalizedInput = canonicalInput.toLowerCase().replace(/\s+/g, ' ').trim();
  return { rawInput: input, canonicalInput, normalizedInput, charCount: canonicalInput.length, wordCount: canonicalInput ? canonicalInput.split(/\s+/).length : 0 };
};

// ---- Context inference ----

function inferPurpose(t: string): EsgPurpose {
  if (presence(t, ['pricing', 'cost', 'quote', 'investment', 'budget proposal'])) return 'PRICING';
  if (presence(t, ['proposal', 'recommend', 'suggest we', 'i propose'])) return 'PROPOSAL';
  if (presence(t, ['following up', 'as discussed', 'per our', 'checking in on'])) return 'FOLLOW_UP';
  if (presence(t, ['reconnect', 'been a while', 'long time', 'catching up'])) return 'RECONNECT';
  if (presence(t, ['attached', 'here is the', 'sharing', 'resource', 'fyi'])) return 'RESOURCE_SHARE';
  return 'NUDGE';
}

function inferRelationship(t: string): EsgRelationship {
  if (presence(t, ['as we discussed', 'our ongoing', 'as you know', 'our partnership', 'we have been working'])) return 'ESTABLISHED';
  if (presence(t, ['per our call', 'from our meeting', 'following up on our', 'as discussed'])) return 'ACTIVE';
  if (presence(t, ['you mentioned', 'we met at', 'you may recall'])) return 'WARM';
  return 'COLD';
}

function inferTemperature(t: string): EsgTemperature {
  if (count(t, CRISIS_TERMS) > 0 || count(t, ['urgent', 'immediately', 'critical', 'asap']) > 1) return 'HOT';
  if (count(t, STAKES_TERMS) > 1 || presence(t, ['important', 'significant', 'meaningful'])) return 'WARM';
  return 'COOL';
}

function inferEdgeType(t: string, wordCount: number): EsgEdgeType {
  if (count(t, CRISIS_TERMS) >= 2) return 'CRISIS_MESSAGE';
  if (count(t, TECHNICAL_TERMS) >= 3) return 'TECHNICAL_MESSAGE';
  if (wordCount < 30) return 'SPARSE_DRAFT';
  if (count(t, CONTEXT_ANCHOR_TERMS) >= 2 && count(t, STATE_SPECIFIC_NOUNS) >= 2) return 'HIGH_CONTEXT';
  return 'NONE';
}

// ---- Main extraction ----

export const extractESGInputFromText = (input: string): { contract: EsgAlgorithmInputs; trace: ESGExtractionTrace } => {
  const normalization = normalizeText(input);
  const t = normalization.normalizedInput;
  const sentences = t.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const sentenceCount = Math.max(1, sentences.length);

  // ---- Signal detection ----

  const genericHits = count(t, GENERIC_EMOTION_PHRASES);
  const syntheticHits = count(t, SYNTHETIC_WARMTH_PHRASES);
  const templatedHits = count(t, TEMPLATED_PHRASES);
  const inflationHits = count(t, INFLATION_PHRASES);
  const situationEmotionHits = count(t, SITUATION_EMOTION_TERMS);
  const stateNounHits = count(t, STATE_SPECIFIC_NOUNS);
  const readerMirrorHits = count(t, READER_MIRROR_TERMS);
  const contextAnchorHits = count(t, CONTEXT_ANCHOR_TERMS);
  const stakesHits = count(t, STAKES_TERMS);
  const negativeHits = count(t, NEGATIVE_CONTEXT_TERMS);
  const mismatchExcitementHits = count(t, MISMATCH_EXCITEMENT_IN_NEGATIVE);
  const readerHits = count(t, ['you', 'your']);
  const selfHits = count(t, ['i', 'my', 'me', 'we', 'our']);

  // Broad positive phrases that lack context anchoring
  const broadPositivityHits = count(t, ['great', 'wonderful', 'fantastic', 'amazing', 'awesome', 'excellent', 'terrific']);
  // Context-free appreciation
  const contextFreeAppreciation = count(t, ['appreciate', 'grateful', 'thankful', 'thanks for']);

  // Non-abstract = emotion tied to a real noun/event (not "excited" but "concerned about the deadline")
  const nonAbstractEmotionPresence = clamp01(situationEmotionHits / Math.max(1, sentenceCount));
  // Contextual embedding = emotion appears alongside real context anchors
  const contextualEmbeddingPresence = clamp01((contextAnchorHits > 0 && situationEmotionHits > 0) ? Math.min(contextAnchorHits, situationEmotionHits) / Math.max(1, sentenceCount) : (contextAnchorHits > 0 ? 0.2 : 0));

  // ---- EP: Emotional Precision ----
  const EP = {
    situationLinkedEmotionPresence: clamp01(situationEmotionHits / Math.max(1, sentenceCount)),
    stateSpecificNounPresence: clamp01(stateNounHits / Math.max(1, sentenceCount * 2)),
    nonAbstractEmotionPresence,
    contextualEmbeddingPresence,
    vagueEmotionPenalty: clamp01(genericHits / Math.max(1, sentenceCount)),
    abstractPositivityPenalty: clamp01(broadPositivityHits > 0 && situationEmotionHits === 0 ? 0.6 : (broadPositivityHits / Math.max(1, sentenceCount * 2))),
  };

  // ---- SF: Situational Fit ----
  const hasNegativeContext = negativeHits > 0;
  const hasHighStakes = stakesHits > 1;
  const hasExcitement = count(t, ['excited', 'thrilled', 'amazing', 'fantastic']) > 0;
  const hasFlatTone = genericHits === 0 && situationEmotionHits === 0 && inflationHits === 0;

  const SF = {
    toneToMessageTypeAlignment: clamp01(contextAnchorHits > 0 && situationEmotionHits > 0 ? 0.7 : (contextAnchorHits > 0 ? 0.4 : 0.15)),
    stakesAlignment: clamp01(stakesHits > 0 && situationEmotionHits > 0 ? 0.7 : (stakesHits > 0 ? 0.3 : 0.15)),
    timingAlignment: clamp01(contextAnchorHits / 3),
    emotionalAppropriateness: clamp01(situationEmotionHits > 0 && genericHits === 0 ? 0.7 : (situationEmotionHits > 0 ? 0.4 : 0.15)),
    excitementInNegativeContextPenalty: clamp01(hasNegativeContext && hasExcitement ? 0.7 : (mismatchExcitementHits / 2)),
    neutralityInHighStakesPenalty: clamp01(hasHighStakes && hasFlatTone ? 0.6 : 0.05),
  };

  // ---- RMA: Reader Mirror Accuracy ----
  const RMA = {
    readerConcernReflectionPresence: clamp01(readerMirrorHits / 2),
    likelyStateMirroringPresence: clamp01(readerHits > 0 && situationEmotionHits > 0 ? 0.6 : (readerHits > 0 ? 0.2 : 0.05)),
    pressureRecognitionPresence: clamp01(presence(t, ['the pressure', 'your constraint', 'your timeline', 'the urgency', 'your deadline'])),
    internalConditionRecognitionPresence: clamp01(presence(t, ['you must be', 'you are probably', 'i understand your', 'i know you'])),
    readerMissPenalty: clamp01(selfHits > readerHits * 2 && readerMirrorHits === 0 ? 0.6 : 0.1),
    wrongStateProjectionPenalty: clamp01(mismatchExcitementHits > 0 ? 0.6 : 0.05),
  };

  // ---- NST: Non-Synthetic Tone ----
  const totalEmotionalPhrases = genericHits + syntheticHits + templatedHits + situationEmotionHits;
  const uniqueRatio = totalEmotionalPhrases > 0 ? situationEmotionHits / totalEmotionalPhrases : 0.5;

  const NST = {
    uniquenessOfAffectLanguage: clamp01(uniqueRatio),
    phraseOriginality: clamp01(1 - (templatedHits / Math.max(1, sentenceCount))),
    nonTemplatedExpressionPresence: clamp01(situationEmotionHits > 0 && templatedHits === 0 ? 0.7 : (situationEmotionHits > templatedHits ? 0.4 : 0.1)),
    groundedTonePresence: clamp01(contextAnchorHits > 0 && situationEmotionHits > 0 ? 0.7 : (contextAnchorHits > 0 ? 0.3 : 0.1)),
    templatedPhrasePenalty: clamp01(templatedHits / Math.max(1, sentenceCount)),
    syntheticWarmthPenalty: clamp01(syntheticHits / Math.max(1, sentenceCount)),
  };

  // ---- GE: Generic Emotion Density ----
  const GE = {
    genericPhraseDensity: clamp01(genericHits / Math.max(1, sentenceCount)),
    reusableAffectDensity: clamp01(syntheticHits / Math.max(1, sentenceCount)),
    broadPositivityDensity: clamp01(broadPositivityHits / Math.max(1, sentenceCount)),
    contextFreeAppreciationDensity: clamp01(contextFreeAppreciation > 0 && contextAnchorHits === 0 ? 0.6 : (contextFreeAppreciation / Math.max(1, sentenceCount * 2))),
  };

  // ---- EM: Emotional Mismatch ----
  const EM = {
    toneContextMismatch: clamp01(hasNegativeContext && hasExcitement ? 0.7 : (mismatchExcitementHits > 0 ? 0.5 : 0.05)),
    stakesMismatch: clamp01(hasHighStakes && genericHits > situationEmotionHits ? 0.5 : 0.05),
    emotionalTemperatureMismatch: clamp01(inflationHits > 0 && stakesHits === 0 ? 0.5 : 0.05),
    affectiveDisplacementPenalty: clamp01(selfHits > readerHits * 3 && situationEmotionHits === 0 ? 0.5 : 0.05),
  };

  // SRSD: Sequential Register-Shift Detector
  // Detect persona split / register collapse across sentence transitions
  const srsdSentences = t.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 3);
  const advisorSignals = /understand|acknowledge|hear you|concerned|navigating|aware of/i;
  const vendorSignals = /pricing|proposal|schedule|demo|our (product|solution|platform|team)|sign up|get started/i;
  const warmSignals = /care|support|help you|your needs|your situation/i;
  const coldSignals = /terms|contract|invoice|deadline|compliance|required/i;
  let registerShiftCount = 0;
  for (let i = 1; i < srsdSentences.length; i++) {
    const prev = srsdSentences[i - 1]; const curr = srsdSentences[i];
    if ((advisorSignals.test(prev) && vendorSignals.test(curr)) || (warmSignals.test(prev) && coldSignals.test(curr))) registerShiftCount++;
  }
  const srsdPenalty = clamp01(registerShiftCount * 0.35);
  if (srsdPenalty > 0.15) {
    EM.toneContextMismatch = clamp01(Math.max(EM.toneContextMismatch, srsdPenalty));
    EM.affectiveDisplacementPenalty = clamp01(Math.max(EM.affectiveDisplacementPenalty, srsdPenalty * 0.8));
  }

  // ---- EI: Emotional Inflation ----
  const EI = {
    overEnthusiasmDensity: clamp01(inflationHits / Math.max(1, sentenceCount)),
    exaggeratedSignificanceDensity: clamp01(count(t, ['game-changing', 'revolutionary', 'transformative', 'unprecedented', 'extraordinary']) / Math.max(1, sentenceCount)),
    inflatedUrgencyAffect: clamp01(count(t, ['beyond excited', 'could not be more', 'once in a lifetime', 'unbelievable']) / Math.max(1, sentenceCount)),
    overstatementPenalty: clamp01(inflationHits > 2 ? 0.7 : (inflationHits > 0 ? inflationHits * 0.25 : 0.05)),
  };

  // ---- Context inference ----
  const purpose = inferPurpose(t);
  const relationship = inferRelationship(t);
  const temperature = inferTemperature(t);
  const edgeType = inferEdgeType(t, normalization.wordCount);

  return {
    contract: { EP, SF, RMA, NST, GE, EM, EI, purpose, relationship, temperature, edgeType },
    trace: {
      normalization,
      subcomponents: { EP, SF, RMA, NST, GE, EM, EI } as unknown as Record<string, Record<string, number>>,
    },
  };
};
