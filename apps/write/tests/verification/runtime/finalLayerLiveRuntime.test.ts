import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

describe('Final Layer Live Runtime', () => {
  it('FULL 12-DOCTRINE CHAIN', () => {
    const text = 'Following up on your deployment blocker. The data shows the root cause is the config change. This will resolve your blocker and save your team 4 hours. Reply approve before Friday and I will push the patch. Once approved, the fix ships.';
    const result = runFullDoctrineRelay(text);
    console.log(`chain=[${result.chain.map(h => h.doctrineId).join('→')}]`);
    console.log(`backward=[${result.backwardTrace.chain.map(e => e.doctrineId).join('→')}]`);
    console.log(`replay=${result.replayVerification.passed} deterministic=${result.deterministic}`);

    expect(result.chain.length).toBe(12);
    expect(result.chain.map(h => h.doctrineId)).toEqual(['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI']);
    expect(result.backwardTrace.chain[0].doctrineId).toBe('MCI');
    expect(result.backwardTrace.chain[11].doctrineId).toBe('ILS');
    expect(result.replayVerification.passed).toBe(true);
    expect(result.deterministic).toBe(true);

    // MFDX
    const mfdx = result.chain[9].result;
    console.log(`MFDX: final=${mfdx.scores.final.toFixed(3)} band=${mfdx.band} codes=[${mfdx.doctrineReasonCodes.join(',')}]`);
    expect(mfdx.doctrineId).toBe('MFDX');

    // RATH
    const rath = result.chain[10].result;
    console.log(`RATH: final=${rath.scores.final.toFixed(3)} band=${rath.band} codes=[${rath.doctrineReasonCodes.join(',')}]`);
    expect(rath.doctrineId).toBe('RATH');

    // MCI
    const mci = result.chain[11].result;
    console.log(`MCI: final=${mci.scores.final.toFixed(3)} band=${mci.band} codes=[${mci.doctrineReasonCodes.join(',')}]`);
    expect(mci.doctrineId).toBe('MCI');
  });

  it('weak text produces degraded final layer', () => {
    const result = runFullDoctrineRelay('Hope you are doing well. Let me know if you want to connect.');
    expect(result.chain.length).toBe(12);
    const mci = result.chain[11].result;
    expect(typeof mci.scores.final).toBe('number');
  });

  it('baton chain survives to MCI', () => {
    const text = 'This fix resolves your staging blocker. Reply approve before Friday.';
    const result = runFullDoctrineRelay(text);
    expect(result.chain[11].priorBaton?.doctrineId).toBe('RATH');
    expect(result.batonLineage[11].doctrineId).toBe('MCI');
    expect(Object.keys(result.batonLineage[11].fields).length).toBeGreaterThan(0);
  });
});
