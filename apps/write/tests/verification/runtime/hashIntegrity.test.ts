import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

describe('SHA-256 Receipt Hash Integrity', () => {
  const text = 'Following up on your deployment blocker from last week. I built a fix that will resolve the staging failures and save your team 4 hours this week. Reply approve before Friday and I will push the patch. If we delay, the window closes.';
  const r1 = runFullDoctrineRelay(text);
  const r2 = runFullDoctrineRelay(text);

  it('sourceInputHash is valid SHA-256 (64 hex chars)', () => {
    expect(r1.receipt.sourceInputHash).toMatch(/^[0-9a-f]{64}$/);
    console.log('sourceInputHash:', r1.receipt.sourceInputHash);
  });

  it('canonicalChainHash is valid SHA-256 (64 hex chars)', () => {
    expect(r1.receipt.canonicalChainHash).toMatch(/^[0-9a-f]{64}$/);
    console.log('canonicalChainHash:', r1.receipt.canonicalChainHash);
  });

  it('canonicalBatonLineageHash is valid SHA-256 (64 hex chars)', () => {
    expect(r1.receipt.canonicalBatonLineageHash).toMatch(/^[0-9a-f]{64}$/);
    console.log('canonicalBatonLineageHash:', r1.receipt.canonicalBatonLineageHash);
  });

  it('sourceInputHash is identical across runs (deterministic)', () => {
    expect(r1.receipt.sourceInputHash).toBe(r2.receipt.sourceInputHash);
  });

  it('canonicalChainHash is identical across runs (deterministic)', () => {
    expect(r1.receipt.canonicalChainHash).toBe(r2.receipt.canonicalChainHash);
  });

  it('canonicalBatonLineageHash is identical across runs (deterministic)', () => {
    expect(r1.receipt.canonicalBatonLineageHash).toBe(r2.receipt.canonicalBatonLineageHash);
  });

  it('all three hashes are different from each other', () => {
    expect(r1.receipt.sourceInputHash).not.toBe(r1.receipt.canonicalChainHash);
    expect(r1.receipt.sourceInputHash).not.toBe(r1.receipt.canonicalBatonLineageHash);
    expect(r1.receipt.canonicalChainHash).not.toBe(r1.receipt.canonicalBatonLineageHash);
  });

  it('different input produces different hashes', () => {
    const r3 = runFullDoctrineRelay('Hello.');
    expect(r3.receipt.sourceInputHash).not.toBe(r1.receipt.sourceInputHash);
    expect(r3.receipt.canonicalChainHash).not.toBe(r1.receipt.canonicalChainHash);
    expect(r3.receipt.canonicalBatonLineageHash).not.toBe(r1.receipt.canonicalBatonLineageHash);
  });

  it('receipt deterministic flag matches replay result', () => {
    expect(r1.receipt.deterministic).toBe(true);
    expect(r1.receipt.deterministic).toBe(r1.replayVerification.passed);
  });

  it('receipt proof matrix has 12 deliverables all DONE', () => {
    expect(r1.receipt.proofMatrix.deliverables.length).toBe(12);
    const allDone = r1.receipt.proofMatrix.deliverables.every(d => d.verdict === 'DONE');
    expect(allDone).toBe(true);
    console.log('All 12 deliverables:', r1.receipt.proofMatrix.deliverables.map(d => `D${d.deliverableId}=${d.verdict}`).join(', '));
  });

  it('final review verdict is DONE', () => {
    expect(r1.receipt.finalReview.finalVerdict).toBe('DONE');
  });

  it('full 12-doctrine chain verified in receipt context', () => {
    console.log('chain:', r1.chain.map(h => h.doctrineId).join('→'));
    console.log('backward:', r1.backwardTrace.chain.map(e => e.doctrineId).join('→'));
    console.log('replay passed:', r1.replayVerification.passed);
    console.log('baton integrity:', (r1.audit as Record<string, unknown> as { batonIntegrity: { passed: boolean } }).batonIntegrity.passed);
    console.log('trace integrity:', (r1.audit as Record<string, unknown> as { traceIntegrity: { passed: boolean } }).traceIntegrity.passed);
    expect(r1.chain.length).toBe(12);
    expect(r1.replayVerification.passed).toBe(true);
  });
});
