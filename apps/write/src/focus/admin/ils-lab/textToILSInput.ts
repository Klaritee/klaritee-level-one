import { ILSInputContract } from '../../../verification/doctrines/ils/contracts/inputs';
import { clamp01 } from '../../../verification/doctrines/ils/math/clamp01';

const hasWordChar = (term: string) => /\w/.test(term);
const count = (text: string, terms: string[]) => terms.reduce((acc, term) => {
  const pattern = hasWordChar(term) ? new RegExp(`\\b${term}\\b`, 'gi') : new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  return acc + (text.match(pattern)?.length ?? 0);
}, 0);
const presence = (text: string, terms: string[]) => (count(text, terms) > 0 ? 1 : 0);

export interface TextNormalizationResult {
  rawInput: string;
  canonicalInput: string;
  normalizedInput: string;
  charCount: number;
  wordCount: number;
}

export interface ILSExtractionTrace {
  normalization: TextNormalizationResult;
  subcomponents: Record<string, Record<string, number>>;
}

export const normalizeText = (input: string): TextNormalizationResult => {
  const canonicalInput = input.replace(/\r\n/g, '\n').trim();
  const normalizedInput = canonicalInput.toLowerCase().replace(/\s+/g, ' ').trim();
  return {
    rawInput: input,
    canonicalInput,
    normalizedInput,
    charCount: canonicalInput.length,
    wordCount: canonicalInput ? canonicalInput.split(/\s+/).length : 0,
  };
};

export const extractILSInputFromText = (input: string): { contract: ILSInputContract; trace: ILSExtractionTrace } => {
  const normalization = normalizeText(input);
  const t = normalization.normalizedInput;

  const anchorHits = count(t, ['following', 'regarding', 'q1', 'q2', 'launch', 'as discussed', 'your', 'deployment', 'pipeline', 'staging', 'blocker', 'integration', 'compliance', 'deadline', 'project', 'initiative']);
  const genericHits = count(t, ['hope', 'doing well', 'touch base', 'connect', 'sometime', 'wanted to reach out', 'just checking', 'happy to chat']);
  const askHits = count(t, ['reply', 'approve', 'confirm', 'schedule', 'send', 'review', 'decide', 'submit']);
  const ambiguousHits = count(t, ['maybe', 'perhaps', 'or', 'sometime', 'if possible', 'might', 'could be']);
  const timingHits = count(t, ['today', 'tomorrow', 'thursday', 'by', 'deadline', 'now', 'this week', 'before friday', 'end of week', 'next week']);
  const urgencyNoiseHits = count(t, ['urgent', 'asap', 'soon', 'immediately', 'right away']);
  const outcomeHits = count(t, ['outcome', 'result', 'impact', 'reduce', 'increase', 'faster', 'resolve', 'fix', 'save', 'unblock', 'improve', 'prevent', 'eliminate']);
  const metricHits = count(t, ['ctr', '%', 'roi', 'kpi', 'hours', 'days', '4 hours', 'percent']);
  const selfHits = count(t, ['i', 'my', 'me', 'we']);
  const readerHits = count(t, ['you', 'your']);
  const abstractionHits = count(t, ['industry', 'business leader', 'strategic', 'at this stage', 'category', 'role', 'companies like', 'leaders like']);
  const restartHits = count(t, ['checking in', 'again', 'just wanted', 'quick follow-up']);

  const rg = {
    readerSpecificAnchorPresence: clamp01((readerHits + presence(t, ['your team', 'your pipeline', 'your deployment'])) / 3),
    situationalAnchorPresence: clamp01((anchorHits + presence(t, ['blocker', 'follow-up', 'issue', 'constraint', 'bottleneck'])) / 4),
    priorContextCarryoverPresence: clamp01(presence(t, ['following up', 'as discussed', 'again'])),
    openerRelevanceTimingScore: clamp01(presence(t.split(/[.!?]/)[0] ?? '', ['launch', 'blocker', 'integration', 'following', 'regarding'])),
    genericOpenerPenalty: clamp01(genericHits / 3),
    roleOnlyTargetingPenalty: clamp01(presence(t, ['for your role', 'in your role']) * 0.8),
    categoryOnlyTargetingPenalty: clamp01(presence(t, ['in your category', 'industry']) * 0.8),
    selfPositioningBeforeRelevancePenalty: clamp01((selfHits > 2 && anchorHits === 0 ? 0.8 : 0.2)),
    lateRelevancePenalty: clamp01(anchorHits === 0 ? 0.8 : 0.15),
  };

  const co = {
    whyMessageExistsPresence: clamp01(presence(t, ['because', 'following up', 'regarding', 'for'])) ,
    situationalBridgePresence: clamp01(presence(t, ['launch', 'blocker', 'thread', 'follow-up'])),
    followUpCarryoverPresence: clamp01(presence(t, ['again', 'following up', 'as discussed'])),
    compressedContextQuality: clamp01(anchorHits > 0 ? 0.8 : 0.2),
    contextDisplacementPenalty: clamp01(anchorHits === 0 ? 0.8 : 0.2),
    missingPriorEventLinkPenalty: clamp01(presence(t, ['again']) && anchorHits === 0 ? 0.9 : 0.2),
  };

  const aa = {
    explicitActionVerbPresence: clamp01(askHits / 3),
    ctaSpecificity: clamp01(presence(t, ['reply', 'approve', 'send']) ? 0.9 : 0.2),
    ctaUsability: clamp01(askHits > 0 ? 0.8 : 0.1),
    vagueAskPenalty: clamp01(ambiguousHits / 3),
    multiAskPenalty: clamp01((count(t, ['review', 'edit', 'approve', 'suggest']) > 2 ? 0.8 : 0.2)),
    conflictingAskPenalty: clamp01(presence(t, ['or']) && askHits > 1 ? 0.7 : 0.1),
    latentAskPenalty: clamp01(askHits === 0 ? 0.8 : 0.1),
    optionalityTheaterPenalty: clamp01(presence(t, ['if possible', 'if you want']) * 0.7),
    orphanedAskPenalty: clamp01(askHits > 0 && outcomeHits === 0 && anchorHits === 0 ? 0.8 : 0.2),
  };

  // VTF featureToOutcomeTranslationPresence — gradient scoring based on outcome density,
  // reader fit, and metric support. Replaces binary 0.15/0.85 to enable NTCP window [0.49, 0.55).
  //
  // Coefficient provenance (tuned, not discovered):
  //   0.15 base   — low anchor matching the original no-outcome pole; ensures zero-outcome
  //                  text stays at 0.15 without requiring a special case.
  //   0.55 weight  — outcome-strength multiplier selected so that outcomeHits=2 (partial
  //                  translation) lands near 0.517, inside the NTCP window [0.49, 0.55),
  //                  while outcomeHits=3+ reaches ≥0.70 for strong translation.
  //   0.15 bonus   — reader-outcome fit bonus; rewards reader-directed outcomes. Combined
  //                  with the 0.55 multiplier, ensures 3+ outcomes + reader reaches ~0.85.
  //   0.10 bonus   — metric-outcome support bonus; rewards concrete metric backing, bringing
  //                  fully-supported translations toward 0.95–1.0.
  // These are intentionally selected design coefficients chosen to shape the value range
  // and make the NTCP calibration branch reachable. They are not arbitrary, not random,
  // but also not empirically discovered constants — they are tuned to the target behavioral
  // shape of the variable.
  const outcomeStrength = clamp01(outcomeHits / 3);
  const readerOutcomeFit = readerHits > 0 && outcomeHits > 0 ? 0.15 : 0;
  const metricOutcomeSupport = metricHits > 0 && outcomeHits > 0 ? 0.10 : 0;

  const vtf = {
    featureToOutcomeTranslationPresence: clamp01(0.15 + outcomeStrength * 0.55 + readerOutcomeFit + metricOutcomeSupport),
    proofToReaderFitTranslationPresence: clamp01(metricHits > 0 && readerHits > 0 ? 0.7 : (outcomeHits > 0 && readerHits > 0 ? 0.5 : 0.15)),
    outcomeVisibility: clamp01(outcomeHits / 2),
    sellerSideOnlyPenalty: clamp01(selfHits > readerHits ? 0.8 : 0.2),
    borrowedMetricPenalty: clamp01(metricHits > 0 && outcomeHits === 0 ? 0.9 : 0.1),
    valueShellPenalty: clamp01(presence(t, ['value', 'robust', 'scalable']) && outcomeHits === 0 ? 0.8 : 0.2),
    structuralGhostPenalty: clamp01(presence(t, ['it is what it is', 'modern framework']) ? 0.9 : 0.1),
    whatItIsVsWhatItDoesImbalance: clamp01(outcomeHits === 0 ? 0.8 : 0.2),
  };

  const to = {
    timingMarkerPresence: clamp01(timingHits > 0 ? 0.9 : 0.1),
    whyNowRationalePresence: clamp01(presence(t, ['deadline', 'by thursday', 'launch']) ? 0.8 : 0.2),
    presentTenseRelevancePresence: clamp01(presence(t, ['now', 'this week', 'today']) ? 0.8 : 0.2),
    urgencyLegitimacy: clamp01((timingHits > 0 && anchorHits > 0) ? 0.8 : 0.2),
    vagueUrgencyPenalty: clamp01(urgencyNoiseHits > 0 && timingHits === 0 ? 0.8 : 0.2),
    falseUrgencyPenalty: clamp01(urgencyNoiseHits > 0 && anchorHits === 0 ? 0.8 : 0.2),
    temporalDisplacementPenalty: clamp01(timingHits === 0 ? 0.8 : 0.2),
  };

  const sd = {
    senderPronounWeight: clamp01(selfHits / 10),
    senderNounWeight: clamp01(count(t, ['my team', 'our team', 'i']) / 6),
    earlyZoneSelfFocusWeight: clamp01((t.split(/[.!?]/)[0]?.match(/\b(i|my|we)\b/g)?.length ?? 0) / 4),
    readerPronounOffset: clamp01(readerHits / 10),
    readerAnchorOffset: clamp01(anchorHits / 5),
  };

  const gc = {
    templatePhraseDensity: clamp01(genericHits / 3),
    reusableLanguageDensity: clamp01(count(t, ['touch base', 'connect', 'chat']) / 3),
    roleAbstractionDensity: clamp01(presence(t, ['role', 'leader']) * 0.8),
    stageAbstractionDensity: clamp01(presence(t, ['at this stage']) * 0.8),
    industryAbstractionDensity: clamp01(presence(t, ['industry']) * 0.8),
    genericOpenerPenalty: clamp01(genericHits / 3),
    genericClosePenalty: clamp01(presence(t, ['let me know', 'sometime']) * 0.8),
    bodyGenericityDilution: clamp01(abstractionHits / 5),
  };

  const cr = {
    openerRestartSignal: clamp01(restartHits / 3),
    failureToContinueKnownContext: clamp01(restartHits > 0 && anchorHits === 0 ? 0.9 : 0.2),
    genericReentryPattern: clamp01(presence(t, ['checking in', 'just wanted']) * 0.9),
    restartBeforeCarryoverPenalty: clamp01(restartHits > 0 && co.followUpCarryoverPresence < 0.5 ? 0.8 : 0.2),
  };

  // NTCP: Near-Threshold Calibration Protocol
  // Nudge scores toward correct band when within tight tolerance AND structural corroboration exists
  const NTCP_TOLERANCE = 0.06;
  const PRESENT_THRESHOLD = 0.55;
  // RG: if close to PRESENT and multiple anchor signals exist
  if (rg.readerSpecificAnchorPresence >= PRESENT_THRESHOLD - NTCP_TOLERANCE && rg.readerSpecificAnchorPresence < PRESENT_THRESHOLD && anchorHits >= 3) {
    rg.readerSpecificAnchorPresence = clamp01(rg.readerSpecificAnchorPresence + 0.04);
  }
  if (rg.situationalAnchorPresence >= PRESENT_THRESHOLD - NTCP_TOLERANCE && rg.situationalAnchorPresence < PRESENT_THRESHOLD && readerHits >= 2) {
    rg.situationalAnchorPresence = clamp01(rg.situationalAnchorPresence + 0.04);
  }
  // VTF: if close to PRESENT and outcomes are detectable
  if (vtf.featureToOutcomeTranslationPresence >= PRESENT_THRESHOLD - NTCP_TOLERANCE && vtf.featureToOutcomeTranslationPresence < PRESENT_THRESHOLD && outcomeHits >= 2) {
    vtf.featureToOutcomeTranslationPresence = clamp01(vtf.featureToOutcomeTranslationPresence + 0.04);
  }
  // CO: if close to PRESENT and context signals exist
  if (co.whyMessageExistsPresence >= PRESENT_THRESHOLD - NTCP_TOLERANCE && co.whyMessageExistsPresence < PRESENT_THRESHOLD && anchorHits >= 2) {
    co.whyMessageExistsPresence = clamp01(co.whyMessageExistsPresence + 0.04);
  }

  // SSA: Sequential Structure Analysis — detect structural ghost and terminal weakening
  const ssaSentences = t.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length > 0);
  if (ssaSentences.length >= 3) {
    const earlyText = ssaSentences.slice(0, Math.ceil(ssaSentences.length / 3)).join(' ');
    const lateText = ssaSentences.slice(Math.floor(ssaSentences.length * 2 / 3)).join(' ');
    const earlyAnchor = count(earlyText, ['following', 'regarding', 'blocker', 'deployment', 'pipeline']);
    const lateGeneric = count(lateText, ['hope', 'let me know', 'happy to', 'whenever', 'feel free']);
    // Terminal weakening: strong opening decays into generic ending
    if (earlyAnchor > 0 && lateGeneric > 0) {
      vtf.valueShellPenalty = clamp01(Math.max(vtf.valueShellPenalty, 0.5));
    }
    // Structural ghost: looks like a message but no real substance progression
    const earlyGeneric = count(earlyText, ['hope', 'just wanted', 'touch base', 'connect']);
    if (earlyGeneric > 0 && lateGeneric > 0 && outcomeHits === 0 && askHits === 0) {
      rg.genericOpenerPenalty = clamp01(Math.max(rg.genericOpenerPenalty, 0.7));
      vtf.structuralGhostPenalty = clamp01(Math.max(vtf.structuralGhostPenalty, 0.6));
    }
  }

  return {
    contract: { rg, co, aa, vtf, to, sd, gc, cr },
    trace: {
      normalization,
      subcomponents: { rg, co, aa, vtf, to, sd, gc, cr },
    },
  };
};
