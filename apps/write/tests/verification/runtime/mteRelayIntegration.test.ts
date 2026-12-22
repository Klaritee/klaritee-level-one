import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

describe('MTE Relay Integration', () => {
  const text = 'Following up on your deployment blocker. The data shows the root cause is the config change. This will resolve your issue and save your team time. Reply approve before Friday and I will push the patch.';
  const result = runFullDoctrineRelay(text);

  it('MTE appears in full relay output at position 8 (9th doctrine)', () => {
    expect(result.chain.length).toBe(12);
    expect(result.chain[8].doctrineId).toBe('MTE');
  });

  it('MTE result has composite doctrine shape', () => {
    const mte = result.chain[8].result;
    expect(mte.doctrineId).toBe('MTE');
    expect(typeof mte.scores.base).toBe('number');
    expect(typeof mte.scores.final).toBe('number');
    expect(typeof mte.band).toBe('string');
  });

  it('MTE variables include all 8 core dimensions', () => {
    const vars = result.chain[8].result.variables;
    for (const key of ['CLARITY', 'RECIPROCITY', 'CONTINUITY', 'EMOTION', 'ACTION', 'POSITION', 'TENSION', 'EFFICIENCY']) {
      expect(vars[key]).toBeDefined();
    }
  });

  it('MTE baton is present in lineage', () => {
    const mteBaton = result.batonLineage[8];
    expect(mteBaton.doctrineId).toBe('MTE');
    expect(Object.keys(mteBaton.fields).length).toBeGreaterThan(0);
    expect(mteBaton.fields).toHaveProperty('transferState');
  });

  it('MTE priorBaton comes from FVR', () => {
    expect(result.chain[8].priorBaton).not.toBeNull();
    expect(result.chain[8].priorBaton!.doctrineId).toBe('FVR');
  });

  it('backward trace includes MTE as first entry', () => {
    expect(result.backwardTrace.chain[0].doctrineId).toBe('MCI');
    expect(result.backwardTrace.chain[11].doctrineId).toBe('ILS');
  });

  it('forward replay is deterministic', () => {
    expect(result.replayVerification.passed).toBe(true);
    expect(result.deterministic).toBe(true);
  });

  it('replay equivalence holds byte-identical', () => {
    const r2 = runFullDoctrineRelay(text);
    expect(JSON.stringify(result.chain.map(h => h.result))).toBe(JSON.stringify(r2.chain.map(h => h.result)));
  });

  it('baton and trace integrity pass', () => {
    const audit = result.audit as Record<string, unknown>;
    expect((audit.batonIntegrity as Record<string, unknown>).passed).toBe(true);
    expect((audit.traceIntegrity as Record<string, unknown>).passed).toBe(true);
  });

  it('MTE is RELAY_BRIDGED', () => {
    expect(result.chain[8].result.batonConsumption).toBe('RELAY_BRIDGED');
  });

  it('full chain order is ILS→...→FVR→MTE', () => {
    expect(result.chain.map(h => h.doctrineId)).toEqual(['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI']);
  });
});
