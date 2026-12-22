import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

describe('Full Doctrine Baton Integrity', () => {
  const text = 'Per our discussion, this fix resolves your staging issue. Reply approve before Friday. If we delay, the cost grows.';
  const result = runFullDoctrineRelay(text);

  it('every baton has a doctrineId', () => {
    for (const baton of result.batonLineage) {
      expect(['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI']).toContain(baton.doctrineId);
    }
  });

  it('every baton has non-empty fields', () => {
    for (const baton of result.batonLineage) {
      expect(Object.keys(baton.fields).length).toBeGreaterThan(0);
    }
  });

  it('every baton has a resolutionClass', () => {
    for (const baton of result.batonLineage) {
      expect(typeof baton.resolutionClass).toBe('string');
      expect(baton.resolutionClass.length).toBeGreaterThan(0);
    }
  });

  it('ILS baton contains ILS-specific fields', () => {
    const ils = result.batonLineage[0];
    expect(ils.doctrineId).toBe('ILS');
    expect(ils.fields).toHaveProperty('contextResetState');
    expect(ils.fields).toHaveProperty('readerContextAnchorState');
  });

  it('RTI baton contains RTI-specific fields', () => {
    const rti = result.batonLineage[1];
    expect(rti.doctrineId).toBe('RTI');
    expect(rti.fields).toHaveProperty('exchangeLegitimacyState');
  });

  it('CTS baton contains CTS-specific fields', () => {
    const cts = result.batonLineage[2];
    expect(cts.doctrineId).toBe('CTS');
    expect(cts.fields).toHaveProperty('continuityIntegrityState');
  });

  it('ESG baton contains ESG-specific fields', () => {
    const esg = result.batonLineage[3];
    expect(esg.doctrineId).toBe('ESG');
    expect(esg.fields).toHaveProperty('emotionalPrecisionState');
    expect(esg.fields).toHaveProperty('mismatchState');
  });

  it('OGC baton contains OGC-specific fields', () => {
    const ogc = result.batonLineage[4];
    expect(ogc.doctrineId).toBe('OGC');
    expect(ogc.fields).toHaveProperty('outcomeVisibilityState');
    expect(ogc.fields).toHaveProperty('actionMomentumState');
  });

  it('RPI baton contains RPI-specific fields', () => {
    const rpi = result.batonLineage[5];
    expect(rpi.doctrineId).toBe('RPI');
    expect(rpi.fields).toHaveProperty('roleAccuracyState');
    expect(rpi.fields).toHaveProperty('contextAlignmentState');
    expect(rpi.fields).toHaveProperty('powerRespectState');
    expect(rpi.fields).toHaveProperty('nonPatronizingState');
    expect(rpi.fields).toHaveProperty('targetSuppressionState');
    expect(rpi.fields).toHaveProperty('selfFramingBiasState');
    expect(rpi.fields).toHaveProperty('flatteningState');
    expect(rpi.fields).toHaveProperty('misidentificationState');
  });

  it('NTI baton contains NTI-specific fields', () => {
    const nti = result.batonLineage[6];
    expect(nti.doctrineId).toBe('NTI');
    expect(nti.fields).toHaveProperty('tensionPresenceState');
    expect(nti.fields).toHaveProperty('tensionRelevanceState');
    expect(nti.fields).toHaveProperty('tensionMomentumState');
    expect(nti.fields).toHaveProperty('tensionDirectionState');
    expect(nti.fields).toHaveProperty('resolutionStructureState');
    expect(nti.fields).toHaveProperty('falseTensionState');
    expect(nti.fields).toHaveProperty('fragmentationState');
    expect(nti.fields).toHaveProperty('suppressionState');
  });

  it('FVR baton contains FVR-specific fields', () => {
    const fvr = result.batonLineage[7];
    expect(fvr.doctrineId).toBe('FVR');
    expect(fvr.fields).toHaveProperty('frictionState');
    expect(fvr.fields).toHaveProperty('valueState');
    expect(fvr.fields).toHaveProperty('ratioState');
    expect(fvr.fields).toHaveProperty('timeFrictionState');
    expect(fvr.fields).toHaveProperty('cognitiveFrictionState');
    expect(fvr.fields).toHaveProperty('executionFrictionState');
    expect(fvr.fields).toHaveProperty('relationalRiskState');
    expect(fvr.fields).toHaveProperty('decisionFrictionState');
  });

  it('MTE baton contains MTE-specific fields', () => {
    const mte = result.batonLineage[8];
    expect(mte.doctrineId).toBe('MTE');
    expect(mte.fields).toHaveProperty('transferState');
    expect(mte.fields).toHaveProperty('replayStabilityState');
    expect(mte.fields).toHaveProperty('escrowIntegrityState');
    expect(mte.fields).toHaveProperty('catalystState');
  });

  it('MFDX baton contains MFDX-specific fields', () => {
    const mfdx = result.batonLineage[9];
    expect(mfdx.doctrineId).toBe('MFDX');
    expect(mfdx.fields).toHaveProperty('intentDensityState');
    expect(mfdx.fields).toHaveProperty('meaningFrictionState');
    expect(mfdx.fields).toHaveProperty('differentialState');
  });

  it('RATH baton contains RATH-specific fields', () => {
    const rath = result.batonLineage[10];
    expect(rath.doctrineId).toBe('RATH');
    expect(rath.fields).toHaveProperty('thresholdState');
    expect(rath.fields).toHaveProperty('activationProbabilityState');
    expect(rath.fields).toHaveProperty('gateIntegrityState');
  });

  it('MCI baton contains MCI-specific fields', () => {
    const mci = result.batonLineage[11];
    expect(mci.doctrineId).toBe('MCI');
    expect(mci.fields).toHaveProperty('curvatureState');
    expect(mci.fields).toHaveProperty('trajectoryIntegrityState');
    expect(mci.fields).toHaveProperty('actionBendState');
  });

  it('prior baton chain is correct', () => {
    expect(result.chain[0].priorBaton).toBeNull();
    expect(result.chain[1].priorBaton?.doctrineId).toBe('ILS');
    expect(result.chain[2].priorBaton?.doctrineId).toBe('RTI');
    expect(result.chain[3].priorBaton?.doctrineId).toBe('CTS');
    expect(result.chain[4].priorBaton?.doctrineId).toBe('ESG');
    expect(result.chain[5].priorBaton?.doctrineId).toBe('OGC');
    expect(result.chain[6].priorBaton?.doctrineId).toBe('RPI');
    expect(result.chain[7].priorBaton?.doctrineId).toBe('NTI');
    expect(result.chain[8].priorBaton?.doctrineId).toBe('FVR');
    expect(result.chain[9].priorBaton?.doctrineId).toBe('MTE');
    expect(result.chain[10].priorBaton?.doctrineId).toBe('MFDX');
    expect(result.chain[11].priorBaton?.doctrineId).toBe('RATH');
  });

  it('baton sequence is identical across reruns', () => {
    const r2 = runFullDoctrineRelay(text);
    expect(JSON.stringify(result.batonLineage)).toBe(JSON.stringify(r2.batonLineage));
  });
});
