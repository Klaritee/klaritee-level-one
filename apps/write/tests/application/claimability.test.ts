/**
 * Claimability classifier + handler tests.
 * Covers: classifier unit tests, handler integration, boundary cases,
 * determinism, receipt governance, route parity, no-math-regression.
 */
import {
  classifyWriteAnalyzeClaimability,
  buildClaimabilityReceipt,
  CLAIMABILITY_CLASSIFIER_VERSION,
} from '../../src/application/classifyWriteAnalyzeClaimability';
import type { ClaimabilityDecision } from '../../src/application/classifyWriteAnalyzeClaimability';
import { handleWriteAnalyze } from '../../src/application/handleWriteAnalyze';
import type { WriteAnalyzeResult, WriteAnalyzeNonClaimable } from '../../src/application/handleWriteAnalyze';
import { createHash } from 'crypto';

// =========================================================================
// GROUP A — Classifier unit tests
// =========================================================================
describe('Claimability classifier', () => {
  it('classifies "h" as NON_CLAIMABLE', () => {
    const d = classifyWriteAnalyzeClaimability('h');
    expect(d.state).toBe('NON_CLAIMABLE');
    expect(d.reasonCodes).toContain('INPUT_TOO_SHORT');
    expect(d.metrics.tokenCount).toBe(1);
  });

  it('classifies "ok" as NON_CLAIMABLE with ACKNOWLEDGMENT_ONLY', () => {
    const d = classifyWriteAnalyzeClaimability('ok');
    expect(d.state).toBe('NON_CLAIMABLE');
    expect(d.reasonCodes).toContain('ACKNOWLEDGMENT_ONLY');
  });

  it('classifies "yes" as NON_CLAIMABLE with ACKNOWLEDGMENT_ONLY', () => {
    const d = classifyWriteAnalyzeClaimability('yes');
    expect(d.state).toBe('NON_CLAIMABLE');
    expect(d.reasonCodes).toContain('ACKNOWLEDGMENT_ONLY');
  });

  it('classifies "following up" as NON_CLAIMABLE', () => {
    const d = classifyWriteAnalyzeClaimability('following up');
    expect(d.state).toBe('NON_CLAIMABLE');
    expect(d.reasonCodes).toContain('INSUFFICIENT_LEXICAL_MATERIAL');
  });

  it('classifies "Can we talk tomorrow?" as CLAIMABLE', () => {
    const d = classifyWriteAnalyzeClaimability('Can we talk tomorrow?');
    expect(d.state).toBe('CLAIMABLE');
    expect(d.reasonCodes).toEqual([]);
    expect(d.metrics.hasTerminalPunctuation).toBe(true);
    expect(d.metrics.hasSubjectActionStructure).toBe(true);
  });

  it('classifies a real paragraph as CLAIMABLE', () => {
    const d = classifyWriteAnalyzeClaimability('Mike, following up on our Q2 discussion. Would Tuesday at 2pm work for a quick call?');
    expect(d.state).toBe('CLAIMABLE');
    expect(d.reasonCodes).toEqual([]);
  });

  it('returns classifierVersion', () => {
    const d = classifyWriteAnalyzeClaimability('h');
    expect(d.classifierVersion).toBe(CLAIMABILITY_CLASSIFIER_VERSION);
  });

  it('returns explanation for NON_CLAIMABLE', () => {
    const d = classifyWriteAnalyzeClaimability('h');
    expect(d.explanation.length).toBeGreaterThan(0);
    expect(d.explanation).toContain('structural material');
  });

  it('returns metrics with all required fields', () => {
    const d = classifyWriteAnalyzeClaimability('test input');
    const m = d.metrics;
    expect(typeof m.normalizedLength).toBe('number');
    expect(typeof m.tokenCount).toBe('number');
    expect(typeof m.alphaTokenCount).toBe('number');
    expect(typeof m.uniqueAlphaTokenCount).toBe('number');
    expect(typeof m.clauseCount).toBe('number');
    expect(typeof m.meaningfulCharacterCount).toBe('number');
    expect(typeof m.hasTerminalPunctuation).toBe('boolean');
    expect(typeof m.hasSubjectActionStructure).toBe('boolean');
    expect(typeof m.isAcknowledgmentOnly).toBe('boolean');
    expect(typeof m.isFragmentOnly).toBe('boolean');
  });
});

// =========================================================================
// GROUP B — Handler integration tests
// =========================================================================
describe('Handler claimability integration', () => {
  it('returns NON_CLAIMABLE for trivial input with no relay data', () => {
    const r = handleWriteAnalyze('ok') as WriteAnalyzeNonClaimable;
    expect(r.success).toBe(true);
    expect(r.claimability).toBe('NON_CLAIMABLE');
    expect('data' in r).toBe(false);
    expect('sentences' in r).toBe(false);
    expect('sentenceReceipt' in r).toBe(false);
    expect(r.claimabilityDecision).toBeDefined();
    expect(r.claimabilityReceipt).toBeDefined();
  });

  it('returns CLAIMABLE for valid input with full relay data', () => {
    const r = handleWriteAnalyze('Can we talk tomorrow about the project timeline?') as WriteAnalyzeResult;
    expect(r.success).toBe(true);
    expect(r.claimability).toBe('CLAIMABLE');
    expect(r.data).toBeDefined();
    expect(r.sentences).toBeDefined();
    expect(r.sentenceReceipt).toBeDefined();
    expect('claimabilityDecision' in r).toBe(false);
    expect('claimabilityReceipt' in r).toBe(false);
  });

  it('returns error for empty input', () => {
    const r = handleWriteAnalyze('');
    expect(r.success).toBe(false);
  });

  it('returns error for whitespace-only input', () => {
    const r = handleWriteAnalyze('   ');
    expect(r.success).toBe(false);
  });

  it('NON_CLAIMABLE response has engineVersion and contractVersion', () => {
    const r = handleWriteAnalyze('h') as WriteAnalyzeNonClaimable;
    expect(typeof r.engineVersion).toBe('string');
    expect(r.engineVersion.length).toBeGreaterThan(0);
    expect(typeof r.contractVersion).toBe('string');
    expect(r.contractVersion.length).toBeGreaterThan(0);
  });

  it('NON_CLAIMABLE spanAttribution state is NON_CLAIMABLE', () => {
    const r = handleWriteAnalyze('ok') as WriteAnalyzeNonClaimable;
    expect(r.spanAttribution.state).toBe('NON_CLAIMABLE');
  });
});

// =========================================================================
// GROUP C — Boundary tests
// =========================================================================
describe('Claimability boundary cases', () => {
  const nonClaimable = ['h', 'ok', 'yes', 'following up', 'hi there', 'sure thing'];
  const claimable = [
    'Can we talk tomorrow?',
    'Mike, following up on the Q2 discussion. Would Tuesday work?',
    'I wanted to share a quick update on the project timeline before our meeting.',
  ];

  for (const input of nonClaimable) {
    it(`"${input}" is NON_CLAIMABLE`, () => {
      const r = handleWriteAnalyze(input);
      expect(r.success).toBe(true);
      expect((r as any).claimability).toBe('NON_CLAIMABLE');
    });
  }

  for (const input of claimable) {
    it(`"${input.substring(0, 40)}..." is CLAIMABLE`, () => {
      const r = handleWriteAnalyze(input);
      expect(r.success).toBe(true);
      expect((r as any).claimability).toBe('CLAIMABLE');
    });
  }
});

// =========================================================================
// GROUP D — Determinism tests
// =========================================================================
describe('Claimability determinism', () => {
  it('same trivial input twice produces identical NON_CLAIMABLE response', () => {
    const r1 = handleWriteAnalyze('ok') as WriteAnalyzeNonClaimable;
    const r2 = handleWriteAnalyze('ok') as WriteAnalyzeNonClaimable;
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  });

  it('same normal input twice produces identical CLAIMABLE response', () => {
    const text = 'Can we talk tomorrow about the project?';
    const r1 = handleWriteAnalyze(text) as WriteAnalyzeResult;
    const r2 = handleWriteAnalyze(text) as WriteAnalyzeResult;
    expect(r1.claimability).toBe('CLAIMABLE');
    expect(JSON.stringify(r1.sentences)).toBe(JSON.stringify(r2.sentences));
    expect(JSON.stringify(r1.sentenceReceipt)).toBe(JSON.stringify(r2.sentenceReceipt));
  });

  it('claimabilityReceipt hash is deterministic', () => {
    const r1 = handleWriteAnalyze('h') as WriteAnalyzeNonClaimable;
    const r2 = handleWriteAnalyze('h') as WriteAnalyzeNonClaimable;
    expect(r1.claimabilityReceipt.claimabilityReceiptHash).toBe(r2.claimabilityReceipt.claimabilityReceiptHash);
  });

  it('different trivial inputs produce different claimabilityReceipt hashes', () => {
    const r1 = handleWriteAnalyze('h') as WriteAnalyzeNonClaimable;
    const r2 = handleWriteAnalyze('ok') as WriteAnalyzeNonClaimable;
    expect(r1.claimabilityReceipt.claimabilityReceiptHash).not.toBe(r2.claimabilityReceipt.claimabilityReceiptHash);
  });
});

// =========================================================================
// GROUP E — Route parity (both routes use same handler)
// =========================================================================
describe('Route parity for claimability', () => {
  it('same handler produces identical output regardless of caller', () => {
    const r1 = handleWriteAnalyze('ok');
    const r2 = handleWriteAnalyze('ok');
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
  });
});

// =========================================================================
// GROUP F — No-math-regression for claimable path
// =========================================================================
describe('No-math-regression on claimable path', () => {
  it('claimable input produces full relay with 12 doctrines', () => {
    const r = handleWriteAnalyze('Mike, following up on our Q2 discussion. Would Tuesday at 2pm work for a quick call?') as WriteAnalyzeResult;
    expect(r.claimability).toBe('CLAIMABLE');
    expect(r.data.chain.length).toBe(12);
    expect(r.data.deterministic).toBe(true);
    expect(r.data.replayVerification.passed).toBe(true);
    expect(r.data.receipt.finalReview.finalVerdict).toBe('DONE');
  });

  it('claimable input still produces sentence layer', () => {
    const r = handleWriteAnalyze('Mike, following up on our Q2 discussion. Would Tuesday at 2pm work for a quick call?') as WriteAnalyzeResult;
    expect(r.sentences.heroVerdict.sentence.length).toBeGreaterThan(0);
    expect(r.sentences.spotOn.sentence.length).toBeGreaterThan(0);
    expect(r.sentences.effortCheck.sentence.length).toBeGreaterThan(0);
    expect(r.sentences.worthAdjusting.sentence.length).toBeGreaterThan(0);
    expect(r.sentences.atAGlance.opener.sentence.length).toBeGreaterThan(0);
    expect(r.sentences.atAGlance.rows.length).toBe(12);
    expect(r.sentences.zoom.opener.sentence.length).toBeGreaterThan(0);
  });

  it('claimable input still produces sentenceReceipt', () => {
    const r = handleWriteAnalyze('Mike, following up on our Q2 discussion. Would Tuesday at 2pm work for a quick call?') as WriteAnalyzeResult;
    expect(r.sentenceReceipt.sentenceReceiptHash.length).toBe(64);
    // The base sentence layer contributes exactly 6 sections. Finding-family
    // attributions append zero or more additional sections depending on which
    // of the five scoped families fire for the input. The base six must
    // always be present.
    expect(r.sentenceReceipt.sections.length).toBeGreaterThanOrEqual(6);
  });
});

// =========================================================================
// GROUP G — Receipt behavior tests
// =========================================================================
describe('Receipt behavior', () => {
  it('NON_CLAIMABLE has claimabilityReceipt with all required fields', () => {
    const r = handleWriteAnalyze('ok') as WriteAnalyzeNonClaimable;
    const receipt = r.claimabilityReceipt;
    expect(typeof receipt.sourceInputHash).toBe('string');
    expect(receipt.sourceInputHash.length).toBe(64);
    expect(typeof receipt.claimabilityReceiptHash).toBe('string');
    expect(receipt.claimabilityReceiptHash.length).toBe(64);
    expect(receipt.state).toBe('NON_CLAIMABLE');
    expect(Array.isArray(receipt.reasonCodes)).toBe(true);
    expect(receipt.reasonCodes.length).toBeGreaterThan(0);
    expect(typeof receipt.classifierVersion).toBe('string');
    expect(receipt.metrics).toBeDefined();
  });

  it('NON_CLAIMABLE has no sentenceReceipt', () => {
    const r = handleWriteAnalyze('ok');
    expect('sentenceReceipt' in r).toBe(false);
  });

  it('CLAIMABLE has sentenceReceipt but no claimabilityReceipt', () => {
    const r = handleWriteAnalyze('Mike, following up. Would Tuesday work?') as WriteAnalyzeResult;
    expect(r.sentenceReceipt).toBeDefined();
    expect('claimabilityReceipt' in r).toBe(false);
  });

  it('claimabilityReceipt sourceInputHash matches input', () => {
    const text = 'h';
    const r = handleWriteAnalyze(text) as WriteAnalyzeNonClaimable;
    const expected = createHash('sha256').update(text).digest('hex');
    expect(r.claimabilityReceipt.sourceInputHash).toBe(expected);
  });
});
