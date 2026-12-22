/**
 * Response-shape tests for data.receipt.segmentation.sentences.
 *
 * Witness contract:
 *   - sentences.length === sentenceCount (single source of truth)
 *   - sentences[i].text === canonicalText.slice(charStart, charEnd) exactly
 *   - canonicalText in the response is the exact string the engine analyzed
 *     (rawBody.trim() then CRLF/CR converted to LF)
 *   - ordinals are contiguous from zero, records are in document order
 *   - same input → same sentences across two invocations (deterministic IDs,
 *     offsets, and text)
 */
import { handleWriteAnalyze } from '../../src/application/handleWriteAnalyze';
import type { WriteAnalyzeResult } from '../../src/application/handleWriteAnalyze';

function claimableReceipt(input: string): WriteAnalyzeResult {
  const r = handleWriteAnalyze(input);
  if (!r.success) throw new Error('expected success, got error: ' + (r as { error: string }).error);
  if (r.claimability !== 'CLAIMABLE') {
    throw new Error('expected CLAIMABLE, got NON_CLAIMABLE — pick a longer fixture');
  }
  return r as WriteAnalyzeResult;
}

const SHORT_PARAGRAPH =
  'Following up on your deployment blocker. This fix resolves the staging failures. Reply approve before Friday.';

const MEDIUM_MULTI_PARAGRAPH =
  'Mr. X. Smith signed off on the rollout last Thursday. ' +
  'There are three open items: the migration script, the runbook, and the go/no-go call. ' +
  'We should "ship" the staging cutover tomorrow at 9am. ' +
  'Can you confirm the freeze window by EOD? ' +
  'If not, we push the window to Monday and re-plan the sequence.';

// Patterns typical of PDF text extraction: trailing periods inside short
// abbreviations, numbered list markers, quoted sentences, hard line breaks
// mid-sentence (CRLF to exercise the canonicalization path).
const PDF_LIKE_FIXTURE =
  '1. Review the attached proposal and reply approve before Friday.\r\n' +
  '2. The rollout plan lists three owners.\r\n' +
  'Our team will handle the staging cutover.\r\n' +
  '"This is the final draft," the memo concluded.\r\n' +
  'Reply with next steps by end of day.';

describe('data.receipt.segmentation.sentences — response-shape witness contract', () => {
  it('sentences.length === sentenceCount on a short typed paragraph', () => {
    const r = claimableReceipt(SHORT_PARAGRAPH);
    const seg = r.data.receipt.segmentation;
    expect(seg.sentences.length).toBe(seg.sentenceCount);
    expect(seg.sentences.length).toBeGreaterThan(0);
  });

  it('sentences.length === sentenceCount on a medium multi-paragraph fixture with abbreviations, lists, and quotes', () => {
    const r = claimableReceipt(MEDIUM_MULTI_PARAGRAPH);
    const seg = r.data.receipt.segmentation;
    expect(seg.sentences.length).toBe(seg.sentenceCount);
    expect(seg.sentences.length).toBeGreaterThan(1);
  });

  it('sentences.length === sentenceCount on a PDF-extraction-shaped fixture with CRLF breaks and list markers', () => {
    const r = claimableReceipt(PDF_LIKE_FIXTURE);
    const seg = r.data.receipt.segmentation;
    expect(seg.sentences.length).toBe(seg.sentenceCount);
    expect(seg.sentences.length).toBeGreaterThan(0);
  });

  it('text === canonicalText.slice(charStart, charEnd) exactly for every sentence across all fixtures', () => {
    for (const input of [SHORT_PARAGRAPH, MEDIUM_MULTI_PARAGRAPH, PDF_LIKE_FIXTURE]) {
      const r = claimableReceipt(input);
      const seg = r.data.receipt.segmentation;
      for (const s of seg.sentences) {
        expect(s.text).toBe(seg.canonicalText.slice(s.charStart, s.charEnd));
      }
    }
  });

  it('canonicalText in the response equals rawBody.trim() with CRLF/CR converted to LF', () => {
    const r = claimableReceipt(PDF_LIKE_FIXTURE);
    const expectedCanonical = PDF_LIKE_FIXTURE.trim().replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    expect(r.data.receipt.segmentation.canonicalText).toBe(expectedCanonical);
  });

  it('ordinals are contiguous starting at zero and records are in document order', () => {
    for (const input of [SHORT_PARAGRAPH, MEDIUM_MULTI_PARAGRAPH, PDF_LIKE_FIXTURE]) {
      const seg = claimableReceipt(input).data.receipt.segmentation;
      for (let i = 0; i < seg.sentences.length; i++) {
        expect(seg.sentences[i].ordinal).toBe(i);
        expect(seg.sentences[i].charStart).toBeLessThan(seg.sentences[i].charEnd);
        if (i > 0) {
          expect(seg.sentences[i - 1].charEnd).toBeLessThanOrEqual(seg.sentences[i].charStart);
        }
      }
    }
  });

  it('same input produces the same sentences array across two invocations (ids, offsets, text)', () => {
    const a = claimableReceipt(MEDIUM_MULTI_PARAGRAPH).data.receipt.segmentation;
    const b = claimableReceipt(MEDIUM_MULTI_PARAGRAPH).data.receipt.segmentation;
    expect(JSON.stringify(a.sentences)).toBe(JSON.stringify(b.sentences));
    expect(a.canonicalText).toBe(b.canonicalText);
    expect(a.canonicalTextHash).toBe(b.canonicalTextHash);
    expect(a.sentenceCount).toBe(b.sentenceCount);
  });

  it('pins sentenceCount for the short canonical fixture (regression guard on the tokenizer)', () => {
    const seg = claimableReceipt(SHORT_PARAGRAPH).data.receipt.segmentation;
    // Three terminal periods in the fixture → three sentences.
    expect(seg.sentenceCount).toBe(3);
    expect(seg.sentences.map((s) => s.sentenceId)).toEqual(['s_000', 's_001', 's_002']);
  });

  it('every sentenceId matches the zero-padded s_NNN format used by the tokenizer', () => {
    const seg = claimableReceipt(MEDIUM_MULTI_PARAGRAPH).data.receipt.segmentation;
    for (const s of seg.sentences) {
      expect(s.sentenceId).toMatch(/^s_\d{3,}$/);
    }
  });
});
