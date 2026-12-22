import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

describe('Full Doctrine Replay Determinism', () => {
  const texts = [
    'Following up on your deployment blocker. This fix will resolve the staging failures. Reply approve before Friday.',
    'Hope you are doing well. Just wanted to touch base and connect sometime. Let me know.',
    'Per our call, here is the revised pricing proposal. The deadline for this offer is end of week. Approve to proceed.',
  ];

  for (const text of texts) {
    it(`produces identical output for repeated runs: "${text.substring(0, 40)}..."`, () => {
      const r1 = runFullDoctrineRelay(text);
      const r2 = runFullDoctrineRelay(text);
      const c1 = JSON.stringify({ chain: r1.chain.map(h => h.result), batonLineage: r1.batonLineage });
      const c2 = JSON.stringify({ chain: r2.chain.map(h => h.result), batonLineage: r2.batonLineage });
      expect(c1).toBe(c2);
    });
  }

  it('replay verification field is true for identical reruns', () => {
    const result = runFullDoctrineRelay(texts[0]);
    expect(result.replayVerification.passed).toBe(true);
    expect(result.deterministic).toBe(true);
  });

  it('backward trace is identical across reruns', () => {
    const r1 = runFullDoctrineRelay(texts[1]);
    const r2 = runFullDoctrineRelay(texts[1]);
    expect(JSON.stringify(r1.backwardTrace)).toBe(JSON.stringify(r2.backwardTrace));
  });
});
