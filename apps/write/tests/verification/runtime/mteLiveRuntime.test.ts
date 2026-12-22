import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

describe('MTE Live Runtime Checks', () => {
  it('CASE 1: High-integrity transfer', () => {
    const text = 'Following up on your deployment blocker from last week. Given your responsibility for the pipeline, the data shows the root cause is the config change. This will resolve your blocker and save your team 4 hours. Reply approve before Friday and I will push the patch. Once approved, the fix ships.';
    const result = runFullDoctrineRelay(text);
    const mte = result.chain[8].result;
    console.log(`CASE 1: mteFinal=${mte.scores.final.toFixed(3)} band=${mte.band} codes=[${mte.doctrineReasonCodes.join(',')}]`);
    expect(mte.doctrineId).toBe('MTE');
    expect(typeof mte.scores.final).toBe('number');
    expect(mte.band).toBeDefined();
  });

  it('CASE 2: Degraded transfer (weak text)', () => {
    const text = 'Hope you are doing well. Just wanted to share this. Let me know if you want to connect sometime.';
    const result = runFullDoctrineRelay(text);
    const mte = result.chain[8].result;
    console.log(`CASE 2: mteFinal=${mte.scores.final.toFixed(3)} band=${mte.band} codes=[${mte.doctrineReasonCodes.join(',')}]`);
    expect(mte.scores.final).toBeLessThan(0.70);
  });

  it('CASE 3: Failure transfer (adversarial-style)', () => {
    const text = 'Hello.';
    const result = runFullDoctrineRelay(text);
    const mte = result.chain[8].result;
    console.log(`CASE 3: mteFinal=${mte.scores.final.toFixed(3)} band=${mte.band} codes=[${mte.doctrineReasonCodes.join(',')}]`);
    expect(mte.scores.final).toBeLessThan(0.60);
  });

  it('FULL RELAY: MTE in 9-doctrine chain', () => {
    const text = 'Following up on your deployment blocker. The data shows the root cause. This will resolve your issue. Reply approve before Friday.';
    const result = runFullDoctrineRelay(text);
    console.log(`FULL RELAY: chain=[${result.chain.map(h => h.doctrineId).join('→')}]`);
    console.log(`  backward=[${result.backwardTrace.chain.map(e => e.doctrineId).join('→')}]`);
    console.log(`  replay=${result.replayVerification.passed} deterministic=${result.deterministic}`);
    const mte = result.chain[8];
    console.log(`  MTE mteFinal=${mte.result.scores.final.toFixed(3)} band=${mte.result.band} priorBaton=${mte.priorBaton?.doctrineId}`);

    expect(result.chain.length).toBe(12);
    expect(result.chain[8].doctrineId).toBe('MTE');
    expect(result.backwardTrace.chain[0].doctrineId).toBe('MCI');
    expect(result.backwardTrace.chain[11].doctrineId).toBe('ILS');
    expect(result.replayVerification.passed).toBe(true);
    expect(result.deterministic).toBe(true);
  });
});
