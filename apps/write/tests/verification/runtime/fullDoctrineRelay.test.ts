import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

const DOCTRINE_IDS = ['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI'] as const;

describe('Full Doctrine Relay', () => {
  const text = 'Following up on your deployment blocker from last week. I built a fix that will resolve the staging failures and save your team 4 hours this week. Reply approve before Friday and I will push the patch. If we delay, the window closes.';
  const result = runFullDoctrineRelay(text);

  it('executes all 12 doctrines in order', () => {
    expect(result.chain.length).toBe(12);
    expect(result.chain.map(h => h.doctrineId)).toEqual(['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI']);
  });

  it('each doctrine produces a normalized result', () => {
    for (const hop of result.chain) {
      expect(hop.result.doctrineId).toBe(hop.doctrineId);
      expect(typeof hop.result.scores.base).toBe('number');
      expect(typeof hop.result.scores.final).toBe('number');
      expect(typeof hop.result.band).toBe('string');
      expect(typeof hop.result.doctrineTruthState).toBe('string');
      expect(typeof hop.result.resolutionClass).toBe('string');
      expect(Array.isArray(hop.result.doctrineReasonCodes)).toBe(true);
      expect(typeof hop.result.variables).toBe('object');
    }
  });

  it('baton lineage has 12 entries', () => {
    expect(result.batonLineage.length).toBe(12);
    expect(result.batonLineage.map(b => b.doctrineId)).toEqual(['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI']);
  });

  it('each baton has doctrine-named fields', () => {
    for (const baton of result.batonLineage) {
      expect(Object.keys(baton.fields).length).toBeGreaterThan(0);
      expect(typeof baton.resolutionClass).toBe('string');
    }
  });

  it('each hop after ILS has a prior baton', () => {
    expect(result.chain[0].priorBaton).toBeNull();
    for (let i = 1; i < result.chain.length; i++) {
      expect(result.chain[i].priorBaton).not.toBeNull();
      expect(result.chain[i].priorBaton!.doctrineId).toBe(DOCTRINE_IDS[i - 1]);
    }
  });

  it('backward trace goes MCI → RATH → MFDX → MTE → FVR → NTI → RPI → OGC → ESG → CTS → RTI → ILS', () => {
    expect(result.backwardTrace.chain.length).toBe(12);
    expect(result.backwardTrace.chain.map(e => e.doctrineId)).toEqual(['MCI', 'RATH', 'MFDX', 'MTE', 'FVR', 'NTI', 'RPI', 'OGC', 'ESG', 'CTS', 'RTI', 'ILS']);
    expect(result.backwardTrace.sourceInput).toBe(text);
  });

  it('replay verification passes', () => {
    expect(result.replayVerification.passed).toBe(true);
    expect(result.deterministic).toBe(true);
  });

  it('source input is preserved', () => {
    expect(result.sourceInput).toBe(text);
  });

  it('audit packet is present with all integrity results', () => {
    const audit = result.audit as Record<string, unknown>;
    expect(audit.doctrineCount).toBe(12);
    expect(audit.batonHopCount).toBe(12);
    expect(audit.backwardTraceLength).toBe(12);
    expect((audit.replayVerification as Record<string, unknown>).passed).toBe(true);
    expect((audit.batonIntegrity as Record<string, unknown>).passed).toBe(true);
    expect((audit.traceIntegrity as Record<string, unknown>).passed).toBe(true);
    expect(audit.allPassed).toBe(true);
  });

  it('receipt is present with canonical hashes', () => {
    expect(result.receipt).toBeDefined();
    expect(typeof result.receipt.sourceInputHash).toBe('string');
    expect(result.receipt.sourceInputHash.length).toBe(64);
    expect(typeof result.receipt.canonicalChainHash).toBe('string');
    expect(result.receipt.canonicalChainHash.length).toBe(64);
    expect(typeof result.receipt.canonicalBatonLineageHash).toBe('string');
    expect(result.receipt.canonicalBatonLineageHash.length).toBe(64);
    expect(result.receipt.deterministic).toBe(true);
  });

  it('receipt hashes are identical across reruns', () => {
    const r2 = runFullDoctrineRelay(text);
    expect(result.receipt.sourceInputHash).toBe(r2.receipt.sourceInputHash);
    expect(result.receipt.canonicalChainHash).toBe(r2.receipt.canonicalChainHash);
    expect(result.receipt.canonicalBatonLineageHash).toBe(r2.receipt.canonicalBatonLineageHash);
  });

  it('receipt contains full proof matrix with exactly 12 deliverables', () => {
    expect(result.receipt.proofMatrix).toBeDefined();
    expect(result.receipt.proofMatrix.deliverables.length).toBe(12);
    for (let i = 0; i < 12; i++) {
      const d = result.receipt.proofMatrix.deliverables[i];
      expect(d.deliverableId).toBe(String(i + 1));
      expect(d.deliverableName.length).toBeGreaterThan(0);
      expect(d.required).toBe(true);
      expect(typeof d.implemented).toBe('boolean');
      expect(typeof d.fullyImplemented).toBe('boolean');
      expect(typeof d.correctLocation).toBe('boolean');
      expect(typeof d.correctAuthorityPath).toBe('boolean');
      expect(typeof d.proofProvided).toBe('boolean');
      expect(typeof d.scopeClean).toBe('boolean');
      expect(d.codeProof.length).toBeGreaterThan(0);
      expect(d.runtimeProof.length).toBeGreaterThan(0);
      expect(d.testProof.length).toBeGreaterThan(0);
      expect(d.beforeAfterBehavior.length).toBeGreaterThan(0);
      expect(['DONE', 'NOT_DONE']).toContain(d.verdict);
    }
  });

  it('receipt contains final review with pass1/pass2/pass3', () => {
    const review = result.receipt.finalReview;
    expect(review.pass1).toBeDefined();
    expect(Object.keys(review.pass1).length).toBe(12);
    for (const v of Object.values(review.pass1)) {
      expect(['DONE', 'NOT_DONE']).toContain(v);
    }
    expect(typeof review.pass2.scopeClean).toBe('boolean');
    expect(typeof review.pass2.authorityClean).toBe('boolean');
    expect(typeof review.pass2.silentSimplification).toBe('boolean');
    expect(typeof review.pass2.hiddenPartialCompletion).toBe('boolean');
    expect(typeof review.pass3.codeProofSufficient).toBe('boolean');
    expect(typeof review.pass3.runtimeProofSufficient).toBe('boolean');
    expect(typeof review.pass3.testsRelevantAndSufficient).toBe('boolean');
    expect(typeof review.pass3.finalVerdictJustified).toBe('boolean');
    expect(['DONE', 'NOT_DONE']).toContain(review.finalVerdict);
  });

  it('no deliverable proof block is empty or summary-only', () => {
    for (const d of result.receipt.proofMatrix.deliverables) {
      expect(d.codeProof).not.toBe('');
      expect(d.runtimeProof).not.toBe('');
      expect(d.testProof).not.toBe('');
      expect(d.beforeAfterBehavior).not.toBe('');
      // Must contain actual artifact references, not just "see tests"
      expect(d.codeProof.length).toBeGreaterThan(10);
      expect(d.runtimeProof.length).toBeGreaterThan(10);
    }
  });

  it('receipt finalVerdict is DONE when all deliverables pass', () => {
    const allDone = result.receipt.proofMatrix.deliverables.every(d => d.verdict === 'DONE');
    expect(allDone).toBe(true);
    expect(result.receipt.finalReview.finalVerdict).toBe('DONE');
  });
});
