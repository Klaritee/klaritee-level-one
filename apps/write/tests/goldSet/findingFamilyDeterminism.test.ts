/**
 * Gold-set determinism test — three fixed inputs run three times each.
 * Asserts byte-identical receipts and attributions across runs.
 */
import { handleWriteAnalyze } from '../../src/application/handleWriteAnalyze';
import type { WriteAnalyzeResult } from '../../src/application/handleWriteAnalyze';

const GOLD_INPUTS = [
  'I wanted to reach out and see if you could review the attached. Let me know when you get a chance.',
  'Per our last conversation, I need this back by EOD. Thanks in advance.',
  'The deliverable is ready for your signature. Returning it by Thursday completes the filing on time. I can walk through any questions before then.',
];

function runAsClaimable(input: string): WriteAnalyzeResult {
  const r = handleWriteAnalyze(input);
  expect(r.success).toBe(true);
  expect((r as WriteAnalyzeResult).claimability).toBe('CLAIMABLE');
  return r as WriteAnalyzeResult;
}

function assertRunsIdentical(a: WriteAnalyzeResult, b: WriteAnalyzeResult): void {
  expect(a.data.receipt.sourceInputHash).toBe(b.data.receipt.sourceInputHash);
  expect(a.data.receipt.canonicalChainHash).toBe(b.data.receipt.canonicalChainHash);
  expect(a.data.receipt.canonicalBatonLineageHash).toBe(b.data.receipt.canonicalBatonLineageHash);
  expect(a.sentenceReceipt.sentenceReceiptHash).toBe(b.sentenceReceipt.sentenceReceiptHash);

  for (let i = 0; i < a.data.chain.length; i++) {
    const as = a.data.chain[i].result.findingFamilyAttributions ?? [];
    const bs = b.data.chain[i].result.findingFamilyAttributions ?? [];
    expect(as.length).toBe(bs.length);
    for (let j = 0; j < as.length; j++) {
      expect(as[j].span.charStart).toBe(bs[j].span.charStart);
      expect(as[j].span.charEnd).toBe(bs[j].span.charEnd);
      expect(as[j].severityTier).toBe(bs[j].severityTier);
      expect(as[j].sentenceTemplate.sentenceHash).toBe(bs[j].sentenceTemplate.sentenceHash);
    }
  }
}

describe('gold-set finding-family determinism', () => {
  for (const input of GOLD_INPUTS) {
    it(`produces byte-identical envelope across 3 runs: "${input.slice(0, 40)}..."`, () => {
      const r1 = runAsClaimable(input);
      const r2 = runAsClaimable(input);
      const r3 = runAsClaimable(input);
      assertRunsIdentical(r1, r2);
      assertRunsIdentical(r2, r3);
      assertRunsIdentical(r1, r3);
    });
  }

  it('inputs 1 and 2 emit at least one attribution; input 3 may emit zero', () => {
    const r1 = runAsClaimable(GOLD_INPUTS[0]);
    const r2 = runAsClaimable(GOLD_INPUTS[1]);
    const r3 = runAsClaimable(GOLD_INPUTS[2]);

    const count1 = r1.data.chain.reduce((s, h) => s + (h.result.findingFamilyAttributions?.length ?? 0), 0);
    const count2 = r2.data.chain.reduce((s, h) => s + (h.result.findingFamilyAttributions?.length ?? 0), 0);
    const count3 = r3.data.chain.reduce((s, h) => s + (h.result.findingFamilyAttributions?.length ?? 0), 0);

    expect(count1 + count2).toBeGreaterThan(0);
    expect(count3).toBeGreaterThanOrEqual(0);
  });

  it('spanAttribution.state switches to SENTENCE_CLAIMABLE only when attributions exist', () => {
    for (const input of GOLD_INPUTS) {
      const r = runAsClaimable(input);
      const total = r.data.chain.reduce((s, h) => s + (h.result.findingFamilyAttributions?.length ?? 0), 0);
      if (total > 0) {
        expect(r.spanAttribution.state).toBe('SENTENCE_CLAIMABLE');
      } else {
        expect(r.spanAttribution.state).toBe('NON_CLAIMABLE');
      }
    }
  });
});
