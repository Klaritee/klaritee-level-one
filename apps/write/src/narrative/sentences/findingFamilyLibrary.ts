/**
 * Finding family sentence library — fifteen copy-verbatim sentences,
 * three per family, one per severity tier. Every sentence is frozen and
 * covered by sentenceReceiptHash via buildSentenceReceipt.
 *
 * The strings here are the single source of truth. They render verbatim:
 * no punctuation edits, no period additions, no smart-quote conversions.
 * The apostrophes are straight ASCII (U+0027).
 */
import { createHash } from 'crypto';
import type { FindingFamily } from '../findings/findingFamilyRegistry';

export const FINDING_FAMILY_LIBRARY_VERSION = '1.1.0';

export type SeverityTier = 'SOFT' | 'MEDIUM' | 'HARD';

export type FindingFamilySentence = {
  family: FindingFamily;
  tier: SeverityTier;
  sentence: string;
  sentenceHash: string;
};

function hashSentence(s: string): string {
  return createHash('sha256').update(s, 'utf8').digest('hex');
}

const RAW: ReadonlyArray<{ family: FindingFamily; tier: SeverityTier; sentence: string }> = [
  { family: 'SELF_FOCUS',        tier: 'SOFT',   sentence: 'This is mostly about your side' },
  { family: 'SELF_FOCUS',        tier: 'MEDIUM', sentence: "You're in the spotlight here" },
  { family: 'SELF_FOCUS',        tier: 'HARD',   sentence: "It's all about you" },

  { family: 'ASK_WITHOUT_VALUE', tier: 'SOFT',   sentence: "You're leaning toward the ask" },
  { family: 'ASK_WITHOUT_VALUE', tier: 'MEDIUM', sentence: "You're asking before giving" },
  { family: 'ASK_WITHOUT_VALUE', tier: 'HARD',   sentence: 'You want something but have you earned it?' },

  { family: 'GENERIC_PHRASING',  tier: 'SOFT',   sentence: 'Some of this is autopilot phrasing' },
  { family: 'GENERIC_PHRASING',  tier: 'MEDIUM', sentence: 'Parts of this read like a template' },
  { family: 'GENERIC_PHRASING',  tier: 'HARD',   sentence: 'A bot could have sent this' },

  { family: 'MISSING_NEXT_STEP', tier: 'SOFT',   sentence: "The ending doesn't quite close" },
  { family: 'MISSING_NEXT_STEP', tier: 'MEDIUM', sentence: "They won't know what to do" },
  { family: 'MISSING_NEXT_STEP', tier: 'HARD',   sentence: 'You stopped before telling them what happens next' },

  { family: 'HARD_TO_SAY_YES',   tier: 'SOFT',   sentence: "There's a little resistance in the way" },
  { family: 'HARD_TO_SAY_YES',   tier: 'MEDIUM', sentence: "You're making it hard to say yes" },
  { family: 'HARD_TO_SAY_YES',   tier: 'HARD',   sentence: 'You built a wall between them and yes' },
];

export const FINDING_FAMILY_SENTENCES: readonly FindingFamilySentence[] = Object.freeze(
  RAW.map(r => Object.freeze({
    family: r.family,
    tier: r.tier,
    sentence: r.sentence,
    sentenceHash: hashSentence(r.sentence),
  })),
);

/**
 * Looks up a library sentence by family + tier. Throws on missing — missing
 * entries are a bug, not a soft failure.
 */
export function getFindingFamilySentence(params: {
  family: FindingFamily;
  tier: SeverityTier;
}): FindingFamilySentence {
  const { family, tier } = params;
  const match = FINDING_FAMILY_SENTENCES.find(s => s.family === family && s.tier === tier);
  if (!match) {
    throw new Error(`findingFamilyLibrary: no sentence for family=${family} tier=${tier}`);
  }
  return match;
}
