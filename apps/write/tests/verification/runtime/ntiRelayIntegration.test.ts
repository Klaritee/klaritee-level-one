import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

describe('NTI Relay Integration', () => {
  const text = 'Following up on your deployment blocker from last week. However, the problem is the staging pipeline has a critical gap. The risk is growing every day we delay. Reply approve before Friday and I will push the patch. Once approved, the fix ships.';
  const result = runFullDoctrineRelay(text);

  it('NTI appears in full relay output at position 6 (7th doctrine)', () => {
    expect(result.chain.length).toBe(12);
    expect(result.chain[6].doctrineId).toBe('NTI');
  });

  it('NTI result has correct doctrine shape', () => {
    const nti = result.chain[6].result;
    expect(nti.doctrineId).toBe('NTI');
    expect(typeof nti.scores.base).toBe('number');
    expect(typeof nti.scores.final).toBe('number');
    expect(typeof nti.band).toBe('string');
    expect(typeof nti.doctrineTruthState).toBe('string');
    expect(typeof nti.resolutionClass).toBe('string');
    expect(Array.isArray(nti.doctrineReasonCodes)).toBe(true);
  });

  it('NTI variables include all 8 core variables', () => {
    const vars = result.chain[6].result.variables;
    for (const key of ['TP', 'TR', 'TM', 'TD', 'RS', 'FT', 'TF', 'TS']) {
      expect(vars[key]).toBeDefined();
      expect(typeof vars[key].score).toBe('number');
    }
  });

  it('NTI baton is present in baton lineage', () => {
    const ntiBaton = result.batonLineage[6];
    expect(ntiBaton.doctrineId).toBe('NTI');
    expect(Object.keys(ntiBaton.fields).length).toBeGreaterThan(0);
    expect(ntiBaton.fields).toHaveProperty('tensionPresenceState');
    expect(ntiBaton.fields).toHaveProperty('tensionRelevanceState');
    expect(ntiBaton.fields).toHaveProperty('resolutionStructureState');
  });

  it('NTI priorBaton comes from RPI', () => {
    expect(result.chain[6].priorBaton).not.toBeNull();
    expect(result.chain[6].priorBaton!.doctrineId).toBe('RPI');
  });

  it('backward trace includes NTI (MTE first, FVR second, NTI third)', () => {
    expect(result.backwardTrace.chain[0].doctrineId).toBe('MCI');
    expect(result.backwardTrace.chain[4].doctrineId).toBe('FVR');
    expect(result.backwardTrace.chain[5].doctrineId).toBe('NTI');
    expect(result.backwardTrace.chain[11].doctrineId).toBe('ILS');
  });

  it('forward replay includes NTI and is deterministic', () => {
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

  it('NTI is RELAY_BRIDGED consumption', () => {
    expect(result.chain[6].result.batonConsumption).toBe('RELAY_BRIDGED');
  });

  it('full chain order is ILS→RTI→CTS→ESG→OGC→RPI→NTI', () => {
    expect(result.chain.map(h => h.doctrineId)).toEqual(['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI']);
  });
});
