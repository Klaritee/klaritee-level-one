/**
 * Deterministic sentence segmentation tests.
 */
import {
  segmentSentences,
  TOKENIZER_VERSION,
} from '../../src/narrative/segmentation/segmentSentences';

describe('segmentSentences — deterministic tokenizer', () => {
  it('exposes tokenizer version 1.0.0', () => {
    expect(TOKENIZER_VERSION).toBe('1.0.0');
  });

  it('returns empty segments for empty input', () => {
    const r = segmentSentences('');
    expect(r.segments).toEqual([]);
    expect(r.canonicalTextHash.length).toBe(64);
    expect(r.tokenizerVersion).toBe('1.0.0');
  });

  it('single sentence without terminal punctuation yields one segment', () => {
    const r = segmentSentences('Hello there friend');
    expect(r.segments.length).toBe(1);
    expect(r.segments[0].sentenceId).toBe('s_000');
    expect(r.segments[0].text).toBe('Hello there friend');
    expect(r.segments[0].start).toBe(0);
    expect(r.segments[0].end).toBe('Hello there friend'.length);
  });

  it('multiple sentences segment at terminal punctuation', () => {
    const input = 'First one. Second one! Third one?';
    const r = segmentSentences(input);
    expect(r.segments.length).toBe(3);
    expect(r.segments[0].text).toBe('First one.');
    expect(r.segments[1].text).toBe('Second one!');
    expect(r.segments[2].text).toBe('Third one?');
    expect(r.segments[0].sentenceId).toBe('s_000');
    expect(r.segments[1].sentenceId).toBe('s_001');
    expect(r.segments[2].sentenceId).toBe('s_002');
  });

  it('canonicalizes CRLF and CR to LF', () => {
    const r1 = segmentSentences('Line one.\r\nLine two.\r\nLine three.');
    const r2 = segmentSentences('Line one.\nLine two.\nLine three.');
    expect(r1.canonicalTextHash).toBe(r2.canonicalTextHash);
    expect(r1.segments.length).toBe(3);
  });

  it('respects abbreviation rule: "Mr. X." does not split at the first period', () => {
    // Per spec the guard only covers "period + whitespace + single uppercase
    // letter + period" — so "Mr." is guarded because it is followed by
    // " X.". The period after "X" is itself a boundary (no further guard),
    // so "Mr. X. Smith said hello." segments into "Mr. X." and
    // "Smith said hello.".
    const r = segmentSentences('Mr. X. Smith said hello.');
    expect(r.segments.length).toBe(2);
    expect(r.segments[0].text).toBe('Mr. X.');
    expect(r.segments[1].text).toBe('Smith said hello.');
  });

  it('does not apply the abbreviation rule to generic word abbreviations', () => {
    // "Dr. Smith" is not special-cased — the spec rule only covers
    // "letter." followed by a period (e.g. "Mr. X.").
    const r = segmentSentences('Dr. Smith said hello.');
    expect(r.segments.length).toBe(2);
    expect(r.segments[0].text).toBe('Dr.');
    expect(r.segments[1].text).toBe('Smith said hello.');
  });

  it('handles multiple terminal punctuations as single boundary', () => {
    const r = segmentSentences('Wait... really?');
    // "Wait..." then "really?"
    expect(r.segments.length).toBe(2);
    expect(r.segments[0].text).toBe('Wait...');
    expect(r.segments[1].text).toBe('really?');
  });

  it('produces byte-identical segmentation across two runs on a 50-sentence corpus', () => {
    const parts: string[] = [];
    for (let i = 0; i < 50; i++) {
      parts.push(`Sentence number ${i} in the corpus.`);
    }
    const corpus = parts.join(' ');

    const a = segmentSentences(corpus);
    const b = segmentSentences(corpus);

    expect(a.segments.length).toBe(50);
    expect(b.segments.length).toBe(50);
    expect(JSON.stringify(a.segments)).toBe(JSON.stringify(b.segments));
    expect(a.canonicalTextHash).toBe(b.canonicalTextHash);
  });

  it('pad width grows past 3 digits for very long inputs', () => {
    const parts: string[] = [];
    for (let i = 0; i <= 1000; i++) parts.push(`Q${i} goes here.`);
    const r = segmentSentences(parts.join(' '));
    // At length > 999, pad width becomes 4
    expect(r.segments.length).toBeGreaterThan(999);
    expect(r.segments[0].sentenceId.length).toBe(2 + 4);
    expect(r.segments[0].sentenceId.startsWith('s_0000')).toBe(true);
  });
});
