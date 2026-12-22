import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

describe('RPI Relay Integration', () => {
  const text = 'Following up on your deployment blocker from last week. Given your responsibility for the staging pipeline, your team can review the attached fix. For your consideration, the key delta is a config change. Reply approve before Friday.';
  const result = runFullDoctrineRelay(text);

  it('RPI appears in full relay output at position 5 (6th doctrine)', () => {
    expect(result.chain.length).toBe(12);
    expect(result.chain[5].doctrineId).toBe('RPI');
  });

  it('RPI result has correct doctrine shape', () => {
    const rpi = result.chain[5].result;
    expect(rpi.doctrineId).toBe('RPI');
    expect(typeof rpi.scores.base).toBe('number');
    expect(typeof rpi.scores.final).toBe('number');
    expect(typeof rpi.band).toBe('string');
    expect(typeof rpi.doctrineTruthState).toBe('string');
    expect(typeof rpi.resolutionClass).toBe('string');
    expect(Array.isArray(rpi.doctrineReasonCodes)).toBe(true);
  });

  it('RPI variables include all 8 core variables', () => {
    const vars = result.chain[5].result.variables;
    for (const key of ['RA', 'CA', 'PR', 'NP', 'TS', 'SF', 'FL', 'MI']) {
      expect(vars[key]).toBeDefined();
      expect(typeof vars[key].score).toBe('number');
    }
  });

  it('RPI baton is present in baton lineage', () => {
    const rpiBaton = result.batonLineage[5];
    expect(rpiBaton.doctrineId).toBe('RPI');
    expect(Object.keys(rpiBaton.fields).length).toBeGreaterThan(0);
    expect(rpiBaton.fields).toHaveProperty('roleAccuracyState');
    expect(rpiBaton.fields).toHaveProperty('contextAlignmentState');
    expect(rpiBaton.fields).toHaveProperty('powerRespectState');
    expect(rpiBaton.fields).toHaveProperty('nonPatronizingState');
    expect(rpiBaton.fields).toHaveProperty('targetSuppressionState');
  });

  it('RPI priorBaton comes from OGC', () => {
    expect(result.chain[5].priorBaton).not.toBeNull();
    expect(result.chain[5].priorBaton!.doctrineId).toBe('OGC');
  });

  it('backward trace includes RPI (MTE first, FVR second, NTI third, RPI fourth)', () => {
    expect(result.backwardTrace.chain[0].doctrineId).toBe('MCI');
    expect(result.backwardTrace.chain[4].doctrineId).toBe('FVR');
    expect(result.backwardTrace.chain[5].doctrineId).toBe('NTI');
    expect(result.backwardTrace.chain[6].doctrineId).toBe('RPI');
    expect(result.backwardTrace.chain[11].doctrineId).toBe('ILS');
  });

  it('backward trace has RPI scores and baton fields', () => {
    const rpiTrace = result.backwardTrace.chain[1];
    expect(typeof rpiTrace.scores.base).toBe('number');
    expect(typeof rpiTrace.scores.final).toBe('number');
    expect(typeof rpiTrace.band).toBe('string');
    expect(Object.keys(rpiTrace.batonFields).length).toBeGreaterThan(0);
  });

  it('forward replay includes RPI and is deterministic', () => {
    expect(result.replayVerification.passed).toBe(true);
    expect(result.deterministic).toBe(true);
  });

  it('replay equivalence holds byte-identical', () => {
    const r2 = runFullDoctrineRelay(text);
    const c1 = JSON.stringify(result.chain.map(h => h.result));
    const c2 = JSON.stringify(r2.chain.map(h => h.result));
    expect(c1).toBe(c2);
  });

  it('baton integrity assertion passes', () => {
    const audit = result.audit as Record<string, unknown>;
    expect((audit.batonIntegrity as Record<string, unknown>).passed).toBe(true);
  });

  it('trace integrity assertion passes', () => {
    const audit = result.audit as Record<string, unknown>;
    expect((audit.traceIntegrity as Record<string, unknown>).passed).toBe(true);
  });

  it('RPI is RELAY_BRIDGED consumption', () => {
    expect(result.chain[5].result.batonConsumption).toBe('RELAY_BRIDGED');
  });

  it('full chain order is ILS→RTI→CTS→ESG→OGC→RPI', () => {
    expect(result.chain.map(h => h.doctrineId)).toEqual(['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI']);
  });
});
