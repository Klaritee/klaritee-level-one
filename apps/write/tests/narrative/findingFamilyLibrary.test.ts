/**
 * Finding family sentence library tests — verifies all fifteen sentences
 * exist verbatim, all hashes are non-empty and deterministic.
 */
import {
  FINDING_FAMILY_SENTENCES,
  FINDING_FAMILY_LIBRARY_VERSION,
  getFindingFamilySentence,
} from '../../src/narrative/sentences/findingFamilyLibrary';
import type { FindingFamily } from '../../src/narrative/findings/findingFamilyRegistry';

const EXPECTED: Array<{ family: FindingFamily; tier: 'SOFT' | 'MEDIUM' | 'HARD'; sentence: string }> = [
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

describe('findingFamilyLibrary — verbatim rendering and deterministic hashing', () => {
  it('library version is 1.1.0', () => {
    expect(FINDING_FAMILY_LIBRARY_VERSION).toBe('1.1.0');
  });

  it('library contains exactly fifteen entries', () => {
    expect(FINDING_FAMILY_SENTENCES.length).toBe(15);
  });

  it('every expected sentence exists verbatim with a non-empty hash', () => {
    for (const e of EXPECTED) {
      const match = FINDING_FAMILY_SENTENCES.find(
        s => s.family === e.family && s.tier === e.tier,
      );
      expect(match).toBeDefined();
      expect(match!.sentence).toBe(e.sentence);
      expect(match!.sentenceHash.length).toBe(64);
    }
  });

  it('getFindingFamilySentence returns the exact verbatim string', () => {
    for (const e of EXPECTED) {
      const r = getFindingFamilySentence({ family: e.family, tier: e.tier });
      expect(r.sentence).toBe(e.sentence);
    }
  });

  it('getFindingFamilySentence throws for missing family/tier', () => {
    expect(() => getFindingFamilySentence({ family: 'SELF_FOCUS', tier: 'SOFT' })).not.toThrow();
    // @ts-expect-error — force an illegal combination
    expect(() => getFindingFamilySentence({ family: 'NOPE', tier: 'SOFT' })).toThrow();
  });

  it('hashes are byte-identical across two module imports', () => {
    const s1 = FINDING_FAMILY_SENTENCES;
    delete require.cache[require.resolve('../../src/narrative/sentences/findingFamilyLibrary')];
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod2 = require('../../src/narrative/sentences/findingFamilyLibrary');
    for (let i = 0; i < s1.length; i++) {
      expect(mod2.FINDING_FAMILY_SENTENCES[i].sentenceHash).toBe(s1[i].sentenceHash);
    }
  });

  it('sentences use straight ASCII apostrophes (U+0027)', () => {
    for (const s of FINDING_FAMILY_SENTENCES) {
      // Curly quotes are U+2018 / U+2019 — must not appear.
      expect(s.sentence.includes('\u2018')).toBe(false);
      expect(s.sentence.includes('\u2019')).toBe(false);
    }
  });
});
