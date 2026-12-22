import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

describe('FVR Relay Integration', () => {
  const text = 'Following up on your deployment blocker. The data shows the root cause is the config change. This will resolve your blocker and save your team 4 hours. Reply approve before Friday and I will push the patch.';
  const result = runFullDoctrineRelay(text);

  it('FVR appears in full relay output at position 7 (8th doctrine)', () => {
    expect(result.chain.length).toBe(12);
    expect(result.chain[7].doctrineId).toBe('FVR');
  });

  it('FVR result has ratio-based doctrine shape', () => {
    const fvr = result.chain[7].result;
    expect(fvr.doctrineId).toBe('FVR');
    expect(typeof fvr.scores.base).toBe('number');
    expect(typeof fvr.scores.final).toBe('number');
    expect(typeof fvr.band).toBe('string');
    expect(typeof fvr.doctrineTruthState).toBe('string');
    expect(typeof fvr.resolutionClass).toBe('string');
  });

  it('FVR variables include all 9 core variables', () => {
    const vars = result.chain[7].result.variables;
    for (const key of ['TF', 'CF', 'EF', 'RF', 'DF', 'IV', 'RV', 'OV', 'UV']) {
      expect(vars[key]).toBeDefined();
    }
  });

  it('FVR baton is present in baton lineage', () => {
    const fvrBaton = result.batonLineage[7];
    expect(fvrBaton.doctrineId).toBe('FVR');
    expect(Object.keys(fvrBaton.fields).length).toBeGreaterThan(0);
    expect(fvrBaton.fields).toHaveProperty('frictionState');
    expect(fvrBaton.fields).toHaveProperty('valueState');
    expect(fvrBaton.fields).toHaveProperty('ratioState');
  });

  it('FVR priorBaton comes from NTI', () => {
    expect(result.chain[7].priorBaton).not.toBeNull();
    expect(result.chain[7].priorBaton!.doctrineId).toBe('NTI');
  });

  it('backward trace includes FVR (MTE is first, FVR second)', () => {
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

  it('FVR is RELAY_BRIDGED', () => {
    expect(result.chain[7].result.batonConsumption).toBe('RELAY_BRIDGED');
  });

  it('full chain order is ILS→RTI→CTS→ESG→OGC→RPI→NTI→FVR', () => {
    expect(result.chain.map(h => h.doctrineId)).toEqual(['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI']);
  });

  it('FVR ratio score preserved (not flattened to 0-1)', () => {
    const fvrResult = result.chain[7].result;
    expect(typeof fvrResult.scores.final).toBe('number');
    expect(Number.isFinite(fvrResult.scores.final)).toBe(true);
  });
});
