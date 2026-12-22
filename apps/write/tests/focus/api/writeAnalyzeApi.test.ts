/**
 * Write-analyze API tests — targets the shared backend handler directly.
 * No Next.js / Express framework dependency.
 */
import { handleWriteAnalyze } from '../../../src/application/handleWriteAnalyze';
import type { WriteAnalyzeResult, WriteAnalyzeError } from '../../../src/application/handleWriteAnalyze';

const EXPECTED_DOCTRINE_ORDER = ['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI'];

describe('handleWriteAnalyze — shared backend handler', () => {
  // Test 1 — Successful call
  it('returns success with full relay result for valid text', () => {
    const result = handleWriteAnalyze('Following up on your deployment blocker. This fix resolves the staging failures. Reply approve before Friday.');
    expect(result.success).toBe(true);

    const body = result as WriteAnalyzeResult;
    expect(typeof body.engineVersion).toBe('string');
    expect(body.engineVersion.length).toBeGreaterThan(0);
    expect(typeof body.contractVersion).toBe('string');
    expect(body.contractVersion.length).toBeGreaterThan(0);

    // All 12 doctrine packets present in correct order
    expect(body.data.chain.length).toBe(12);
    expect(body.data.chain.map(h => h.doctrineId)).toEqual(EXPECTED_DOCTRINE_ORDER);

    // Baton state present
    expect(body.data.batonLineage.length).toBe(12);
    for (const baton of body.data.batonLineage) {
      expect(baton.doctrineId).toBeDefined();
      expect(typeof baton.fields).toBe('object');
    }

    // Trace packet present
    expect(body.data.backwardTrace.chain.length).toBe(12);

    // Audit and receipt present
    expect(body.data.audit).toBeDefined();
    expect(body.data.receipt).toBeDefined();

    // Deterministic
    expect(body.data.deterministic).toBe(true);
    expect(body.data.replayVerification.passed).toBe(true);
  });

  // Test 2 — Absent input
  it('returns error for missing text field', () => {
    const result = handleWriteAnalyze('');
    expect(result.success).toBe(false);
    const err = result as WriteAnalyzeError;
    expect(typeof err.error).toBe('string');
    expect((result as any).data).toBeUndefined();
    expect((result as any).engineVersion).toBeUndefined();
  });

  it('returns error for whitespace-only text', () => {
    const result = handleWriteAnalyze('   ');
    expect(result.success).toBe(false);
  });

  // Test 3 — Deterministic repeated call
  it('produces identical output for the same input on two consecutive runs', () => {
    const input = 'Per our discussion, this fix resolves your issue. Reply approve before Friday.';
    const body1 = handleWriteAnalyze(input) as WriteAnalyzeResult;
    const body2 = handleWriteAnalyze(input) as WriteAnalyzeResult;

    expect(body1.success).toBe(true);
    expect(body2.success).toBe(true);

    // Compare full data payload
    expect(body1.engineVersion).toBe(body2.engineVersion);
    expect(body1.contractVersion).toBe(body2.contractVersion);

    // Chain: every doctrine hop must be identical
    expect(body1.data.chain.length).toBe(body2.data.chain.length);
    for (let i = 0; i < body1.data.chain.length; i++) {
      expect(body1.data.chain[i].doctrineId).toBe(body2.data.chain[i].doctrineId);
      expect(JSON.stringify(body1.data.chain[i].result)).toBe(JSON.stringify(body2.data.chain[i].result));
      expect(JSON.stringify(body1.data.chain[i].baton)).toBe(JSON.stringify(body2.data.chain[i].baton));
    }

    // Baton lineage
    expect(JSON.stringify(body1.data.batonLineage)).toBe(JSON.stringify(body2.data.batonLineage));

    // Backward trace
    expect(JSON.stringify(body1.data.backwardTrace)).toBe(JSON.stringify(body2.data.backwardTrace));

    // Determinism flags
    expect(body1.data.deterministic).toBe(true);
    expect(body2.data.deterministic).toBe(true);
    expect(body1.data.replayVerification.passed).toBe(true);
    expect(body2.data.replayVerification.passed).toBe(true);

    // Receipt hashes must match
    expect(body1.data.receipt.canonicalChainHash).toBe(body2.data.receipt.canonicalChainHash);
    expect(body1.data.receipt.canonicalBatonLineageHash).toBe(body2.data.receipt.canonicalBatonLineageHash);

    // spanAttribution must match
    expect(body1.spanAttribution).toEqual(body2.spanAttribution);

    // Sentence layer must match
    expect(JSON.stringify(body1.sentences)).toBe(JSON.stringify(body2.sentences));
    expect(JSON.stringify(body1.sentenceReceipt)).toBe(JSON.stringify(body2.sentenceReceipt));
  });

  // Test 4 — Error handling for relay failure
  it('returns honest error when relay runner throws', () => {
    const relayModule = require('../../../src/verification/runtime/relay/runFullDoctrineRelay');
    const originalFn = relayModule.runFullDoctrineRelay;

    relayModule.runFullDoctrineRelay = () => { throw new Error('Simulated relay failure'); };

    try {
      const result = handleWriteAnalyze('Valid text input for failure test.');
      expect(result.success).toBe(false);
      const err = result as WriteAnalyzeError;
      expect(err.error).toContain('Relay execution failed');
      expect(err.error).toContain('Simulated relay failure');
      expect((result as any).data).toBeUndefined();
    } finally {
      relayModule.runFullDoctrineRelay = originalFn;
    }
  });

  // Test 5 — Response envelope shape
  it('response envelope has correct shape with all required fields', () => {
    const result = handleWriteAnalyze('Hope you are doing well. Let me know if you want to chat.');
    expect(result.success).toBe(true);
    const body = result as WriteAnalyzeResult;

    // Top-level fields
    expect(typeof body.success).toBe('boolean');
    expect(typeof body.engineVersion).toBe('string');
    expect(typeof body.contractVersion).toBe('string');
    expect(typeof body.data).toBe('object');
    expect(typeof body.spanAttribution).toBe('object');
    // spanAttribution.state is now driven by the finding-family attribution
    // pipeline: SENTENCE_CLAIMABLE when the input fires any of the five
    // scoped families, NON_CLAIMABLE otherwise. Either is a legal envelope.
    expect(['NON_CLAIMABLE', 'SENTENCE_CLAIMABLE']).toContain(body.spanAttribution.state);
    expect(typeof body.spanAttribution.label).toBe('string');

    // Sentence layer present
    expect(typeof body.sentences).toBe('object');
    expect(typeof body.sentences.heroVerdict.sentence).toBe('string');
    expect(typeof body.sentences.spotOn.sentence).toBe('string');
    expect(typeof body.sentences.effortCheck.sentence).toBe('string');
    expect(typeof body.sentences.worthAdjusting.sentence).toBe('string');
    expect(typeof body.sentences.atAGlance.opener.sentence).toBe('string');
    expect(typeof body.sentences.zoom.opener.sentence).toBe('string');

    // Sentence receipt present
    expect(typeof body.sentenceReceipt).toBe('object');
    expect(typeof body.sentenceReceipt.sentenceReceiptHash).toBe('string');
    // Base sentence layer contributes exactly 6 sections; finding-family
    // attributions append zero or more additional sections per fired
    // scoped reason code.
    expect(body.sentenceReceipt.sections.length).toBeGreaterThanOrEqual(6);

    // data.chain — every doctrine packet has required shape
    for (const hop of body.data.chain) {
      expect(typeof hop.doctrineId).toBe('string');
      expect(EXPECTED_DOCTRINE_ORDER).toContain(hop.doctrineId);

      const r = hop.result;
      expect(typeof r.scores.base).toBe('number');
      expect(typeof r.scores.final).toBe('number');
      expect(typeof r.band).toBe('string');
      expect(typeof r.doctrineTruthState).toBe('string');
      expect(typeof r.resolutionClass).toBe('string');
      expect(Array.isArray(r.doctrineReasonCodes)).toBe(true);
      expect(typeof r.variables).toBe('object');
      expect(typeof r.explanation).toBe('string');
      expect(typeof r.batonConsumption).toBe('string');

      for (const [, v] of Object.entries(r.variables) as [string, Record<string, unknown>][]) {
        expect(typeof v.score).toBe('number');
        expect(typeof v.evidenceState).toBe('string');
        expect(v.evidenceState).not.toBe('');
        expect(typeof v.truthState).toBe('string');
        expect(v.truthState).not.toBe('');
        expect(Array.isArray(v.reasonCodes)).toBe(true);
        expect(typeof v.explanation).toBe('string');
      }
    }

    // Baton lineage typed
    for (const baton of body.data.batonLineage) {
      expect(typeof baton.doctrineId).toBe('string');
      expect(typeof baton.fields).toBe('object');
      expect(typeof baton.resolutionClass).toBe('string');
      expect(baton.resolutionClass.length).toBeGreaterThan(0);
      expect(Array.isArray(baton.reasonCodeRefs)).toBe(true);
    }

    // Receipt present and typed
    expect(typeof body.data.receipt.sourceInputHash).toBe('string');
    expect(typeof body.data.receipt.canonicalChainHash).toBe('string');
    expect(typeof body.data.receipt.canonicalBatonLineageHash).toBe('string');
    expect(typeof body.data.receipt.deterministic).toBe('boolean');

    // No undefined at top level
    for (const key of ['success', 'engineVersion', 'contractVersion', 'data', 'spanAttribution', 'sentences', 'sentenceReceipt']) {
      expect((body as Record<string, unknown>)[key]).not.toBeUndefined();
    }
  });
});
